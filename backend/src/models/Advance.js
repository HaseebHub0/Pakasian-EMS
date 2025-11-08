const mongoose = require('mongoose');

const advanceSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  requestedAmount: {
    type: Number,
    required: true,
    min: 0
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'disbursed', 'completed'],
    default: 'pending'
  },
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: Date,
  rejectionReason: String,
  // Deduction schedule
  deductionSchedule: {
    totalInstallments: {
      type: Number,
      default: 1
    },
    installmentAmount: {
      type: Number,
      default: 0
    },
    startMonth: Date,
    endMonth: Date,
    deductionType: {
      type: String,
      enum: ['monthly', 'biweekly', 'weekly'],
      default: 'monthly'
    }
  },
  // Tracking
  paidAmount: {
    type: Number,
    default: 0
  },
  remainingAmount: {
    type: Number,
    default: 0
  },
  installmentsPaid: {
    type: Number,
    default: 0
  },
  // Limits and validation
  maxAdvanceLimit: {
    type: Number,
    default: 0 // Will be calculated based on salary
  },
  // Disbursement
  disbursedAt: Date,
  disbursementMethod: {
    type: String,
    enum: ['bank_transfer', 'cash', 'cheque'],
    default: 'bank_transfer'
  }
}, {
  timestamps: true
});

// Index for efficient queries
advanceSchema.index({ employeeId: 1, createdAt: -1 });
advanceSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Advance', advanceSchema);

