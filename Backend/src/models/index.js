const sequelize = require('../config/database');
const User = require('./User');
const Resume = require('./Resume');
const InterviewReminder = require('./InterviewReminder');
const Job = require('./Job');
const JobApplication = require('./JobApplication');

// Define Associations
User.hasMany(Resume, { foreignKey: 'userId', onDelete: 'CASCADE' });
Resume.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(InterviewReminder, { foreignKey: 'userId', onDelete: 'CASCADE' });
InterviewReminder.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(JobApplication, { foreignKey: 'userId', onDelete: 'CASCADE' });
JobApplication.belongsTo(User, { foreignKey: 'userId' });
Job.hasMany(JobApplication, { foreignKey: 'jobId', onDelete: 'CASCADE' });
JobApplication.belongsTo(Job, { foreignKey: 'jobId' });
Resume.hasMany(JobApplication, { foreignKey: 'resumeId', onDelete: 'SET NULL' });
JobApplication.belongsTo(Resume, { foreignKey: 'resumeId' });

module.exports = {
    User,
    Resume,
    InterviewReminder,
    Job,
    JobApplication,
    sequelize
};
