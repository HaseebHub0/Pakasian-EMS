const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAttendanceReport,
  getPayrollReport,
  getLeaveReport,
  getAdvanceReport,
  getOvertimeReport,
  getDepartmentReport,
  exportAttendanceExcel,
  exportPayrollExcel,
  exportLeaveExcel
} = require('../controllers/reportController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// All routes are protected
router.use(protect);

// Dashboard stats (all authenticated users)
router.get('/dashboard', getDashboardStats);

// Attendance report (HR, Admin)
router.get('/attendance', authorize('hr', 'admin'), getAttendanceReport);
router.get('/attendance/export', authorize('hr', 'admin'), exportAttendanceExcel);

// Payroll report (HR, Accountant, Admin)
router.get('/payroll', authorize('hr', 'accountant', 'admin'), getPayrollReport);
router.get('/payroll/export', authorize('hr', 'accountant', 'admin'), exportPayrollExcel);

// Leave report (all authenticated users - filtered by role)
router.get('/leaves', getLeaveReport);
router.get('/leaves/export', authorize('hr', 'admin'), exportLeaveExcel);

// Advance report (HR, Accountant, Admin)
router.get('/advances', authorize('hr', 'accountant', 'admin'), getAdvanceReport);

// Overtime report (HR, Admin)
router.get('/overtime', authorize('hr', 'admin'), getOvertimeReport);

// Department analytics (HR, Admin)
router.get('/departments', authorize('hr', 'admin'), getDepartmentReport);

module.exports = router;

