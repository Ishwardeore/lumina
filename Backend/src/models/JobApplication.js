const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const JobApplication = sequelize.define('JobApplication', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false
    },
    jobId: {
        type: DataTypes.UUID,
        allowNull: false
    },
    resumeId: {
        type: DataTypes.UUID,
        allowNull: true
    },
    resumePath: {
        type: DataTypes.STRING,
        allowNull: true
    },
    resumeTitle: {
        type: DataTypes.STRING,
        allowNull: false
    },
    coverNote: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    portfolioLink: {
        type: DataTypes.STRING,
        allowNull: true
    },
    githubLink: {
        type: DataTypes.STRING,
        allowNull: true
    },
    linkedinLink: {
        type: DataTypes.STRING,
        allowNull: true
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Applied',
        validate: {
            isIn: [['Applied', 'Screening', 'Aptitude', 'Technical', 'Interview', 'Offer', 'Rejected', 'Ghosted', 'Withdrawn']]
        }
    },
    appliedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    statusHistory: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: [],
        comment: 'Array of {status, changedAt, notes, metadata} objects tracking status changes'
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'User notes about the application'
    },
    jobSnapshot: {
        type: DataTypes.JSON,
        allowNull: true
    }
}, {
    timestamps: true,
    indexes: [
        { fields: ['userId'] },
        { fields: ['jobId'] },
        {
            unique: true,
            fields: ['userId', 'jobId']
        }
    ]
});

module.exports = JobApplication;
