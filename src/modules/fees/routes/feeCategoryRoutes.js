const express = require('express');
const router = express.Router();
const c = require('../controllers/feeCategoryController');
const { verifyToken } = require('../../../middlewares/auth');
const { authorize } = require('../../../middlewares/authorize');

router.use(verifyToken);

router.get('/', authorize('super_admin', 'office_staff'), c.list);
router.post('/', authorize('super_admin'), c.create);
router.put('/:id', authorize('super_admin'), c.update);
router.delete('/:id', authorize('super_admin'), c.remove);

module.exports = router;