const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Advance = require('../models/Advance');
const Payroll = require('../models/Payroll');
const User = require('../models/User');
const ExcelJS = require('exceljs');
const { logManual } = require('../middlewares/auditMiddleware');

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/reports/dashboard
 * @access  Private
 */
const getDashboardStats = async (req, res) => {
  try {
    const { role, id } = req.user;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfToday = new Date(today);
    endOfToday.setHours(23, 59, 59, 999);

    let stats = {};

    if (role === 'admin' || role === 'hr') {
      // Admin/HR Dashboard
      const [
        totalEmployees,
        activeEmployees,
        todayAttendance,
        pendingLeaves,
        pendingAdvances,
        monthlyPayroll,
        departmentStats
      ] = await Promise.all([
        User.countDocuments({ role: 'employee' }),
        User.countDocuments({ role: 'employee', status: 'active' }),
        Attendance.countDocuments({ date: { $gte: today, $lte: endOfToday } }),
        Leave.countDocuments({ status: 'pending' }),
        Advance.countDocuments({ status: 'pending' }),
        Payroll.aggregate([
          {
            $match: {
              month: today.getMonth() + 1,
              year: today.getFullYear(),
              status: 'paid'
            }
          },
          {
            $group: {
              _id: null,
              totalAmount: { $sum: '$netSalary' },
              count: { $sum: 1 }
            }
          }
        ]),
        User.aggregate([
          { $match: { role: 'employee', status: 'active' } },
          {
            $group: {
              _id: '$department',
              count: { $sum: 1 }
            }
          }
        ])
      ]);

      stats = {
        employees: {
          total: totalEmployees,
          active: activeEmployees,
          inactive: totalEmployees - activeEmployees
        },
        attendance: {
          today: todayAttendance,
          present: await Attendance.countDocuments({
            date: { $gte: today, $lte: endOfToday },
            status: 'Present'
          }),
          absent: await Attendance.countDocuments({
            date: { $gte: today, $lte: endOfToday },
            status: 'Absent'
          }),
          late: await Attendance.countDocuments({
            date: { $gte: today, $lte: endOfToday },
            status: 'Late'
          })
        },
        leaves: {
          pending: pendingLeaves,
          approved: await Leave.countDocuments({ status: 'approved' }),
          rejected: await Leave.countDocuments({ status: 'rejected' })
        },
        advances: {
          pending: pendingAdvances,
          approved: await Advance.countDocuments({ status: 'approved' }),
          disbursed: await Advance.countDocuments({ status: 'disbursed' })
        },
        payroll: {
          monthlyTotal: monthlyPayroll[0]?.totalAmount || 0,
          monthlyCount: monthlyPayroll[0]?.count || 0,
          pending: await Payroll.countDocuments({ status: 'pending' }),
          paid: await Payroll.countDocuments({ status: 'paid' })
        },
        departments: departmentStats
      };
    } else if (role === 'accountant') {
      // Accountant Dashboard
      const [
        pendingAdvances,
        pendingPayrolls,
        monthlyPayroll,
        advanceStats
      ] = await Promise.all([
        Advance.countDocuments({ status: 'pending' }),
        Payroll.countDocuments({ status: 'pending' }),
        Payroll.aggregate([
          {
            $match: {
              month: today.getMonth() + 1,
              year: today.getFullYear(),
              status: 'paid'
            }
          },
          {
            $group: {
              _id: null,
              totalAmount: { $sum: '$netSalary' },
              count: { $sum: 1 }
            }
          }
        ]),
        Advance.aggregate([
          { $match: { status: 'disbursed' } },
          {
            $group: {
              _id: null,
              totalAmount: { $sum: '$amount' },
              count: { $sum: 1 }
            }
          }
        ])
      ]);

      stats = {
        advances: {
          pending: pendingAdvances,
          totalDisbursed: advanceStats[0]?.totalAmount || 0,
          count: advanceStats[0]?.count || 0
        },
        payroll: {
          pending: pendingPayrolls,
          monthlyTotal: monthlyPayroll[0]?.totalAmount || 0,
          monthlyCount: monthlyPayroll[0]?.count || 0
        }
      };
    } else {
      // Employee Dashboard
      const [
        myAttendance,
        myLeaves,
        myAdvances,
        myPayrolls
      ] = await Promise.all([
        Attendance.findOne({
          employeeId: id,
          date: { $gte: today, $lte: endOfToday }
        }),
        Leave.countDocuments({ employeeId: id, status: 'pending' }),
        Advance.countDocuments({ employeeId: id, status: { $in: ['pending', 'approved'] } }),
        Payroll.countDocuments({ employeeId: id })
      ]);

      stats = {
        attendance: {
          today: myAttendance ? {
            status: myAttendance.status,
            inTime: myAttendance.inTime,
            outTime: myAttendance.outTime
          } : null
        },
        leaves: {
          pending: myLeaves
        },
        advances: {
          pending: myAdvances
        },
        payroll: {
          total: myPayrolls
        }
      };
    }

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard statistics',
      error: error.message
    });
  }
};

