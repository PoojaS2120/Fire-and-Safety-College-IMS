// const express = require('express');
// const router = express.Router();
// const userController = require('../controllers/userController');
// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize } = require('../../../middlewares/authorize');
// const validate = require('../../../middlewares/validate');
// const {
//   listUsersSchema,
//   adminResetPasswordSchema,
// } = require('../validations/userValidation');

// // All routes here require a valid token and Super Admin role
// router.use(verifyToken, authorize('super_admin'));

// router.route('/')
//   .post(userController.createUser)
//   .get(validate(listUsersSchema, 'query'), userController.getUsers);

// router.route('/:id')
//   .get(userController.getUserById)
//   .put(userController.updateUser);

// router.patch('/:id/status', userController.toggleStatus);
// router.post(
//   '/:id/reset-password',
//   validate(adminResetPasswordSchema),
//   userController.adminResetPassword
// );

// module.exports = router;




const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken } = require('../../../middlewares/auth');
const { authorize, authorizeOrPermission } = require('../../../middlewares/authorize');
const validate = require('../../../middlewares/validate');
const {
  listUsersSchema,
  adminResetPasswordSchema,
} = require('../validations/userValidation');

router.use(verifyToken);

// Listing users: Super Admin, or anyone holding the "User List - View" permission
// (this is what forms use to fill staff dropdowns).
// Creating users stays Super Admin only.
router.route('/')
  .get(
    authorizeOrPermission('user_management.user_list.view', 'super_admin'),
    validate(listUsersSchema, 'query'),
    userController.getUsers
  )
  .post(authorize('super_admin'), userController.createUser);

// Everything below stays Super Admin only (unchanged behaviour)
router.use(authorize('super_admin'));

router.route('/:id')
  .get(userController.getUserById)
  .put(userController.updateUser);

router.patch('/:id/status', userController.toggleStatus);
router.post(
  '/:id/reset-password',
  validate(adminResetPasswordSchema),
  userController.adminResetPassword
);

module.exports = router;