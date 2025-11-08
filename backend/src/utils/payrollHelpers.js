/**
 * Payroll Calculation Helper Functions
 */

/**
 * Calculate per-day salary
 * @param {Number} baseSalary - Monthly base salary
 * @param {Number} workingDays - Total working days in month
 * @returns {Number} Per-day salary
 */
const calculatePerDaySalary = (baseSalary, workingDays) => {
  if (!workingDays || workingDays === 0) return 0;
  return baseSalary / workingDays;
};

/**
 * Calculate overtime amount
 * @param {Number} overtimeHours - Total overtime hours
 * @param {Number} hourlyRate - Hourly rate (baseSalary / (workingDays * shiftHours))
 * @param {Number} overtimeMultiplier - Overtime multiplier (default 1.5)
 * @returns {Number} Overtime amount
 */
const calculateOvertimeAmount = (overtimeHours, hourlyRate, overtimeMultiplier = 1.5) => {
  if (!overtimeHours || overtimeHours <= 0) return 0;
  return overtimeHours * hourlyRate * overtimeMultiplier;
};

/**
 * Calculate hourly rate
 * @param {Number} baseSalary - Monthly base salary
 * @param {Number} workingDays - Working days in month
 * @param {Number} shiftHours - Hours per day (default 8)
 * @returns {Number} Hourly rate
 */
const calculateHourlyRate = (baseSalary, workingDays, shiftHours = 8) => {
  if (!workingDays || workingDays === 0) return 0;
  return baseSalary / (workingDays * shiftHours);
};

/**
 * Calculate late penalty
 * @param {Number} lateCount - Number of late days
 * @param {Number} perDaySalary - Per-day salary
 * @param {Number} penaltyPercentage - Penalty percentage per late (default 0.5%)
 * @returns {Number} Total late penalty
 */
const calculateLatePenalty = (lateCount, perDaySalary, penaltyPercentage = 0.5) => {
  if (!lateCount || lateCount === 0) return 0;
  return (perDaySalary * penaltyPercentage / 100) * lateCount;
};

/**
 * Calculate absent deductions
 * @param {Number} absentDays - Number of absent days
 * @param {Number} perDaySalary - Per-day salary
 * @returns {Number} Total absent deductions
 */
const calculateAbsentDeductions = (absentDays, perDaySalary) => {
  if (!absentDays || absentDays === 0) return 0;
  return absentDays * perDaySalary;
};

/**
 * Calculate tax (simplified - can be enhanced with tax brackets)
 * @param {Number} grossSalary - Gross salary
 * @param {Number} taxPercentage - Tax percentage (default 5%)
 * @returns {Number} Tax amount
 */
const calculateTax = (grossSalary, taxPercentage = 5) => {
  if (!grossSalary || grossSalary <= 0) return 0;
  // Tax-free threshold (can be configured)
  const taxFreeThreshold = 50000;
  const taxableAmount = Math.max(0, grossSalary - taxFreeThreshold);
  return (taxableAmount * taxPercentage) / 100;
};

/**
 * Calculate advance deductions for a month
 * @param {Array} advances - Array of active advances
 * @param {Date} payrollMonth - Month for which payroll is being calculated
 * @returns {Object} { totalAmount, deductions }
 */
const calculateAdvanceDeductions = (advances, payrollMonth) => {
  let totalAmount = 0;
  const deductions = [];

  if (!advances || advances.length === 0) {
    return { totalAmount: 0, deductions: [] };
  }

  advances.forEach((advance) => {
    // Only process approved and disbursed advances
    if (advance.status !== 'approved' && advance.status !== 'disbursed') {
      return;
    }

    // Check if deduction should be made this month
    const schedule = advance.deductionSchedule;
    if (!schedule || !schedule.startMonth) {
      return;
    }

    const startMonth = new Date(schedule.startMonth);
    const endMonth = schedule.endMonth ? new Date(schedule.endMonth) : null;
    const payrollDate = new Date(payrollMonth);

    // Check if payroll month is within deduction period
    if (payrollDate < startMonth) {
      return;
    }

    if (endMonth && payrollDate > endMonth) {
      return;
    }

    // Calculate which installment this is
    const monthsDiff = (payrollDate.getFullYear() - startMonth.getFullYear()) * 12 +
      (payrollDate.getMonth() - startMonth.getMonth());
    
    // Check if this installment should be deducted
    if (monthsDiff >= advance.installmentsPaid && advance.remainingAmount > 0) {
      const installmentAmount = schedule.installmentAmount || 
        (advance.remainingAmount / (schedule.totalInstallments - advance.installmentsPaid));
      
      const deductionAmount = Math.min(installmentAmount, advance.remainingAmount);
      
      if (deductionAmount > 0) {
        totalAmount += deductionAmount;
        deductions.push({
          advanceId: advance._id,
          amount: deductionAmount,
          installmentNumber: advance.installmentsPaid + 1
        });
      }
    }
  });

  return { totalAmount, deductions };
};

/**
 * Get working days in a month (excluding weekends)
 * @param {Number} year - Year
 * @param {Number} month - Month (0-11)
 * @param {Array} workingDays - Array of working days ['Monday', 'Tuesday', etc.]
 * @returns {Number} Number of working days
 */
const getWorkingDaysInMonth = (year, month, workingDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']) => {
  const date = new Date(year, month, 1);
  let count = 0;
  
  // Get last day of month
  const lastDay = new Date(year, month + 1, 0).getDate();
  
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  for (let day = 1; day <= lastDay; day++) {
    const currentDate = new Date(year, month, day);
    const dayName = dayNames[currentDate.getDay()];
    if (workingDays.includes(dayName)) {
      count++;
    }
  }
  
  return count;
};

/**
 * Calculate shift hours from shift times
 * @param {String} startTime - Start time (HH:mm)
 * @param {String} endTime - End time (HH:mm)
 * @returns {Number} Shift hours
 */
const calculateShiftHours = (startTime, endTime) => {
  if (!startTime || !endTime) return 8; // Default 8 hours
  
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  
  const diffMinutes = endMinutes - startMinutes;
  return diffMinutes / 60;
};

module.exports = {
  calculatePerDaySalary,
  calculateOvertimeAmount,
  calculateHourlyRate,
  calculateLatePenalty,
  calculateAbsentDeductions,
  calculateTax,
  calculateAdvanceDeductions,
  getWorkingDaysInMonth,
  calculateShiftHours
};

