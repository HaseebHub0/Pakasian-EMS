const Payroll = require('../models/Payroll');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Advance = require('../models/Advance');
const Shift = require('../models/Shift');
const {
  calculatePerDaySalary,
  calculateOvertimeAmount,
  calculateHourlyRate,
  calculateLatePenalty,
  calculateAbsentDeductions,
  calculateTax,
  calculateAdvanceDeductions,
  getWorkingDaysInMonth,
  calculateShiftHours
} = require('../utils/payrollHelpers');

/**
 * @desc    Generate payroll for an employee for a specific month
 * @route   POST /api/payroll/generate
 * @access  Private (HR, Accountant, Admin)
 */
const generatePayroll = async (req, res) => {
  try {
    const { employeeId, month, year } = req.body;

    // Validation
    if (!employeeId || !month || !year) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID, month, and year are required'
      });
    }

    if (month < 1 || month > 12) {
      return res.status(400).json({
        success: false,
        message: 'Invalid month. Must be between 1 and 12'
      });
    }

    // Check if payroll already exists
    const existingPayroll = await Payroll.findOne({ employeeId, month, year });
    if (existingPayroll && existingPayroll.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: `Payroll for ${month}/${year} already exists for this employee`
      });
    }

    // Get employee with shift
    const employee = await User.findById(employeeId).populate('shiftId');
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    if (employee.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot generate payroll for inactive employee'
      });
    }

    // Get shift details
    const shift = employee.shiftId;
    if (!shift) {
      return res.status(400).json({
        success: false,
        message: 'Employee does not have an assigned shift'
      });
    }

    // Get working days for the month
    const workingDays = getWorkingDaysInMonth(year, month - 1, shift.workingDays);
    
    // Get attendance for the month
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);
    
    const attendances = await Attendance.find({
      employeeId,
      date: { $gte: startDate, $lte: endDate }
    }).sort({ date: 1 });

    // Calculate attendance summary
    let presentDays = 0;
    let lateDays = 0;
    let absentDays = 0;
    let leaveDays = 0;
    let halfDays = 0;
    let totalOvertimeHours = 0;

    attendances.forEach(attendance => {
      if (attendance.status === 'Present') {
        presentDays++;
        if (attendance.lateBy > 0) {
          lateDays++;
        }
        if (attendance.overtime > 0) {
          totalOvertimeHours += attendance.overtime;
        }
      } else if (attendance.status === 'Absent') {
        absentDays++;
      } else if (attendance.status === 'Leave Approved') {
        leaveDays++;
      } else if (attendance.status === 'Half Day') {
        halfDays++;
      }
    });

    // Calculate per-day salary
    const baseSalary = employee.baseSalary || 0;
    const perDaySalary = calculatePerDaySalary(baseSalary, workingDays);

    // Calculate shift hours
    const shiftHours = calculateShiftHours(shift.startTime, shift.endTime);

    // Calculate hourly rate
    const hourlyRate = calculateHourlyRate(baseSalary, workingDays, shiftHours);

    // Calculate overtime amount
    const overtimeAmount = calculateOvertimeAmount(totalOvertimeHours, hourlyRate);

    // Calculate present days salary (including half days)
    const presentDaysSalary = (presentDays * perDaySalary) + (halfDays * perDaySalary * 0.5);

    // Calculate allowances
    const allowances = {
      transport: employee.allowances?.transport || 0,
      housing: employee.allowances?.housing || 0,
      medical: employee.allowances?.medical || 0,
      other: 0
    };

    const totalAllowances = Object.values(allowances).reduce((sum, val) => sum + val, 0);

    // Calculate deductions
    const latePenalties = calculateLatePenalty(lateDays, perDaySalary);
    const absentDeductions = calculateAbsentDeductions(absentDays, perDaySalary);

    // Get active advances for deduction
    const activeAdvances = await Advance.find({
      employeeId,
      status: { $in: ['approved', 'disbursed'] },
      remainingAmount: { $gt: 0 }
    });

    const payrollMonth = new Date(year, month - 1, 1);
    const advanceDeductionData = calculateAdvanceDeductions(activeAdvances, payrollMonth);

    // Calculate gross salary
    const grossSalary = presentDaysSalary + overtimeAmount + totalAllowances;

    // Calculate tax
    const tax = calculateTax(grossSalary);

    // Calculate total deductions
    const totalDeductions = latePenalties + absentDeductions + advanceDeductionData.totalAmount + tax;

    // Calculate net salary
    const netSalary = Math.max(0, grossSalary - totalDeductions);

    // Create or update payroll
    const payrollData = {
      employeeId,
      month,
      year,
      baseSalary,
      perDaySalary,
      workingDays,
      presentDays,
      absentDays,
      leaveDays,
      halfDays,
      earnings: {
        basicSalary: baseSalary,
        presentDaysSalary,
        overtimeHours: totalOvertimeHours,
        overtimeAmount,
        allowances,
        totalEarnings: grossSalary
      },
      deductions: {
        advances: advanceDeductionData.totalAmount,
        latePenalties,
        absentDeductions,
        tax,
        other: 0,
        totalDeductions
      },
      grossSalary,
      netSalary,
      attendanceSummary: {
        totalDays: workingDays,
        present: presentDays,
        late: lateDays,
        absent: absentDays,
        leave: leaveDays,
        halfDay: halfDays,
        overtimeHours: totalOvertimeHours
      },
      advanceDeductions: advanceDeductionData.deductions,
      status: 'pending'
    };

    let payroll;
    if (existingPayroll) {
      // Update existing draft
      payroll = await Payroll.findByIdAndUpdate(
        existingPayroll._id,
        payrollData,
        { new: true, runValidators: true }
      );
    } else {
      // Create new payroll
      payroll = await Payroll.create(payrollData);
    }

    await payroll.populate('employeeId', 'name employeeId email department designation');
    await payroll.populate('advanceDeductions.advanceId', 'amount reason');

    res.status(201).json({
      success: true,
      message: 'Payroll generated successfully',
      data: payroll
    });
  } catch (error) {
    console.error('Generate payroll error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating payroll',
      error: error.message
    });
  }
};

