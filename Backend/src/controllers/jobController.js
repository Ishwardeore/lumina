const fs = require('fs');
const { Op } = require('sequelize');

const { Job, JobApplication, Resume, User, sequelize } = require('../models');
const { HTTP_STATUS } = require('../utils/constants');

const TRACKER_COLUMNS = [
    { id: 'saved', title: 'Wishlist / Saved', color: 'gray' },
    { id: 'applied', title: 'Applied Jobs', color: 'blue' },
    { id: 'screening', title: 'Resume Review', color: 'orange' },
    { id: 'aptitude', title: 'Aptitude Test', color: 'cyan' },
    { id: 'technical', title: 'Technical Round', color: 'indigo' },
    { id: 'interview', title: 'Interview Stage', color: 'purple' },
    { id: 'offer', title: 'Job Offers', color: 'green' },
    { id: 'rejected', title: 'Rejected', color: 'red' },
    { id: 'ghosted', title: 'Ghosted', color: 'gray' }
];

const normalizeArray = (value) => {
    if (Array.isArray(value)) return value;
    if (!value) return [];
    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return parsed;
        } catch {
            return value.split(',').map(item => item.trim()).filter(Boolean);
        }
    }
    return [];
};

const serializeJob = (job) => {
    const plain = job?.toJSON ? job.toJSON() : job;
    if (!plain) return null;

    return {
        ...plain,
        skills: normalizeArray(plain.skills),
        responsibilities: normalizeArray(plain.responsibilities),
        requirements: normalizeArray(plain.requirements)
    };
};

const safeDeleteUploadedFile = (file) => {
    if (file?.path) {
        fs.unlink(file.path, () => { });
    }
};

const isValidOptionalUrl = (value) => {
    if (!value) return true;
    try {
        const url = new URL(value);
        return ['http:', 'https:'].includes(url.protocol);
    } catch {
        return false;
    }
};

const getApplicationResumePath = (req) => {
    if (!req.file) return null;
    const userFolder = String(req.userData.userId);
    const publicPath = `/uploads/applications/${userFolder}/${req.file.filename}`;
    return `${req.protocol}://${req.get('host')}${publicPath}`;
};

const normalizeBoard = (board) => {
    const existing = Array.isArray(board) ? board : [];
    const normalized = TRACKER_COLUMNS.map(column => {
        const saved = existing.find(item => item.id === column.id);
        return { ...column, ...(saved || {}), items: Array.isArray(saved?.items) ? saved.items : [] };
    });

    const knownIds = new Set(TRACKER_COLUMNS.map(column => column.id));
    const customColumns = existing
        .filter(column => column?.id && !knownIds.has(column.id))
        .map(column => ({ ...column, items: Array.isArray(column.items) ? column.items : [] }));

    return [...normalized, ...customColumns];
};

const buildTrackerCard = ({ job, application, resume }) => {
    const appliedAt = application.appliedAt || new Date();
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

    return {
        id: application.id,
        applicationId: application.id,
        jobId: job.id,
        company: job.companyName,
        companyLogo: job.companyLogo,
        role: job.title,
        date: appliedAt,
        salary: job.salary,
        location: job.location,
        type: job.workType,
        source: 'Lumina Jobs',
        jobUrl: `${frontendUrl.replace(/\/$/, '')}/#/jobs/${job.id}`,
        linkedResumeId: resume?.id || null,
        externalResume: resume ? null : {
            name: application.resumeTitle,
            data: application.resumePath
        },
        resumeTitle: application.resumeTitle,
        coverNote: application.coverNote || '',
        description: job.description,
        skills: normalizeArray(job.skills),
        history: [{
            status: 'applied',
            date: new Date(appliedAt).toISOString(),
            type: 'status_change'
        }]
    };
};

const syncApplicationToTracker = async ({ user, job, application, resume, transaction }) => {
    const board = normalizeBoard(user.jobBoardData);
    const trackerCard = buildTrackerCard({ job, application, resume });

    const dedupe = item => {
        const sameApplication = item.applicationId && String(item.applicationId) === String(application.id);
        const sameJob = item.jobId && String(item.jobId) === String(job.id);
        const sameCard = String(item.id) === String(application.id);
        return !(sameApplication || sameJob || sameCard);
    };

    const nextBoard = board.map(column => ({
        ...column,
        items: column.items.filter(dedupe)
    }));

    const appliedColumn = nextBoard.find(column => column.id === 'applied');
    if (appliedColumn) {
        appliedColumn.items = [trackerCard, ...appliedColumn.items];
    }

    user.jobBoardData = nextBoard;
    await user.save({ transaction });

    return { board: nextBoard, trackerCard };
};

