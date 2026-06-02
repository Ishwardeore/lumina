jest.mock('../../src/models', () => ({
    User: {
        findByPk: jest.fn()
    },
    Resume: {
        destroy: jest.fn()
    },
    InterviewReminder: {
        destroy: jest.fn()
    },
    sequelize: {
        transaction: jest.fn()
    }
}));

jest.mock('../../src/config/logger', () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
}));

const { User, Resume, InterviewReminder, sequelize } = require('../../src/models');
const adminController = require('../../src/controllers/adminController');

describe('Admin Controller', () => {
    let req, res, transaction;

    beforeEach(() => {
        transaction = {
            commit: jest.fn().mockResolvedValue(),
            rollback: jest.fn().mockResolvedValue(),
            finished: null
        };
        req = {
            params: {
                userId: 'user-123'
            }
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };

        sequelize.transaction.mockResolvedValue(transaction);
        Resume.destroy.mockResolvedValue(1);
        InterviewReminder.destroy.mockResolvedValue(1);
        jest.clearAllMocks();
    });

    describe('deleteUser', () => {
        it('deletes dependent rows before deleting the user', async () => {
            const user = {
                destroy: jest.fn().mockResolvedValue()
            };
            User.findByPk.mockResolvedValue(user);

            await adminController.deleteUser(req, res);

            expect(User.findByPk).toHaveBeenCalledWith('user-123', { transaction });
            expect(Resume.destroy).toHaveBeenCalledWith({ where: { userId: 'user-123' }, transaction });
            expect(InterviewReminder.destroy).toHaveBeenCalledWith({ where: { userId: 'user-123' }, transaction });
            expect(user.destroy).toHaveBeenCalledWith({ transaction });
            expect(transaction.commit).toHaveBeenCalled();
            expect(transaction.rollback).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                message: 'User deleted successfully'
            });
        });

        it('rolls back when the user does not exist', async () => {
            User.findByPk.mockResolvedValue(null);

            await adminController.deleteUser(req, res);

            expect(transaction.rollback).toHaveBeenCalled();
            expect(Resume.destroy).not.toHaveBeenCalled();
            expect(InterviewReminder.destroy).not.toHaveBeenCalled();
            expect(transaction.commit).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: 'User not found'
            });
        });
    });
});