/**
 * @desc    Generate payroll for all employees (bulk)
 * @route   POST /api/payroll/generate-bulk
 * @access  Private (HR, Accountant, Admin)
 */
const generateBulkPayroll = async (req, res) => {
  try {
    const { month, year, employeeIds } = req.body;

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: 'Month and year are required'
      });
    }

    // Get all active employees or specific employees
    let employees;
    if (employeeIds && employeeIds.length > 0) {
      employees = await User.find({
        _id: { $in: employeeIds },
        status: 'active'
      }).populate('shiftId');
    } else {
      employees = await User.find({
        status: 'active',
        role: { $ne: 'admin' } // Exclude admin users
      }).populate('shiftId');
    }

    if (employees.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No active employees found'
      });
    }

    const results = {
      success: [],
      failed: []
    };

    // Generate payroll for each employee
    for (const employee of employees) {
      try {
        // Check if payroll already exists
        const existingPayroll = await Payroll.findOne({
          employeeId: employee._id,
          month,
          year
        });

        if (existingPayroll && existingPayroll.status !== 'draft') {
          results.failed.push({
            employeeId: employee._id,
            name: employee.name,
            reason: 'Payroll already exists'
          });
          continue;
        }

        // Generate payroll (reuse the logic)
        const payrollReq = { body: { employeeId: employee._id, month, year } };
        const payrollRes = { json: () => {} };
        
        // Call generatePayroll logic inline
        const shift = employee.shiftId;
        if (!shift) {
          results.failed.push({
            employeeId: employee._id,
            name: employee.name,
            reason: 'No shift assigned'
          });
          continue;
        }

        const workingDays = getWorkingDaysInMonth(year, month - 1, shift.workingDays);
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);
        
        const attendances = await Attendance.find({
          employeeId: employee._id,
          date: { $gte: startDate, $lte: endDate }
        });

        let presentDays = 0;
        let lateDays = 0;
        let absentDays = 0;
        let leaveDays = 0;
        let halfDays = 0;
        let totalOvertimeHours = 0;

        attendances.forEach(attendance => {
          if (attendance.status === 'Present') {
            presentDays++;
            if (attendance.lateBy > 0) lateDays++;
            if (attendance.overtime > 0) totalOvertimeHours += attendance.overtime;
          } else if (attendance.status === 'Absent') {
            absentDays++;
          } else if (attendance.status === 'Leave Approved') {
            leaveDays++;
          } else if (attendance.status === 'Half Day') {
            halfDays++;
          }
        });

        const baseSalary = employee.baseSalary || 0;
        const perDaySalary = calculatePerDaySalary(baseSalary, workingDays);
        const shiftHours = calculateShiftHours(shift.startTime, shift.endTime);
        const hourlyRate = calculateHourlyRate(baseSalary, workingDays, shiftHours);
        const overtimeAmount = calculateOvertimeAmount(totalOvertimeHours, hourlyRate);
        const presentDaysSalary = (presentDays * perDaySalary) + (halfDays * perDaySalary * 0.5);

        const allowances = {
          transport: employee.allowances?.transport || 0,
          housing: employee.allowances?.housing || 0,
          medical: employee.allowances?.medical || 0,
          other: 0
        };
        const totalAllowances = Object.values(allowances).reduce((sum, val) => sum + val, 0);

        const latePenalties = calculateLatePenalty(lateDays, perDaySalary);
        const absentDeductions = calculateAbsentDeductions(absentDays, perDaySalary);

        const activeAdvances = await Advance.find({
          employeeId: employee._id,
          status: { $in: ['approved', 'disbursed'] },
          remainingAmount: { $gt: 0 }
        });

        const payrollMonth = new Date(year, month - 1, 1);
        const advanceDeductionData = calculateAdvanceDeductions(activeAdvances, payrollMonth);

        const grossSalary = presentDaysSalary + overtimeAmount + totalAllowances;
        const tax = calculateTax(grossSalary);
        const totalDeductions = latePenalties + absentDeductions + advanceDeductionData.totalAmount + tax;
        const netSalary = Math.max(0, grossSalary - totalDeductions);

        const payrollData = {
          employeeId: employee._id,
          month,
          year,
          baseSalary,
          perDaySalary,
          workingDays,
          presentDays,
          absentDays,
          leaveDays,
          halfDays,
          earnings: {
            basicSalary: baseSalary,
            presentDaysSalary,
            overtimeHours: totalOvertimeHours,
            overtimeAmount,
            allowances,
            totalEarnings: grossSalary
          },
          deductions: {
            advances: advanceDeductionData.totalAmount,
            latePenalties,
            absentDeductions,
            tax,
            other: 0,
            totalDeductions
          },
          grossSalary,
          netSalary,
          attendanceSummary: {
            totalDays: workingDays,
            present: presentDays,
            late: lateDays,
            absent: absentDays,
            leave: leaveDays,
            halfDay: halfDays,
            overtimeHours: totalOvertimeHours
          },
          advanceDeductions: advanceDeductionData.deductions,
          status: 'pending'
        };

        if (existingPayroll) {
          await Payroll.findByIdAndUpdate(existingPayroll._id, payrollData);
        } else {
          await Payroll.create(payrollData);
        }

        results.success.push({
          employeeId: employee._id,
          name: employee.name
        });
      } catch (error) {
        results.failed.push({
          employeeId: employee._id,
          name: employee.name,
          reason: error.message
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `Payroll generated for ${results.success.length} employees`,
      data: results
    });
  } catch (error) {
    console.error('Bulk payroll generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating bulk payroll',
      error: error.message
    });
  }
};

