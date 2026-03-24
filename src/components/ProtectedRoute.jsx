import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute({ children, allowedRoles, allowedSubRole }) {
  const { currentUser, userData, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-page-bg">
        <div className="text-xl font-medium text-slate-500 animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Ensure userData is loaded before checking roles
  if (userData) {
    if (allowedRoles && !allowedRoles.includes(userData.role)) {
      return <Navigate to="/" replace />; // Redirect to default dash if unauthorized
    }
    
    if (allowedSubRole && userData.subRole !== allowedSubRole) {
      return <Navigate to="/" replace />;
    }
  }

  return children;
}
