
// // const express = require('express');
// // const router = express.Router();

// // const { verifyToken } = require('../../../middlewares/auth');
// // const { authorize } = require('../../../middlewares/authorize');

// // const studentAppController = require('../controllers/studentAppController');
// // const materialController = require('../../materials/controllers/materialController');
// // const feeController = require('../../fees/controllers/feeController');

// // // All Student APK routes require student authentication.
// // router.use(verifyToken, authorize('student'));

// // // ==========================================
// // // DASHBOARD
// // // ==========================================
// // router.get('/dashboard', studentAppController.getDashboard);

// // // ==========================================
// // // PROFILE AND COURSE
// // // ==========================================
// // router.get('/profile', studentAppController.getProfile);
// // router.get('/course', studentAppController.getCourse);

// // // ==========================================
// // // ACADEMIC SCHEDULE
// // // ==========================================
// // router.get('/schedule', studentAppController.getSchedule);

// // // ==========================================
// // // STUDY MATERIALS
// // // ==========================================
// // router.get('/materials', studentAppController.getMaterials);

// // // Get material details by ID
// // router.get(
// //   '/materials/:id',
// //   studentAppController.getMaterialById
// // );

// // // Download PDF material
// // router.get(
// //   '/materials/:id/view',
// //   materialController.viewDocument
// // );

// // router.get(
// //   '/materials/:id/download',
// //   materialController.downloadDocument
// // );

// // // Stream video material
// // router.get(
// //   '/materials/:id/stream',
// //   materialController.streamVideo
// // );

// // // ==========================================
// // // STUDENT APK - CLASS TESTS
// // // ==========================================
// // // ==========================================
// // // STUDENT APK - CLASS TESTS
// // // ==========================================

// // // List class tests
// // router.get(
// //   '/class-tests',
// //   studentAppController.getStudentClassTests
// // );

// // // Get class test marks
// // // IMPORTANT: Keep this before /class-tests/:id
// // router.get(
// //   '/class-tests/marks',
// //   studentAppController.getClassTestMarks
// // );

// // // Get individual class test details
// // router.get(
// //   '/class-tests/:id',
// //   studentAppController.getStudentClassTestById
// // );

// // // ==========================================
// // // STUDENT APK - EXAM RESULTS
// // // ==========================================

// // router.get(
// //   '/results',
// //   studentAppController.getStudentExamResults
// // );
// // // ==========================================
// // // FEES
// // // ==========================================
// // router.get('/fees', feeController.getMyFees);

// // // ==========================================
// // // PAYMENTS
// // // ==========================================
// // router.get('/payments', feeController.getMyPayments);

// // router.get(
// //   '/payments/:paymentId/receipt',
// //   feeController.getReceipt
// // );



// // // ==========================================
// // // STUDENT APK - LIBRARY
// // // ==========================================

// // // Library categories
// // router.get(
// //   '/library/categories',
// //   studentAppController.getLibraryCategories
// // );

// // // Browse/search available books
// // router.get(
// //   '/library/books',
// //   studentAppController.getLibraryBooks
// // );

// // // Individual book details
// // router.get(
// //   '/library/books/:id',
// //   studentAppController.getLibraryBook
// // );

// // // Student's own issued book history
// // router.get(
// //   '/library/issues',
// //   studentAppController.getStudentLibraryIssues
// // );

// // // ==========================================
// // // STUDENT APK - NOTICES
// // // ==========================================

// // // All student notices
// // router.get(
// //   '/notices',
// //   studentAppController.getStudentNotices
// // );

// // // Batch-specific notices
// // router.get(
// //   '/notices/batch',
// //   studentAppController.getStudentBatchNotices
// // );

// // router.get(
// //   '/documents',
// //   authorize('student'),
// //   studentAppController.getStudentDocuments
// // );

// // module.exports = router;



// const express = require('express');
// const router = express.Router();

// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize } = require('../../../middlewares/authorize');

// const studentAppController = require('../controllers/studentAppController');
// const materialController = require('../../materials/controllers/materialController');
// const feeController = require('../../fees/controllers/feeController');
// const distributionController = require('../../materials/controllers/distributionController');

// // All Student APK routes require student authentication.
// router.use(verifyToken, authorize('student'));

// // ==========================================
// // DASHBOARD
// // ==========================================
// router.get('/dashboard', studentAppController.getDashboard);

// // ==========================================
// // PROFILE AND COURSE
// // ==========================================
// router.get('/profile', studentAppController.getProfile);
// router.get('/course', studentAppController.getCourse);

// // ==========================================
// // ACADEMIC SCHEDULE
// // ==========================================
// router.get('/schedule', studentAppController.getSchedule);

// // ==========================================
// // STUDY MATERIALS
// // ==========================================
// router.get('/materials', studentAppController.getMaterials);

// // Get material details by ID
// router.get(
//   '/materials/:id',
//   studentAppController.getMaterialById
// );

