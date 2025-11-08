/**
 * Calculate total leave days between two dates
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {number} Total days (including half days)
 */
const calculateLeaveDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  const diffTime = end - start;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end dates

  return diffDays;
};

/**
 * Mark attendance as "Leave Approved" for all dates in leave period
 * @param {Object} leave - Leave document
 */
const markAttendanceForLeave = async (leave) => {
  const Attendance = require('../models/Attendance');
  const User = require('../models/User');

  try {
    const employee = await User.findById(leave.employeeId);
    if (!employee || !employee.shiftId) {
      return; // No shift assigned, skip
    }

    const startDate = new Date(leave.startDate);
    const endDate = new Date(leave.endDate);
    
    // Iterate through each date in the leave period
    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      const dateStr = new Date(currentDate);
      dateStr.setHours(0, 0, 0, 0);

      // Check if attendance record exists
      let attendance = await Attendance.findOne({
        employeeId: leave.employeeId,
        date: dateStr
      });

      if (!attendance) {
        // Create new attendance record
        attendance = new Attendance({
          employeeId: leave.employeeId,
          date: dateStr,
          shiftId: employee.shiftId,
          status: 'Leave Approved',
          source: 'leave_system'
        });
      } else {
        // Update existing record
        attendance.status = 'Leave Approved';
      }

      await attendance.save();
      
      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
    }
  } catch (error) {
    console.error('Error marking attendance for leave:', error);
    // Don't throw error, just log it
  }
};

/**
 * Format date to YYYY-MM-DD
 */
const formatDate = (date) => {
  if (!date) return null;
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

module.exports = {
  calculateLeaveDays,
  markAttendanceForLeave,
  formatDate
};

