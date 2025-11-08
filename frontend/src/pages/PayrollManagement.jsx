import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  generatePayrollAPI, 
  generateBulkPayrollAPI, 
  getPayrollsAPI, 
  getUsersAPI,
  approvePayrollAPI,
  markPayrollPaidAPI
} from '../services/api';
import toast from 'react-hot-toast';
import { Calendar, Users, DollarSign, CheckCircle, XCircle, Clock, FileText } from 'lucide-react';

function PayrollManagement() {
  const { user } = useSelector((state) => state.auth);
  const [payrolls, setPayrolls] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  
  // Filters
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Generate form
  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [generateMonth, setGenerateMonth] = useState(new Date().getMonth() + 1);
  const [generateYear, setGenerateYear] = useState(new Date().getFullYear());
  const [generateEmployeeId, setGenerateEmployeeId] = useState('');
  const [bulkGenerate, setBulkGenerate] = useState(false);

  const isHR = user?.role === 'hr' || user?.role === 'accountant' || user?.role === 'admin';

  useEffect(() => {
    fetchPayrolls();
    if (isHR) {
      fetchEmployees();
    }
  }, [selectedMonth, selectedYear, selectedEmployee, statusFilter]);

  const fetchPayrolls = async () => {
    try {
      setLoading(true);
      const params = {
        month: selectedMonth,
        year: selectedYear,
        ...(selectedEmployee && { employeeId: selectedEmployee }),
        ...(statusFilter && { status: statusFilter })
      };
      const { data } = await getPayrollsAPI(params);
      setPayrolls(data.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch payrolls');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const { data } = await getUsersAPI({ role: 'employee', status: 'active' });
      setEmployees(data.data || []);
    } catch (error) {
      toast.error('Failed to fetch employees');
    }
  };

  const handleGeneratePayroll = async () => {
    try {
      setGenerating(true);
      if (bulkGenerate) {
        const { data } = await generateBulkPayrollAPI({
          month: generateMonth,
          year: generateYear
        });
        toast.success(`Payroll generated for ${data.data.success.length} employees`);
      } else {
        if (!generateEmployeeId) {
          toast.error('Please select an employee');
          return;
        }
        await generatePayrollAPI({
          employeeId: generateEmployeeId,
          month: generateMonth,
          year: generateYear
        });
        toast.success('Payroll generated successfully');
      }
      setShowGenerateForm(false);
      fetchPayrolls();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate payroll');
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async (id, action) => {
    try {
      await approvePayrollAPI(id, { action });
      toast.success(`Payroll ${action}d successfully`);
      fetchPayrolls();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${action} payroll`);
    }
  };

  const handleMarkPaid = async (id) => {
    try {
      await markPayrollPaidAPI(id, { paymentMethod: 'bank_transfer' });
      toast.success('Payroll marked as paid');
      fetchPayrolls();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to mark payroll as paid');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      draft: 'bg-gray-500',
      pending: 'bg-yellow-500',
      approved: 'bg-blue-500',
      paid: 'bg-green-500',
      rejected: 'bg-red-500'
    };
    return badges[status] || 'bg-gray-500';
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

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Payroll Management</h1>
        {isHR && (
          <button
            onClick={() => setShowGenerateForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Calendar className="w-5 h-5" />
            Generate Payroll
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Month</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="w-full border rounded-lg px-3 py-2"
            >
              {months.map((month, idx) => (
                <option key={idx} value={idx + 1}>{month}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Year</label>
            <input
              type="number"
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="w-full border rounded-lg px-3 py-2"
              min="2020"
              max="2030"
            />
          </div>
          {isHR && (
            <div>
              <label className="block text-sm font-medium mb-2">Employee</label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="">All Employees</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name} ({emp.employeeId})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">All Status</option>
              <option value="draft">Draft</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="paid">Paid</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Generate Form Modal */}
      {showGenerateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-96">
            <h2 className="text-xl font-bold mb-4">Generate Payroll</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Bulk Generate</label>
                <input
                  type="checkbox"
                  checked={bulkGenerate}
                  onChange={(e) => setBulkGenerate(e.target.checked)}
                  className="w-4 h-4"
                />
                <span className="ml-2">Generate for all employees</span>
              </div>
              {!bulkGenerate && (
                <div>
                  <label className="block text-sm font-medium mb-2">Employee</label>
                  <select
                    value={generateEmployeeId}
                    onChange={(e) => setGenerateEmployeeId(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2"
                  >
                    <option value="">Select Employee</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.name} ({emp.employeeId})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-2">Month</label>
                <select
                  value={generateMonth}
                  onChange={(e) => setGenerateMonth(parseInt(e.target.value))}
                  className="w-full border rounded-lg px-3 py-2"
                >
                  {months.map((month, idx) => (
                    <option key={idx} value={idx + 1}>{month}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Year</label>
                <input
                  type="number"
                  value={generateYear}
                  onChange={(e) => setGenerateYear(parseInt(e.target.value))}
                  className="w-full border rounded-lg px-3 py-2"
                  min="2020"
                  max="2030"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleGeneratePayroll}
                  disabled={generating}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {generating ? 'Generating...' : 'Generate'}
                </button>
                <button
                  onClick={() => setShowGenerateForm(false)}
                  className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payroll List */}
      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : payrolls.length === 0 ? (
        <div className="text-center py-8 text-gray-500">No payrolls found</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Gross Salary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Deductions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Net Salary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                {isHR && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {payrolls.map((payroll) => (
                <tr key={payroll._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium">{payroll.employeeId?.name}</div>
                      <div className="text-sm text-gray-500">{payroll.employeeId?.employeeId}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {months[payroll.month - 1]} {payroll.year}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {formatCurrency(payroll.grossSalary)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {formatCurrency(payroll.deductions.totalDeductions)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-semibold">
                    {formatCurrency(payroll.netSalary)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded text-white text-xs ${getStatusBadge(payroll.status)}`}>
                      {payroll.status}
                    </span>
                  </td>
                  {isHR && (
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex gap-2">
                        {payroll.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(payroll._id, 'approve')}
                              className="text-green-600 hover:text-green-800"
                              title="Approve"
                            >
                              <CheckCircle className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleApprove(payroll._id, 'reject')}
                              className="text-red-600 hover:text-red-800"
                              title="Reject"
                            >
                              <XCircle className="w-5 h-5" />
                            </button>
                          </>
                        )}
                        {payroll.status === 'approved' && (
                          <button
                            onClick={() => handleMarkPaid(payroll._id)}
                            className="text-blue-600 hover:text-blue-800"
                            title="Mark as Paid"
                          >
                            <DollarSign className="w-5 h-5" />
                          </button>
                        )}
                        <a
                          href={`/payroll/${payroll._id}`}
                          className="text-blue-600 hover:text-blue-800"
                          title="View Details"
                        >
                          <FileText className="w-5 h-5" />
                        </a>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default PayrollManagement;

