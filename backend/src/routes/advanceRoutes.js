const express = require('express');
const router = express.Router();
const {
  requestAdvance,
  getAdvances,
  getAdvance,
  approveAdvance,
  disburseAdvance,
  recordInstallment,
  getPendingDashboard
} = require('../controllers/advanceController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// All routes are protected
router.use(protect);

// Request advance (Employee only)
router.post('/request', requestAdvance);

// Get pending dashboard (HR, Accountant, Admin)
router.get('/pending/dashboard', authorize('hr', 'accountant', 'admin'), getPendingDashboard);

// Get all advances
router.get('/', getAdvances);

// Get single advance
router.get('/:id', getAdvance);

// Approve/Reject advance (HR, Accountant, Admin)
router.put('/:id/approve', authorize('hr', 'accountant', 'admin'), approveAdvance);

// Disburse advance (HR, Accountant, Admin)
router.put('/:id/disburse', authorize('hr', 'accountant', 'admin'), disburseAdvance);

// Record installment payment (HR, Accountant, Admin)
router.put('/:id/installment', authorize('hr', 'accountant', 'admin'), recordInstallment);

module.exports = router;

