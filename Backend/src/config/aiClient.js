const { GoogleGenerativeAI } = require("@google/generative-ai");

// If GOOGLE_API_KEY is not configured, fail fast so callers don't get misleading mock output.
// This prevents the UI from thinking generation succeeded when the AI was never called.
if (!process.env.GOOGLE_API_KEY) {
    console.warn("⚠️  GOOGLE_API_KEY is missing. Resume generation will fail until you set it.");
}

const genAI = process.env.GOOGLE_API_KEY
    ? new GoogleGenerativeAI(process.env.GOOGLE_API_KEY)
    : {
        getGenerativeModel: () => {
            throw new Error(
                'GOOGLE_API_KEY is missing. Cannot generate resume. Set GOOGLE_API_KEY in environment variables.'
            );
        }
    };

module.exports = genAI;

