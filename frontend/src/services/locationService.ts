import { apiRequest } from './api';
import type { LocationItem } from '../types';

export interface SaveLocationPayload {
  name: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  description?: string;
  deviceId: string | null;
  isActive: boolean;
}

export const locationService = {
  async listPublic(): Promise<{ locations: LocationItem[] }> {
    return apiRequest('/locations/public');
  },

  async listAdmin(): Promise<{ locations: LocationItem[] }> {
    return apiRequest('/locations');
  },

  async create(payload: SaveLocationPayload): Promise<{ location: LocationItem }> {
    return apiRequest('/locations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: SaveLocationPayload): Promise<{ location: LocationItem }> {
    return apiRequest(`/locations/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async remove(id: string): Promise<{ message?: string }> {
    return apiRequest(`/locations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
