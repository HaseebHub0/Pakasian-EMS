const express = require('express');
const router = express.Router();
const { getAuditLogs } = require('../controllers/auditController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// All routes are protected and admin only
router.use(protect);
router.use(authorize('admin'));

router.get('/', getAuditLogs);

module.exports = router;

