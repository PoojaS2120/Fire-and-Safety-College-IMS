// const express = require('express');
// const router = express.Router();
// const installmentController = require('../controllers/installmentController');
// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize } = require('../../../middlewares/authorize');

// router.use(verifyToken);

// // Generate installment ledger (only for components with installment_config > 1)
// router.post(
//   '/generate',
//   authorize('super_admin', 'office_staff'),
//   installmentController.generate
// );

// // Get installment + concession-aware summary
// router.get(
//   '/:studentId/summary',
//   authorize('super_admin', 'office_staff', 'student'),
//   installmentController.getSummary
// );

// // Apply concession to a student
// router.post(
//   '/:studentId/apply-concession',
//   authorize('super_admin', 'office_staff'),
//   installmentController.applyConcession
// );

// // Remove concession from a student
// router.delete(
//   '/:studentId/concession',
//   authorize('super_admin', 'office_staff'),
//   installmentController.removeConcession
// );

// module.exports = router;


// const express = require('express');
// const router = express.Router();
// const installmentController = require('../controllers/installmentController');
// const eligibilityService = require('../services/eligibilityService');
// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize } = require('../../../middlewares/authorize');

// router.use(verifyToken);

// // Set the payment plan: one-time or installments
// router.post(
//   '/generate',
//   authorize('super_admin', 'office_staff'),
//   installmentController.generate
// );

// // Group concession (must stay ABOVE /:studentId routes)
// router.post(
//   '/apply-group-concession',
//   authorize('super_admin', 'office_staff'),
//   installmentController.applyGroupConcession
// );

// // Fee summary
// router.get(
//   '/:studentId/summary',
//   authorize('super_admin', 'office_staff', 'student'),
//   installmentController.getSummary
// );

// // ✅ Eligibility check (exam gate etc.)
// router.get(
//   '/:studentId/eligibility',
//   authorize('super_admin', 'office_staff', 'student', 'faculty'),
//   async (req, res, next) => {
//     try {
//       const data = await eligibilityService.checkEligibility(req.params.studentId);
//       res.json({ success: true, data });
//     } catch (e) { next(e); }
//   }
// );

// // Apply concession to one student
// router.post(
//   '/:studentId/apply-concession',
//   authorize('super_admin', 'office_staff'),
//   installmentController.applyConcession
// );

// // Remove concession
// router.delete(
//   '/:studentId/concession',
//   authorize('super_admin', 'office_staff'),
//   installmentController.removeConcession
// );
// router.delete(
//   '/:studentId/apply-concession',
//   authorize('super_admin', 'office_staff'),
//   installmentController.removeConcession
// );

// module.exports = router;

const express = require('express');
const router = express.Router();
const installmentController = require('../controllers/installmentController');
const eligibilityService = require('../services/eligibilityService');
const { verifyToken } = require('../../../middlewares/auth');
const { authorize, authorizeOrPermission } = require('../../../middlewares/authorize');

router.use(verifyToken);

// Set the payment plan: one-time or installments
router.post(
  '/generate',
  authorizeOrPermission('fees.fees.create', 'super_admin', 'office_staff'),
  installmentController.generate
);

// Group concession (must stay ABOVE /:studentId routes)
router.post(
  '/apply-group-concession',
  authorizeOrPermission('fees.fees.create', 'super_admin', 'office_staff'),
  installmentController.applyGroupConcession
);

// Fee summary
router.get(
  '/:studentId/summary',
  authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff', 'student'),
  installmentController.getSummary
);

// ✅ Eligibility check (exam gate etc.)
router.get(
  '/:studentId/eligibility',
  authorize('super_admin', 'office_staff', 'student', 'faculty'),
  async (req, res, next) => {
    try {
      const data = await eligibilityService.checkEligibility(req.params.studentId);
      res.json({ success: true, data });
    } catch (e) { next(e); }
  }
);

// Apply concession to one student
router.post(
  '/:studentId/apply-concession',
  authorizeOrPermission('fees.fees.create', 'super_admin', 'office_staff'),
  installmentController.applyConcession
);

// Remove concession
router.delete(
  '/:studentId/concession',
  authorizeOrPermission('fees.fees.create', 'super_admin', 'office_staff'),
  installmentController.removeConcession
);
router.delete(
  '/:studentId/apply-concession',
  authorizeOrPermission('fees.fees.create', 'super_admin', 'office_staff'),
  installmentController.removeConcession
);

module.exports = router;