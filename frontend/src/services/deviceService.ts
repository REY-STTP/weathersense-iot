import { apiRequest } from './api';
import type { Device, DeviceDetailResponse, DeviceStatus } from '../types';

export interface CreateDevicePayload {
  deviceCode: string;
  name: string;
  locationName: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  description?: string;
  sensors: string[];
  status: DeviceStatus;
}

export type UpdateDevicePayload = Omit<CreateDevicePayload, 'deviceCode'> & {
  isActive?: boolean;
};

export const deviceService = {
  async listPublic(): Promise<{ devices: Device[] }> {
    return apiRequest('/devices/public');
  },

  async listAdmin(): Promise<{ devices: Device[] }> {
    return apiRequest('/devices');
  },

  async getDetail(id: string): Promise<DeviceDetailResponse> {
    return apiRequest(`/devices/${encodeURIComponent(id)}`);
  },

  async create(payload: CreateDevicePayload): Promise<{ device: Device }> {
    return apiRequest('/devices', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: UpdateDevicePayload): Promise<{ device: Device }> {
    return apiRequest(`/devices/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async setActiveStatus(id: string, isActive: boolean): Promise<{ device: Device }> {
    return apiRequest(`/devices/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },

  async remove(id: string): Promise<{ message?: string }> {
    return apiRequest(`/devices/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