/**
 * @desc    Get attendance summary report
 * @route   GET /api/reports/attendance
 * @access  Private (HR, Admin)
 */
const getAttendanceReport = async (req, res) => {
  try {
    const { startDate, endDate, employeeId, department, status } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    if (employeeId) query.employeeId = employeeId;
    if (status) query.status = status;

    // If HR/Admin filtering by department
    if (department && !employeeId) {
      const employees = await User.find({ department, role: 'employee' }).select('_id');
      query.employeeId = { $in: employees.map(e => e._id) };
    }

    // If employee, only show their own data
    if (req.user.role === 'employee') {
      query.employeeId = req.user.id;
    }

    const attendance = await Attendance.find(query)
      .populate('employeeId', 'name employeeId department')
      .populate('shiftId', 'shiftName startTime endTime')
      .sort({ date: -1 })
      .limit(1000);

    // Calculate summary
    const summary = {
      total: attendance.length,
      present: attendance.filter(a => a.status === 'Present').length,
      late: attendance.filter(a => a.status === 'Late').length,
      absent: attendance.filter(a => a.status === 'Absent').length,
      leave: attendance.filter(a => a.status === 'Leave Approved').length,
      totalOvertime: attendance.reduce((sum, a) => sum + (a.overtime || 0), 0)
    };

    await logManual(req, 'view', 'report', null, { type: 'attendance', query }, 'success');

    res.status(200).json({
      success: true,
      data: {
        summary,
        attendance
      }
    });
  } catch (error) {
    console.error('Attendance report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating attendance report',
      error: error.message
    });
  }
};

/**
 * @desc    Get payroll cost analysis report
 * @route   GET /api/reports/payroll
 * @access  Private (HR, Accountant, Admin)
 */
const getPayrollReport = async (req, res) => {
  try {
    const { month, year, department } = req.query;
    const query = {};

    if (month) query.month = parseInt(month);
    if (year) query.year = parseInt(year);

    // If employee, only show their own data
    if (req.user.role === 'employee') {
      query.employeeId = req.user.id;
    } else if (department) {
      const employees = await User.find({ department, role: 'employee' }).select('_id');
      query.employeeId = { $in: employees.map(e => e._id) };
    }

    const payrolls = await Payroll.find(query)
      .populate('employeeId', 'name employeeId department')
      .sort({ year: -1, month: -1 });

    // Calculate totals
    const totals = payrolls.reduce((acc, p) => {
      acc.totalGross += p.grossSalary || 0;
      acc.totalDeductions += p.deductions.totalDeductions || 0;
      acc.totalNet += p.netSalary || 0;
      acc.totalOvertime += p.earnings.overtimeAmount || 0;
      return acc;
    }, { totalGross: 0, totalDeductions: 0, totalNet: 0, totalOvertime: 0 });

    // Department-wise breakdown
    const departmentBreakdown = {};
    payrolls.forEach(p => {
      const dept = p.employeeId?.department || 'Unknown';
      if (!departmentBreakdown[dept]) {
        departmentBreakdown[dept] = { count: 0, total: 0 };
      }
      departmentBreakdown[dept].count++;
      departmentBreakdown[dept].total += p.netSalary || 0;
    });

    await logManual(req, 'view', 'report', null, { type: 'payroll', query }, 'success');

    res.status(200).json({
      success: true,
      data: {
        totals,
        departmentBreakdown,
        payrolls,
        count: payrolls.length
      }
    });
  } catch (error) {
    console.error('Payroll report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating payroll report',
      error: error.message
    });
  }
};

/**
 * @desc    Get leave balance report
 * @route   GET /api/reports/leaves
 * @access  Private
 */
