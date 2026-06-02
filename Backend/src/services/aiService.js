const { z } = require('zod');
const { SchemaType } = require('@google/generative-ai');
const genAI = require('../config/aiClient');
const { promptBuilder } = require('../utils/promptBuilder');
const { RESUME_RULES, AI_MODELS, RESUME_LEVELS, HTTP_STATUS, ERROR_MESSAGES } = require('../utils/constants');
const logger = require('../config/logger');

const { buildSystemInstruction } = require('../utils/aiTemplates');

class AIServiceError extends Error {
    constructor(message, { code = 'AI_SERVICE_ERROR', statusCode = HTTP_STATUS.SERVICE_UNAVAILABLE, cause, details } = {}) {
        super(message);
        this.name = 'AIServiceError';
        this.code = code;
        this.statusCode = statusCode;
        this.cause = cause;
        this.details = details;
        this.isOperational = true;
    }
}

const toErrorMessage = (error) => error?.message || String(error || 'Unknown AI service error');

const classifyAIError = (error) => {
    if (error instanceof AIServiceError) return error;

    const message = toErrorMessage(error);
    const lowerMessage = message.toLowerCase();
    const status = Number(error?.status || error?.statusCode);

    if (
        status === HTTP_STATUS.UNAUTHORIZED ||
        status === HTTP_STATUS.FORBIDDEN ||
        lowerMessage.includes('api key') ||
        lowerMessage.includes('reported as leaked') ||
        lowerMessage.includes('permission denied')
    ) {
        return new AIServiceError(ERROR_MESSAGES.AI_AUTH_ERROR, {
            code: 'AI_AUTH_ERROR',
            statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
            cause: error,
            details: message
        });
    }

    if (
        status === HTTP_STATUS.TOO_MANY_REQUESTS ||
        lowerMessage.includes('quota') ||
        lowerMessage.includes('rate limit') ||
        lowerMessage.includes('too many requests')
    ) {
        return new AIServiceError(ERROR_MESSAGES.AI_QUOTA_EXCEEDED, {
            code: 'AI_QUOTA_EXCEEDED',
            statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
            cause: error,
            details: message
        });
    }

    if (
        status === HTTP_STATUS.NOT_FOUND ||
        lowerMessage.includes('model not found') ||
        lowerMessage.includes('models/') ||
        lowerMessage.includes('not supported for generatecontent')
    ) {
        return new AIServiceError(ERROR_MESSAGES.AI_MODEL_NOT_FOUND, {
            code: 'AI_MODEL_NOT_FOUND',
            statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
            cause: error,
            details: message
        });
    }

    if (lowerMessage.includes('safety')) {
        return new AIServiceError(ERROR_MESSAGES.AI_SAFETY_BLOCK, {
            code: 'AI_SAFETY_BLOCK',
            statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY,
            cause: error,
            details: message
        });
    }

    if (
        error?.name === 'ZodError' ||
        lowerMessage.includes('json') ||
        lowerMessage.includes('schema') ||
        lowerMessage.includes('validation') ||
        lowerMessage.includes('truncated')
    ) {
        return new AIServiceError(ERROR_MESSAGES.AI_FORMAT_ERROR, {
            code: 'AI_FORMAT_ERROR',
            statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY,
            cause: error,
            details: message
        });
    }

    return new AIServiceError('AI resume generation failed. Please try again.', {
        code: 'AI_SERVICE_ERROR',
        statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
        cause: error,
        details: message
    });
};

const isUnrecoverableAcrossModels = (error) => {
    const classified = classifyAIError(error);
    return classified.code === 'AI_AUTH_ERROR' || classified.code === 'AI_SAFETY_BLOCK';
};

const selectMostActionableError = (errors) => {
    const priority = {
        AI_AUTH_ERROR: 100,
        AI_QUOTA_EXCEEDED: 90,
        AI_MODEL_NOT_FOUND: 80,
        AI_SAFETY_BLOCK: 70,
        AI_FORMAT_ERROR: 60,
        AI_SERVICE_ERROR: 10
    };

    return errors
        .map(classifyAIError)
        .sort((a, b) => (priority[b.code] || 0) - (priority[a.code] || 0))[0];
};

