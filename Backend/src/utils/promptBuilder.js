const promptBuilder = (jd, level) => {
    return `
    JOB DESCRIPTION:
    "${jd}"

    EXPERIENCE LEVEL: ${level}

    INSTRUCTIONS:
    Generate a JSON resume based on the JD and structure defined in the system prompt.
    Ensure strict adherence to the level-specific constraints (Words/Lines).
    Return a real resume, not an explanation.
    Use a recruiter-ready ATS tone.
    Put education before professional experience in the JSON only if the candidate is a student; otherwise keep the schema order but make each section complete enough for rendering.
    Experience descriptions must contain newline-separated bullet achievements without bullet symbols.
    `;
};

module.exports = { promptBuilder };
