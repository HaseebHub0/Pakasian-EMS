const express = require('express');
const router = express.Router();
const {
  markAttendance,
  getAttendance,
  getTodayAttendance,
  getAttendanceStats,
  updateAttendance
} = require('../controllers/attendanceController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// All routes are protected
router.use(protect);

// Mark attendance (HR, Admin only)
router.post('/mark', authorize('hr', 'admin'), markAttendance);

// Get attendance records
router.get('/', getAttendance);

// Get today's attendance
router.get('/today', getTodayAttendance);

// Get attendance statistics
router.get('/stats', getAttendanceStats);

// Update attendance (HR, Admin only, or employee for their own)
router.put('/:id', updateAttendance);

module.exports = router;

