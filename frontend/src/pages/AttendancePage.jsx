import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Clock, CheckCircle, XCircle, Users, Calendar } from 'lucide-react';
import { markAttendanceAPI, getTodayAttendanceAPI, getUsersAPI } from '../services/api';
import toast from 'react-hot-toast';

function AttendancePage() {
  const { user } = useSelector((state) => state.auth);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [todayAttendance, setTodayAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    loadEmployees();
    loadTodayAttendance();
  }, []);

  const loadEmployees = async () => {
    try {
      const { data } = await getUsersAPI({ role: 'employee', status: 'active' });
      setEmployees(data.data || []);
    } catch (error) {
      toast.error('Failed to load employees');
    }
  };

  const loadTodayAttendance = async () => {
    try {
      const { data } = await getTodayAttendanceAPI();
      setTodayAttendance(data.data || []);
    } catch (error) {
      console.error('Failed to load today attendance:', error);
    }
  };

  const handleMarkAttendance = async (type) => {
    if (!selectedEmployee) {
      toast.error('Please select an employee');
      return;
    }

    setMarking(true);
    try {
      const markTime = new Date().toISOString();
      await markAttendanceAPI({
        employeeId: selectedEmployee,
        type, // 'in' or 'out'
        date: selectedDate,
        time: markTime
      });

      toast.success(`Attendance ${type === 'in' ? 'marked in' : 'marked out'} successfully`);
      setSelectedEmployee('');
      loadTodayAttendance();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setMarking(false);
    }
  };

  const getEmployeeAttendance = (employeeId) => {
    return todayAttendance.find(a => a.employeeId?._id === employeeId);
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
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Attendance Management</h1>
          <p className="text-gray-600">Mark employee attendance manually</p>
        </div>

        {/* Mark Attendance Card */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Mark Attendance
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Employee
              </label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose an employee...</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name} ({emp.employeeId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                onClick={() => handleMarkAttendance('in')}
                disabled={marking || !selectedEmployee}
                className="flex-1 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Mark In
              </button>
              <button
                onClick={() => handleMarkAttendance('out')}
                disabled={marking || !selectedEmployee}
                className="flex-1 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                Mark Out
              </button>
            </div>
          </div>

          {selectedEmployee && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-700">
                <strong>Current Time:</strong> {new Date().toLocaleString()}
              </p>
            </div>
          )}
        </div>

        {/* Today's Attendance List */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Today's Attendance ({new Date().toLocaleDateString()})
          </h2>

          {todayAttendance.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No attendance records for today</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Employee</th>
                    <th className="text-left p-3">Employee ID</th>
                    <th className="text-left p-3">In Time</th>
                    <th className="text-left p-3">Out Time</th>
                    <th className="text-left p-3">Status</th>
                    <th className="text-left p-3">Late By</th>
                    <th className="text-left p-3">Overtime</th>
                  </tr>
                </thead>
                <tbody>
                  {todayAttendance.map((attendance) => (
                    <tr key={attendance._id} className="border-b hover:bg-gray-50">
                      <td className="p-3">{attendance.employeeId?.name || '-'}</td>
                      <td className="p-3">{attendance.employeeId?.employeeId || '-'}</td>
                      <td className="p-3">{formatTime(attendance.inTime)}</td>
                      <td className="p-3">{formatTime(attendance.outTime)}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(attendance.status)}`}>
                          {attendance.status}
                        </span>
                      </td>
                      <td className="p-3">
                        {attendance.lateBy > 0 ? `${attendance.lateBy} min` : '-'}
                      </td>
                      <td className="p-3">
                        {attendance.overtime > 0 ? `${attendance.overtime} hrs` : '-'}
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

export default AttendancePage;