const responseSchema = {
    type: SchemaType.OBJECT,
    properties: {
        personalInfo: {
            type: SchemaType.OBJECT,
            properties: {
                fullName: { type: SchemaType.STRING },
                email: { type: SchemaType.STRING },
                phone: { type: SchemaType.STRING },
                linkedin: { type: SchemaType.STRING },
                links: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } }
            },
            required: ['fullName', 'email', 'phone', 'linkedin', 'links']
        },
        summary: { type: SchemaType.STRING },
        skills: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
        experience: {
            type: SchemaType.ARRAY,
            items: {
                type: SchemaType.OBJECT,
                properties: {
                    title: { type: SchemaType.STRING },
                    company: { type: SchemaType.STRING },
                    duration: { type: SchemaType.STRING },
                    description: { type: SchemaType.STRING }
                },
                required: ['title', 'company', 'duration', 'description']
            }
        },
        projects: {
            type: SchemaType.ARRAY,
            items: {
                type: SchemaType.OBJECT,
                properties: {
                    name: { type: SchemaType.STRING },
                    tech: { type: SchemaType.STRING },
                    description: { type: SchemaType.STRING }
                },
                required: ['name', 'tech', 'description']
            }
        },
        education: {
            type: SchemaType.ARRAY,
            items: {
                type: SchemaType.OBJECT,
                properties: {
                    school: { type: SchemaType.STRING },
                    degree: { type: SchemaType.STRING },
                    year: { type: SchemaType.STRING }
                },
                required: ['school', 'degree', 'year']
            }
        },
        certifications: {
            type: SchemaType.ARRAY,
            items: {
                type: SchemaType.OBJECT,
                properties: {
                    name: { type: SchemaType.STRING },
                    issuer: { type: SchemaType.STRING },
                    year: { type: SchemaType.STRING }
                },
                required: ['name', 'issuer', 'year']
            }
        }
    },
    required: ['personalInfo', 'summary', 'skills', 'experience', 'projects', 'education', 'certifications']
};

const textField = z.preprocess((value) => {
    if (Array.isArray(value)) return value.filter(Boolean).join('\n');
    if (value === null || value === undefined) return '';
    return value;
}, z.string());

const ResumeSchema = z.object({
    personalInfo: z.object({
        fullName: textField,
        // Keep tolerant: the AI can omit or null these fields.
        email: textField.optional().nullable(),
        phone: textField.optional().nullable(),
        linkedin: textField.optional().nullable().or(z.literal("")),
        links: z.array(z.string()).optional().nullable()
    }),
    summary: textField,
    skills: z.array(textField),
    experience: z
        .array(
            z.object({
                title: textField,
                company: textField,
                duration: textField,
                description: textField
            })
        )
        .optional()
        .nullable(),
    projects: z
        .array(
            z.object({
                name: textField,
                tech: textField,
                description: textField
            })
        )
        .optional()
        .nullable(),
    education: z
        .array(
            z.object({
                school: textField,
                degree: textField,
                year: textField
            })
        )
        .optional()
        .nullable(),
    certifications: z
        .array(
            z.object({
                name: textField,
                issuer: textField,
                year: textField
            })
        )
        .optional()
        .nullable()
});

const getModelCandidates = () => {
    const candidates = [
        AI_MODELS.GEMINI_PRO,
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite',
        'gemini-2.0-flash',
        'gemini-2.0-flash-lite'
    ];

    return [...new Set(candidates.filter(Boolean))];
};

const parseResumeResponse = (responseContent) => {
    if (typeof responseContent !== 'string') {
        responseContent = String(responseContent ?? '');
    }

    const cleaned = responseContent
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();

    // Fast path
    try {
        return JSON.parse(cleaned);
    } catch (_) {}

    // Extract the first JSON object (or array) from the text.
    const firstObjectStart = cleaned.indexOf('{');
    const firstArrayStart = cleaned.indexOf('[');
    const start =
        firstObjectStart === -1 ? firstArrayStart :
        firstArrayStart === -1 ? firstObjectStart :
        Math.min(firstObjectStart, firstArrayStart);

    if (start === -1) {
        throw new Error('AI returned no JSON content');
    }

    const slice = cleaned.slice(start);

    // Find matching end by scanning braces/brackets.
    let depth = 0;
    let inString = false;
    let escape = false;
    let endIndex = -1;

    const openChar = slice[0];
    const closeChar = openChar === '{' ? '}' : ']';

    for (let i = 0; i < slice.length; i++) {
        const ch = slice[i];

        if (inString) {
            if (escape) {
                escape = false;
            } else if (ch === '\\') {
                escape = true;
            } else if (ch === '"') {
                inString = false;
            }
            continue;
        }

        if (ch === '"') {
            inString = true;
            continue;
        }

        if (ch === openChar) depth++;
        if (ch === closeChar) {
            depth--;
            if (depth === 0) {
                endIndex = i;
                break;
            }
        }
    }

    if (endIndex === -1) {
        throw new Error('AI returned truncated JSON');
    }

    const jsonText = slice.slice(0, endIndex + 1);
    return JSON.parse(jsonText);
};

const normalizeResumeData = (data) => {
    data.personalInfo.fullName = data.personalInfo.fullName || '';
    data.personalInfo.email = data.personalInfo.email || '';
    data.personalInfo.phone = data.personalInfo.phone || '';
    data.personalInfo.linkedin = data.personalInfo.linkedin || '';
    if (!data.personalInfo.links) data.personalInfo.links = [];
    if (!data.experience) data.experience = [];
    if (!data.projects) data.projects = [];
    if (!data.education) data.education = [];
    if (!data.certifications) data.certifications = [];
    return data;
};

