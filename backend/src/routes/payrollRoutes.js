const express = require('express');
const router = express.Router();
const {
  generatePayroll,
  generateBulkPayroll,
  getPayrolls,
  getPayroll,
  approvePayroll,
  markPayrollAsPaid
} = require('../controllers/payrollController');
const { generatePayslipPDF, sendPayslipEmail } = require('../controllers/payslipController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// All routes are protected
router.use(protect);

// Generate payroll for single employee
router.post('/generate', authorize('hr', 'accountant', 'admin'), generatePayroll);

// Generate payroll for all employees (bulk)
router.post('/generate-bulk', authorize('hr', 'accountant', 'admin'), generateBulkPayroll);

// Get all payrolls
router.get('/', getPayrolls);

// Get single payroll
router.get('/:id', getPayroll);

// Generate payslip PDF
router.get('/:id/payslip', generatePayslipPDF);

// Send payslip via email
router.post('/:id/send-email', authorize('hr', 'accountant', 'admin'), sendPayslipEmail);

// Approve/Reject payroll
router.put('/:id/approve', authorize('hr', 'accountant', 'admin'), approvePayroll);

// Mark payroll as paid
router.put('/:id/mark-paid', authorize('hr', 'accountant', 'admin'), markPayrollAsPaid);

module.exports = router;

