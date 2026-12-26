const express = require('express');
const router = express.Router();

const controller = require('../controllers/importExportController');
const { upload } = require('../middleware/uploadMiddleware');

const { verifyToken } = require('../../../middlewares/auth');
const { authorizeOrPermission } = require('../../../middlewares/authorize');

// All import/export APIs require authentication.
router.use(verifyToken);

// Role-based authorization
// Permission based (Roles & Permissions -> IMPORT_EXPORT):
//   import                -> import_export.<module>.create
//   export / template     -> import_export.<module>.view
// The roles that could already use a module keep working, and any other user
// (e.g. faculty) can be allowed by ticking the permission for them.
const LEGACY_ROLES = {
  students: ['super_admin', 'office_staff'],
  exams: ['super_admin', 'office_staff', 'faculty'],
  default: ['super_admin', 'office_staff', 'librarian'],
};

const authorizeImportExport = (action) => (req, res, next) => {
  const moduleName = String(req.params.moduleName || '').toLowerCase();
  const roles = LEGACY_ROLES[moduleName] || LEGACY_ROLES.default;
  return authorizeOrPermission(`import_export.${moduleName}.${action}`, ...roles)(req, res, next);
};

router.post(
  '/:moduleName/:entityName/import',
  authorizeImportExport('create'),
  upload.single('file'),
  controller.importData
);

// Export Excel/CSV
router.get(
  '/:moduleName/:entityName/export',
  authorizeImportExport('view'),
  controller.exportData
);

// Download import template
router.get(
  '/:moduleName/:entityName/template',
  authorizeImportExport('view'),
  controller.downloadTemplate
);

module.exports = router;