const Shift = require('../models/Shift');
const User = require('../models/User');

// @desc    Create shift
// @route   POST /api/shifts
// @access  Private (Admin, HR)
const createShift = async (req, res) => {
  try {
    const { shiftName, startTime, endTime, graceMinutes, absentCutoffMinutes, workingDays } = req.body;

    // Validate required fields
    if (!shiftName || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Shift name, start time, and end time are required'
      });
    }

    // Check if shift name already exists
    const existingShift = await Shift.findOne({ shiftName });
    if (existingShift) {
      return res.status(400).json({
        success: false,
        message: 'Shift with this name already exists'
      });
    }

    const shift = await Shift.create({
      shiftName,
      startTime,
      endTime,
      graceMinutes: graceMinutes || 15,
      absentCutoffMinutes: absentCutoffMinutes || 120,
      workingDays: workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      isActive: true
    });

    res.status(201).json({
      success: true,
      message: 'Shift created successfully',
      data: shift
    });
  } catch (error) {
    console.error('Create shift error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating shift',
      error: error.message
    });
  }
};

// @desc    Get all shifts
// @route   GET /api/shifts
// @access  Private
const getShifts = async (req, res) => {
  try {
    const { activeOnly } = req.query;
    const query = {};

    if (activeOnly === 'true') {
      query.isActive = true;
    }

    const shifts = await Shift.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: shifts.length,
      data: shifts
    });
  } catch (error) {
    console.error('Get shifts error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching shifts',
      error: error.message
    });
  }
};

// @desc    Get single shift
// @route   GET /api/shifts/:id
// @access  Private
const getShift = async (req, res) => {
  try {
    const shift = await Shift.findById(req.params.id);

    if (!shift) {
      return res.status(404).json({
        success: false,
        message: 'Shift not found'
      });
    }

    res.status(200).json({
      success: true,
      data: shift
    });
  } catch (error) {
    console.error('Get shift error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching shift',
      error: error.message
    });
  }
};

// @desc    Update shift
// @route   PUT /api/shifts/:id
// @access  Private (Admin, HR)
const updateShift = async (req, res) => {
  try {
    const { shiftName, startTime, endTime, graceMinutes, absentCutoffMinutes, workingDays, isActive } = req.body;

    const shift = await Shift.findById(req.params.id);
    if (!shift) {
      return res.status(404).json({
        success: false,
        message: 'Shift not found'
      });
    }

    // Check if shift name is being changed and already exists
    if (shiftName && shiftName !== shift.shiftName) {
      const existingShift = await Shift.findOne({ shiftName });
      if (existingShift) {
        return res.status(400).json({
          success: false,
          message: 'Shift with this name already exists'
        });
      }
    }

    if (shiftName) shift.shiftName = shiftName;
    if (startTime) shift.startTime = startTime;
    if (endTime) shift.endTime = endTime;
    if (graceMinutes !== undefined) shift.graceMinutes = graceMinutes;
    if (absentCutoffMinutes !== undefined) shift.absentCutoffMinutes = absentCutoffMinutes;
    if (workingDays) shift.workingDays = workingDays;
    if (isActive !== undefined) shift.isActive = isActive;

    await shift.save();

    res.status(200).json({
      success: true,
      message: 'Shift updated successfully',
      data: shift
    });
  } catch (error) {
    console.error('Update shift error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating shift',
      error: error.message
    });
  }
};

// @desc    Delete shift
// @route   DELETE /api/shifts/:id
// @access  Private (Admin)
const deleteShift = async (req, res) => {
  try {
    const shift = await Shift.findById(req.params.id);
    if (!shift) {
      return res.status(404).json({
        success: false,
        message: 'Shift not found'
      });
    }

    // Check if any employees are using this shift
    const employeesUsingShift = await User.countDocuments({ shiftId: shift._id });
    if (employeesUsingShift > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete shift. ${employeesUsingShift} employee(s) are assigned to this shift. Please reassign them first.`
      });
    }

    await shift.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Shift deleted successfully'
    });
  } catch (error) {
    console.error('Delete shift error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting shift',
      error: error.message
    });
  }
};

module.exports = {
  createShift,
  getShifts,
  getShift,
  updateShift,
  deleteShift
};

