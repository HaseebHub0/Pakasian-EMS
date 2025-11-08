const Payroll = require('../models/Payroll');
const PDFDocument = require('pdfkit');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

/**
 * Create email transporter
 */
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

/**
 * @desc    Send payslip via email
 * @route   POST /api/payroll/:id/send-email
 * @access  Private (HR, Accountant, Admin)
 */
const sendPayslipEmail = async (req, res) => {
  try {
    const { id } = req.params;

    const payroll = await Payroll.findById(id)
      .populate('employeeId', 'name employeeId email department designation')
      .populate('approvedBy', 'name');

    if (!payroll) {
      return res.status(404).json({
        success: false,
        message: 'Payroll not found'
      });
    }

    if (!payroll.employeeId.email) {
      return res.status(400).json({
        success: false,
        message: 'Employee email not found'
      });
    }

    // Check if SMTP is configured
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(500).json({
        success: false,
        message: 'Email service not configured. Please configure SMTP settings in environment variables.'
      });
    }

    // Generate PDF
    const pdfBuffer = await generatePDFBuffer(payroll);

    // Create transporter
    const transporter = createTransporter();

    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    // Email options
    const mailOptions = {
      from: `"HRMS System" <${process.env.SMTP_USER}>`,
      to: payroll.employeeId.email,
      subject: `Payslip for ${months[payroll.month - 1]} ${payroll.year} - ${payroll.employeeId.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Payslip for ${months[payroll.month - 1]} ${payroll.year}</h2>
          <p>Dear ${payroll.employeeId.name},</p>
          <p>Please find attached your payslip for ${months[payroll.month - 1]} ${payroll.year}.</p>
          <div style="background-color: #f3f4f6; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Employee ID:</strong> ${payroll.employeeId.employeeId}</p>
            <p style="margin: 5px 0;"><strong>Net Salary:</strong> PKR ${payroll.netSalary.toLocaleString()}</p>
            <p style="margin: 5px 0;"><strong>Status:</strong> ${payroll.status}</p>
          </div>
          <p>If you have any questions, please contact HR department.</p>
          <p>Best regards,<br>HRMS System</p>
        </div>
      `,
      attachments: [
        {
          filename: `payslip-${payroll.employeeId.employeeId}-${payroll.month}-${payroll.year}.pdf`,
          content: pdfBuffer
        }
      ]
    };

    // Send email
    await transporter.sendMail(mailOptions);

    // Update payroll
    payroll.payslipSent = true;
    payroll.payslipSentAt = new Date();
    await payroll.save();

    res.status(200).json({
      success: true,
      message: 'Payslip sent successfully via email',
      data: {
        sentTo: payroll.employeeId.email,
        sentAt: payroll.payslipSentAt
      }
    });
  } catch (error) {
    console.error('Send payslip email error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending payslip email',
      error: error.message
    });
  }
};

/**
 * Generate PDF buffer
 */
