import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { DollarSign, Calendar, FileText, CheckCircle, XCircle, TrendingDown } from 'lucide-react';
import { getAdvancesAPI } from '../services/api';
import toast from 'react-hot-toast';

function AdvanceManagement() {
  const { user } = useSelector((state) => state.auth);
  const [advances, setAdvances] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    status: ''
  });

  useEffect(() => {
    loadAdvances();
  }, [filters]);

  const loadAdvances = async () => {
    setLoading(true);
    try {
      const { data } = await getAdvancesAPI(filters);
      setAdvances(data.data || []);
    } catch (error) {
      toast.error('Failed to load advance requests');
    } finally {
      setLoading(false);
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

  const stats = {
    pending: advances.filter(a => a.status === 'pending').length,
    approved: advances.filter(a => a.status === 'approved').length,
    disbursed: advances.filter(a => a.status === 'disbursed').length,
    completed: advances.filter(a => a.status === 'completed').length,
    totalRequested: advances.reduce((sum, a) => sum + (a.requestedAmount || 0), 0),
    totalRemaining: advances.filter(a => a.status === 'disbursed').reduce((sum, a) => sum + (a.remainingAmount || 0), 0)
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Advance Management</h1>
          <p className="text-gray-600">View and track your advance payment requests</p>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Pending</p>
                <p className="text-3xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <FileText className="w-12 h-12 text-yellow-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Disbursed</p>
                <p className="text-3xl font-bold text-green-600">{stats.disbursed}</p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Requested</p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency(stats.totalRequested)}
                </p>
              </div>
              <DollarSign className="w-12 h-12 text-blue-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Remaining</p>
                <p className="text-2xl font-bold text-orange-600">
                  {formatCurrency(stats.totalRemaining)}
                </p>
              </div>
              <TrendingDown className="w-12 h-12 text-orange-500" />
            </div>
          </div>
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
              <option value="disbursed">Disbursed</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
            <button
              onClick={loadAdvances}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Advances Table */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Advance History</h2>

          {loading ? (
            <div className="text-center py-12">Loading...</div>
          ) : advances.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No advance requests found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Date</th>
                    <th className="text-left p-3">Amount</th>
                    <th className="text-left p-3">Status</th>
                    <th className="text-left p-3">Installments</th>
                    <th className="text-left p-3">Paid</th>
                    <th className="text-left p-3">Remaining</th>
                    <th className="text-left p-3">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {advances.map((advance) => (
                    <tr key={advance._id} className="border-b hover:bg-gray-50">
                      <td className="p-3">{formatDate(advance.createdAt)}</td>
                      <td className="p-3 font-medium">
                        {formatCurrency(advance.requestedAmount || advance.amount)} PKR
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(advance.status)}`}>
                          {advance.status.charAt(0).toUpperCase() + advance.status.slice(1)}
                        </span>
                      </td>
                      <td className="p-3">
                        {advance.deductionSchedule?.totalInstallments || '-'} 
                        {advance.deductionSchedule?.deductionType && ` (${advance.deductionSchedule.deductionType})`}
                      </td>
                      <td className="p-3">
                        {formatCurrency(advance.paidAmount)} PKR
                        {advance.installmentsPaid > 0 && (
                          <span className="text-xs text-gray-500 block">
                            ({advance.installmentsPaid} paid)
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        {formatCurrency(advance.remainingAmount || advance.amount)} PKR
                      </td>
                      <td className="p-3">
                        <span className="text-sm text-gray-600 truncate block max-w-xs">
                          {advance.reason}
                        </span>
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

export default AdvanceManagement;

