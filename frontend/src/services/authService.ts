import { apiRequest } from './api';
import type { AdminUser } from '../types';

export interface LoginPayload {
  username: string;
  password: string;
  rememberMe?: boolean;
}

export const authService = {
  async login(payload: LoginPayload): Promise<{ token: string; user: AdminUser }> {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMe(): Promise<{ user: AdminUser }> {
    return apiRequest('/auth/me');
  },

  async updateProfile(payload: { fullName: string; email: string }): Promise<{ user: AdminUser }> {
    return apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async updatePassword(payload: { currentPassword: string; newPassword: string }): Promise<{ message?: string }> {
    return apiRequest('/auth/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const res = await fetch(`${(import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || 'Gagal mengirim permintaan pemulihan.');
    return { message: json.message };
  },
};

