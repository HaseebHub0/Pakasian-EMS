import axios from 'axios';

// Use proxy in development, direct URL in production
const getBaseURL = () => {
  if (import.meta.env.DEV) {
    // In development, use proxy (no /api prefix needed)
    return '/api';
  }
  // In production, use full URL
  return import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
};

const API = axios.create({
  baseURL: getBaseURL(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests automatically
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle response errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      // Only redirect if not already on login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const loginAPI = (credentials) => API.post('/auth/login', credentials);
export const registerAPI = (userData) => API.post('/auth/register', userData);
export const getMeAPI = () => API.get('/auth/me');

// Attendance APIs
export const markAttendanceAPI = (data) => API.post('/attendance/mark', data);
export const getAttendanceAPI = (params) => API.get('/attendance', { params });
export const getTodayAttendanceAPI = () => API.get('/attendance/today');
export const getAttendanceStatsAPI = (params) => API.get('/attendance/stats', { params });
export const updateAttendanceAPI = (id, data) => API.put(`/attendance/${id}`, data);

// Shift APIs
export const createShiftAPI = (data) => API.post('/shifts', data);
export const getShiftsAPI = (params) => API.get('/shifts', { params });
export const getShiftAPI = (id) => API.get(`/shifts/${id}`);
export const updateShiftAPI = (id, data) => API.put(`/shifts/${id}`, data);
export const deleteShiftAPI = (id) => API.delete(`/shifts/${id}`);

// Leave APIs
export const applyLeaveAPI = (data) => API.post('/leaves/apply', data);
export const getLeavesAPI = (params) => API.get('/leaves', { params });
export const getLeaveAPI = (id) => API.get(`/leaves/${id}`);
export const approveLeaveAPI = (id, data) => API.put(`/leaves/${id}/approve`, data);
export const cancelLeaveAPI = (id) => API.put(`/leaves/${id}/cancel`);
export const getLeaveBalanceAPI = (params) => API.get('/leaves/balance', { params });

// Advance APIs
export const requestAdvanceAPI = (data) => API.post('/advances/request', data);
export const getAdvancesAPI = (params) => API.get('/advances', { params });
export const getAdvanceAPI = (id) => API.get(`/advances/${id}`);
export const approveAdvanceAPI = (id, data) => API.put(`/advances/${id}/approve`, data);
export const disburseAdvanceAPI = (id) => API.put(`/advances/${id}/disburse`);
export const recordInstallmentAPI = (id, data) => API.put(`/advances/${id}/installment`, data);
export const getPendingDashboardAPI = () => API.get('/advances/pending/dashboard');

// Payroll APIs
export const generatePayrollAPI = (data) => API.post('/payroll/generate', data);
export const generateBulkPayrollAPI = (data) => API.post('/payroll/generate-bulk', data);
export const getPayrollsAPI = (params) => API.get('/payroll', { params });
export const getPayrollAPI = (id) => API.get(`/payroll/${id}`);
export const approvePayrollAPI = (id, data) => API.put(`/payroll/${id}/approve`, data);
export const markPayrollPaidAPI = (id, data) => API.put(`/payroll/${id}/mark-paid`, data);
export const downloadPayslipAPI = (id) => API.get(`/payroll/${id}/payslip`, { responseType: 'blob' });
export const sendPayslipEmailAPI = (id) => API.post(`/payroll/${id}/send-email`);

// Report APIs
export const getDashboardStatsAPI = () => API.get('/reports/dashboard');
export const getAttendanceReportAPI = (params) => API.get('/reports/attendance', { params });
export const getPayrollReportAPI = (params) => API.get('/reports/payroll', { params });
export const getLeaveReportAPI = (params) => API.get('/reports/leaves', { params });
export const getAdvanceReportAPI = (params) => API.get('/reports/advances', { params });
export const getOvertimeReportAPI = (params) => API.get('/reports/overtime', { params });
export const getDepartmentReportAPI = (params) => API.get('/reports/departments', { params });
export const exportAttendanceExcelAPI = (params) => API.get('/reports/attendance/export', { params, responseType: 'blob' });
export const exportPayrollExcelAPI = (params) => API.get('/reports/payroll/export', { params, responseType: 'blob' });
export const exportLeaveExcelAPI = (params) => API.get('/reports/leaves/export', { params, responseType: 'blob' });

// User APIs
export const getUsersAPI = (params) => API.get('/users', { params });
export const getUserAPI = (id) => API.get(`/users/${id}`);

export default API;