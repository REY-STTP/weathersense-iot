import { apiRequest, downloadAuthenticatedCsv } from './api';
import type {
  DashboardPayload,
  Device,
  EnvironmentAnalysis,
  HistoryResponse,
  LiveMonitoringResponse,
  SensorReading,
} from '../types';

export const sensorService = {
  async getDashboard(deviceId?: string): Promise<DashboardPayload> {
    return apiRequest('/sensors/dashboard', { query: { deviceId } });
  },

  async getLiveMonitoring(deviceId?: string, range: number = 6): Promise<LiveMonitoringResponse> {
    return apiRequest('/sensors/live', { query: { deviceId, range } });
  },

  async getHistory(params: {
    deviceId?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<HistoryResponse> {
    return apiRequest('/sensors/history', { query: params });
  },

  async exportCsv(params: {
    deviceId?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<void> {
    return downloadAuthenticatedCsv('/sensors/export', params);
  },

  async getAnalysis(deviceId?: string): Promise<{
    device: Device | null;
    latestReading: SensorReading | null;
    analysis: EnvironmentAnalysis | null;
    trendReadings: SensorReading[];
  }> {
    return apiRequest('/sensors/analysis', { query: { deviceId } });
  },
};

