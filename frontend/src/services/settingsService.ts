import { apiRequest } from './api';
import type { SystemInfo, SystemSettings } from '../types';

export const settingsService = {
  async getSettings(): Promise<{ settings: SystemSettings; systemInfo: SystemInfo }> {
    return apiRequest('/settings');
  },

  async updateSettings(payload: SystemSettings): Promise<{ settings: SystemSettings }> {
    return apiRequest('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};

