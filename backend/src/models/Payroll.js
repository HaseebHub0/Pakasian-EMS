const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  month: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },
  year: {
    type: Number,
    required: true,
    min: 2020
  },
  // Salary breakdown
  baseSalary: {
    type: Number,
    required: true,
    default: 0
  },
  perDaySalary: {
    type: Number,
    default: 0
  },
  workingDays: {
    type: Number,
    default: 0
  },
  presentDays: {
    type: Number,
    default: 0
  },
  absentDays: {
    type: Number,
    default: 0
  },
  leaveDays: {
    type: Number,
    default: 0
  },
  halfDays: {
    type: Number,
    default: 0
  },
  // Earnings
  earnings: {
    basicSalary: { type: Number, default: 0 },
    presentDaysSalary: { type: Number, default: 0 },
    overtimeHours: { type: Number, default: 0 },
    overtimeAmount: { type: Number, default: 0 },
    allowances: {
      transport: { type: Number, default: 0 },
      housing: { type: Number, default: 0 },
      medical: { type: Number, default: 0 },
      other: { type: Number, default: 0 }
    },
    totalEarnings: { type: Number, default: 0 }
  },
  // Deductions
  deductions: {
    advances: { type: Number, default: 0 },
    latePenalties: { type: Number, default: 0 },
    absentDeductions: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    other: { type: Number, default: 0 },
    totalDeductions: { type: Number, default: 0 }
  },
  // Final amounts
  grossSalary: {
    type: Number,
    default: 0
  },
  netSalary: {
    type: Number,
    required: true,
    default: 0
  },
  // Attendance summary
  attendanceSummary: {
    totalDays: { type: Number, default: 0 },
    present: { type: Number, default: 0 },
    late: { type: Number, default: 0 },
    absent: { type: Number, default: 0 },
    leave: { type: Number, default: 0 },
    halfDay: { type: Number, default: 0 },
    overtimeHours: { type: Number, default: 0 }
  },
  // Advance deductions details
  advanceDeductions: [{
    advanceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Advance'
    },
    amount: Number,
    installmentNumber: Number
  }],
  // Status and approval
  status: {
    type: String,
    enum: ['draft', 'pending', 'approved', 'paid', 'rejected'],
    default: 'draft'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: Date,
  paidAt: Date,
  paymentMethod: {
    type: String,
    enum: ['bank_transfer', 'cash', 'cheque'],
    default: 'bank_transfer'
  },
  remarks: String,
  // Payslip
  payslipGenerated: {
    type: Boolean,
    default: false
  },
  payslipGeneratedAt: Date,
  payslipSent: {
    type: Boolean,
    default: false
  },
  payslipSentAt: Date
}, {
  timestamps: true
});

// Compound index: one payroll per employee per month/year
payrollSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });

// Index for queries
payrollSchema.index({ status: 1, month: 1, year: 1 });
payrollSchema.index({ employeeId: 1, createdAt: -1 });

module.exports = mongoose.model('Payroll', payrollSchema);

