const Leave = require('../models/Leave');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const { calculateLeaveDays, markAttendanceForLeave } = require('../utils/leaveHelpers');

// @desc    Apply for leave
// @route   POST /api/leaves/apply
// @access  Private (Employee)
const applyForLeave = async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;
    const employeeId = req.user.id;

    // Validate input
    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Leave type, start date, end date, and reason are required'
      });
    }

    // Get employee
    const employee = await User.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Parse dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    // Validate dates
    if (start > end) {
      return res.status(400).json({
        success: false,
        message: 'Start date must be before or equal to end date'
      });
    }

    if (start < new Date().setHours(0, 0, 0, 0)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot apply for leave in the past'
      });
    }

    // Calculate total days
    const totalDays = calculateLeaveDays(start, end);

    // Check leave balance
    const leaveBalanceKey = leaveType === 'casual' ? 'casual' : 
                           leaveType === 'sick' ? 'sick' : 
                           leaveType === 'annual' ? 'annual' : 'casual';

    const availableBalance = employee.leaveBalance[leaveBalanceKey] || 0;

    if (totalDays > availableBalance) {
      return res.status(400).json({
        success: false,
        message: `Insufficient leave balance. Available: ${availableBalance} days, Requested: ${totalDays} days`
      });
    }

    // Check for overlapping leave requests
    const overlappingLeave = await Leave.findOne({
      employeeId,
      status: { $in: ['pending', 'approved'] },
      $or: [
        {
          startDate: { $lte: end },
          endDate: { $gte: start }
        }
      ]
    });

    if (overlappingLeave) {
      return res.status(400).json({
        success: false,
        message: 'You already have a leave request for this period'
      });
    }

    // Create leave request
    const leave = await Leave.create({
      employeeId,
      leaveType,
      startDate: start,
      endDate: end,
      totalDays,
      reason,
      appliedBy: employeeId,
      balanceAtApplication: {
        casual: employee.leaveBalance.casual,
        sick: employee.leaveBalance.sick,
        annual: employee.leaveBalance.annual
      }
    });

    await leave.populate('employeeId', 'name employeeId email');

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully',
      data: leave
    });
  } catch (error) {
    console.error('Apply leave error:', error);
    res.status(500).json({
      success: false,
      message: 'Error applying for leave',
      error: error.message
    });
  }
};

// @desc    Get leave requests
// @route   GET /api/leaves
// @access  Private
const getLeaves = async (req, res) => {
  try {
    const { employeeId, status, leaveType, startDate, endDate } = req.query;
    const query = {};

    // Build query
    if (employeeId) {
      query.employeeId = employeeId;
    } else if (req.user.role === 'employee') {
      // Employees can only see their own leaves
      query.employeeId = req.user.id;
    }

    if (status) {
      query.status = status;
    }

    if (leaveType) {
      query.leaveType = leaveType;
    }

    if (startDate || endDate) {
      query.startDate = {};
      if (startDate) {
        query.startDate.$gte = new Date(startDate);
      }
      if (endDate) {
        query.endDate = { $lte: new Date(endDate) };
      }
    }

    const leaves = await Leave.find(query)
      .populate('employeeId', 'name employeeId email department')
      .populate('appliedBy', 'name')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: leaves.length,
      data: leaves
    });
  } catch (error) {
    console.error('Get leaves error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching leave requests',
      error: error.message
    });
  }
};

// @desc    Get single leave request
// @route   GET /api/leaves/:id
// @access  Private
const getLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id)
      .populate('employeeId', 'name employeeId email department')
      .populate('appliedBy', 'name')
      .populate('approvedBy', 'name');

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    // Check permissions
    if (req.user.role === 'employee' && leave.employeeId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this leave request'
      });
    }

    res.status(200).json({
      success: true,
      data: leave
    });
  } catch (error) {
    console.error('Get leave error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching leave request',
      error: error.message
    });
  }
};

