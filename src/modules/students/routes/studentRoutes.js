// const express = require('express');
// const router = express.Router();

// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize } = require('../../../middlewares/authorize');

// const studentController = require('../controllers/studentController');
// const { uploadAdmissionImages } = require('../../uploads/middleware/uploadMiddleware');
// const bonafideController = require('../controllers/bonafideController');

// router.use(verifyToken);

// // Student list
// router.get(
//   '/',
//   authorize('super_admin', 'office_staff', 'faculty'),
//   studentController.getStudents
// );

// // Direct admission
// router.post(
//   '/direct-admission',
//   authorize('super_admin', 'office_staff'),
//   uploadAdmissionImages.fields([
//     { name: 'student_photo', maxCount: 1 },
//     { name: 'student_signature', maxCount: 1 },
//     { name: 'parent_signature', maxCount: 1 },
//   ]),
//   studentController.createDirectAdmission
// );

// // Create student
// router.post(
//   '/',
//   authorize('super_admin', 'office_staff'),
//   studentController.createStudent
// );

// // Student summary
// router.get(
//   '/:id/summary',
//   authorize('super_admin', 'office_staff'),
//   studentController.getStudentSummary
// );

// // Stage history
// router.get(
//   '/:id/stage-history',
//   authorize('super_admin', 'office_staff'),
//   studentController.getStudentStageHistory
// );

// // Bonafide
// router.get(
//   '/:id/bonafide',
//   authorize('super_admin', 'office_staff'),
//   bonafideController.getBonafide
// );

// // Get student
// router.get(
//   '/:id',
//   authorize('super_admin', 'office_staff'),
//   studentController.getStudentById
// );

// // Assign course and batch
// router.put(
//   '/:id/assign',
//   authorize('super_admin', 'office_staff'),
//   studentController.assignCourseAndBatch
// );

// // Update student stage
// router.put(
//   '/:id/stage',
//   authorize('super_admin', 'office_staff'),
//   studentController.updateStudentStage
// );

// // UPDATE ADMISSION FORM
// router.put(
//   '/:id/admission-form',
//   authorize('super_admin', 'office_staff'),
//   uploadAdmissionImages.fields([
//     { name: 'student_photo', maxCount: 1 },
//     { name: 'student_signature', maxCount: 1 },
//     { name: 'parent_signature', maxCount: 1 },
//   ]),
//   studentController.updateAdmissionForm
// );

// // Normal student update
// router.put(
//   '/:id',
//   authorize('super_admin', 'office_staff'),
//   studentController.updateStudent
// );

// // Update student status
// router.patch(
//   '/:id/status',
//   authorize('super_admin', 'office_staff'),
//   studentController.updateStudentStatus
// );

// module.exports = router;



const express = require('express');
const router = express.Router();

const { verifyToken } = require('../../../middlewares/auth');

const requirePermission = require('../../../middlewares/requirePermission');

const studentController = require('../controllers/studentController');
const { uploadAdmissionImages } = require('../../uploads/middleware/uploadMiddleware');
const bonafideController = require('../controllers/bonafideController');

router.use(verifyToken);

// Student list
router.get(
  '/',
  requirePermission('students.students.list', 'students.students.view'),
  studentController.getStudents
);

// Direct admission
router.post(
  '/direct-admission',
  requirePermission('students.students.create'),
  uploadAdmissionImages.fields([
    { name: 'student_photo', maxCount: 1 },
    { name: 'student_signature', maxCount: 1 },
    { name: 'parent_signature', maxCount: 1 },
  ]),
  studentController.createDirectAdmission
);

// Create student
router.post(
  '/',
  requirePermission('students.students.create'),
  studentController.createStudent
);

// Student summary
router.get(
  '/:id/summary',
  requirePermission('students.students.view'),
  studentController.getStudentSummary
);

// Stage history
router.get(
  '/:id/stage-history',
  requirePermission('students.students.view'),
  studentController.getStudentStageHistory
);

// Bonafide
router.get(
  '/:id/bonafide',
  requirePermission('students.students.view'),
  bonafideController.getBonafide
);

// Get student
router.get(
  '/:id',
  requirePermission('students.students.view'),
  studentController.getStudentById
);

// Assign course and batch
router.put(
  '/:id/assign',
  requirePermission('students.students.update'),
  studentController.assignCourseAndBatch
);

// Update student stage
router.put(
  '/:id/stage',
  requirePermission('students.students.update'),
  studentController.updateStudentStage
);

// UPDATE ADMISSION FORM
router.put(
  '/:id/admission-form',
  requirePermission('students.students.update'),
  uploadAdmissionImages.fields([
    { name: 'student_photo', maxCount: 1 },
    { name: 'student_signature', maxCount: 1 },
    { name: 'parent_signature', maxCount: 1 },
  ]),
  studentController.updateAdmissionForm
);

// Normal student update
router.put(
  '/:id',
  requirePermission('students.students.update'),
  studentController.updateStudent
);

// Update student status
router.patch(
  '/:id/status',
  requirePermission('students.students.update'),
  studentController.updateStudentStatus
);

module.exports = router;