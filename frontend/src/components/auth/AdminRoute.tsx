import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../ui/GlassPrimitives';

interface AdminRouteProps {
  children: React.ReactNode;
  redirectTo?: string;
}

export const AdminRoute: React.FC<AdminRouteProps> = ({ children, redirectTo = '/login' }) => {
  const { isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="p-6">
        <LoadingState message="Memverifikasi hak akses..." />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <Navigate
        to={redirectTo}
        state={redirectTo === '/login' ? { from: location.pathname } : undefined}
        replace
      />
    );
  }

  return <>{children}</>;
};
