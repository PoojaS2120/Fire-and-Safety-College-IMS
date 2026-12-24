// const express = require('express');
// const router = express.Router();

// const feeController = require('../controllers/feeController');
// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize, authorizeOrPermission } = require('../../../middlewares/authorize');

// // ================= ADMIN & STAFF ROUTES =================

// router.post(
//   '/generate',
//   verifyToken,
//   authorizeOrPermission('fees.fees.create', 'super_admin', 'office_staff'),
//   feeController.generateLedger
// );

// router.get(
//   '/pending',
//   verifyToken,
//   authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff'),
//   feeController.getPendingFees
// );

// router.post(
//   '/reminders/send',
//   verifyToken,
//   authorizeOrPermission('fees.fees.update', 'super_admin', 'office_staff'),
//   feeController.sendFeeReminders
// );

// router.get(
//   '/reminders',
//   verifyToken,
//   authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff'),
//   feeController.getFeeReminders
// );

// router.get(
//   '/:studentId/summary',
//   verifyToken,
//   authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff', 'student'),
//   feeController.getSummary
// );

// router.get(
//   '/:studentId/eligibility',
//   verifyToken,
//   authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff', 'student'),
//   feeController.checkEligibility
// );

// // Edit a specific fee ledger entry (Super Admin only)
// router.put(
//   '/ledger/:feeId',
//   verifyToken,
//   authorize('super_admin'),
//   feeController.updateFee
// );

// // Edit a student's TOTAL fee (Super Admin only)
// router.put(
//   '/student/:studentId/total-fee',
//   verifyToken,
//   authorize('super_admin'),
//   feeController.updateStudentTotalFee
// );
// // ================= PAYMENT ROUTES =================

// router.post(
//   '/payments',
//   verifyToken,
//   authorizeOrPermission('fees.fees.create', 'super_admin', 'office_staff'),
//   feeController.recordPayment
// );

// // Payment history of one student (includes cancelled payments)
// router.get(
//   '/payments/student/:studentId',
//   verifyToken,
//   authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff'),
//   feeController.getStudentPayments
// );

// // Receipt JSON
// router.get(
//   '/payments/:paymentId/receipt',
//   verifyToken,
//   authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff', 'student'),
//   feeController.getReceipt
// );

// // Receipt PDF - View / Print / Download
// router.get(
//   '/payments/:paymentId/receipt/pdf',
//   verifyToken,
//   authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff', 'student'),
//   feeController.downloadReceipt
// );

// // Cancel Payment
// router.put(
//   '/payments/:paymentId/cancel',
//   verifyToken,
//   authorizeOrPermission('fees.fees.cancel', 'super_admin'),
//   feeController.cancelPayment
// );

// // ================= STUDENT APP ROUTES =================

// router.get(
//   '/my/fees',
//   verifyToken,
//   authorize('student'),
//   feeController.getMyFees
// );

// router.get(
//   '/my/payments',
//   verifyToken,
//   authorize('student'),
//   feeController.getMyPayments
// );

// module.exports = router;


const express = require('express');
const router = express.Router();

const feeController = require('../controllers/feeController');
const { verifyToken } = require('../../../middlewares/auth');
const { authorize, authorizeOrPermission } = require('../../../middlewares/authorize');

// ================= ADMIN & STAFF ROUTES =================

router.post(
  '/generate',
  verifyToken,
  authorizeOrPermission('fees.fees.create', 'super_admin', 'office_staff'),
  feeController.generateLedger
);

router.get(
  '/pending',
  verifyToken,
  authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff'),
  feeController.getPendingFees
);

router.post(
  '/reminders/send',
  verifyToken,
  authorizeOrPermission('fees.fees.update', 'super_admin', 'office_staff'),
  feeController.sendFeeReminders
);

// Call remarks on the Fees Reminder page
router.get(
  '/reminders/remarks',
  verifyToken,
  authorizeOrPermission('fees.fees_reminder.view', 'super_admin', 'office_staff'),
  feeController.getFeeRemarks
);

router.put(
  '/reminders/:studentId/remark',
  verifyToken,
  authorizeOrPermission('fees.fees_reminder.view', 'super_admin', 'office_staff'),
  feeController.updateFeeRemark
);

router.get(
  '/reminders',
  verifyToken,
  authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff'),
  feeController.getFeeReminders
);

router.get(
  '/:studentId/summary',
  verifyToken,
  authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff', 'student'),
  feeController.getSummary
);

router.get(
  '/:studentId/eligibility',
  verifyToken,
  authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff', 'student'),
  feeController.checkEligibility
);

// Edit a specific fee ledger entry (Super Admin only)
router.put(
  '/ledger/:feeId',
  verifyToken,
  authorize('super_admin'),
  feeController.updateFee
);

// Edit a student's TOTAL fee (Super Admin only)
router.put(
  '/student/:studentId/total-fee',
  verifyToken,
  authorize('super_admin'),
  feeController.updateStudentTotalFee
);
// ================= PAYMENT ROUTES =================

router.post(
  '/payments',
  verifyToken,
  authorizeOrPermission('fees.fees.create', 'super_admin', 'office_staff'),
  feeController.recordPayment
);

// Payment history of one student (includes cancelled payments)
router.get(
  '/payments/student/:studentId',
  verifyToken,
  authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff'),
  feeController.getStudentPayments
);

// Receipt JSON
router.get(
  '/payments/:paymentId/receipt',
  verifyToken,
  authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff', 'student'),
  feeController.getReceipt
);

// Receipt PDF - View / Print / Download
router.get(
  '/payments/:paymentId/receipt/pdf',
  verifyToken,
  authorizeOrPermission('fees.fees.view', 'super_admin', 'office_staff', 'student'),
  feeController.downloadReceipt
);

// Cancel Payment
router.put(
  '/payments/:paymentId/cancel',
  verifyToken,
  authorizeOrPermission('fees.fees.cancel', 'super_admin'),
  feeController.cancelPayment
);

// ================= STUDENT APP ROUTES =================

router.get(
  '/my/fees',
  verifyToken,
  authorize('student'),
  feeController.getMyFees
);

router.get(
  '/my/payments',
  verifyToken,
  authorize('student'),
  feeController.getMyPayments
);


module.exports = router;