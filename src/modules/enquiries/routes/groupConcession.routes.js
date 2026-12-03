const express = require('express');
const router = express.Router();

const ctrl = require('../controllers/groupConcession.controller');
const enquiryController = require('../controllers/enquiryController');

// Get group concession details for an applicant
router.get('/', enquiryController.getGroupForApplicant);

// Existing group concession routes
router.get('/enquiries', ctrl.listEnquiries);
router.get('/students', ctrl.searchStudents);
router.post('/preview', ctrl.preview);

module.exports = router;