exports.getJobs = async (req, res, next) => {
    try {
        const { search, location, workType, experienceLevel, skill } = req.query;
        const where = { isActive: true };

        if (search) {
            const query = `%${String(search).trim()}%`;
            where[Op.or] = [
                { title: { [Op.like]: query } },
                { companyName: { [Op.like]: query } },
                { description: { [Op.like]: query } }
            ];
        }

        if (location) where.location = { [Op.like]: `%${String(location).trim()}%` };
        if (workType) where.workType = String(workType);
        if (experienceLevel) where.experienceLevel = String(experienceLevel);

        const jobs = await Job.findAll({
            where,
            order: [['postedAt', 'DESC'], ['createdAt', 'DESC']]
        });

        const normalizedJobs = jobs
            .map(serializeJob)
            .filter(job => {
                if (!skill) return true;
                const needle = String(skill).toLowerCase();
                return job.skills.some(item => String(item).toLowerCase().includes(needle));
            });

        res.json({ jobs: normalizedJobs });
    } catch (error) {
        next(error);
    }
};

exports.getJobById = async (req, res, next) => {
    try {
        const job = await Job.findOne({
            where: {
                id: req.params.id,
                isActive: true
            }
        });

        if (!job) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({ message: 'Job not found' });
        }

        res.json({ job: serializeJob(job) });
    } catch (error) {
        next(error);
    }
};

exports.checkAlreadyApplied = async (req, res, next) => {
    try {
        const application = await JobApplication.findOne({
            where: {
                userId: req.userData.userId,
                jobId: req.params.id
            }
        });

        res.json({
            applied: Boolean(application),
            application
        });
    } catch (error) {
        next(error);
    }
};

exports.applyToJob = async (req, res, next) => {
    const transaction = await sequelize.transaction();

    try {
        const userId = req.userData.userId;
        const { resumeId, coverNote, portfolioLink, githubLink, linkedinLink } = req.body;
        const uploadedResumePath = getApplicationResumePath(req);

        const job = await Job.findOne({
            where: { id: req.params.id, isActive: true },
            transaction
        });

        if (!job) {
            safeDeleteUploadedFile(req.file);
            await transaction.rollback();
            return res.status(HTTP_STATUS.NOT_FOUND).json({ message: 'Job not found' });
        }

        const existingApplication = await JobApplication.findOne({
            where: { userId, jobId: job.id },
            transaction
        });

        if (existingApplication) {
            safeDeleteUploadedFile(req.file);
            await transaction.rollback();
            return res.status(409).json({ message: 'You have already applied to this job' });
        }

        if (![portfolioLink, githubLink, linkedinLink].every(isValidOptionalUrl)) {
            safeDeleteUploadedFile(req.file);
            await transaction.rollback();
            return res.status(HTTP_STATUS.BAD_REQUEST).json({ message: 'Links must be valid http or https URLs' });
        }

        let resume = null;
        if (resumeId) {
            resume = await Resume.findOne({
                where: { id: resumeId, userId },
                transaction
            });

            if (!resume) {
                safeDeleteUploadedFile(req.file);
                await transaction.rollback();
                return res.status(HTTP_STATUS.NOT_FOUND).json({ message: 'Selected resume was not found' });
            }
        }

        if (!resume && !req.file) {
            await transaction.rollback();
            return res.status(HTTP_STATUS.BAD_REQUEST).json({ message: 'Select a Lumina resume or upload a PDF resume' });
        }

        const resumeTitle = resume?.title || req.file.originalname;
        const application = await JobApplication.create({
            userId,
            jobId: job.id,
            resumeId: resume?.id || null,
            resumePath: resume?.fileUrl || uploadedResumePath,
            resumeTitle,
            coverNote: coverNote || null,
            portfolioLink: portfolioLink || null,
            githubLink: githubLink || null,
            linkedinLink: linkedinLink || null,
            status: 'Applied',
            appliedAt: new Date(),
            statusHistory: [{
                status: 'Applied',
                changedAt: new Date(),
                notes: null,
                metadata: {}
            }],
            jobSnapshot: serializeJob(job)
        }, { transaction });

        const user = await User.findByPk(userId, { transaction });
        if (!user) {
            safeDeleteUploadedFile(req.file);
            await transaction.rollback();
            return res.status(HTTP_STATUS.NOT_FOUND).json({ message: 'User not found' });
        }

        const tracker = await syncApplicationToTracker({
            user,
            job,
            application,
            resume,
            transaction
        });

        await transaction.commit();

        res.status(HTTP_STATUS.CREATED).json({
            message: 'Application submitted successfully',
            application,
            trackerCard: tracker.trackerCard,
            board: tracker.board
        });
    } catch (error) {
        safeDeleteUploadedFile(req.file);
        await transaction.rollback();

        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({ message: 'You have already applied to this job' });
        }

        next(error);
    }
};

