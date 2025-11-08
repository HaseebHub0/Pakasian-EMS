const Advance = require('../models/Advance');
const User = require('../models/User');
const { calculateDeductionSchedule, calculateMaxAdvanceLimit } = require('../utils/advanceHelpers');

// @desc    Request advance
// @route   POST /api/advances/request
// @access  Private (Employee)
const requestAdvance = async (req, res) => {
  try {
    const { amount, reason, deductionType, totalInstallments } = req.body;
    const employeeId = req.user.id;

    // Validate input
    if (!amount || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Amount and reason are required'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be greater than 0'
      });
    }

    // Get employee with salary info
    const employee = await User.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Calculate max advance limit (typically 2-3 months salary)
    const maxLimit = calculateMaxAdvanceLimit(employee.baseSalary);
    
    if (amount > maxLimit) {
      return res.status(400).json({
        success: false,
        message: `Advance amount exceeds maximum limit of ${maxLimit.toLocaleString()}. Maximum advance allowed is ${(maxLimit / employee.baseSalary).toFixed(1)} months salary.`
      });
    }

    // Check for pending advances
    const pendingAdvances = await Advance.find({
      employeeId,
      status: { $in: ['pending', 'approved', 'disbursed'] }
    });

    const totalPendingAmount = pendingAdvances.reduce((sum, adv) => sum + adv.remainingAmount, 0);
    
    if (totalPendingAmount + amount > maxLimit) {
      return res.status(400).json({
        success: false,
        message: `Total advance amount (including pending) exceeds maximum limit. Available limit: ${(maxLimit - totalPendingAmount).toLocaleString()}`
      });
    }

    // Calculate deduction schedule
    const schedule = calculateDeductionSchedule(
      amount,
      employee.baseSalary,
      deductionType || 'monthly',
      totalInstallments || 3
    );

    // Create advance request
    const advance = await Advance.create({
      employeeId,
      amount: schedule.totalAmount,
      requestedAmount: amount,
      reason,
      requestedBy: employeeId,
      maxAdvanceLimit: maxLimit,
      deductionSchedule: schedule,
      remainingAmount: schedule.totalAmount
    });

    await advance.populate('employeeId', 'name employeeId email department baseSalary');

    res.status(201).json({
      success: true,
      message: 'Advance request submitted successfully',
      data: advance
    });
  } catch (error) {
    console.error('Request advance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error requesting advance',
      error: error.message
    });
  }
};

// @desc    Get advance requests
// @route   GET /api/advances
// @access  Private
const getAdvances = async (req, res) => {
  try {
    const { employeeId, status } = req.query;
    const query = {};

    // Build query
    if (employeeId) {
      query.employeeId = employeeId;
    } else if (req.user.role === 'employee') {
      // Employees can only see their own advances
      query.employeeId = req.user.id;
    }

    if (status) {
      query.status = status;
    }

    const advances = await Advance.find(query)
      .populate('employeeId', 'name employeeId email department baseSalary')
      .populate('requestedBy', 'name')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: advances.length,
      data: advances
    });
  } catch (error) {
    console.error('Get advances error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching advance requests',
      error: error.message
    });
  }
};

// @desc    Get single advance
// @route   GET /api/advances/:id
// @access  Private
const getAdvance = async (req, res) => {
  try {
    const advance = await Advance.findById(req.params.id)
      .populate('employeeId', 'name employeeId email department baseSalary')
      .populate('requestedBy', 'name')
      .populate('approvedBy', 'name');

    if (!advance) {
      return res.status(404).json({
        success: false,
        message: 'Advance request not found'
      });
    }

    // Check permissions
    if (req.user.role === 'employee' && advance.employeeId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this advance request'
      });
    }

    res.status(200).json({
      success: true,
      data: advance
    });
  } catch (error) {
    console.error('Get advance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching advance request',
      error: error.message
    });
  }
};

