const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const pdfUpload = require('../middleware/pdfUpload');
const jobController = require('../controllers/jobController');

router.get('/', jobController.getJobs);
router.get('/:id/applied', auth, jobController.checkAlreadyApplied);
router.post('/:id/apply', auth, pdfUpload.single('resume'), jobController.applyToJob);
router.get('/:id', jobController.getJobById);

module.exports = router;
