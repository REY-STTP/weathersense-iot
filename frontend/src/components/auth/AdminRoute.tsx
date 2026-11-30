import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LoginPage } from '../../pages/LoginPage';
import { LoadingState } from '../ui/GlassPrimitives';

/**
 * Gerbang khusus halaman Admin (/admin dan sub-rutenya).
 * Jika belum masuk sebagai Admin, langsung menampilkan halaman Login Admin di URL /admin
 * tanpa tombol login apa pun di halaman User publik (/).
 */
export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <LoadingState message="Memverifikasi sesi Administrator..." />
      </div>
    );
  }

  if (!isAdmin) {
    return <LoginPage />;
  }

  return <>{children}</>;
};