/**
 * @desc    Get all payrolls
 * @route   GET /api/payroll
 * @access  Private
 */
const getPayrolls = async (req, res) => {
  try {
    const { employeeId, month, year, status } = req.query;
    const query = {};

    // Build query
    if (employeeId) {
      query.employeeId = employeeId;
    } else if (req.user.role === 'employee') {
      // Employees can only see their own payrolls
      query.employeeId = req.user.id;
    }

    if (month) query.month = parseInt(month);
    if (year) query.year = parseInt(year);
    if (status) query.status = status;

    const payrolls = await Payroll.find(query)
      .populate('employeeId', 'name employeeId email department designation')
      .populate('approvedBy', 'name')
      .sort({ year: -1, month: -1, createdAt: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: payrolls.length,
      data: payrolls
    });
  } catch (error) {
    console.error('Get payrolls error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payrolls',
      error: error.message
    });
  }
};

/**
 * @desc    Get single payroll
 * @route   GET /api/payroll/:id
 * @access  Private
 */
const getPayroll = async (req, res) => {
  try {
    const { id } = req.params;

    const payroll = await Payroll.findById(id)
      .populate('employeeId', 'name employeeId email department designation baseSalary allowances')
      .populate('approvedBy', 'name')
      .populate('advanceDeductions.advanceId', 'amount reason status');

    if (!payroll) {
      return res.status(404).json({
        success: false,
        message: 'Payroll not found'
      });
    }

    // Check if employee can access their own payroll
    if (req.user.role === 'employee' && payroll.employeeId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this payroll'
      });
    }

    res.status(200).json({
      success: true,
      data: payroll
    });
  } catch (error) {
    console.error('Get payroll error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payroll',
      error: error.message
    });
  }
};