const buildTemplateInstruction = (template) => `
    3. Template Style: ${template === 'compact' ? 'Concise/Single Page' : 'Detailed' }.
       ${template === 'compact'
        ? '- STRICTLY limit "summary" to 2 sentences.\n       - Limit each "experience.description" to 2-3 newline-separated achievement bullets.'
        : '- Provide detailed "experience.description" values with 4-5 newline-separated achievement bullets when the source material supports it.'
    }
       - Keep each bullet under 24 words so it renders cleanly in a single-column ATS resume.
    `;

const generateStructuredResume = async ({ prompt, temperature, taskLabel }) => {
    const errors = [];

    for (const modelName of getModelCandidates()) {
        try {
            const model = genAI.getGenerativeModel({
                model: modelName,
                generationConfig: {
                    responseMimeType: "application/json",
                    responseSchema,
                    temperature,
                    maxOutputTokens: 4096,
                }
            });

            const result = await model.generateContent(prompt);
            const response = await result.response;

            const parsed = parseResumeResponse(response.text());
            const validatedData = ResumeSchema.parse(parsed);

            logger.info(`${taskLabel} generated with ${modelName}`);
            return normalizeResumeData(validatedData);
        } catch (modelError) {
            const classifiedError = classifyAIError(modelError);
            errors.push(classifiedError);

            logger.warn(`Gemini model ${modelName} failed for ${taskLabel}`, {
                model: modelName,
                code: classifiedError.code,
                error: classifiedError.message,
                details: classifiedError.details,
                status: classifiedError.statusCode
            });

            if (isUnrecoverableAcrossModels(classifiedError)) {
                throw classifiedError;
            }
        }
    }

    throw selectMostActionableError(errors) || new AIServiceError('AI resume generation failed.');
};

const generateResume = async (jd, level, template) => {
    const rules = RESUME_RULES;
    const currentRule = rules[level] || rules[RESUME_LEVELS.ENTRY_LEVEL];

    const systemInstruction = buildSystemInstruction(level, currentRule);
    const templateInstruction = buildTemplateInstruction(template);

    try {
        const prompt = promptBuilder(jd, level);
        const fullPrompt = `${systemInstruction}\n${templateInstruction}\n\n${prompt}`;
        return await generateStructuredResume({
            prompt: fullPrompt,
            temperature: 0.3,
            taskLabel: 'JD resume generation'
        });

    } catch (error) {
        const classifiedError = classifyAIError(error);
        logger.error('Resume Generation Failed:', {
            code: classifiedError.code,
            message: classifiedError.message,
            details: classifiedError.details,
            status: classifiedError.statusCode,
            stack: classifiedError.stack
        });
        throw classifiedError;
    }
};

const generateResumeFromPdf = async (pdfBuffer, { jobDescription = '', level, template } = {}) => {
    const rules = RESUME_RULES;
    const currentRule = rules[level] || rules[RESUME_LEVELS.ENTRY_LEVEL];
    const systemInstruction = buildSystemInstruction(level, currentRule);
    const templateInstruction = buildTemplateInstruction(template);

    const prompt = `
    You will receive the user's existing resume as a PDF.

    TASK:
    Convert that resume into a clean, ATS-friendly resume JSON using the schema in the system instruction.

    OUTPUT STYLE:
    - Simple one-column resume suitable for ATS parsing.
    - Similar to a clean black-and-white layout with SUMMARY, SKILLS, EDUCATION, PROFESSIONAL EXPERIENCE, PROJECTS, and CERTIFICATIONS.
    - Preserve the user's real name, email, phone, companies, titles, education, dates, and achievements from the PDF.
    - Improve wording with strong action verbs, concise bullets, and recruiter-friendly keywords.
    - Put each experience description in one string with newline-separated achievement bullets.
    - Do not include bullet symbols in the string; the UI will render bullets.
    - Do not invent employers, degrees, certifications, dates, or fake metrics.
    - If the PDF has weak wording, rewrite it professionally while keeping the facts true.

    ${jobDescription && jobDescription.trim().length >= 50
        ? `OPTIONAL JOB DESCRIPTION TO ALIGN WITH HONESTLY:\n"${jobDescription.trim()}"`
        : ''
    }

    `;

    const pdfPart = {
        inlineData: {
            data: pdfBuffer.toString('base64'),
            mimeType: 'application/pdf'
        }
    };

    try {
        return await generateStructuredResume({
            prompt: [
                    pdfPart,
                    { text: `${systemInstruction}\n${templateInstruction}\n\n${prompt}` }
            ],
            temperature: 0.2,
            taskLabel: 'PDF resume generation'
        });
    } catch (error) {
        const classifiedError = classifyAIError(error);
        logger.error('PDF Resume Generation Failed:', {
            code: classifiedError.code,
            message: classifiedError.message,
            details: classifiedError.details,
            status: classifiedError.statusCode,
            stack: classifiedError.stack
        });
        throw classifiedError;
    }
};

module.exports = { generateResume, generateResumeFromPdf, AIServiceError, classifyAIError };
