const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Job = sequelize.define('Job', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    companyName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    companyLogo: {
        type: DataTypes.STRING,
        allowNull: true
    },
    salary: {
        type: DataTypes.STRING,
        allowNull: true
    },
    experience: {
        type: DataTypes.STRING,
        allowNull: true
    },
    experienceLevel: {
        type: DataTypes.STRING,
        allowNull: true
    },
    location: {
        type: DataTypes.STRING,
        allowNull: true
    },
    workType: {
        type: DataTypes.STRING,
        allowNull: true
    },
    employmentType: {
        type: DataTypes.STRING,
        allowNull: true
    },
    skills: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: []
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    responsibilities: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: []
    },
    requirements: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: []
    },
    companyOverview: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    postedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    timestamps: true,
    indexes: [
        { fields: ['companyName'] },
        { fields: ['title'] },
        { fields: ['isActive'] },
        { fields: ['workType'] },
        { fields: ['experienceLevel'] }
    ]
});

module.exports = Job;
