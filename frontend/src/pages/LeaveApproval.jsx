import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, User, Calendar, FileText, AlertCircle } from 'lucide-react';
import { getLeavesAPI, approveLeaveAPI } from '../services/api';
import toast from 'react-hot-toast';

function LeaveApproval() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    status: 'pending'
  });

  useEffect(() => {
    loadLeaves();
  }, [filters]);

  const loadLeaves = async () => {
    setLoading(true);
    try {
      const { data } = await getLeavesAPI(filters);
      setLeaves(data.data || []);
    } catch (error) {
      toast.error('Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (leaveId, action, rejectionReason = '') => {
    try {
      await approveLeaveAPI(leaveId, { action, rejectionReason });
      toast.success(`Leave ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
      loadLeaves();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${action} leave`);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const calculateDays = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = end - start;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'approved': return 'text-green-600 bg-green-100';
      case 'rejected': return 'text-red-600 bg-red-100';
      case 'cancelled': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getLeaveTypeColor = (type) => {
    switch (type) {
      case 'casual': return 'bg-blue-100 text-blue-800';
      case 'sick': return 'bg-red-100 text-red-800';
      case 'annual': return 'bg-green-100 text-green-800';
      case 'emergency': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Leave Approval</h1>
          <p className="text-gray-600">Review and approve leave requests</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex gap-4">
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Leave Requests */}
        {loading ? (
          <div className="text-center py-12">Loading...</div>
        ) : leaves.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No leave requests found
          </div>
        ) : (
          <div className="space-y-4">
            {leaves.map((leave) => (
              <div key={leave._id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <User className="w-5 h-5 text-gray-500" />
                      <h3 className="text-xl font-semibold text-gray-800">
                        {leave.employeeId?.name || 'Unknown'}
                      </h3>
                      <span className="text-sm text-gray-500">
                        ({leave.employeeId?.employeeId || 'N/A'})
                      </span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getLeaveTypeColor(leave.leaveType)}`}>
                        {leave.leaveType.charAt(0).toUpperCase() + leave.leaveType.slice(1)}
                      </span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(leave.status)}`}>
                        {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(leave.startDate)} - {formatDate(leave.endDate)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>{leave.totalDays} day(s)</span>
                      </div>
                      {leave.department && (
                        <span className="text-gray-500">{leave.employeeId?.department}</span>
                      )}
                    </div>
                  </div>
                  {leave.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(leave._id, 'approve')}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          const reason = window.prompt('Enter rejection reason:');
                          if (reason) {
                            handleApprove(leave._id, 'reject', reason);
                          }
                        }}
                        className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center gap-2"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-gray-500 mt-1" />
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-1">Reason:</p>
                      <p className="text-sm text-gray-600">{leave.reason}</p>
                    </div>
                  </div>
                </div>

                {leave.approvedBy && (
                  <div className="mt-4 text-sm text-gray-500">
                    {leave.status === 'approved' ? (
                      <span className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        Approved by {leave.approvedBy?.name} on {formatDate(leave.approvedAt)}
                      </span>
                    ) : leave.status === 'rejected' && (
                      <div>
                        <span className="flex items-center gap-2">
                          <XCircle className="w-4 h-4 text-red-600" />
                          Rejected by {leave.approvedBy?.name} on {formatDate(leave.approvedAt)}
                        </span>
                        {leave.rejectionReason && (
                          <p className="mt-2 text-red-600">
                            Reason: {leave.rejectionReason}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {leave.balanceAtApplication && (
                  <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Balance at Application:</span>
                      <p className="font-medium">
                        Casual: {leave.balanceAtApplication.casual}, 
                        Sick: {leave.balanceAtApplication.sick}, 
                        Annual: {leave.balanceAtApplication.annual}
                      </p>
                    </div>
                    {leave.balanceAfterApproval && (
                      <div>
                        <span className="text-gray-500">Balance After Approval:</span>
                        <p className="font-medium">
                          Casual: {leave.balanceAfterApproval.casual}, 
                          Sick: {leave.balanceAfterApproval.sick}, 
                          Annual: {leave.balanceAfterApproval.annual}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default LeaveApproval;

