const fs = require('fs/promises');
const { generateResume, generateResumeFromPdf } = require('../services/aiService');
const { HTTP_STATUS, ERROR_MESSAGES } = require('../utils/constants');
const logger = require('../config/logger');

const sendAIError = (res, error) => {
    if (!error?.isOperational && !error?.code?.startsWith?.('AI_')) {
        return false;
    }

    return res.status(error.statusCode || HTTP_STATUS.SERVICE_UNAVAILABLE).json({
        error: error.message || ERROR_MESSAGES.GENERIC,
        code: error.code || 'AI_SERVICE_ERROR',
        ...(process.env.NODE_ENV !== 'production' && error.details ? { details: error.details } : {})
    });
};

const generate = async (req, res, next) => {
    const { jd, level, template } = req.body;

    // Basic Validation
    if (!jd || jd.length < 50) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({ error: "Job Description is too short or missing." });
    }

    try {
        const resumeData = await generateResume(jd, level, template);
        res.json(resumeData);
    } catch (error) {
        logger.error(error);
        if (sendAIError(res, error)) return;
        next(error);
    }
};

const generateFromPdf = async (req, res, next) => {
    const { jd, level, template } = req.body;
    const filePath = req.file?.path;

    if (!req.file) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({ error: "Resume PDF is required." });
    }

    if (req.file.mimetype !== 'application/pdf') {
        await fs.unlink(filePath).catch(() => { });
        return res.status(HTTP_STATUS.BAD_REQUEST).json({ error: "Please upload a PDF resume." });
    }

    try {
        const pdfBuffer = await fs.readFile(filePath);
        const resumeData = await generateResumeFromPdf(pdfBuffer, { jobDescription: jd, level, template });
        res.json(resumeData);
    } catch (error) {
        logger.error(error);
        if (sendAIError(res, error)) return;
        next(error);
    } finally {
        if (filePath) {
            await fs.unlink(filePath).catch(() => { });
        }
    }
};

module.exports = { generate, generateFromPdf };
