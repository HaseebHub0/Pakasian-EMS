const AuditLog = require('../models/AuditLog');
const User = require('../models/User');

/**
 * @desc    Get audit logs
 * @route   GET /api/audit-logs
 * @access  Private (Admin only)
 */
const getAuditLogs = async (req, res) => {
  try {
    const { action, resource, userId, startDate, endDate, page = 1, limit = 50 } = req.query;
    const query = {};

    if (action) query.action = action;
    if (resource) query.resource = resource;
    if (userId) query.userId = userId;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .populate('userId', 'name email employeeId role')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .skip(skip),
      AuditLog.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching audit logs',
      error: error.message
    });
  }
};

module.exports = {
  getAuditLogs
};

