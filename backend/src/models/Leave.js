const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  leaveType: {
    type: String,
    enum: ['sick', 'casual', 'annual', 'emergency'],
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  totalDays: {
    type: Number,
    required: true,
    min: 0.5
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending'
  },
  appliedBy: {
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
  // Leave balance at the time of application
  balanceAtApplication: {
    casual: Number,
    sick: Number,
    annual: Number
  },
  // Leave balance after approval
  balanceAfterApproval: {
    casual: Number,
    sick: Number,
    annual: Number
  },
  // Policy applied
  policyApplied: {
    carryForward: { type: Boolean, default: false },
    encashment: { type: Boolean, default: false },
    accrualRate: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Index for efficient queries
leaveSchema.index({ employeeId: 1, startDate: -1 });
leaveSchema.index({ status: 1, startDate: -1 });

module.exports = mongoose.model('Leave', leaveSchema);

