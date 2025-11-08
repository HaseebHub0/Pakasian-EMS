const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift' },
  inTime: Date,
  outTime: Date,
  status: {
    type: String,
    enum: ['Present', 'Late', 'Absent', 'Leave Approved', 'Half Day'],
    default: 'Present'
  },
  overtime: { type: Number, default: 0 },
  lateBy: { type: Number, default: 0 },
  remarks: String,
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  source: {
    type: String,
    enum: ['manual', 'biometric', 'mobile'],
    default: 'manual'
  }
}, { timestamps: true });

// Compound index: same employee can't have multiple entries for same date
attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);