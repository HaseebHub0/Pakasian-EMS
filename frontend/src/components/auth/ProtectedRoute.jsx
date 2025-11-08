import React, { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { getMeAPI } from '../../services/api';
import { setUser, logout } from '../../store/authSlice';

function ProtectedRoute({ children }) {
  const { token, isAuthenticated } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  useEffect(() => {
    const verifyToken = async () => {
      if (token && !isAuthenticated) {
        try {
          const { data } = await getMeAPI();
          dispatch(setUser(data.user));
        } catch (error) {
          dispatch(logout());
        }
      }
    };
    verifyToken();
  }, [token, isAuthenticated, dispatch]);

  if (!token) {
    return <Navigate to="/login" />;
  }

  return children;
}

export default ProtectedRoute;