// // Download PDF material
// router.get(
//   '/materials/:id/view',
//   materialController.viewDocument
// );

// router.get(
//   '/materials/:id/download',
//   materialController.downloadDocument
// );

// // Stream video material
// router.get(
//   '/materials/:id/stream',
//   materialController.streamVideo
// );

// // ==========================================
// // STUDENT APK - CLASS TESTS
// // ==========================================
// // ==========================================
// // STUDENT APK - CLASS TESTS
// // ==========================================

// // List class tests
// router.get(
//   '/class-tests',
//   studentAppController.getStudentClassTests
// );

// // Get class test marks
// // IMPORTANT: Keep this before /class-tests/:id
// router.get(
//   '/class-tests/marks',
//   studentAppController.getClassTestMarks
// );

// // Get individual class test details
// router.get(
//   '/class-tests/:id',
//   studentAppController.getStudentClassTestById
// );

// // ==========================================
// // STUDENT APK - EXAM RESULTS
// // ==========================================

// router.get(
//   '/results',
//   studentAppController.getStudentExamResults
// );
// // ==========================================
// // FEES
// // ==========================================
// // Physical study material given to the student (hand / post / courier)
// router.get('/material-distributions', distributionController.myDistributions);

// router.get('/fees', feeController.getMyFees);

// // ==========================================
// // PAYMENTS
// // ==========================================
// router.get('/payments', feeController.getMyPayments);

// router.get(
//   '/payments/:paymentId/receipt',
//   feeController.getReceipt
// );

// // ==========================================
// // STUDENT APK - LIBRARY
// // ==========================================

// // Library categories
// router.get(
//   '/library/categories',
//   studentAppController.getLibraryCategories
// );

// // Browse/search available books
// router.get(
//   '/library/books',
//   studentAppController.getLibraryBooks
// );

// // Individual book details
// router.get(
//   '/library/books/:id',
//   studentAppController.getLibraryBook
// );

// // Student's own issued book history
// router.get(
//   '/library/issues',
//   studentAppController.getStudentLibraryIssues
// );

// // ==========================================
// // STUDENT APK - NOTICES
// // ==========================================

// // All student notices
// router.get(
//   '/notices',
//   studentAppController.getStudentNotices
// );

// // Batch-specific notices
// router.get(
//   '/notices/batch',
//   studentAppController.getStudentBatchNotices
// );
// // Download published PDF notice
// router.get(
//   '/notices/:id/download',
//   studentAppController.downloadStudentNotice
// );
// router.get(
//   '/documents',
//   authorize('student'),
//   studentAppController.getStudentDocuments
// );

// // Get payment receipt information as JSON

// module.exports = router;


// const express = require('express');
// const router = express.Router();

// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize } = require('../../../middlewares/authorize');

// const studentAppController = require('../controllers/studentAppController');
// const materialController = require('../../materials/controllers/materialController');
// const feeController = require('../../fees/controllers/feeController');

// // All Student APK routes require student authentication.
// router.use(verifyToken, authorize('student'));

// // ==========================================
// // DASHBOARD
// // ==========================================
// router.get('/dashboard', studentAppController.getDashboard);

// // ==========================================
// // PROFILE AND COURSE
// // ==========================================
// router.get('/profile', studentAppController.getProfile);
// router.get('/course', studentAppController.getCourse);

// // ==========================================
// // ACADEMIC SCHEDULE
// // ==========================================
// router.get('/schedule', studentAppController.getSchedule);

// // ==========================================
// // STUDY MATERIALS
// // ==========================================
// router.get('/materials', studentAppController.getMaterials);

// // Get material details by ID
// router.get(
//   '/materials/:id',
//   studentAppController.getMaterialById
// );

// // Download PDF material
// router.get(
//   '/materials/:id/view',
//   materialController.viewDocument
// );

// router.get(
//   '/materials/:id/download',
//   materialController.downloadDocument
// );

// // Stream video material
// router.get(
//   '/materials/:id/stream',
//   materialController.streamVideo
// );

// // ==========================================
// // STUDENT APK - CLASS TESTS
// // ==========================================
// // ==========================================
// // STUDENT APK - CLASS TESTS
// // ==========================================

// // List class tests
// router.get(
//   '/class-tests',
//   studentAppController.getStudentClassTests
// );

// // Get class test marks
// // IMPORTANT: Keep this before /class-tests/:id
// router.get(
//   '/class-tests/marks',
//   studentAppController.getClassTestMarks
// );

// // Get individual class test details
// router.get(
//   '/class-tests/:id',
//   studentAppController.getStudentClassTestById
// );

// // ==========================================
// // STUDENT APK - EXAM RESULTS
// // ==========================================

// router.get(
//   '/results',
//   studentAppController.getStudentExamResults
// );
// // ==========================================
// // FEES
// // ==========================================
// router.get('/fees', feeController.getMyFees);

