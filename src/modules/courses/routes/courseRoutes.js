

// const express = require('express');
// const router = express.Router();
// const courseController = require('../controllers/courseController');
// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize } = require('../../../middlewares/authorize');

// // ===== SPECIFIC ROUTES FIRST (Must be before /:courseId) =====
// router.put('/fee-components/:feeId', verifyToken, authorize('super_admin'), courseController.updateFeeComponent);
// router.patch('/fee-components/:feeId/status', verifyToken, authorize('super_admin'), courseController.toggleFeeStatus);

// // ===== COURSE ROUTES =====
// router.post('/', verifyToken, authorize('super_admin'), courseController.createCourse);
// router.get('/', verifyToken, courseController.getCourses);
// router.put('/:courseId', verifyToken, authorize('super_admin'), courseController.updateCourse);
// router.patch('/:courseId/status', verifyToken, authorize('super_admin'), courseController.toggleCourseStatus);

// // ===== NESTED FEE COMPONENT ROUTES =====
// router.post('/:courseId/fee-components', verifyToken, authorize('super_admin'), courseController.addFeeComponent);
// router.get('/:courseId/fee-components', verifyToken, courseController.getCourseFees);

// router.get('/:courseId/installment-plans', verifyToken, courseController.getCoursePlans);
// router.put('/:courseId/installment-plans', verifyToken, authorize('super_admin'), courseController.saveCoursePlans);

// // ===== NESTED BATCH ROUTES =====
// router.post('/:courseId/batches', verifyToken, authorize('super_admin'), courseController.createBatch);
// router.get('/:courseId/batches', verifyToken, courseController.getBatches);
// router.put('/:courseId/batches/:batchId', verifyToken, authorize('super_admin'), courseController.updateBatch);
// router.patch('/:courseId/batches/:batchId/status', verifyToken, authorize('super_admin'), courseController.toggleBatchStatus);

// module.exports = router;
const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const { verifyToken } = require('../../../middlewares/auth');
const requirePermission = require('../../../middlewares/requirePermission');

// ===== SPECIFIC ROUTES FIRST =====
router.put('/fee-components/:feeId', verifyToken, requirePermission('course_master.courses.update'), courseController.updateFeeComponent);
router.patch('/fee-components/:feeId/status', verifyToken, requirePermission('course_master.courses.update'), courseController.toggleFeeStatus);

// ===== COURSE ROUTES =====
router.post('/', verifyToken, requirePermission('course_master.courses.create'), courseController.createCourse);
router.get('/', verifyToken, requirePermission.orRoles(['faculty'], 'course_master.courses.view'), courseController.getCourses);
router.put('/:courseId', verifyToken, requirePermission('course_master.courses.update'), courseController.updateCourse);
router.patch('/:courseId/status', verifyToken, requirePermission('course_master.courses.update'), courseController.toggleCourseStatus);
router.delete('/:courseId', verifyToken, requirePermission('course_master.courses.update'), courseController.deleteCourse);
// ===== NESTED FEE COMPONENT ROUTES =====
router.post('/:courseId/fee-components', verifyToken, requirePermission('course_master.courses.create'), courseController.addFeeComponent);
router.get('/:courseId/fee-components', verifyToken, requirePermission('course_master.courses.view'), courseController.getCourseFees);
router.get('/:courseId/installment-plans', verifyToken, requirePermission('course_master.courses.view'), courseController.getCoursePlans);
router.put('/:courseId/installment-plans', verifyToken, requirePermission('course_master.courses.update'), courseController.saveCoursePlans);

// ===== NESTED BATCH ROUTES =====
router.post('/:courseId/batches', verifyToken, requirePermission('course_master.class_schedules.create'), courseController.createBatch);
router.get('/:courseId/batches', verifyToken, requirePermission('course_master.class_schedules.view'), courseController.getBatches);
router.put('/:courseId/batches/:batchId', verifyToken, requirePermission('course_master.class_schedules.update'), courseController.updateBatch);
router.patch('/:courseId/batches/:batchId/status', verifyToken, requirePermission('course_master.class_schedules.update'), courseController.toggleBatchStatus);

module.exports = router;