// @desc    Approve/Reject advance
// @route   PUT /api/advances/:id/approve
// @access  Private (HR, Accountant, Admin)
const approveAdvance = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, rejectionReason, disbursementMethod } = req.body; // action: 'approve' or 'reject'
    const approvedBy = req.user.id;

    const advance = await Advance.findById(id).populate('employeeId');
    if (!advance) {
      return res.status(404).json({
        success: false,
        message: 'Advance request not found'
      });
    }

    if (advance.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Advance request is already ${advance.status}`
      });
    }

    if (action === 'approve') {
      advance.status = 'approved';
      advance.approvedBy = approvedBy;
      advance.approvedAt = new Date();
      if (disbursementMethod) {
        advance.disbursementMethod = disbursementMethod;
      }
    } else if (action === 'reject') {
      advance.status = 'rejected';
      advance.approvedBy = approvedBy;
      advance.approvedAt = new Date();
      if (rejectionReason) {
        advance.rejectionReason = rejectionReason;
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Use "approve" or "reject"'
      });
    }

    await advance.save();

    await advance.populate('employeeId', 'name employeeId email department baseSalary');
    await advance.populate('approvedBy', 'name');

    res.status(200).json({
      success: true,
      message: `Advance ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      data: advance
    });
  } catch (error) {
    console.error('Approve advance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing advance request',
      error: error.message
    });
  }
};

// @desc    Mark advance as disbursed
// @route   PUT /api/advances/:id/disburse
// @access  Private (HR, Accountant, Admin)
const disburseAdvance = async (req, res) => {
  try {
    const advance = await Advance.findById(req.params.id);

    if (!advance) {
      return res.status(404).json({
        success: false,
        message: 'Advance request not found'
      });
    }

    if (advance.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Only approved advances can be disbursed'
      });
    }

    advance.status = 'disbursed';
    advance.disbursedAt = new Date();
    await advance.save();

    await advance.populate('employeeId', 'name employeeId email');
    await advance.populate('approvedBy', 'name');

    res.status(200).json({
      success: true,
      message: 'Advance marked as disbursed',
      data: advance
    });
  } catch (error) {
    console.error('Disburse advance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error disbursing advance',
      error: error.message
    });
  }
};

// @desc    Record installment payment
// @route   PUT /api/advances/:id/installment
// @access  Private (HR, Accountant, Admin)
const recordInstallment = async (req, res) => {
  try {
    const { amount } = req.body;
    const advance = await Advance.findById(req.params.id);

    if (!advance) {
      return res.status(404).json({
        success: false,
        message: 'Advance request not found'
      });
    }

    if (advance.status !== 'disbursed') {
      return res.status(400).json({
        success: false,
        message: 'Can only record installments for disbursed advances'
      });
    }

    advance.paidAmount += amount;
    advance.remainingAmount = advance.amount - advance.paidAmount;
    advance.installmentsPaid += 1;

    // Mark as completed if fully paid
    if (advance.remainingAmount <= 0) {
      advance.status = 'completed';
      advance.remainingAmount = 0;
    }

    await advance.save();

    await advance.populate('employeeId', 'name employeeId email');
    await advance.populate('approvedBy', 'name');

    res.status(200).json({
      success: true,
      message: 'Installment recorded successfully',
      data: advance
    });
  } catch (error) {
    console.error('Record installment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error recording installment',
      error: error.message
    });
  }
};

// @desc    Get pending advances dashboard
// @route   GET /api/advances/pending/dashboard
// @access  Private (HR, Accountant, Admin)
const getPendingDashboard = async (req, res) => {
  try {
    const pendingAdvances = await Advance.find({ status: 'pending' })
      .populate('employeeId', 'name employeeId email department baseSalary')
      .populate('requestedBy', 'name')
      .sort({ createdAt: -1 });

    const approvedAdvances = await Advance.find({ status: 'approved' })
      .populate('employeeId', 'name employeeId email')
      .sort({ createdAt: -1 });

    const stats = {
      pending: pendingAdvances.length,
      approved: approvedAdvances.length,
      totalPendingAmount: pendingAdvances.reduce((sum, adv) => sum + adv.requestedAmount, 0),
      totalApprovedAmount: approvedAdvances.reduce((sum, adv) => sum + adv.amount, 0)
    };

    res.status(200).json({
      success: true,
      data: {
        stats,
        pendingAdvances,
        approvedAdvances
      }
    });
  } catch (error) {
    console.error('Get pending dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching pending dashboard',
      error: error.message
    });
  }
};

module.exports = {
  requestAdvance,
  getAdvances,
  getAdvance,
  approveAdvance,
  disburseAdvance,
  recordInstallment,
  getPendingDashboard
};

