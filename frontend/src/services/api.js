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

export default API;