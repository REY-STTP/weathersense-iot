import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService, type LoginPayload } from '../services/authService';
import { clearStoredToken, getStoredToken, setStoredToken } from '../services/api';
import type { AdminUser, UserRole } from '../types';

interface AuthContextValue {
  user: AdminUser | null;
  role: UserRole;
  isAdmin: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<AdminUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AdminUser | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await authService.getMe();
      setUser(res.user);
    } catch {
      clearStoredToken();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener('weathersense:unauthorized', onUnauthorized);
    return () => window.removeEventListener('weathersense:unauthorized', onUnauthorized);
  }, []);

  const login = async (payload: LoginPayload): Promise<AdminUser> => {
    const res = await authService.login(payload);
    setStoredToken(res.token, payload.rememberMe ?? true);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    clearStoredToken();
    setUser(null);
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        role: isAdmin ? 'admin' : 'public',
        isAdmin,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}