// // ==========================================
// // PAYMENTS
// // ==========================================
// router.get('/payments', feeController.getMyPayments);

// router.get(
//   '/payments/:paymentId/receipt',
//   feeController.getReceipt
// );



// // ==========================================
// // STUDENT APK - LIBRARY
// // ==========================================

// // Library categories
// router.get(
//   '/library/categories',
//   studentAppController.getLibraryCategories
// );

// // Browse/search available books
// router.get(
//   '/library/books',
//   studentAppController.getLibraryBooks
// );

// // Individual book details
// router.get(
//   '/library/books/:id',
//   studentAppController.getLibraryBook
// );

// // Student's own issued book history
// router.get(
//   '/library/issues',
//   studentAppController.getStudentLibraryIssues
// );

// // ==========================================
// // STUDENT APK - NOTICES
// // ==========================================

// // All student notices
// router.get(
//   '/notices',
//   studentAppController.getStudentNotices
// );

// // Batch-specific notices
// router.get(
//   '/notices/batch',
//   studentAppController.getStudentBatchNotices
// );

// router.get(
//   '/documents',
//   authorize('student'),
//   studentAppController.getStudentDocuments
// );

// module.exports = router;



const express = require('express');
const router = express.Router();

const { verifyToken } = require('../../../middlewares/auth');
const { authorize } = require('../../../middlewares/authorize');

const studentAppController = require('../controllers/studentAppController');
const materialController = require('../../materials/controllers/materialController');
const feeController = require('../../fees/controllers/feeController');
const distributionController = require('../../materials/controllers/distributionController');

// All Student APK routes require student authentication.
router.use(verifyToken, authorize('student'));

// ==========================================
// DASHBOARD
// ==========================================
router.get('/dashboard', studentAppController.getDashboard);

// ==========================================
// PROFILE AND COURSE
// ==========================================
router.get('/profile', studentAppController.getProfile);
router.get('/course', studentAppController.getCourse);

// ==========================================
// ACADEMIC SCHEDULE
// ==========================================
router.get('/schedule', studentAppController.getSchedule);

// ==========================================
// STUDY MATERIALS
// ==========================================
router.get('/materials', studentAppController.getMaterials);

// Get material details by ID
router.get(
  '/materials/:id',
  studentAppController.getMaterialById
);

// Download PDF material
router.get(
  '/materials/:id/view',
  materialController.viewDocument
);

router.get(
  '/materials/:id/download',
  materialController.downloadDocument
);

// Stream video material
router.get(
  '/materials/:id/stream',
  materialController.streamVideo
);

// ==========================================
// STUDENT APK - CLASS TESTS
// ==========================================
// ==========================================
// STUDENT APK - CLASS TESTS
// ==========================================

// List class tests
router.get(
  '/class-tests',
  studentAppController.getStudentClassTests
);

// Get class test marks
// IMPORTANT: Keep this before /class-tests/:id
router.get(
  '/class-tests/marks',
  studentAppController.getClassTestMarks
);

// Get individual class test details
router.get(
  '/class-tests/:id',
  studentAppController.getStudentClassTestById
);

// ==========================================
// STUDENT APK - EXAM RESULTS
// ==========================================

router.get(
  '/results',
  studentAppController.getStudentExamResults
);
// ==========================================
// FEES
// ==========================================
// Physical study material given to the student (hand / post / courier)
router.get('/material-distributions', distributionController.myDistributions);

router.get('/fees', feeController.getMyFees);

// ==========================================
// PAYMENTS
// ==========================================
router.get('/payments', feeController.getMyPayments);

router.get(
  '/payments/:paymentId/receipt',
  feeController.getReceipt
);

// ==========================================
// STUDENT APK - LIBRARY
// ==========================================

// Library categories
router.get(
  '/library/categories',
  studentAppController.getLibraryCategories
);

// Browse/search available books
router.get(
  '/library/books',
  studentAppController.getLibraryBooks
);

// Individual book details
router.get(
  '/library/books/:id',
  studentAppController.getLibraryBook
);

// Student's own issued book history
router.get(
  '/library/issues',
  studentAppController.getStudentLibraryIssues
);

// ==========================================
// STUDENT APK - NOTICES
// ==========================================

// All student notices
router.get(
  '/notices',
  studentAppController.getStudentNotices
);

// Batch-specific notices
router.get(
  '/notices/batch',
  studentAppController.getStudentBatchNotices
);
// Course-specific notices
router.get(
  '/notices/course',
  studentAppController.getStudentCourseNotices
);

// Download published PDF notice
router.get(
  '/notices/:id/download',
  studentAppController.downloadStudentNotice
);
router.get(
  '/documents',
  authorize('student'),
  studentAppController.getStudentDocuments
);

// Download own document
router.get(
  '/documents/:id/download',
  authorize('student'),
  studentAppController.downloadStudentDocument
);

// Get payment receipt information as JSON

module.exports = router;