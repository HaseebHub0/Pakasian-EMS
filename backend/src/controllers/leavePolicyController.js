const User = require('../models/User');
const Leave = require('../models/Leave');

// @desc    Update employee leave balance/quota
// @route   PUT /api/leaves/policy/balance/:employeeId
// @access  Private (HR, Admin)
const updateLeaveBalance = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { casual, sick, annual } = req.body;

    const employee = await User.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    if (casual !== undefined) employee.leaveBalance.casual = casual;
    if (sick !== undefined) employee.leaveBalance.sick = sick;
    if (annual !== undefined) employee.leaveBalance.annual = annual;

    await employee.save();

    res.status(200).json({
      success: true,
      message: 'Leave balance updated successfully',
      data: {
        employee: {
          _id: employee._id,
          name: employee.name,
          employeeId: employee.employeeId
        },
        leaveBalance: employee.leaveBalance
      }
    });
  } catch (error) {
    console.error('Update leave balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating leave balance',
      error: error.message
    });
  }
};

// @desc    Apply leave accrual rules (monthly/yearly)
// @route   POST /api/leaves/policy/accrual
// @access  Private (Admin)
const applyLeaveAccrual = async (req, res) => {
  try {
    const { accrualRate, leaveType, applyTo } = req.body;
    // accrualRate: number of days to add per period
    // leaveType: 'casual', 'sick', 'annual', or 'all'
    // applyTo: 'all' or specific employee IDs

    const query = { role: 'employee', status: 'active' };
    if (applyTo && applyTo !== 'all') {
      query._id = { $in: applyTo };
    }

    const employees = await User.find(query);
    let updated = 0;

    for (const employee of employees) {
      if (leaveType === 'all' || !leaveType) {
        employee.leaveBalance.casual += accrualRate || 0;
        employee.leaveBalance.sick += accrualRate || 0;
        employee.leaveBalance.annual += accrualRate || 0;
      } else {
        employee.leaveBalance[leaveType] += accrualRate || 0;
      }
      await employee.save();
      updated++;
    }

    res.status(200).json({
      success: true,
      message: `Leave accrual applied to ${updated} employees`,
      data: { updated }
    });
  } catch (error) {
    console.error('Apply leave accrual error:', error);
    res.status(500).json({
      success: false,
      message: 'Error applying leave accrual',
      error: error.message
    });
  }
};

// @desc    Apply carry-forward logic (year-end)
// @route   POST /api/leaves/policy/carryforward
// @access  Private (Admin)
const applyCarryForward = async (req, res) => {
  try {
    const { maxCarryForward, leaveType, applyTo } = req.body;
    // maxCarryForward: maximum days that can be carried forward
    // leaveType: 'casual', 'sick', 'annual', or 'all'

    const query = { role: 'employee', status: 'active' };
    if (applyTo && applyTo !== 'all') {
      query._id = { $in: applyTo };
    }

    const employees = await User.find(query);
    let updated = 0;

    for (const employee of employees) {
      const types = leaveType === 'all' || !leaveType 
        ? ['casual', 'sick', 'annual'] 
        : [leaveType];

      for (const type of types) {
        const currentBalance = employee.leaveBalance[type] || 0;
        const carryForward = Math.min(currentBalance, maxCarryForward || 0);
        
        // Reset balance and add carry forward
        employee.leaveBalance[type] = carryForward;
      }
      
      await employee.save();
      updated++;
    }

    res.status(200).json({
      success: true,
      message: `Carry-forward applied to ${updated} employees`,
      data: { updated }
    });
  } catch (error) {
    console.error('Apply carry-forward error:', error);
    res.status(500).json({
      success: false,
      message: 'Error applying carry-forward',
      error: error.message
    });
  }
};

// @desc    Get leave policy statistics
// @route   GET /api/leaves/policy/stats
// @access  Private (HR, Admin)
const getLeavePolicyStats = async (req, res) => {
  try {
    const employees = await User.find({ role: 'employee', status: 'active' });
    const leaves = await Leave.find({ status: 'approved' });

    const stats = {
      totalEmployees: employees.length,
      totalLeaves: leaves.length,
      totalDaysUsed: leaves.reduce((sum, l) => sum + l.totalDays, 0),
      averageLeaveDays: leaves.length > 0 
        ? (leaves.reduce((sum, l) => sum + l.totalDays, 0) / leaves.length).toFixed(2)
        : 0,
      leaveTypeBreakdown: {
        casual: leaves.filter(l => l.leaveType === 'casual').length,
        sick: leaves.filter(l => l.leaveType === 'sick').length,
        annual: leaves.filter(l => l.leaveType === 'annual').length,
        emergency: leaves.filter(l => l.leaveType === 'emergency').length
      },
      totalBalance: employees.reduce((sum, emp) => ({
        casual: sum.casual + (emp.leaveBalance.casual || 0),
        sick: sum.sick + (emp.leaveBalance.sick || 0),
        annual: sum.annual + (emp.leaveBalance.annual || 0)
      }), { casual: 0, sick: 0, annual: 0 })
    };

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get leave policy stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching leave policy statistics',
      error: error.message
    });
  }
};

module.exports = {
  updateLeaveBalance,
  applyLeaveAccrual,
  applyCarryForward,
  getLeavePolicyStats
};