// @desc    Approve/Reject leave
// @route   PUT /api/leaves/:id/approve
// @route   PUT /api/leaves/:id/reject
// @access  Private (HR, Admin)
const approveLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, rejectionReason } = req.body; // action: 'approve' or 'reject'
    const approvedBy = req.user.id;

    const leave = await Leave.findById(id).populate('employeeId');
    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Leave request is already ${leave.status}`
      });
    }

    if (action === 'approve') {
      // Check if employee still has sufficient balance
      const employee = await User.findById(leave.employeeId._id);
      const leaveBalanceKey = leave.leaveType === 'casual' ? 'casual' : 
                             leave.leaveType === 'sick' ? 'sick' : 
                             leave.leaveType === 'annual' ? 'annual' : 'casual';

      const availableBalance = employee.leaveBalance[leaveBalanceKey] || 0;

      if (leave.totalDays > availableBalance) {
        return res.status(400).json({
          success: false,
          message: `Insufficient leave balance. Available: ${availableBalance} days`
        });
      }

      // Update leave balance
      employee.leaveBalance[leaveBalanceKey] -= leave.totalDays;
      await employee.save();

      // Update leave status
      leave.status = 'approved';
      leave.approvedBy = approvedBy;
      leave.approvedAt = new Date();
      leave.balanceAfterApproval = {
        casual: employee.leaveBalance.casual,
        sick: employee.leaveBalance.sick,
        annual: employee.leaveBalance.annual
      };

      await leave.save();

      // Mark attendance as "Leave Approved" for all dates
      await markAttendanceForLeave(leave);

      await leave.populate('employeeId', 'name employeeId email');
      await leave.populate('approvedBy', 'name');

      res.status(200).json({
        success: true,
        message: 'Leave approved successfully',
        data: leave
      });
    } else if (action === 'reject') {
      leave.status = 'rejected';
      leave.approvedBy = approvedBy;
      leave.approvedAt = new Date();
      if (rejectionReason) {
        leave.rejectionReason = rejectionReason;
      }
      await leave.save();

      await leave.populate('employeeId', 'name employeeId email');
      await leave.populate('approvedBy', 'name');

      res.status(200).json({
        success: true,
        message: 'Leave rejected',
        data: leave
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Use "approve" or "reject"'
      });
    }
  } catch (error) {
    console.error('Approve leave error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing leave request',
      error: error.message
    });
  }
};

// @desc    Cancel leave request
// @route   PUT /api/leaves/:id/cancel
// @access  Private (Employee - own leaves only)
const cancelLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    // Check permissions
    if (req.user.role === 'employee' && leave.employeeId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this leave'
      });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending leave requests can be cancelled'
      });
    }

    leave.status = 'cancelled';
    await leave.save();

    res.status(200).json({
      success: true,
      message: 'Leave request cancelled',
      data: leave
    });
  } catch (error) {
    console.error('Cancel leave error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling leave request',
      error: error.message
    });
  }
};

// @desc    Get leave balance
// @route   GET /api/leaves/balance
// @access  Private
const getLeaveBalance = async (req, res) => {
  try {
    const employeeId = req.query.employeeId || req.user.id;

    // Check permissions
    if (req.user.role === 'employee' && employeeId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this leave balance'
      });
    }

    const employee = await User.findById(employeeId).select('leaveBalance name employeeId');
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Get pending and approved leaves
    const leaves = await Leave.find({
      employeeId,
      status: { $in: ['pending', 'approved'] }
    });

    // Calculate used leaves
    const usedLeaves = {
      casual: 0,
      sick: 0,
      annual: 0
    };

    leaves.forEach(leave => {
      if (leave.status === 'approved') {
        const key = leave.leaveType === 'casual' ? 'casual' :
                   leave.leaveType === 'sick' ? 'sick' :
                   leave.leaveType === 'annual' ? 'annual' : 'casual';
        usedLeaves[key] += leave.totalDays;
      }
    });

    res.status(200).json({
      success: true,
      data: {
        employee: {
          _id: employee._id,
          name: employee.name,
          employeeId: employee.employeeId
        },
        balance: employee.leaveBalance,
        used: usedLeaves,
        available: {
          casual: employee.leaveBalance.casual - usedLeaves.casual,
          sick: employee.leaveBalance.sick - usedLeaves.sick,
          annual: employee.leaveBalance.annual - usedLeaves.annual
        }
      }
    });
  } catch (error) {
    console.error('Get leave balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching leave balance',
      error: error.message
    });
  }
};

module.exports = {
  applyForLeave,
  getLeaves,
  getLeave,
  approveLeave,
  cancelLeave,
  getLeaveBalance
};

