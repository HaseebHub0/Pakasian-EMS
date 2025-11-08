const express = require('express');
const router = express.Router();
const {
  createShift,
  getShifts,
  getShift,
  updateShift,
  deleteShift
} = require('../controllers/shiftController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// All routes are protected
router.use(protect);

// Create shift (Admin, HR only)
router.post('/', authorize('admin', 'hr'), createShift);

// Get all shifts
router.get('/', getShifts);

// Get single shift
router.get('/:id', getShift);

// Update shift (Admin, HR only)
router.put('/:id', authorize('admin', 'hr'), updateShift);

// Delete shift (Admin only)
router.delete('/:id', authorize('admin'), deleteShift);

module.exports = router;

