import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Clock, Calendar, DollarSign, Receipt, Users, FileText, CheckCircle } from 'lucide-react';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';
import { 
  getUsersAPI, 
  getTodayAttendanceAPI, 
  getLeavesAPI, 
  getPayrollsAPI,
  getDashboardStatsAPI
} from '../services/api';
import toast from 'react-hot-toast';

function Dashboard() {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  const [stats, setStats] = useState({
    totalEmployees: 0,
    todayAttendance: 0,
    pendingLeaves: 0,
    pendingAdvances: 0,
    myAttendance: null,
    myLeaves: 0,
    myPayrolls: 0
  });
  const [loading, setLoading] = useState(true);

  const isHR = user?.role === 'hr' || user?.role === 'accountant' || user?.role === 'admin';
  const isEmployee = user?.role === 'employee';

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Use the new dashboard stats API
      const { data } = await getDashboardStatsAPI();
      setStats(data.data || {});
    } catch (error) {
      console.error('Dashboard data fetch error:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAction = (action) => {
    switch (action) {
      case 'attendance':
        navigate('/attendance');
        break;
      case 'leave':
        navigate('/leaves/apply');
        break;
      case 'advance':
        navigate('/advances/request');
        break;
      case 'payslip':
        navigate('/payroll');
        break;
      case 'employees':
        navigate('/employees');
        break;
      case 'approvals':
        navigate('/leaves/approval');
        break;
      default:
        break;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar />
        
        {/* Main Content */}
        <div className="p-8 flex-1">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-bold mb-6">Welcome, {user?.name}!</h2>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {isHR ? (
              <>
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/employees')}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-700">Total Employees</h3>
                      <p className="text-4xl font-bold text-blue-600">{stats.employees?.total || stats.employees?.active || 0}</p>
                      <p className="text-sm text-gray-500 mt-1">Active: {stats.employees?.active || 0}</p>
                    </div>
                    <Users className="w-12 h-12 text-blue-600 opacity-50" />
                  </div>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/attendance/reports')}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-700">Today's Attendance</h3>
                      <p className="text-4xl font-bold text-green-600">{stats.attendance?.today || 0}</p>
                      <p className="text-sm text-gray-500 mt-1">Present: {stats.attendance?.present || 0}</p>
                    </div>
                    <Clock className="w-12 h-12 text-green-600 opacity-50" />
                  </div>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/leaves/approval')}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-700">Pending Leaves</h3>
                      <p className="text-4xl font-bold text-orange-600">{stats.leaves?.pending || 0}</p>
                    </div>
                    <FileText className="w-12 h-12 text-orange-600 opacity-50" />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-700">Today's Status</h3>
                      <p className="text-2xl font-bold text-green-600">
                        {stats.attendance?.today?.status || 'Not Marked'}
                      </p>
                      {stats.attendance?.today?.inTime && (
                        <p className="text-sm text-gray-500 mt-1">
                          In: {new Date(stats.attendance.today.inTime).toLocaleTimeString()}
                        </p>
                      )}
                    </div>
                    <Clock className="w-12 h-12 text-green-600 opacity-50" />
                  </div>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/leaves')}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-700">Pending Leaves</h3>
                      <p className="text-4xl font-bold text-orange-600">{stats.leaves?.pending || 0}</p>
                    </div>
                    <FileText className="w-12 h-12 text-orange-600 opacity-50" />
                  </div>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/payroll')}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-700">My Payrolls</h3>
                      <p className="text-4xl font-bold text-indigo-600">{stats.payroll?.total || 0}</p>
                    </div>
                    <Receipt className="w-12 h-12 text-indigo-600 opacity-50" />
                  </div>
                </div>
              </>
            )}
            </div>

            {/* Quick Actions */}
            <div className="mt-8 bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-4">Quick Actions</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {isHR ? (
                  <>
                    <button 
                      onClick={() => handleQuickAction('attendance')}
                      className="p-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center justify-center gap-2"
                    >
                      <Clock className="w-5 h-5" />
                      Mark Attendance
                    </button>
                    <button 
                      onClick={() => handleQuickAction('approvals')}
                      className="p-4 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-5 h-5" />
                      Approve Leaves
                    </button>
                    <button 
                      onClick={() => handleQuickAction('employees')}
                      className="p-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition flex items-center justify-center gap-2"
                    >
                      <Users className="w-5 h-5" />
                      Manage Employees
                    </button>
                    <button 
                      onClick={() => handleQuickAction('payslip')}
                      className="p-4 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition flex items-center justify-center gap-2"
                    >
                      <Receipt className="w-5 h-5" />
                      Payroll
                    </button>
                  </>
                ) : (
                  <>
                    <button 
                      onClick={() => handleQuickAction('attendance')}
                      className="p-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center justify-center gap-2"
                    >
                      <Clock className="w-5 h-5" />
                      Mark Attendance
                    </button>
                    <button 
                      onClick={() => handleQuickAction('leave')}
                      className="p-4 bg-green-500 text-white rounded-lg hover:bg-green-600 transition flex items-center justify-center gap-2"
                    >
                      <Calendar className="w-5 h-5" />
                      Apply Leave
                    </button>
                    <button 
                      onClick={() => handleQuickAction('advance')}
                      className="p-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition flex items-center justify-center gap-2"
                    >
                      <DollarSign className="w-5 h-5" />
                      Request Advance
                    </button>
                    <button 
                      onClick={() => handleQuickAction('payslip')}
                      className="p-4 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition flex items-center justify-center gap-2"
                    >
                      <Receipt className="w-5 h-5" />
                      View Payslip
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
