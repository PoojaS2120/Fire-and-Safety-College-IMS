// // const express = require('express');
// // const router = express.Router();
// // const facultyController = require('../controllers/facultyController');
// // const { verifyToken } = require('../../../middlewares/auth');
// // const { authorize } = require('../../../middlewares/authorize');

// // // Super Admin can assign and remove assignments
// // router.post('/', verifyToken, authorize('super_admin'), facultyController.assignFaculty);
// // router.delete('/:id', verifyToken, authorize('super_admin'), facultyController.removeAssignment);

// // // Super Admin can see all. Faculty can see their own (handled in controller/service based on query)
// // router.get('/', verifyToken, authorize('super_admin', 'faculty'), facultyController.getAssignments);

// // module.exports = router;

// const express = require('express');
// const router = express.Router();
// const facultyController = require('../controllers/facultyController');
// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize } = require('../../../middlewares/authorize');

// // Only super_admin can create/delete assignments
// router.post(
//   '/',
//   verifyToken,
//   authorize('super_admin'),
//   facultyController.assignFaculty
// );

// router.delete(
//   '/:id',
//   verifyToken,
//   authorize('super_admin'),
//   facultyController.removeAssignment
// );

// // super_admin sees all, faculty sees own (enforced in controller)
// router.get(
//   '/',
//   verifyToken,
//   authorize('super_admin', 'faculty'),
//   facultyController.getAssignments
// );

// module.exports = router;

const express = require('express');
const router = express.Router();
const facultyController = require('../controllers/facultyController');
const { verifyToken } = require('../../../middlewares/auth');
// Default export from middlewares/requirePermission.js (NOT the ones in auth.js / errorMiddleware.js)
const requirePermission = require('../../../middlewares/requirePermission');

router.use(verifyToken);

// super_admin carries '*', so it passes every check automatically.
// Permissions = role + user extra - user denied (resolved in verifyToken).

// View: users with the view permission, or the 'faculty' role (sees own, scoped in service)
router.get(
  '/',
  requirePermission.orRoles(['faculty'], 'course_master.faculty_assignments.view'),
  facultyController.getAssignments
);

// Create
router.post(
  '/',
  requirePermission('course_master.faculty_assignments.create'),
  facultyController.assignFaculty
);

// Delete
router.delete(
  '/:id',
  requirePermission('course_master.faculty_assignments.delete'),
  facultyController.removeAssignment
);

module.exports = router;