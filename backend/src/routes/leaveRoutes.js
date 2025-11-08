const express = require('express');
const router = express.Router();
const {
  applyForLeave,
  getLeaves,
  getLeave,
  approveLeave,
  cancelLeave,
  getLeaveBalance
} = require('../controllers/leaveController');
const {
  updateLeaveBalance,
  applyLeaveAccrual,
  applyCarryForward,
  getLeavePolicyStats
} = require('../controllers/leavePolicyController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// All routes are protected
router.use(protect);

// Apply for leave (Employee only)
router.post('/apply', applyForLeave);

// Get leave balance
router.get('/balance', getLeaveBalance);

// Get all leave requests
router.get('/', getLeaves);

// Get single leave request
router.get('/:id', getLeave);

// Approve/Reject leave (HR, Admin only)
router.put('/:id/approve', authorize('hr', 'admin'), approveLeave);

// Cancel leave request
router.put('/:id/cancel', cancelLeave);

// Leave Policy Routes (HR, Admin only)
router.put('/policy/balance/:employeeId', authorize('hr', 'admin'), updateLeaveBalance);
router.post('/policy/accrual', authorize('admin'), applyLeaveAccrual);
router.post('/policy/carryforward', authorize('admin'), applyCarryForward);
router.get('/policy/stats', authorize('hr', 'admin'), getLeavePolicyStats);

module.exports = router;

