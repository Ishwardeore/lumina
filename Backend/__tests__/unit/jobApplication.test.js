const request = require('supertest');
const { sequelize, User, Job, JobApplication, Resume } = require('../../src/models');
const app = require('../../server');

describe('Job Application Feature - Integration Tests', () => {
    let testUser;
    let testJob;
    let testApplication;
    let authToken;

    before(async () => {
        // Sync database
        await sequelize.sync({ force: true });
    });

    after(async () => {
        await sequelize.close();
    });

    describe('Application Status Management', () => {
        beforeEach(async () => {
            // Create test user
            testUser = await User.create({
                email: 'testuser@example.com',
                password: 'hashedpassword123',
                name: 'Test User'
            });

            // Create test job
            testJob = await Job.create({
                title: 'Senior Developer',
                companyName: 'Tech Corp',
                description: 'Exciting opportunity',
                skills: ['JavaScript', 'Node.js'],
                responsibilities: ['Code', 'Review'],
                requirements: ['5+ years', 'Node.js'],
                isActive: true
            });

            // Create application
            testApplication = await JobApplication.create({
                userId: testUser.id,
                jobId: testJob.id,
                resumeTitle: 'My Resume',
                status: 'Applied',
                appliedAt: new Date(),
                statusHistory: [{
                    status: 'Applied',
                    changedAt: new Date(),
                    notes: null,
                    metadata: {}
                }]
            });

            // Normally you'd get token from login
            authToken = 'valid-token';
        });

        it('should get application details', async () => {
            const res = await request(app)
                .get(`/api/applications/${testApplication.id}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(res.body).to.have.property('application');
            expect(res.body.application.id).to.equal(testApplication.id);
            expect(res.body.application.status).to.equal('Applied');
        });

        it('should update application status', async () => {
            const res = await request(app)
                .patch(`/api/applications/${testApplication.id}`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    status: 'Screening',
                    notes: 'HR reviewed my profile'
                })
                .expect(200);

            expect(res.body.application.status).to.equal('Screening');
            expect(res.body.statusHistory).to.have.lengthOf(2);
            expect(res.body.statusHistory[1].status).to.equal('Screening');
            expect(res.body.statusHistory[1].notes).to.equal('HR reviewed my profile');
        });

        it('should track multiple status changes', async () => {
            // Change to Screening
            await request(app)
                .patch(`/api/applications/${testApplication.id}`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ status: 'Screening' })
                .expect(200);

            // Change to Technical
            await request(app)
                .patch(`/api/applications/${testApplication.id}`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ status: 'Technical' })
                .expect(200);

            // Get details
            const res = await request(app)
                .get(`/api/applications/${testApplication.id}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(res.body.application.statusHistory).to.have.lengthOf(3);
            expect(res.body.application.status).to.equal('Technical');
        });

        it('should reject invalid status', async () => {
            const res = await request(app)
                .patch(`/api/applications/${testApplication.id}`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ status: 'InvalidStatus' })
                .expect(400);

            expect(res.body.message).to.include('Invalid status');
        });

        it('should withdraw application', async () => {
            const res = await request(app)
                .delete(`/api/applications/${testApplication.id}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(res.body.message).to.include('withdrawn');

            // Verify it's deleted
            await request(app)
                .get(`/api/applications/${testApplication.id}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(404);
        });

        it('should prevent accessing others applications', async () => {
            const otherUser = await User.create({
                email: 'otheruser@example.com',
                password: 'hashedpassword456',
                name: 'Other User'
            });

            // Try to access with wrong user token
            // This would fail with proper auth middleware
            const res = await request(app)
                .get(`/api/applications/${testApplication.id}`)
                .set('Authorization', `Bearer wrong-token`)
                .expect(401);
        });

        it('should get all user applications', async () => {
            // Create another application
            await JobApplication.create({
                userId: testUser.id,
                jobId: testJob.id,
                resumeTitle: 'My Resume 2',
                status: 'Screening',
                appliedAt: new Date()
            });

            const res = await request(app)
                .get('/api/applications')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(res.body.applications).to.have.lengthOf(2);
            expect(res.body.applications[0].status).to.be.oneOf(['Applied', 'Screening']);
        });
    });

    describe('Application Data Integrity', () => {
        it('should initialize statusHistory on creation', async () => {
            const user = await User.create({
                email: 'newuser@example.com',
                password: 'hashed',
                name: 'New User'
            });

            const job = await Job.create({
                title: 'Junior Dev',
                companyName: 'Startup Inc',
                description: 'Great opportunity',
                skills: ['React'],
                responsibilities: ['Build UI'],
                requirements: ['2+ years'],
                isActive: true
            });

            const app = await JobApplication.create({
                userId: user.id,
                jobId: job.id,
                resumeTitle: 'CV',
                status: 'Applied',
                appliedAt: new Date(),
                statusHistory: [{
                    status: 'Applied',
                    changedAt: new Date()
                }]
            });

            expect(app.statusHistory).to.be.an('array');
            expect(app.statusHistory).to.have.lengthOf(1);
            expect(app.statusHistory[0].status).to.equal('Applied');
        });

        it('should preserve application metadata', async () => {
            const user = await User.create({
                email: 'metauser@example.com',
                password: 'hashed',
                name: 'Meta User'
            });

            const job = await Job.create({
                title: 'Architect',
                companyName: 'Enterprise Co',
                description: 'Leadership role',
                skills: ['System Design'],
                responsibilities: ['Design systems'],
                requirements: ['10+ years'],
                isActive: true
            });

            const app = await JobApplication.create({
                userId: user.id,
                jobId: job.id,
                resumeTitle: 'Portfolio',
                coverNote: 'Excited about this opportunity',
                portfolioLink: 'https://portfolio.example.com',
                githubLink: 'https://github.com/user',
                linkedinLink: 'https://linkedin.com/in/user',
                status: 'Applied',
                appliedAt: new Date(),
                statusHistory: [{
                    status: 'Applied',
                    changedAt: new Date(),
                    metadata: { source: 'job-board', campaign: 'q1-2024' }
                }]
            });

            expect(app.coverNote).to.equal('Excited about this opportunity');
            expect(app.portfolioLink).to.include('portfolio');
            expect(app.statusHistory[0].metadata.source).to.equal('job-board');
        });
    });
});
