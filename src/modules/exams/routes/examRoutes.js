

// const express = require('express');
// const router = express.Router();

// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize } = require('../../../middlewares/authorize');
// const validate = require('../../../middlewares/validate');

// const examController = require('../controllers/examController');
// const resultController = require('../../results/controllers/resultController');

// const {
//   createExamSchema,
//   updateExamSchema,
//   listExamSchema,
//   bulkMarksSchema,
//   updateMarkSchema,
// } = require('../validations/examValidation');

// router.use(verifyToken);

// // ========== EXAM CRUD ==========
// router.post(
//   '/',
//   authorize('super_admin', 'faculty'),
//   validate(createExamSchema),
//   examController.createExam
// );

// router.get(
//   '/',
//   authorize('super_admin', 'office_staff', 'faculty'),
//   validate(listExamSchema, 'query'),
//   examController.listExams
// );

// router.get(
//   '/:id',
//   authorize('super_admin', 'office_staff', 'faculty'),
//   examController.getExamById
// );

// router.put(
//   '/:id',
//   authorize('super_admin', 'faculty'),
//   validate(updateExamSchema),
//   examController.updateExam
// );

// router.delete(
//   '/:id',
//   authorize('super_admin', 'faculty'),
//   examController.deleteExam
// );

// // ========== MARKS MANAGEMENT ==========
// router.post(
//   '/:id/marks/bulk',
//   authorize('super_admin', 'faculty'),
//   validate(bulkMarksSchema),
//   examController.enterBulkMarks
// );

// router.put(
//   '/:id/marks/:studentId',
//   authorize('super_admin', 'faculty'),
//   validate(updateMarkSchema),
//   examController.updateStudentMark
// );

// router.delete(
//   '/:id/marks/:studentId',
//   authorize('super_admin', 'faculty'),
//   examController.deleteStudentMark
// );

// router.get(
//   '/:id/marks/:studentId/history',
//   authorize('super_admin', 'faculty'),
//   examController.getMarkHistory
// );

// // ========== RESULT MANAGEMENT ==========
// router.get(
//   '/:id/results',
//   authorize('super_admin', 'faculty'),
//   resultController.reviewResults
// );

// router.put(
//   '/:id/publish',
//   authorize('super_admin'),
//   resultController.publishResults
// );

// router.put(
//   '/:id/unpublish',
//   authorize('super_admin'),
//   resultController.unpublishResults
// );



// module.exports = router;

const express = require('express');
const router = express.Router();

const { verifyToken } = require('../../../middlewares/auth');
const requirePermission = require('../../../middlewares/requirePermission');
const validate = require('../../../middlewares/validate');

const examController = require('../controllers/examController');
const resultController = require('../../results/controllers/resultController');

const {
  createExamSchema,
  updateExamSchema,
  listExamSchema,
  bulkMarksSchema,
  updateMarkSchema,
} = require('../validations/examValidation');

router.use(verifyToken);

// ========== EXAM CRUD ==========
router.post(
  '/',
  requirePermission('exams.exams.create'),
  validate(createExamSchema),
  examController.createExam
);

router.get(
  '/',
  requirePermission('exams.exams.view'),
  validate(listExamSchema, 'query'),
  examController.listExams
);

router.get(
  '/:id',
  requirePermission('exams.exams.view'),
  examController.getExamById
);

router.put(
  '/:id',
  requirePermission('exams.exams.update'),
  validate(updateExamSchema),
  examController.updateExam
);

router.delete(
  '/:id',
  requirePermission('exams.exams.delete'),
  examController.deleteExam
);

// ========== MARKS MANAGEMENT ==========
router.post(
  '/:id/marks/bulk',
  requirePermission('exams.exams.enter_marks'),
  validate(bulkMarksSchema),
  examController.enterBulkMarks
);

router.put(
  '/:id/marks/:studentId',
  requirePermission('exams.exams.enter_marks'),
  validate(updateMarkSchema),
  examController.updateStudentMark
);

router.delete(
  '/:id/marks/:studentId',
  requirePermission('exams.exams.enter_marks'),
  examController.deleteStudentMark
);

router.get(
  '/:id/marks/:studentId/history',
  requirePermission('exams.exams.history'),
  examController.getMarkHistory
);

// ========== RESULT MANAGEMENT ==========
router.get(
  '/:id/results',
  requirePermission('exams.results.view'),
  resultController.reviewResults
);

router.put(
  '/:id/publish',
  requirePermission('exams.results.publish'),
  resultController.publishResults
);

router.put(
  '/:id/unpublish',
  requirePermission('exams.results.publish'),
  resultController.unpublishResults
);

module.exports = router;