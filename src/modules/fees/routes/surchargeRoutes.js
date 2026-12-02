const express = require('express');
const router = express.Router();
const c = require('../controllers/surchargeController');
const { verifyToken } = require('../../../middlewares/auth');
const { authorize } = require('../../../middlewares/authorize');

router.use(verifyToken);

router.get('/', authorize('super_admin', 'office_staff'), c.list);
router.post('/', authorize('super_admin'), c.upsert);
router.delete('/:id', authorize('super_admin'), c.remove);

module.exports = router;