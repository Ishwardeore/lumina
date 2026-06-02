const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const jobController = require('../controllers/jobController');

// Get all user applications
router.get('/', auth, jobController.getUserApplications);

// Get specific application details
router.get('/:id', auth, jobController.getApplicationDetails);

// Update application status
router.patch('/:id', auth, jobController.updateApplicationStatus);

// Delete/Withdraw application
router.delete('/:id', auth, jobController.deleteApplication);

module.exports = router;