const getLeaveReport = async (req, res) => {
  try {
    const { startDate, endDate, employeeId, leaveType, status, department } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.startDate = {};
      if (startDate) query.startDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.startDate.$lte = end;
      }
    }

    if (employeeId) query.employeeId = employeeId;
    if (leaveType) query.leaveType = leaveType;
    if (status) query.status = status;

    // If employee, only show their own data
    if (req.user.role === 'employee') {
      query.employeeId = req.user.id;
    } else if (department && !employeeId) {
      const employees = await User.find({ department, role: 'employee' }).select('_id');
      query.employeeId = { $in: employees.map(e => e._id) };
    }

    const leaves = await Leave.find(query)
      .populate('employeeId', 'name employeeId department')
      .sort({ startDate: -1 })
      .limit(1000);

    // Calculate summary
    const summary = {
      total: leaves.length,
      pending: leaves.filter(l => l.status === 'pending').length,
      approved: leaves.filter(l => l.status === 'approved').length,
      rejected: leaves.filter(l => l.status === 'rejected').length,
      byType: {
        casual: leaves.filter(l => l.leaveType === 'casual').length,
        sick: leaves.filter(l => l.leaveType === 'sick').length,
        annual: leaves.filter(l => l.leaveType === 'annual').length
      }
    };

    await logManual(req, 'view', 'report', null, { type: 'leave', query }, 'success');

    res.status(200).json({
      success: true,
      data: {
        summary,
        leaves
      }
    });
  } catch (error) {
    console.error('Leave report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating leave report',
      error: error.message
    });
  }
};

/**
 * @desc    Get advance payment report
 * @route   GET /api/reports/advances
 * @access  Private (HR, Accountant, Admin)
 */
const getAdvanceReport = async (req, res) => {
  try {
    const { startDate, endDate, employeeId, status, department } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    if (employeeId) query.employeeId = employeeId;
    if (status) query.status = status;

    // If employee, only show their own data
    if (req.user.role === 'employee') {
      query.employeeId = req.user.id;
    } else if (department && !employeeId) {
      const employees = await User.find({ department, role: 'employee' }).select('_id');
      query.employeeId = { $in: employees.map(e => e._id) };
    }

    const advances = await Advance.find(query)
      .populate('employeeId', 'name employeeId department baseSalary')
      .sort({ createdAt: -1 })
      .limit(1000);

    // Calculate summary
    const summary = {
      total: advances.length,
      pending: advances.filter(a => a.status === 'pending').length,
      approved: advances.filter(a => a.status === 'approved').length,
      disbursed: advances.filter(a => a.status === 'disbursed').length,
      rejected: advances.filter(a => a.status === 'rejected').length,
      totalAmount: advances.reduce((sum, a) => sum + (a.amount || 0), 0),
      totalPending: advances.filter(a => a.status === 'pending').reduce((sum, a) => sum + (a.amount || 0), 0),
      totalDisbursed: advances.filter(a => a.status === 'disbursed').reduce((sum, a) => sum + (a.amount || 0), 0)
    };

    await logManual(req, 'view', 'report', null, { type: 'advance', query }, 'success');

    res.status(200).json({
      success: true,
      data: {
        summary,
        advances
      }
    });
  } catch (error) {
    console.error('Advance report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating advance report',
      error: error.message
    });
  }
};

/**
 * @desc    Get overtime analysis report
 * @route   GET /api/reports/overtime
 * @access  Private (HR, Admin)
 */
const getOvertimeReport = async (req, res) => {
  try {
    const { startDate, endDate, employeeId, department } = req.query;
    const query = { overtime: { $gt: 0 } };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    if (employeeId) query.employeeId = employeeId;
    if (department && !employeeId) {
      const employees = await User.find({ department, role: 'employee' }).select('_id');
      query.employeeId = { $in: employees.map(e => e._id) };
    }

    const attendance = await Attendance.find(query)
      .populate('employeeId', 'name employeeId department')
      .sort({ date: -1 });

    // Calculate totals
    const totalOvertime = attendance.reduce((sum, a) => sum + (a.overtime || 0), 0);
    
    // Employee-wise breakdown
    const employeeBreakdown = {};
    attendance.forEach(a => {
      const empId = a.employeeId?._id?.toString() || 'Unknown';
      const empName = a.employeeId?.name || 'Unknown';
      if (!employeeBreakdown[empId]) {
        employeeBreakdown[empId] = { name: empName, totalHours: 0, days: 0 };
      }
      employeeBreakdown[empId].totalHours += a.overtime || 0;
      employeeBreakdown[empId].days++;
    });

    await logManual(req, 'view', 'report', null, { type: 'overtime', query }, 'success');

    res.status(200).json({
      success: true,
      data: {
        totalOvertime,
        totalDays: attendance.length,
        employeeBreakdown: Object.values(employeeBreakdown),
        attendance
      }
    });
  } catch (error) {
    console.error('Overtime report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating overtime report',
      error: error.message
    });
  }
};

