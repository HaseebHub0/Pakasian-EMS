import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Calendar, FileText, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { applyLeaveAPI, getLeaveBalanceAPI } from '../services/api';
import toast from 'react-hot-toast';

function LeaveApplication() {
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(false);
  const [leaveBalance, setLeaveBalance] = useState(null);
  const [formData, setFormData] = useState({
    leaveType: 'casual',
    startDate: '',
    endDate: '',
    reason: ''
  });

  useEffect(() => {
    loadLeaveBalance();
  }, []);

  const loadLeaveBalance = async () => {
    try {
      const { data } = await getLeaveBalanceAPI();
      setLeaveBalance(data.data);
    } catch (error) {
      console.error('Failed to load leave balance:', error);
    }
  };

  const calculateDays = () => {
    if (!formData.startDate || !formData.endDate) return 0;
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    const diffTime = end - start;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays > 0 ? diffDays : 0;
  };

  const getAvailableBalance = () => {
    if (!leaveBalance) return 0;
    const key = formData.leaveType === 'casual' ? 'casual' :
               formData.leaveType === 'sick' ? 'sick' :
               formData.leaveType === 'annual' ? 'annual' : 'casual';
    return leaveBalance.available[key] || 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.startDate || !formData.endDate || !formData.reason.trim()) {
      toast.error('Please fill all required fields');
      return;
    }

    const days = calculateDays();
    const available = getAvailableBalance();

    if (days > available) {
      toast.error(`Insufficient leave balance. Available: ${available} days`);
      return;
    }

    setLoading(true);
    try {
      await applyLeaveAPI(formData);
      toast.success('Leave application submitted successfully');
      setFormData({
        leaveType: 'casual',
        startDate: '',
        endDate: '',
        reason: ''
      });
      loadLeaveBalance();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit leave application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Apply for Leave</h1>
          <p className="text-gray-600">Submit your leave application</p>
        </div>

        {/* Leave Balance Cards */}
        {leaveBalance && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600 text-sm">Casual Leave</span>
                <Calendar className="w-5 h-5 text-blue-500" />
              </div>
              <p className="text-2xl font-bold text-gray-800">
                {leaveBalance.available.casual}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {leaveBalance.balance.casual - leaveBalance.used.casual} / {leaveBalance.balance.casual} days
              </p>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600 text-sm">Sick Leave</span>
                <AlertCircle className="w-5 h-5 text-red-500" />
              </div>
              <p className="text-2xl font-bold text-gray-800">
                {leaveBalance.available.sick}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {leaveBalance.balance.sick - leaveBalance.used.sick} / {leaveBalance.balance.sick} days
              </p>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600 text-sm">Annual Leave</span>
                <FileText className="w-5 h-5 text-green-500" />
              </div>
              <p className="text-2xl font-bold text-gray-800">
                {leaveBalance.available.annual}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {leaveBalance.balance.annual - leaveBalance.used.annual} / {leaveBalance.balance.annual} days
              </p>
            </div>
          </div>
        )}

        {/* Application Form */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Leave Type *
              </label>
              <select
                value={formData.leaveType}
                onChange={(e) => setFormData({ ...formData, leaveType: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="casual">Casual Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="annual">Annual Leave</option>
                <option value="emergency">Emergency Leave</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date *
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date *
                </label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  min={formData.startDate || new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            {formData.startDate && formData.endDate && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 text-blue-800">
                  <Clock className="w-5 h-5" />
                  <span className="font-medium">
                    Total Days: {calculateDays()} day(s)
                  </span>
                </div>
                {calculateDays() > getAvailableBalance() && (
                  <p className="text-red-600 text-sm mt-2">
                    ⚠️ Insufficient balance. Available: {getAvailableBalance()} days
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason *
              </label>
              <textarea
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                rows={4}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Please provide a reason for your leave application..."
                required
              />
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading || calculateDays() > getAvailableBalance()}
                className="flex-1 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4" />
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default LeaveApplication;