exports.getUserApplications = async (req, res, next) => {
    try {
        const applications = await JobApplication.findAll({
            where: { userId: req.userData.userId },
            include: [{
                model: Job,
                attributes: [
                    'id', 'title', 'companyName', 'companyLogo', 'salary', 'experience',
                    'experienceLevel', 'location', 'workType', 'skills', 'postedAt'
                ]
            }],
            order: [['appliedAt', 'DESC']]
        });

        res.json({
            applications: applications.map(application => {
                const plain = application.toJSON();
                return {
                    ...plain,
                    Job: serializeJob(plain.Job)
                };
            })
        });
    } catch (error) {
        next(error);
    }
};

exports.getApplicationDetails = async (req, res, next) => {
    try {
        const application = await JobApplication.findOne({
            where: {
                id: req.params.id,
                userId: req.userData.userId
            },
            include: [{
                model: Job,
                attributes: [
                    'id', 'title', 'companyName', 'companyLogo', 'salary', 'experience',
                    'experienceLevel', 'location', 'workType', 'employmentType', 'skills',
                    'description', 'responsibilities', 'requirements', 'companyOverview', 'postedAt'
                ]
            }]
        });

        if (!application) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({ message: 'Application not found' });
        }

        const plain = application.toJSON();
        res.json({
            application: {
                ...plain,
                Job: serializeJob(plain.Job)
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateApplicationStatus = async (req, res, next) => {
    const transaction = await sequelize.transaction();

    try {
        const { status, notes, metadata } = req.body;

        const validStatuses = ['Applied', 'Screening', 'Aptitude', 'Technical', 'Interview', 'Offer', 'Rejected', 'Ghosted', 'Withdrawn'];
        if (!validStatuses.includes(status)) {
            await transaction.rollback();
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
            });
        }

        const application = await JobApplication.findOne({
            where: {
                id: req.params.id,
                userId: req.userData.userId
            },
            transaction
        });

        if (!application) {
            await transaction.rollback();
            return res.status(HTTP_STATUS.NOT_FOUND).json({ message: 'Application not found' });
        }

        const oldStatus = application.status;
        const statusHistory = Array.isArray(application.statusHistory) ? application.statusHistory : [];

        // Add new status entry to history
        statusHistory.push({
            status: status,
            changedAt: new Date(),
            notes: notes || null,
            metadata: metadata || {}
        });

        application.status = status;
        application.statusHistory = statusHistory;
        if (notes) application.notes = notes;

        await application.save({ transaction });

        const user = await User.findByPk(req.userData.userId, { transaction });
        if (user) {
            const board = normalizeBoard(user.jobBoardData);
            const job = await Job.findByPk(application.jobId, { transaction });
            const resume = application.resumeId ? await Resume.findByPk(application.resumeId, { transaction }) : null;

            const trackerCard = buildTrackerCard({ job, application, resume });
            const statusKey = status.toLowerCase();

            // Remove card from all columns
            const nextBoard = board.map(column => ({
                ...column,
                items: column.items.filter(item => String(item.id) !== String(application.id))
            }));

            // Add to new status column
            const targetColumn = nextBoard.find(col => col.id === statusKey);
            if (targetColumn) {
                targetColumn.items = [trackerCard, ...targetColumn.items];
            }

            user.jobBoardData = nextBoard;
            await user.save({ transaction });
        }

        await transaction.commit();

        res.json({
            message: 'Application status updated successfully',
            application,
            statusHistory: application.statusHistory
        });
    } catch (error) {
        await transaction.rollback();
        next(error);
    }
};

exports.deleteApplication = async (req, res, next) => {
    const transaction = await sequelize.transaction();

    try {
        const application = await JobApplication.findOne({
            where: {
                id: req.params.id,
                userId: req.userData.userId
            },
            transaction
        });

        if (!application) {
            await transaction.rollback();
            return res.status(HTTP_STATUS.NOT_FOUND).json({ message: 'Application not found' });
        }

        // Remove from user's job board
        const user = await User.findByPk(req.userData.userId, { transaction });
        if (user) {
            const board = normalizeBoard(user.jobBoardData);
            const nextBoard = board.map(column => ({
                ...column,
                items: column.items.filter(item => String(item.id) !== String(application.id))
            }));

            user.jobBoardData = nextBoard;
            await user.save({ transaction });
        }

        await application.destroy({ transaction });
        await transaction.commit();

        res.json({ message: 'Application withdrawn successfully' });
    } catch (error) {
        await transaction.rollback();
        next(error);
    }
};
