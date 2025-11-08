import React, { useState, useEffect } from 'react';
import { Calendar, TrendingUp, Clock, UserCheck, UserX, FileDown } from 'lucide-react';
import { getAttendanceAPI, getAttendanceStatsAPI } from '../services/api';
import toast from 'react-hot-toast';

function AttendanceDashboard() {
  const [attendance, setAttendance] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    status: ''
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [attendanceRes, statsRes] = await Promise.all([
        getAttendanceAPI(filters),
        getAttendanceStatsAPI(filters)
      ]);
      setAttendance(attendanceRes.data.data || []);
      setStats(statsRes.data.data || {});
    } catch (error) {
      toast.error('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Present': return 'text-green-600 bg-green-100';
      case 'Late': return 'text-orange-600 bg-orange-100';
      case 'Absent': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Attendance Dashboard</h1>
          <p className="text-gray-600">View and analyze attendance records</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Status</option>
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Absent">Absent</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={loadData}
                className="w-full bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Total Records</p>
                  <p className="text-3xl font-bold text-gray-800">{stats.total || 0}</p>
                </div>
                <Calendar className="w-12 h-12 text-blue-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Present</p>
                  <p className="text-3xl font-bold text-green-600">{stats.present || 0}</p>
                </div>
                <UserCheck className="w-12 h-12 text-green-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Late</p>
                  <p className="text-3xl font-bold text-orange-600">{stats.late || 0}</p>
                </div>
                <Clock className="w-12 h-12 text-orange-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Absent</p>
                  <p className="text-3xl font-bold text-red-600">{stats.absent || 0}</p>
                </div>
                <UserX className="w-12 h-12 text-red-500" />
              </div>
            </div>
          </div>
        )}

        {/* Additional Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center gap-4">
                <TrendingUp className="w-12 h-12 text-purple-500" />
                <div>
                  <p className="text-gray-600 text-sm">Total Overtime</p>
                  <p className="text-2xl font-bold text-gray-800">
                    {stats.totalOvertime ? stats.totalOvertime.toFixed(2) : 0} hrs
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center gap-4">
                <Clock className="w-12 h-12 text-blue-500" />
                <div>
                  <p className="text-gray-600 text-sm">Average Late</p>
                  <p className="text-2xl font-bold text-gray-800">
                    {stats.averageLate ? stats.averageLate.toFixed(0) : 0} min
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Attendance Table */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Attendance Records</h2>
            <button className="flex items-center gap-2 text-blue-600 hover:text-blue-800">
              <FileDown className="w-4 h-4" />
              Export
            </button>
          </div>

          {loading ? (
            <div className="text-center py-12">Loading...</div>
          ) : attendance.length === 0 ? (
            <div className="text-center py-12 text-gray-500">No attendance records found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Date</th>
                    <th className="text-left p-3">Employee</th>
                    <th className="text-left p-3">Employee ID</th>
                    <th className="text-left p-3">Shift</th>
                    <th className="text-left p-3">In Time</th>
                    <th className="text-left p-3">Out Time</th>
                    <th className="text-left p-3">Status</th>
                    <th className="text-left p-3">Late By</th>
                    <th className="text-left p-3">Overtime</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.map((record) => (
                    <tr key={record._id} className="border-b hover:bg-gray-50">
                      <td className="p-3">{formatDate(record.date)}</td>
                      <td className="p-3">{record.employeeId?.name || '-'}</td>
                      <td className="p-3">{record.employeeId?.employeeId || '-'}</td>
                      <td className="p-3">{record.shiftId?.shiftName || '-'}</td>
                      <td className="p-3">{formatTime(record.inTime)}</td>
                      <td className="p-3">{formatTime(record.outTime)}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(record.status)}`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="p-3">
                        {record.lateBy > 0 ? `${record.lateBy} min` : '-'}
                      </td>
                      <td className="p-3">
                        {record.overtime > 0 ? `${record.overtime} hrs` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AttendanceDashboard;

