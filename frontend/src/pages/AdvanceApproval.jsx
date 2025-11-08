import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, DollarSign, User, Calendar, FileText, TrendingDown } from 'lucide-react';
import { getPendingDashboardAPI, approveAdvanceAPI, disburseAdvanceAPI } from '../services/api';
import toast from 'react-hot-toast';

function AdvanceApproval() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const { data } = await getPendingDashboardAPI();
      setDashboardData(data.data);
    } catch (error) {
      toast.error('Failed to load advance dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (advanceId, action, rejectionReason = '', disbursementMethod = '') => {
    try {
      await approveAdvanceAPI(advanceId, { action, rejectionReason, disbursementMethod });
      toast.success(`Advance ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
      loadDashboard();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${action} advance`);
    }
  };

  const handleDisburse = async (advanceId) => {
    try {
      await disburseAdvanceAPI(advanceId);
      toast.success('Advance marked as disbursed');
      loadDashboard();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to disburse advance');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return amount?.toLocaleString() || '0';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'approved': return 'text-blue-600 bg-blue-100';
      case 'rejected': return 'text-red-600 bg-red-100';
      case 'disbursed': return 'text-green-600 bg-green-100';
      case 'completed': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Advance Approval</h1>
          <p className="text-gray-600">Review and approve advance payment requests</p>
        </div>

        {/* Statistics */}
        {dashboardData?.stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Pending Requests</p>
                  <p className="text-3xl font-bold text-yellow-600">
                    {dashboardData.stats.pending || 0}
                  </p>
                </div>
                <FileText className="w-12 h-12 text-yellow-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Approved</p>
                  <p className="text-3xl font-bold text-blue-600">
                    {dashboardData.stats.approved || 0}
                  </p>
                </div>
                <CheckCircle className="w-12 h-12 text-blue-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Pending Amount</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {formatCurrency(dashboardData.stats.totalPendingAmount)}
                  </p>
                </div>
                <DollarSign className="w-12 h-12 text-orange-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Approved Amount</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatCurrency(dashboardData.stats.totalApprovedAmount)}
                  </p>
                </div>
                <TrendingDown className="w-12 h-12 text-green-500" />
              </div>
            </div>
          </div>
        )}

        {/* Pending Advances */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Pending Requests</h2>
          {dashboardData?.pendingAdvances?.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No pending advance requests</p>
          ) : (
            <div className="space-y-4">
              {dashboardData?.pendingAdvances?.map((advance) => (
                <div key={advance._id} className="border rounded-lg p-6 hover:bg-gray-50">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <User className="w-5 h-5 text-gray-500" />
                        <h3 className="text-xl font-semibold text-gray-800">
                          {advance.employeeId?.name || 'Unknown'}
                        </h3>
                        <span className="text-sm text-gray-500">
                          ({advance.employeeId?.employeeId || 'N/A'})
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(advance.status)}`}>
                          {advance.status.charAt(0).toUpperCase() + advance.status.slice(1)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                        <div>
                          <span className="font-medium">Amount:</span> {formatCurrency(advance.requestedAmount)} PKR
                        </div>
                        <div>
                          <span className="font-medium">Salary:</span> {formatCurrency(advance.employeeId?.baseSalary)} PKR
                        </div>
                        <div>
                          <span className="font-medium">Installments:</span> {advance.deductionSchedule?.totalInstallments || 'N/A'}
                        </div>
                        <div>
                          <span className="font-medium">Type:</span> {advance.deductionSchedule?.deductionType || 'monthly'}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          const method = window.prompt('Enter disbursement method (bank_transfer/cash/cheque):', 'bank_transfer');
                          if (method) {
                            handleApprove(advance._id, 'approve', '', method);
                          }
                        }}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          const reason = window.prompt('Enter rejection reason:');
                          if (reason) {
                            handleApprove(advance._id, 'reject', reason);
                          }
                        }}
                        className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center gap-2"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex items-start gap-2">
                      <FileText className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm font-medium text-gray-700 mb-1">Reason:</p>
                        <p className="text-sm text-gray-600">{advance.reason}</p>
                      </div>
                    </div>
                  </div>

                  {advance.deductionSchedule && (
                    <div className="mt-4 text-sm text-gray-600">
                      <p className="font-medium mb-1">Deduction Schedule:</p>
                      <p>
                        {advance.deductionSchedule.totalInstallments} installments of {formatCurrency(advance.deductionSchedule.installmentAmount)} PKR
                        {' '}({advance.deductionSchedule.deductionType})
                      </p>
                      {advance.deductionSchedule.startMonth && (
                        <p className="text-xs text-gray-500 mt-1">
                          Start: {formatDate(advance.deductionSchedule.startMonth)} | 
                          End: {formatDate(advance.deductionSchedule.endMonth)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Approved Advances (Ready for Disbursement) */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Approved Advances (Ready for Disbursement)</h2>
          {dashboardData?.approvedAdvances?.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No approved advances pending disbursement</p>
          ) : (
            <div className="space-y-4">
              {dashboardData?.approvedAdvances?.map((advance) => (
                <div key={advance._id} className="border rounded-lg p-6 hover:bg-gray-50">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">
                        {advance.employeeId?.name || 'Unknown'}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Amount: {formatCurrency(advance.amount)} PKR | 
                        Requested: {formatDate(advance.createdAt)} | 
                        Approved: {formatDate(advance.approvedAt)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDisburse(advance._id)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                    >
                      <DollarSign className="w-4 h-4" />
                      Mark as Disbursed
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdvanceApproval;