/**
 * @desc    Get department-wise analytics
 * @route   GET /api/reports/departments
 * @access  Private (HR, Admin)
 */
const getDepartmentReport = async (req, res) => {
  try {
    const { month, year } = req.query;
    const currentMonth = month ? parseInt(month) : new Date().getMonth() + 1;
    const currentYear = year ? parseInt(year) : new Date().getFullYear();

    // Get all departments
    const departments = await User.distinct('department', { role: 'employee', status: 'active' });

    const departmentStats = await Promise.all(
      departments.map(async (dept) => {
        const employees = await User.find({ department: dept, role: 'employee', status: 'active' });
        const employeeIds = employees.map(e => e._id);

        const startDate = new Date(currentYear, currentMonth - 1, 1);
        const endDate = new Date(currentYear, currentMonth, 0, 23, 59, 59);

        const [attendance, leaves, payrolls] = await Promise.all([
          Attendance.find({
            employeeId: { $in: employeeIds },
            date: { $gte: startDate, $lte: endDate }
          }),
          Leave.find({
            employeeId: { $in: employeeIds },
            status: 'approved',
            startDate: { $gte: startDate, $lte: endDate }
          }),
          Payroll.find({
            employeeId: { $in: employeeIds },
            month: currentMonth,
            year: currentYear,
            status: 'paid'
          })
        ]);

        return {
          department: dept,
          employees: employees.length,
          attendance: {
            present: attendance.filter(a => a.status === 'Present').length,
            absent: attendance.filter(a => a.status === 'Absent').length,
            late: attendance.filter(a => a.status === 'Late').length,
            totalOvertime: attendance.reduce((sum, a) => sum + (a.overtime || 0), 0)
          },
          leaves: {
            total: leaves.length,
            totalDays: leaves.reduce((sum, l) => sum + (l.totalDays || 0), 0)
          },
          payroll: {
            total: payrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0),
            count: payrolls.length
          }
        };
      })
    );

    await logManual(req, 'view', 'report', null, { type: 'department', month: currentMonth, year: currentYear }, 'success');

    res.status(200).json({
      success: true,
      data: departmentStats
    });
  } catch (error) {
    console.error('Department report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating department report',
      error: error.message
    });
  }
};

/**
 * @desc    Export attendance report to Excel
 * @route   GET /api/reports/attendance/export
 * @access  Private (HR, Admin)
 */
