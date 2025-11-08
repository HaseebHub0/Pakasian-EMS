/**
 * Calculate maximum advance limit based on salary
 * @param {number} baseSalary - Employee base salary
 * @returns {number} Maximum advance amount (typically 2-3 months salary)
 */
const calculateMaxAdvanceLimit = (baseSalary) => {
  // Maximum advance is 2.5 months salary
  return Math.floor(baseSalary * 2.5);
};

/**
 * Calculate deduction schedule
 * @param {number} amount - Advance amount
 * @param {number} baseSalary - Employee base salary
 * @param {string} deductionType - 'monthly', 'biweekly', 'weekly'
 * @param {number} totalInstallments - Number of installments
 * @returns {Object} Deduction schedule
 */
const calculateDeductionSchedule = (amount, baseSalary, deductionType = 'monthly', totalInstallments = 3) => {
  // Ensure installments don't exceed reasonable limit
  const maxInstallments = Math.min(totalInstallments, 12);
  
  // Calculate installment amount
  const installmentAmount = Math.floor(amount / maxInstallments);
  const totalAmount = installmentAmount * maxInstallments;
  const remainder = amount - totalAmount; // Add remainder to first installment

  // Calculate start and end dates
  const startMonth = new Date();
  startMonth.setMonth(startMonth.getMonth() + 1); // Start next month
  startMonth.setDate(1); // First day of month

  const endMonth = new Date(startMonth);
  endMonth.setMonth(endMonth.getMonth() + maxInstallments - 1);

  return {
    totalInstallments: maxInstallments,
    installmentAmount: installmentAmount + remainder, // First installment includes remainder
    regularInstallmentAmount: installmentAmount,
    startMonth,
    endMonth,
    deductionType,
    totalAmount: amount // Keep original requested amount
  };
};

/**
 * Calculate monthly deduction amount for payroll
 * @param {Object} advance - Advance document
 * @returns {number} Monthly deduction amount
 */
const calculateMonthlyDeduction = (advance) => {
  if (advance.status !== 'disbursed' || advance.remainingAmount <= 0) {
    return 0;
  }

  const schedule = advance.deductionSchedule;
  if (schedule.deductionType === 'monthly') {
    return schedule.regularInstallmentAmount;
  } else if (schedule.deductionType === 'biweekly') {
    return schedule.regularInstallmentAmount * 2; // Two biweekly = monthly
  } else if (schedule.deductionType === 'weekly') {
    return schedule.regularInstallmentAmount * 4; // Four weekly = monthly
  }

  return schedule.regularInstallmentAmount;
};

/**
 * Check if advance deduction is due for current month
 * @param {Object} advance - Advance document
 * @returns {boolean} True if deduction is due
 */
const isDeductionDue = (advance) => {
  if (advance.status !== 'disbursed' || advance.remainingAmount <= 0) {
    return false;
  }

  const now = new Date();
  const startMonth = new Date(advance.deductionSchedule.startMonth);
  const endMonth = new Date(advance.deductionSchedule.endMonth);

  return now >= startMonth && now <= endMonth;
};

module.exports = {
  calculateMaxAdvanceLimit,
  calculateDeductionSchedule,
  calculateMonthlyDeduction,
  isDeductionDue
};

