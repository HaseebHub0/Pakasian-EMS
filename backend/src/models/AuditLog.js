const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // Optional for login attempts before authentication
  },
  action: {
    type: String,
    required: true,
    enum: [
      'login',
      'logout',
      'create',
      'update',
      'delete',
      'approve',
      'reject',
      'view',
      'export',
      'generate_payroll',
      'mark_paid',
      'password_change',
      'user_create',
      'user_update',
      'user_delete'
    ]
  },
  resource: {
    type: String,
    required: true,
    enum: [
      'user',
      'attendance',
      'leave',
      'advance',
      'payroll',
      'shift',
      'report'
    ]
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'resource'
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ipAddress: String,
  userAgent: String,
  status: {
    type: String,
    enum: ['success', 'failed'],
    default: 'success'
  },
  errorMessage: String
}, {
  timestamps: true
});

// Indexes for efficient queries
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ resource: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);

