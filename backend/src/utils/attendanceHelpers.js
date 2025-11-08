/**
 * Calculate attendance status based on shift rules
 * @param {string} inTime - Time string in HH:MM format
 * @param {string} shiftStartTime - Shift start time in HH:MM format
 * @param {number} graceMinutes - Grace period in minutes
 * @param {number} absentCutoffMinutes - Minutes after shift start to mark absent
 * @returns {Object} { status: string, lateBy: number }
 */
const calculateAttendanceStatus = (inTime, shiftStartTime, graceMinutes = 15, absentCutoffMinutes = 120) => {
  // Convert time strings to minutes for comparison
  const timeToMinutes = (timeStr) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const inTimeMinutes = timeToMinutes(inTime);
  const shiftStartMinutes = timeToMinutes(shiftStartTime);
  const graceEndMinutes = shiftStartMinutes + graceMinutes;
  const absentCutoffMinutesTotal = shiftStartMinutes + absentCutoffMinutes;

  // Calculate late by minutes
  const lateBy = Math.max(0, inTimeMinutes - shiftStartMinutes);

  // Determine status
  let status = 'Present';
  
  if (inTimeMinutes <= graceEndMinutes) {
    status = 'Present';
  } else if (inTimeMinutes <= absentCutoffMinutesTotal) {
    status = 'Late';
  } else {
    status = 'Absent';
  }

  return { status, lateBy };
};

/**
 * Calculate overtime hours
 * @param {string} outTime - Time string in HH:MM format
 * @param {string} shiftEndTime - Shift end time in HH:MM format
 * @returns {number} Overtime in hours
 */
const calculateOvertime = (outTime, shiftEndTime) => {
  const timeToMinutes = (timeStr) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const outTimeMinutes = timeToMinutes(outTime);
  const shiftEndMinutes = timeToMinutes(shiftEndTime);

  if (outTimeMinutes > shiftEndMinutes) {
    const overtimeMinutes = outTimeMinutes - shiftEndMinutes;
    return parseFloat((overtimeMinutes / 60).toFixed(2)); // Convert to hours
  }

  return 0;
};

/**
 * Format time to HH:MM format
 * @param {Date} date - Date object
 * @returns {string} Time in HH:MM format
 */
const formatTime = (date) => {
  if (!date) return null;
  const d = new Date(date);
  return d.toTimeString().slice(0, 5);
};

/**
 * Format date to YYYY-MM-DD format
 * @param {Date} date - Date object
 * @returns {string} Date in YYYY-MM-DD format
 */
const formatDate = (date) => {
  if (!date) return null;
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

module.exports = {
  calculateAttendanceStatus,
  calculateOvertime,
  formatTime,
  formatDate
};

