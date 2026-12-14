export type UserRole = 'admin' | 'public';

export interface AdminUser {
  id: string;
  fullName: string;
  username?: string;
  email: string;
  role: 'admin';
  avatarUrl?: string | null;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export type DeviceStatus = 'online' | 'offline' | 'maintenance' | 'inactive';

export interface Device {
  id: string;
  deviceCode: string;
  name: string;
  locationId?: string | null;
  locationName: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  description: string;
  sensors: string[];
  status: DeviceStatus;
  isConnected?: boolean;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
  readingCount?: number;
}

export interface LocationItem {
  id: string;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  description: string;
  deviceId: string | null;
  deviceCode: string | null;
  deviceName: string | null;
  deviceStatus: DeviceStatus | null;
  deviceConnected?: boolean;
  deviceSensors: string[];
  deviceLastSeenAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SensorReading {
  id: string | number;
  deviceId: string;
  deviceCode?: string;
  deviceName?: string;
  locationName?: string;
  temperature: number;
  humidity: number;
  lightRaw: number;
  lightPercent: number;
  lightCategory: string;
  rainRaw?: number;
  rainPercent?: number;
  rainStatus?: string;
  environmentCondition: string;
  isSimulated: boolean;
  recordedAt: string;
}

export interface DeviceEvent {
  id: string | number;
  deviceId: string;
  eventType: string;
  message: string;
  metadata?: Record<string, unknown> | null;
  createdBy?: string | null;
  createdByName?: string | null;
  createdAt: string;
}

export interface EnvironmentAnalysis {
  condition: string;
  level: 'optimal' | 'warm' | 'hot' | 'humid' | 'dim' | 'dark' | 'caution' | 'rainy';
  summary: string;
  explanation: string[];
  recommendations: string[];
  disclaimer: string;
  comfortIndex: number;
  dewPointApprox: number;
  lightLevelLabel: string;
  lightPercent: number;
  rainStatus?: string;
  rainPercent?: number;
  isRaining?: boolean;
  deltas: {
    temperature: number;
    humidity: number;
    lightRaw: number;
    rainRaw?: number;
    windowMinutes: number;
  };
  trends: {
    temperature: 'naik' | 'turun' | 'stabil';
    humidity: 'naik' | 'turun' | 'stabil';
    light: 'meningkat' | 'menurun' | 'stabil';
    rain?: 'meningkat' | 'menurun' | 'stabil';
  };
  evaluatedAt: string;
  isSimulated: boolean;
}

export interface SystemSettings {
  sendIntervalSeconds: number;
  tempMinThreshold: number;
  tempMaxThreshold: number;
  humidityMinThreshold: number;
  humidityMaxThreshold: number;
  lightDarkThreshold: number;
  lightBrightThreshold: number;
  rainDrizzleThreshold: number;
  rainHeavyThreshold: number;
  rainAlertEnabled: boolean;
  notificationsEnabled: boolean;
  emailAlertsEnabled: boolean;
  alertEmail: string;
  simulationEnabled: boolean;
  defaultTheme: 'light' | 'dark';
  updatedAt?: string;
}

export interface SystemInfo {
  appName: string;
  version: string;
  storageDriver: 'postgresql' | 'simulation';
  databaseConnected: boolean;
  simulationActive: boolean;
  activeDevices: number;
  totalDevices: number;
  totalReadings: number;
  uptimeSeconds: number;
  nodeVersion: string;
  externalWeatherApi: string;
}

export interface SensorStats {
  count: number;
  temperature: { avg: number; min: number; max: number };
  humidity: { avg: number; min: number; max: number };
  lightRaw: { avg: number; min: number; max: number };
  rainRaw?: { avg: number; min: number; max: number };
}

export interface DashboardPayload {
  activeDevice: Device | null;
  devices: Device[];
  latestReading: SensorReading | null;
  recentReadings: SensorReading[];
  analysis: EnvironmentAnalysis | null;
  alerts?: string[];
  isSimulated: boolean;
  storageDriver: 'postgresql' | 'simulation';
  serverTime: string;
}

export interface HistoryResponse {
  readings: SensorReading[];
  stats: SensorStats;
  isPublicSummary: boolean;
  totalAvailable: number;
  appliedLimits: {
    maxRows: number;
    maxHours: number | null;
  };
  isSimulated: boolean;
}

export interface LiveMonitoringResponse {
  device: Device | null;
  latestReading: SensorReading | null;
  readings: SensorReading[];
  rangeHours: number;
  isSimulated: boolean;
  thresholds: Pick<
    SystemSettings,
    | 'tempMinThreshold'
    | 'tempMaxThreshold'
    | 'humidityMinThreshold'
    | 'humidityMaxThreshold'
    | 'rainDrizzleThreshold'
    | 'rainHeavyThreshold'
  >;
}

export interface DeviceDetailResponse {
  device: Device;
  latestReading: SensorReading | null;
  recentReadings: SensorReading[];
  events: DeviceEvent[];
  stats24h: SensorStats;
  isSimulated: boolean;
}

