import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { getPayrollAPI, downloadPayslipAPI, sendPayslipEmailAPI } from '../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Download, Mail } from 'lucide-react';

function PayslipView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [payroll, setPayroll] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPayroll();
  }, [id]);

  const fetchPayroll = async () => {
    try {
      setLoading(true);
      const { data } = await getPayrollAPI(id);
      setPayroll(data.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch payroll');
      navigate('/payroll');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPayslip = async () => {
    try {
      const response = await downloadPayslipAPI(id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `payslip-${payroll.employeeId?.employeeId}-${payroll.month}-${payroll.year}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Payslip downloaded successfully');
    } catch (error) {
      toast.error('Failed to download payslip');
    }
  };

  const handleSendEmail = async () => {
    try {
      await sendPayslipEmailAPI(id);
      toast.success('Payslip sent via email successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send payslip via email');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR'
    }).format(amount);
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  if (loading) {
    return <div className="p-6 text-center">Loading...</div>;
  }

  if (!payroll) {
    return <div className="p-6 text-center">Payroll not found</div>;
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <button
          onClick={() => navigate('/payroll')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Payroll
        </button>
      </div>

      {/* Payslip */}
      <div className="bg-white rounded-lg shadow-lg p-8">
        {/* Header */}
        <div className="border-b-2 border-gray-300 pb-6 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">PAYSLIP</h1>
              <p className="text-gray-600 mt-2">
                {months[payroll.month - 1]} {payroll.year}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">Employee ID</p>
              <p className="font-semibold">{payroll.employeeId?.employeeId}</p>
            </div>
          </div>
        </div>

        {/* Employee Info */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="font-semibold text-gray-700 mb-2">Employee Details</h3>
            <p className="text-gray-600">{payroll.employeeId?.name}</p>
            <p className="text-gray-600">{payroll.employeeId?.email}</p>
            <p className="text-gray-600">{payroll.employeeId?.department}</p>
            <p className="text-gray-600">{payroll.employeeId?.designation}</p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-700 mb-2">Payroll Details</h3>
            <p className="text-gray-600">Base Salary: {formatCurrency(payroll.baseSalary)}</p>
            <p className="text-gray-600">Working Days: {payroll.workingDays}</p>
            <p className="text-gray-600">Per Day Salary: {formatCurrency(payroll.perDaySalary)}</p>
          </div>
        </div>

        {/* Attendance Summary */}
        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <h3 className="font-semibold text-gray-700 mb-3">Attendance Summary</h3>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Present:</span>
              <span className="ml-2 font-semibold">{payroll.attendanceSummary.present} days</span>
            </div>
            <div>
              <span className="text-gray-600">Absent:</span>
              <span className="ml-2 font-semibold">{payroll.attendanceSummary.absent} days</span>
            </div>
            <div>
              <span className="text-gray-600">Leave:</span>
              <span className="ml-2 font-semibold">{payroll.attendanceSummary.leave} days</span>
            </div>
            <div>
              <span className="text-gray-600">Late:</span>
              <span className="ml-2 font-semibold">{payroll.attendanceSummary.late} days</span>
            </div>
            <div>
              <span className="text-gray-600">Half Day:</span>
              <span className="ml-2 font-semibold">{payroll.attendanceSummary.halfDay} days</span>
            </div>
            <div>
              <span className="text-gray-600">Overtime:</span>
              <span className="ml-2 font-semibold">{payroll.attendanceSummary.overtimeHours} hours</span>
            </div>
          </div>
        </div>

        {/* Earnings */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-700 mb-3">Earnings</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Present Days Salary:</span>
              <span className="font-semibold">{formatCurrency(payroll.earnings.presentDaysSalary)}</span>
            </div>
            {payroll.earnings.overtimeAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600">Overtime ({payroll.earnings.overtimeHours} hrs):</span>
                <span className="font-semibold">{formatCurrency(payroll.earnings.overtimeAmount)}</span>
              </div>
            )}
            {payroll.earnings.allowances.transport > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600">Transport Allowance:</span>
                <span className="font-semibold">{formatCurrency(payroll.earnings.allowances.transport)}</span>
              </div>
            )}
            {payroll.earnings.allowances.housing > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600">Housing Allowance:</span>
                <span className="font-semibold">{formatCurrency(payroll.earnings.allowances.housing)}</span>
              </div>
            )}
            {payroll.earnings.allowances.medical > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600">Medical Allowance:</span>
                <span className="font-semibold">{formatCurrency(payroll.earnings.allowances.medical)}</span>
              </div>
            )}
            <div className="border-t pt-2 mt-2 flex justify-between font-bold text-lg">
              <span>Gross Salary:</span>
              <span>{formatCurrency(payroll.grossSalary)}</span>
            </div>
          </div>
        </div>

        {/* Deductions */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-700 mb-3">Deductions</h3>
          <div className="space-y-2">
            {payroll.deductions.absentDeductions > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600">Absent Deductions:</span>
                <span className="font-semibold text-red-600">-{formatCurrency(payroll.deductions.absentDeductions)}</span>
              </div>
            )}
            {payroll.deductions.latePenalties > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600">Late Penalties:</span>
                <span className="font-semibold text-red-600">-{formatCurrency(payroll.deductions.latePenalties)}</span>
              </div>
            )}
            {payroll.deductions.advances > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600">Advance Deductions:</span>
                <span className="font-semibold text-red-600">-{formatCurrency(payroll.deductions.advances)}</span>
              </div>
            )}
            {payroll.deductions.tax > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600">Tax:</span>
                <span className="font-semibold text-red-600">-{formatCurrency(payroll.deductions.tax)}</span>
              </div>
            )}
            <div className="border-t pt-2 mt-2 flex justify-between font-bold text-lg">
              <span>Total Deductions:</span>
              <span className="text-red-600">-{formatCurrency(payroll.deductions.totalDeductions)}</span>
            </div>
          </div>
        </div>

        {/* Net Salary */}
        <div className="bg-blue-50 p-6 rounded-lg mb-6">
          <div className="flex justify-between items-center">
            <span className="text-xl font-bold text-gray-800">Net Salary:</span>
            <span className="text-3xl font-bold text-blue-600">{formatCurrency(payroll.netSalary)}</span>
          </div>
        </div>

        {/* Status */}
        <div className="flex justify-between items-center pt-6 border-t">
          <div>
            <p className="text-sm text-gray-600">Status: <span className="font-semibold capitalize">{payroll.status}</span></p>
            {payroll.approvedBy && (
              <p className="text-sm text-gray-600">Approved By: {payroll.approvedBy?.name}</p>
            )}
            {payroll.paidAt && (
              <p className="text-sm text-gray-600">Paid On: {new Date(payroll.paidAt).toLocaleDateString()}</p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleDownloadPayslip}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              <Download className="w-5 h-5" />
              Download PDF
            </button>
            {(user?.role === 'hr' || user?.role === 'accountant' || user?.role === 'admin') && (
              <button
                onClick={handleSendEmail}
                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                <Mail className="w-5 h-5" />
                Send Email
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PayslipView;

