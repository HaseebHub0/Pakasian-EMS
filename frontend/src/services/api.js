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

// User APIs
export const getUsersAPI = (params) => API.get('/users', { params });
export const getUserAPI = (id) => API.get(`/users/${id}`);

export default API;