const generatePDFBuffer = (payroll) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];

      const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-PK', {
          style: 'currency',
          currency: 'PKR'
        }).format(amount);
      };

      // Header
      doc.fontSize(24).font('Helvetica-Bold').text('PAYSLIP', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(12).font('Helvetica').text(
        `${months[payroll.month - 1]} ${payroll.year}`,
        { align: 'center' }
      );
      doc.moveDown(1);

      // Employee Information
      doc.fontSize(14).font('Helvetica-Bold').text('Employee Information', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${payroll.employeeId.name}`);
      doc.text(`Employee ID: ${payroll.employeeId.employeeId}`);
      doc.text(`Email: ${payroll.employeeId.email}`);
      doc.text(`Department: ${payroll.employeeId.department || 'N/A'}`);
      doc.text(`Designation: ${payroll.employeeId.designation || 'N/A'}`);
      doc.moveDown(1);

      // Attendance Summary
      doc.fontSize(14).font('Helvetica-Bold').text('Attendance Summary', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      doc.text(`Working Days: ${payroll.workingDays}`);
      doc.text(`Present: ${payroll.attendanceSummary.present} days`);
      doc.text(`Absent: ${payroll.attendanceSummary.absent} days`);
      doc.text(`Leave: ${payroll.attendanceSummary.leave} days`);
      doc.text(`Late: ${payroll.attendanceSummary.late} days`);
      doc.text(`Half Day: ${payroll.attendanceSummary.halfDay} days`);
      doc.text(`Overtime: ${payroll.attendanceSummary.overtimeHours} hours`);
      doc.moveDown(1);

      // Earnings
      doc.fontSize(14).font('Helvetica-Bold').text('Earnings', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      
      let yPos = doc.y;
      doc.text('Present Days Salary:', 50, yPos);
      doc.text(formatCurrency(payroll.earnings.presentDaysSalary), 400, yPos, { align: 'right' });
      yPos += 15;

      if (payroll.earnings.overtimeAmount > 0) {
        doc.text(`Overtime (${payroll.earnings.overtimeHours} hrs):`, 50, yPos);
        doc.text(formatCurrency(payroll.earnings.overtimeAmount), 400, yPos, { align: 'right' });
        yPos += 15;
      }

      if (payroll.earnings.allowances.transport > 0) {
        doc.text('Transport Allowance:', 50, yPos);
        doc.text(formatCurrency(payroll.earnings.allowances.transport), 400, yPos, { align: 'right' });
        yPos += 15;
      }

      if (payroll.earnings.allowances.housing > 0) {
        doc.text('Housing Allowance:', 50, yPos);
        doc.text(formatCurrency(payroll.earnings.allowances.housing), 400, yPos, { align: 'right' });
        yPos += 15;
      }

      if (payroll.earnings.allowances.medical > 0) {
        doc.text('Medical Allowance:', 50, yPos);
        doc.text(formatCurrency(payroll.earnings.allowances.medical), 400, yPos, { align: 'right' });
        yPos += 15;
      }

      yPos += 5;
      doc.font('Helvetica-Bold').text('Gross Salary:', 50, yPos);
      doc.text(formatCurrency(payroll.grossSalary), 400, yPos, { align: 'right' });
      doc.moveDown(1.5);

      // Deductions
      doc.fontSize(14).font('Helvetica-Bold').text('Deductions', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      
      yPos = doc.y;
      if (payroll.deductions.absentDeductions > 0) {
        doc.text('Absent Deductions:', 50, yPos);
        doc.text(`-${formatCurrency(payroll.deductions.absentDeductions)}`, 400, yPos, { align: 'right' });
        yPos += 15;
      }

      if (payroll.deductions.latePenalties > 0) {
        doc.text('Late Penalties:', 50, yPos);
        doc.text(`-${formatCurrency(payroll.deductions.latePenalties)}`, 400, yPos, { align: 'right' });
        yPos += 15;
      }

      if (payroll.deductions.advances > 0) {
        doc.text('Advance Deductions:', 50, yPos);
        doc.text(`-${formatCurrency(payroll.deductions.advances)}`, 400, yPos, { align: 'right' });
        yPos += 15;
      }

      if (payroll.deductions.tax > 0) {
        doc.text('Tax:', 50, yPos);
        doc.text(`-${formatCurrency(payroll.deductions.tax)}`, 400, yPos, { align: 'right' });
        yPos += 15;
      }

      yPos += 5;
      doc.font('Helvetica-Bold').text('Total Deductions:', 50, yPos);
      doc.text(`-${formatCurrency(payroll.deductions.totalDeductions)}`, 400, yPos, { align: 'right' });
      doc.moveDown(1.5);

      // Net Salary
      doc.fontSize(18).font('Helvetica-Bold');
      doc.text('Net Salary:', 50, doc.y);
      doc.text(formatCurrency(payroll.netSalary), 400, doc.y, { align: 'right' });
      doc.moveDown(2);

      // Footer
      doc.fontSize(10).font('Helvetica');
      doc.text(`Status: ${payroll.status.toUpperCase()}`, 50, doc.y);
      if (payroll.approvedBy) {
        doc.text(`Approved By: ${payroll.approvedBy.name}`, 50, doc.y + 15);
      }
      if (payroll.paidAt) {
        doc.text(`Paid On: ${new Date(payroll.paidAt).toLocaleDateString()}`, 50, doc.y + 15);
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * @desc    Generate and download payslip PDF
 * @route   GET /api/payroll/:id/payslip
 * @access  Private
 */
const generatePayslipPDF = async (req, res) => {
  try {
    const { id } = req.params;

    const payroll = await Payroll.findById(id)
      .populate('employeeId', 'name employeeId email department designation')
      .populate('approvedBy', 'name');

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

    // Generate PDF buffer
    const pdfBuffer = await generatePDFBuffer(payroll);

    // Mark payslip as generated
    payroll.payslipGenerated = true;
    payroll.payslipGeneratedAt = new Date();
    await payroll.save();

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=payslip-${payroll.employeeId.employeeId}-${payroll.month}-${payroll.year}.pdf`
    );

    // Send PDF
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Generate payslip PDF error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating payslip PDF',
      error: error.message
    });
  }
};

module.exports = {
  generatePayslipPDF,
  sendPayslipEmail
};
