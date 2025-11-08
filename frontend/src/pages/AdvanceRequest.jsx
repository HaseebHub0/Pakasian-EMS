import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { DollarSign, Calendar, FileText, AlertCircle, TrendingUp } from 'lucide-react';
import { requestAdvanceAPI, getAdvancesAPI, getUsersAPI } from '../services/api';
import toast from 'react-hot-toast';

function AdvanceRequest() {
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(false);
  const [employeeInfo, setEmployeeInfo] = useState(null);
  const [pendingAdvances, setPendingAdvances] = useState([]);
  const [formData, setFormData] = useState({
    amount: '',
    reason: '',
    deductionType: 'monthly',
    totalInstallments: 3
  });

  useEffect(() => {
    loadEmployeeInfo();
    loadPendingAdvances();
  }, []);

  const loadEmployeeInfo = async () => {
    try {
      const { data } = await getUsersAPI({ employeeId: user.id });
      if (data.data && data.data.length > 0) {
        setEmployeeInfo(data.data[0]);
      }
    } catch (error) {
      console.error('Failed to load employee info:', error);
    }
  };

  const loadPendingAdvances = async () => {
    try {
      const { data } = await getAdvancesAPI({ status: 'pending,approved,disbursed' });
      setPendingAdvances(data.data || []);
    } catch (error) {
      console.error('Failed to load pending advances:', error);
    }
  };

  const calculateMaxLimit = () => {
    if (!employeeInfo || !employeeInfo.baseSalary) return 0;
    return Math.floor(employeeInfo.baseSalary * 2.5);
  };

  const calculateTotalPending = () => {
    return pendingAdvances.reduce((sum, adv) => sum + (adv.remainingAmount || adv.amount), 0);
  };

  const getAvailableLimit = () => {
    const maxLimit = calculateMaxLimit();
    const pending = calculateTotalPending();
    return Math.max(0, maxLimit - pending);
  };

  const calculateInstallmentAmount = () => {
    if (!formData.amount || !formData.totalInstallments) return 0;
    return Math.floor(formData.amount / formData.totalInstallments);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.amount || !formData.reason.trim()) {
      toast.error('Please fill all required fields');
      return;
    }

    const amount = parseFloat(formData.amount);
    const availableLimit = getAvailableLimit();

    if (amount > availableLimit) {
      toast.error(`Amount exceeds available limit. Available: ${availableLimit.toLocaleString()}`);
      return;
    }

    if (amount <= 0) {
      toast.error('Amount must be greater than 0');
      return;
    }

    setLoading(true);
    try {
      await requestAdvanceAPI({
        amount,
        reason: formData.reason,
        deductionType: formData.deductionType,
        totalInstallments: parseInt(formData.totalInstallments)
      });
      toast.success('Advance request submitted successfully');
      setFormData({
        amount: '',
        reason: '',
        deductionType: 'monthly',
        totalInstallments: 3
      });
      loadPendingAdvances();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit advance request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Request Advance</h1>
          <p className="text-gray-600">Submit your advance payment request</p>
        </div>

        {/* Advance Limit Info */}
        {employeeInfo && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Monthly Salary</p>
                  <p className="text-2xl font-bold text-gray-800">
                    {employeeInfo.baseSalary?.toLocaleString() || 'N/A'}
                  </p>
                </div>
                <DollarSign className="w-12 h-12 text-blue-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Max Advance Limit</p>
                  <p className="text-2xl font-bold text-green-600">
                    {calculateMaxLimit().toLocaleString()}
                  </p>
                </div>
                <TrendingUp className="w-12 h-12 text-green-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Available Limit</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {getAvailableLimit().toLocaleString()}
                  </p>
                </div>
                <AlertCircle className="w-12 h-12 text-purple-500" />
              </div>
            </div>
          </div>
        )}

        {/* Pending Advances */}
        {pendingAdvances.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Pending Advances</h2>
            <div className="space-y-2">
              {pendingAdvances.map((advance) => (
                <div key={advance._id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <div>
                    <span className="font-medium">{advance.amount?.toLocaleString()}</span>
                    <span className="text-sm text-gray-500 ml-2">
                      ({advance.status}) - Remaining: {advance.remainingAmount?.toLocaleString() || advance.amount?.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Request Form */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Requested Amount (PKR) *
              </label>
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                min="1"
                max={getAvailableLimit()}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter amount"
                required
              />
              {formData.amount && (
                <p className="text-sm text-gray-500 mt-1">
                  Available limit: {getAvailableLimit().toLocaleString()} PKR
                </p>
              )}
              {formData.amount && parseFloat(formData.amount) > getAvailableLimit() && (
                <p className="text-sm text-red-600 mt-1">
                  Amount exceeds available limit
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deduction Type
                </label>
                <select
                  value={formData.deductionType}
                  onChange={(e) => setFormData({ ...formData, deductionType: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="monthly">Monthly</option>
                  <option value="biweekly">Bi-weekly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Number of Installments
                </label>
                <input
                  type="number"
                  value={formData.totalInstallments}
                  onChange={(e) => setFormData({ ...formData, totalInstallments: e.target.value })}
                  min="1"
                  max="12"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            {formData.amount && formData.totalInstallments && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 text-blue-800">
                  <Calendar className="w-5 h-5" />
                  <span className="font-medium">
                    Estimated Installment Amount: {calculateInstallmentAmount().toLocaleString()} PKR per {formData.deductionType === 'monthly' ? 'month' : formData.deductionType === 'biweekly' ? '2 weeks' : 'week'}
                  </span>
                </div>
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
                placeholder="Please provide a reason for your advance request..."
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading || !formData.amount || parseFloat(formData.amount) > getAvailableLimit()}
              className="w-full bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AdvanceRequest;

