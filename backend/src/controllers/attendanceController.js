const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Shift = require('../models/Shift');
const { calculateAttendanceStatus, calculateOvertime } = require('../utils/attendanceHelpers');

// @desc    Mark attendance (In/Out)
// @route   POST /api/attendance/mark
// @access  Private (HR, Admin)
const markAttendance = async (req, res) => {
  try {
    const { employeeId, type, date, time } = req.body; // type: 'in' or 'out'
    const markedBy = req.user.id;

    // Validate input
    if (!employeeId || !type || !date) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID, type (in/out), and date are required'
      });
    }

    // Check if employee exists
    const employee = await User.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Get employee's shift
    const shift = await Shift.findById(employee.shiftId);
    if (!shift) {
      return res.status(400).json({
        success: false,
        message: 'Employee shift not configured'
      });
    }

    // Parse date and time
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);
    
    const markTime = time ? new Date(time) : new Date();
    const timeString = markTime.toTimeString().slice(0, 5); // HH:MM format

    // Find or create attendance record for this date
    let attendance = await Attendance.findOne({
      employeeId,
      date: attendanceDate
    });

    if (!attendance) {
      // Create new attendance record
      attendance = new Attendance({
        employeeId,
        date: attendanceDate,
        shiftId: shift._id,
        markedBy,
        source: 'manual'
      });
    }

    // Update inTime or outTime
    if (type === 'in') {
      attendance.inTime = markTime;
      
      // Calculate status based on shift rules
      const statusResult = calculateAttendanceStatus(
        timeString,
        shift.startTime,
        shift.graceMinutes,
        shift.absentCutoffMinutes
      );
      
      attendance.status = statusResult.status;
      attendance.lateBy = statusResult.lateBy;
    } else if (type === 'out') {
      attendance.outTime = markTime;
      
      // Calculate overtime if inTime exists
      if (attendance.inTime) {
        attendance.overtime = calculateOvertime(
          timeString,
          shift.endTime
        );
      }
    }

    await attendance.save();

    // Populate employee details for response
    await attendance.populate('employeeId', 'name employeeId email');
    await attendance.populate('shiftId', 'shiftName startTime endTime');

    res.status(200).json({
      success: true,
      message: `Attendance ${type === 'in' ? 'marked in' : 'marked out'} successfully`,
      data: attendance
    });
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking attendance',
      error: error.message
    });
  }
};

// @desc    Get attendance records
// @route   GET /api/attendance
// @access  Private
const getAttendance = async (req, res) => {
  try {
    const { employeeId, startDate, endDate, status } = req.query;
    const query = {};

    // Build query
    if (employeeId) {
      query.employeeId = employeeId;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        query.date.$lte = new Date(endDate);
      }
    }

    if (status) {
      query.status = status;
    }

    // If employee, only show their own attendance
    if (req.user.role === 'employee') {
      query.employeeId = req.user.id;
    }

    const attendance = await Attendance.find(query)
      .populate('employeeId', 'name employeeId email department')
      .populate('shiftId', 'shiftName startTime endTime')
      .populate('markedBy', 'name')
      .sort({ date: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: attendance.length,
      data: attendance
    });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance',
      error: error.message
    });
  }
};

// @desc    Get today's attendance
// @route   GET /api/attendance/today
// @access  Private
const getTodayAttendance = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const query = { date: today };

    // If employee, only show their own
    if (req.user.role === 'employee') {
      query.employeeId = req.user.id;
    }

    const attendance = await Attendance.find(query)
      .populate('employeeId', 'name employeeId email department')
      .populate('shiftId', 'shiftName startTime endTime')
      .sort({ 'employeeId.name': 1 });

    res.status(200).json({
      success: true,
      count: attendance.length,
      data: attendance
    });
  } catch (error) {
    console.error('Get today attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching today\'s attendance',
      error: error.message
    });
  }
};

// @desc    Get attendance statistics
// @route   GET /api/attendance/stats
// @access  Private
const getAttendanceStats = async (req, res) => {
  try {
    const { startDate, endDate, employeeId } = req.query;
    const query = {};

    if (employeeId) {
      query.employeeId = employeeId;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const attendance = await Attendance.find(query);

    const stats = {
      total: attendance.length,
      present: attendance.filter(a => a.status === 'Present').length,
      late: attendance.filter(a => a.status === 'Late').length,
      absent: attendance.filter(a => a.status === 'Absent').length,
      totalOvertime: attendance.reduce((sum, a) => sum + (a.overtime || 0), 0),
      averageLate: attendance
        .filter(a => a.lateBy > 0)
        .reduce((sum, a) => sum + a.lateBy, 0) / 
        (attendance.filter(a => a.lateBy > 0).length || 1)
    };

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get attendance stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance statistics',
      error: error.message
    });
  }
};

// @desc    Update attendance
// @route   PUT /api/attendance/:id
// @access  Private (HR, Admin)
const updateAttendance = async (req, res) => {
  try {
    const { inTime, outTime, status, remarks } = req.body;
    const attendanceId = req.params.id;

    const attendance = await Attendance.findById(attendanceId);
    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found'
      });
    }

    // Check permissions
    if (req.user.role === 'employee' && attendance.employeeId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this attendance'
      });
    }

    if (inTime) attendance.inTime = new Date(inTime);
    if (outTime) attendance.outTime = new Date(outTime);
    if (status) attendance.status = status;
    if (remarks !== undefined) attendance.remarks = remarks;

    await attendance.save();

    await attendance.populate('employeeId', 'name employeeId email');
    await attendance.populate('shiftId', 'shiftName startTime endTime');

    res.status(200).json({
      success: true,
      message: 'Attendance updated successfully',
      data: attendance
    });
  } catch (error) {
    console.error('Update attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating attendance',
      error: error.message
    });
  }
};

module.exports = {
  markAttendance,
  getAttendance,
  getTodayAttendance,
  getAttendanceStats,
  updateAttendance
};

