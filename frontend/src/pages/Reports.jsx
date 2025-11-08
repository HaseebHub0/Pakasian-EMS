import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';
import { 
  getAttendanceReportAPI, 
  getPayrollReportAPI, 
  getLeaveReportAPI,
  getAdvanceReportAPI,
  getOvertimeReportAPI,
  getDepartmentReportAPI,
  exportAttendanceExcelAPI,
  exportPayrollExcelAPI,
  exportLeaveExcelAPI
} from '../services/api';
import toast from 'react-hot-toast';
import { FileText, Download, BarChart3, TrendingUp, Users, Clock, Calendar, DollarSign } from 'lucide-react';

function Reports() {
  const { user } = useSelector((state) => state.auth);
  const [selectedReport, setSelectedReport] = useState('attendance');
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  
  // Filters
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    employeeId: '',
    department: '',
    status: '',
    leaveType: ''
  });

  const isHR = user?.role === 'hr' || user?.role === 'accountant' || user?.role === 'admin';
  const isAccountant = user?.role === 'accountant' || user?.role === 'admin';

  const reportTypes = [
    { id: 'attendance', label: 'Attendance Report', icon: Clock, roles: ['hr', 'admin'] },
    { id: 'payroll', label: 'Payroll Report', icon: DollarSign, roles: ['hr', 'accountant', 'admin'] },
    { id: 'leaves', label: 'Leave Report', icon: Calendar, roles: ['employee', 'hr', 'admin'] },
    { id: 'advances', label: 'Advance Report', icon: DollarSign, roles: ['hr', 'accountant', 'admin'] },
    { id: 'overtime', label: 'Overtime Analysis', icon: TrendingUp, roles: ['hr', 'admin'] },
    { id: 'departments', label: 'Department Analytics', icon: Users, roles: ['hr', 'admin'] }
  ].filter(report => report.roles.includes(user?.role));

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleGenerateReport = async () => {
    try {
      setLoading(true);
      let response;

      const params = { ...filters };
      // Remove empty filters
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null) {
          delete params[key];
        }
      });

      switch (selectedReport) {
        case 'attendance':
          response = await getAttendanceReportAPI(params);
          break;
        case 'payroll':
          response = await getPayrollReportAPI(params);
          break;
        case 'leaves':
          response = await getLeaveReportAPI(params);
          break;
        case 'advances':
          response = await getAdvanceReportAPI(params);
          break;
        case 'overtime':
          response = await getOvertimeReportAPI(params);
          break;
        case 'departments':
          response = await getDepartmentReportAPI(params);
          break;
        default:
          return;
      }

      setReportData(response.data.data);
      toast.success('Report generated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setLoading(true);
      const params = { ...filters };
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null) {
          delete params[key];
        }
      });

      let response;
      let filename;

      switch (selectedReport) {
        case 'attendance':
          response = await exportAttendanceExcelAPI(params);
          filename = `attendance-report-${Date.now()}.xlsx`;
          break;
        case 'payroll':
          response = await exportPayrollExcelAPI(params);
          filename = `payroll-report-${Date.now()}.xlsx`;
          break;
        case 'leaves':
          response = await exportLeaveExcelAPI(params);
          filename = `leave-report-${Date.now()}.xlsx`;
          break;
        default:
          toast.error('Excel export not available for this report');
          return;
      }

      const blob = new Blob([response.data], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Report exported successfully');
    } catch (error) {
      toast.error('Failed to export report');
    } finally {
      setLoading(false);
    }
  };

  const renderReportContent = () => {
    if (!reportData) {
      return (
        <div className="text-center py-12 text-gray-500">
          <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>Select filters and click "Generate Report" to view data</p>
        </div>
      );
    }

    switch (selectedReport) {
      case 'attendance':
        return (
          <div>
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded">
                <p className="text-sm text-gray-600">Total Records</p>
                <p className="text-2xl font-bold">{reportData.summary?.total || 0}</p>
              </div>
              <div className="bg-green-50 p-4 rounded">
                <p className="text-sm text-gray-600">Present</p>
                <p className="text-2xl font-bold">{reportData.summary?.present || 0}</p>
              </div>
              <div className="bg-red-50 p-4 rounded">
                <p className="text-sm text-gray-600">Absent</p>
                <p className="text-2xl font-bold">{reportData.summary?.absent || 0}</p>
              </div>
              <div className="bg-orange-50 p-4 rounded">
                <p className="text-sm text-gray-600">Overtime Hours</p>
                <p className="text-2xl font-bold">{reportData.summary?.totalOvertime || 0}</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Employee</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">In Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Out Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Overtime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {reportData.attendance?.slice(0, 50).map((record) => (
                    <tr key={record._id}>
                      <td className="px-6 py-4 whitespace-nowrap">{new Date(record.date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{record.employeeId?.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded text-xs ${
                          record.status === 'Present' ? 'bg-green-100 text-green-800' :
                          record.status === 'Absent' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {record.inTime ? new Date(record.inTime).toLocaleTimeString() : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {record.outTime ? new Date(record.outTime).toLocaleTimeString() : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">{record.overtime || 0} hrs</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'payroll':
        return (
          <div>
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded">
                <p className="text-sm text-gray-600">Total Payrolls</p>
                <p className="text-2xl font-bold">{reportData.count || 0}</p>
              </div>
              <div className="bg-green-50 p-4 rounded">
                <p className="text-sm text-gray-600">Total Gross</p>
                <p className="text-2xl font-bold">PKR {reportData.totals?.totalGross?.toLocaleString() || 0}</p>
              </div>
              <div className="bg-red-50 p-4 rounded">
                <p className="text-sm text-gray-600">Total Deductions</p>
                <p className="text-2xl font-bold">PKR {reportData.totals?.totalDeductions?.toLocaleString() || 0}</p>
              </div>
              <div className="bg-purple-50 p-4 rounded">
                <p className="text-sm text-gray-600">Total Net</p>
                <p className="text-2xl font-bold">PKR {reportData.totals?.totalNet?.toLocaleString() || 0}</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Period</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Employee</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Gross</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Deductions</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Net Salary</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {reportData.payrolls?.slice(0, 50).map((payroll) => (
                    <tr key={payroll._id}>
                      <td className="px-6 py-4 whitespace-nowrap">{payroll.month}/{payroll.year}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{payroll.employeeId?.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap">PKR {payroll.grossSalary?.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">PKR {payroll.deductions?.totalDeductions?.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap font-semibold">PKR {payroll.netSalary?.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded text-xs ${
                          payroll.status === 'paid' ? 'bg-green-100 text-green-800' :
                          payroll.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {payroll.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'departments':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reportData.map((dept) => (
              <div key={dept.department} className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-xl font-bold mb-4">{dept.department}</h3>
                <div className="space-y-2">
                  <p><strong>Employees:</strong> {dept.employees}</p>
                  <p><strong>Present:</strong> {dept.attendance?.present || 0}</p>
                  <p><strong>Absent:</strong> {dept.attendance?.absent || 0}</p>
                  <p><strong>Overtime:</strong> {dept.attendance?.totalOvertime || 0} hrs</p>
                  <p><strong>Total Payroll:</strong> PKR {dept.payroll?.total?.toLocaleString() || 0}</p>
                </div>
              </div>
            ))}
          </div>
        );

      default:
        return <div className="text-center py-12">Report data will be displayed here</div>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar />
        <div className="p-6 flex-1">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-gray-800">Reports & Analytics</h1>
          </div>

      {/* Report Type Selection */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {reportTypes.map((report) => {
            const Icon = report.icon;
            return (
              <button
                key={report.id}
                onClick={() => {
                  setSelectedReport(report.id);
                  setReportData(null);
                }}
                className={`p-4 rounded-lg border-2 transition ${
                  selectedReport === report.id
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Icon className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm font-medium">{report.label}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <h3 className="font-semibold mb-4">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {(selectedReport === 'attendance' || selectedReport === 'leaves' || selectedReport === 'advances' || selectedReport === 'overtime') && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">Start Date</label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">End Date</label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>
            </>
          )}
          {(selectedReport === 'payroll' || selectedReport === 'departments') && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">Month</label>
                <select
                  value={filters.month}
                  onChange={(e) => handleFilterChange('month', e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                >
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>{new Date(2000, i).toLocaleString('default', { month: 'long' })}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Year</label>
                <input
                  type="number"
                  value={filters.year}
                  onChange={(e) => handleFilterChange('year', parseInt(e.target.value))}
                  className="w-full border rounded-lg px-3 py-2"
                  min="2020"
                  max="2030"
                />
              </div>
            </>
          )}
          {selectedReport === 'leaves' && (
            <div>
              <label className="block text-sm font-medium mb-2">Leave Type</label>
              <select
                value={filters.leaveType}
                onChange={(e) => handleFilterChange('leaveType', e.target.value)}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="">All Types</option>
                <option value="casual">Casual</option>
                <option value="sick">Sick</option>
                <option value="annual">Annual</option>
              </select>
            </div>
          )}
        </div>
        <div className="mt-4 flex gap-2">
          <button
            onClick={handleGenerateReport}
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            <BarChart3 className="w-5 h-5" />
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
          {(selectedReport === 'attendance' || selectedReport === 'payroll' || selectedReport === 'leaves') && (
            <button
              onClick={handleExportExcel}
              disabled={loading || !reportData}
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
            >
              <Download className="w-5 h-5" />
              Export Excel
            </button>
          )}
        </div>
      </div>

      {/* Report Content */}
      <div className="bg-white p-6 rounded-lg shadow">
        {renderReportContent()}
      </div>
        </div>
      </div>
    </div>
  );
}

export default Reports;