const exportAttendanceExcel = async (req, res) => {
  try {
    const { startDate, endDate, employeeId, department, status } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    if (employeeId) query.employeeId = employeeId;
    if (status) query.status = status;
    if (department && !employeeId) {
      const employees = await User.find({ department, role: 'employee' }).select('_id');
      query.employeeId = { $in: employees.map(e => e._id) };
    }

    const attendance = await Attendance.find(query)
      .populate('employeeId', 'name employeeId department')
      .populate('shiftId', 'shiftName')
      .sort({ date: -1 });

    // Create workbook
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Attendance Report');

    // Add headers
    worksheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Shift', key: 'shift', width: 15 },
      { header: 'In Time', key: 'inTime', width: 15 },
      { header: 'Out Time', key: 'outTime', width: 15 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Overtime (Hours)', key: 'overtime', width: 18 },
      { header: 'Late By (Minutes)', key: 'lateBy', width: 18 }
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    // Add data
    attendance.forEach(record => {
      worksheet.addRow({
        date: record.date ? new Date(record.date).toLocaleDateString() : '',
        employeeId: record.employeeId?.employeeId || '',
        name: record.employeeId?.name || '',
        department: record.employeeId?.department || '',
        shift: record.shiftId?.shiftName || '',
        inTime: record.inTime ? new Date(record.inTime).toLocaleTimeString() : '',
        outTime: record.outTime ? new Date(record.outTime).toLocaleTimeString() : '',
        status: record.status || '',
        overtime: record.overtime || 0,
        lateBy: record.lateBy || 0
      });
    });

    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=attendance-report-${Date.now()}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();

    await logManual(req, 'export', 'report', null, { type: 'attendance_excel', query }, 'success');
  } catch (error) {
    console.error('Export attendance Excel error:', error);
    res.status(500).json({
      success: false,
      message: 'Error exporting attendance report',
      error: error.message
    });
  }
};

/**
 * @desc    Export payroll report to Excel
 * @route   GET /api/reports/payroll/export
 * @access  Private (HR, Accountant, Admin)
 */
const exportPayrollExcel = async (req, res) => {
  try {
    const { month, year, department } = req.query;
    const query = {};

    if (month) query.month = parseInt(month);
    if (year) query.year = parseInt(year);
    if (department) {
      const employees = await User.find({ department, role: 'employee' }).select('_id');
      query.employeeId = { $in: employees.map(e => e._id) };
    }

    const payrolls = await Payroll.find(query)
      .populate('employeeId', 'name employeeId department')
      .sort({ year: -1, month: -1 });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Payroll Report');

    worksheet.columns = [
      { header: 'Month', key: 'month', width: 10 },
      { header: 'Year', key: 'year', width: 10 },
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Base Salary', key: 'baseSalary', width: 15 },
      { header: 'Present Days', key: 'presentDays', width: 15 },
      { header: 'Overtime Hours', key: 'overtimeHours', width: 18 },
      { header: 'Gross Salary', key: 'grossSalary', width: 15 },
      { header: 'Deductions', key: 'deductions', width: 15 },
      { header: 'Net Salary', key: 'netSalary', width: 15 },
      { header: 'Status', key: 'status', width: 12 }
    ];

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    payrolls.forEach(payroll => {
      worksheet.addRow({
        month: payroll.month,
        year: payroll.year,
        employeeId: payroll.employeeId?.employeeId || '',
        name: payroll.employeeId?.name || '',
        department: payroll.employeeId?.department || '',
        baseSalary: payroll.baseSalary || 0,
        presentDays: payroll.presentDays || 0,
        overtimeHours: payroll.earnings.overtimeHours || 0,
        grossSalary: payroll.grossSalary || 0,
        deductions: payroll.deductions.totalDeductions || 0,
        netSalary: payroll.netSalary || 0,
        status: payroll.status || ''
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=payroll-report-${Date.now()}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();

    await logManual(req, 'export', 'report', null, { type: 'payroll_excel', query }, 'success');
  } catch (error) {
    console.error('Export payroll Excel error:', error);
    res.status(500).json({
      success: false,
      message: 'Error exporting payroll report',
      error: error.message
    });
  }
};

/**
 * @desc    Export leave report to Excel
 * @route   GET /api/reports/leaves/export
 * @access  Private (HR, Admin)
 */
const exportLeaveExcel = async (req, res) => {
  try {
    const { startDate, endDate, employeeId, leaveType, status, department } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.startDate = {};
      if (startDate) query.startDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.startDate.$lte = end;
      }
    }

    if (employeeId) query.employeeId = employeeId;
    if (leaveType) query.leaveType = leaveType;
    if (status) query.status = status;
    if (department && !employeeId) {
      const employees = await User.find({ department, role: 'employee' }).select('_id');
      query.employeeId = { $in: employees.map(e => e._id) };
    }

    const leaves = await Leave.find(query)
      .populate('employeeId', 'name employeeId department')
      .sort({ startDate: -1 });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Leave Report');

    worksheet.columns = [
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Leave Type', key: 'leaveType', width: 15 },
      { header: 'Start Date', key: 'startDate', width: 15 },
      { header: 'End Date', key: 'endDate', width: 15 },
      { header: 'Total Days', key: 'totalDays', width: 12 },
      { header: 'Reason', key: 'reason', width: 30 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Applied On', key: 'appliedOn', width: 18 }
    ];

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    leaves.forEach(leave => {
      worksheet.addRow({
        employeeId: leave.employeeId?.employeeId || '',
        name: leave.employeeId?.name || '',
        department: leave.employeeId?.department || '',
        leaveType: leave.leaveType || '',
        startDate: leave.startDate ? new Date(leave.startDate).toLocaleDateString() : '',
        endDate: leave.endDate ? new Date(leave.endDate).toLocaleDateString() : '',
        totalDays: leave.totalDays || 0,
        reason: leave.reason || '',
        status: leave.status || '',
        appliedOn: leave.createdAt ? new Date(leave.createdAt).toLocaleDateString() : ''
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=leave-report-${Date.now()}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();

    await logManual(req, 'export', 'report', null, { type: 'leave_excel', query }, 'success');
  } catch (error) {
    console.error('Export leave Excel error:', error);
    res.status(500).json({
      success: false,
      message: 'Error exporting leave report',
      error: error.message
    });
  }
};

module.exports = {
  getDashboardStats,
  getAttendanceReport,
  getPayrollReport,
  getLeaveReport,
  getAdvanceReport,
  getOvertimeReport,
  getDepartmentReport,
  exportAttendanceExcel,
  exportPayrollExcel,
  exportLeaveExcel
};