/**
 * @desc    Approve payroll
 * @route   PUT /api/payroll/:id/approve
 * @access  Private (HR, Accountant, Admin)
 */
const approvePayroll = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, remarks } = req.body; // action: 'approve' or 'reject'

    const payroll = await Payroll.findById(id);
    if (!payroll) {
      return res.status(404).json({
        success: false,
        message: 'Payroll not found'
      });
    }

    if (payroll.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Payroll is already ${payroll.status}`
      });
    }

    if (action === 'approve') {
      payroll.status = 'approved';
      payroll.approvedBy = req.user.id;
      payroll.approvedAt = new Date();
      if (remarks) payroll.remarks = remarks;
    } else if (action === 'reject') {
      payroll.status = 'rejected';
      payroll.approvedBy = req.user.id;
      payroll.approvedAt = new Date();
      if (remarks) payroll.remarks = remarks;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Use "approve" or "reject"'
      });
    }

    await payroll.save();
    await payroll.populate('employeeId', 'name employeeId email');
    await payroll.populate('approvedBy', 'name');

    res.status(200).json({
      success: true,
      message: `Payroll ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      data: payroll
    });
  } catch (error) {
    console.error('Approve payroll error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing payroll approval',
      error: error.message
    });
  }
};

/**
 * @desc    Mark payroll as paid
 * @route   PUT /api/payroll/:id/mark-paid
 * @access  Private (HR, Accountant, Admin)
 */
const markPayrollAsPaid = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentMethod } = req.body;

    const payroll = await Payroll.findById(id);
    if (!payroll) {
      return res.status(404).json({
        success: false,
        message: 'Payroll not found'
      });
    }

    if (payroll.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Payroll must be approved before marking as paid'
      });
    }

    payroll.status = 'paid';
    payroll.paidAt = new Date();
    if (paymentMethod) {
      payroll.paymentMethod = paymentMethod;
    }

    await payroll.save();

    res.status(200).json({
      success: true,
      message: 'Payroll marked as paid',
      data: payroll
    });
  } catch (error) {
    console.error('Mark payroll as paid error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking payroll as paid',
      error: error.message
    });
  }
};

module.exports = {
  generatePayroll,
  generateBulkPayroll,
  getPayrolls,
  getPayroll,
  approvePayroll,
  markPayrollAsPaid
};

