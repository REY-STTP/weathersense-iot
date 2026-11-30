import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { classifyLight, classifyEnvironmentPoint } from '../services/analysisService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, '../../data/simulation-store.json');

let state = null;

function buildInitialReadings(devices) {
  const readings = [];
  let seq = 1;
  const now = Date.now();
  const points = 96; // 24 jam per 15 menit

  for (const dev of devices) {
    const tempBias = dev.deviceCode === 'WEATHER-002' ? 1.3 : 0;
    const humBias = dev.deviceCode === 'WEATHER-002' ? 5.0 : 0;

    for (let i = points; i >= 1; i--) {
      const ts = new Date(now - i * 15 * 60 * 1000);
      const hour = ts.getHours() + ts.getMinutes() / 60;
      const solarWave = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));

      const temperature = Number(
        (24.3 + solarWave * 7.2 + tempBias + Math.sin(i * 0.65) * 0.6).toFixed(1)
      );
      const humidity = Number(
        Math.min(95, Math.max(38, 81 - solarWave * 20 + humBias + Math.cos(i * 0.5) * 2.4)).toFixed(1)
      );
      const lightRaw = Math.round(
        Math.min(4040, Math.max(120, 260 + solarWave * 3150 + Math.sin(i * 1.05) * 190))
      );

      const { lightPercent, lightCategory } = classifyLight(lightRaw);
      const environmentCondition = classifyEnvironmentPoint(temperature, humidity, lightRaw);

      readings.push({
        id: seq++,
        deviceId: dev.id,
        temperature,
        humidity,
        lightRaw,
        lightPercent,
        lightCategory,
        environmentCondition,
        isSimulated: true,
        recordedAt: ts.toISOString(),
      });
    }
  }
  return { readings, nextReadingId: seq };
}

function persistState() {
  try {
    fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[SimulationStore] Gagal menyimpan snapshot lokal:', err.message);
  }
}

export async function initSimulationStore() {
  if (fs.existsSync(STORE_PATH)) {
    try {
      state = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8'));
      await ensureAdminInStore();
      return;
    } catch {
      console.warn('[SimulationStore] File snapshot rusak, membangun ulang data simulasi awal.');
    }
  }

  const nowIso = new Date().toISOString();
  const device1Id = crypto.randomUUID();
  const device2Id = crypto.randomUUID();

  const devices = [
    {
      id: device1Id,
      deviceCode: 'WEATHER-001',
      name: 'Stasiun Taman Riset Utama',
      locationName: 'Taman Riset Fakultas Teknik',
      address: 'Jl. Telekomunikasi No. 1, Area Terbuka Gedung Lab IoT, Lantai Rooftop',
      latitude: -6.973316,
      longitude: 107.630348,
      description: 'Unit ESP32 DevKit V1 utama dengan sensor DHT11 dan LDR terlindung pelindung radiasi surya.',
      sensors: ['DHT11 (Suhu & Kelembapan Udara)', 'LDR GL5528 (Intensitas Cahaya ADC)'],
      status: 'online',
      isActive: true,
      lastSeenAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: device2Id,
      deviceCode: 'WEATHER-002',
      name: 'Stasiun Greenhouse Hidroponik',
      locationName: 'Greenhouse Zona Barat',
      address: 'Kompleks Kebun Percobaan Blok B-04, Area Rumah Kaca',
      latitude: -6.97412,
      longitude: 107.631512,
      description: 'Pemantauan mikroklimat ruang tanam tertutup untuk kontrol kelembapan dan pencahayaan.',
      sensors: ['DHT11 (Suhu & Kelembapan Udara)', 'LDR GL5528 (Intensitas Cahaya ADC)'],
      status: 'online',
      isActive: true,
      lastSeenAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const { readings, nextReadingId } = buildInitialReadings(devices);

  state = {
    users: [],
    devices,
    readings,
    events: [
      {
        id: 1,
        deviceId: device1Id,
        eventType: 'CREATED',
        message: 'Perangkat WEATHER-001 terdaftar di Taman Riset Fakultas Teknik (mode simulasi awal).',
        metadata: { locationName: 'Taman Riset Fakultas Teknik' },
        createdBy: null,
        createdAt: nowIso,
      },
      {
        id: 2,
        deviceId: device2Id,
        eventType: 'CREATED',
        message: 'Perangkat WEATHER-002 terdaftar di Greenhouse Zona Barat (mode simulasi awal).',
        metadata: { locationName: 'Greenhouse Zona Barat' },
        createdBy: null,
        createdAt: nowIso,
      },
    ],
    settings: {
      sendIntervalSeconds: 5,
      tempMinThreshold: 18,
      tempMaxThreshold: 34,
      humidityMinThreshold: 40,
      humidityMaxThreshold: 85,
      lightDarkThreshold: 900,
      lightBrightThreshold: 2800,
      notificationsEnabled: true,
      emailAlertsEnabled: false,
      alertEmail: '',
      simulationEnabled: env.enableSimulator,
      defaultTheme: 'light',
      updatedAt: nowIso,
    },
    nextReadingId,
    nextEventId: 3,
  };

  await ensureAdminInStore();
  persistState();
}

async function ensureAdminInStore() {
  if (!env.adminInitialEmail || !env.adminInitialPassword) {
    if (state.users.length === 0) {
      console.warn(
        '[Auth] ADMIN_INITIAL_EMAIL / ADMIN_INITIAL_PASSWORD belum diatur di backend/.env. Login Admin tidak akan tersedia sampai dikonfigurasi.'
      );
    }
    return;
  }

  const existing = state.users.find(
    (u) => u.email.toLowerCase() === env.adminInitialEmail.toLowerCase()
  );
  if (!existing && state.users.length === 0) {
    const passwordHash = await bcrypt.hash(env.adminInitialPassword, 12);
    const nowIso = new Date().toISOString();
    state.users.push({
      id: crypto.randomUUID(),
      fullName: env.adminInitialName,
      email: env.adminInitialEmail.toLowerCase(),
      passwordHash,
      role: 'admin',
      avatarUrl: null,
      lastLoginAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    persistState();
  }
}

function enrichReading(r) {
  const dev = state.devices.find((d) => d.id === r.deviceId);
  return {
    ...r,
    deviceCode: dev?.deviceCode || 'UNKNOWN',
    deviceName: dev?.name || 'Perangkat Tidak Dikenal',
    locationName: dev?.locationName || '-',
  };
}

function enrichDevice(d) {
  const readingCount = state.readings.filter((r) => r.deviceId === d.id).length;
  return { ...d, readingCount };
}

function computeStats(rows) {
  if (!rows.length) {
    return {
      count: 0,
      temperature: { avg: 0, min: 0, max: 0 },
      humidity: { avg: 0, min: 0, max: 0 },
      lightRaw: { avg: 0, min: 0, max: 0 },
    };
  }
  const temps = rows.map((r) => r.temperature);
  const hums = rows.map((r) => r.humidity);
  const lights = rows.map((r) => r.lightRaw);
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

  return {
    count: rows.length,
    temperature: {
      avg: Number(avg(temps).toFixed(2)),
      min: Number(Math.min(...temps).toFixed(2)),
      max: Number(Math.max(...temps).toFixed(2)),
    },
    humidity: {
      avg: Number(avg(hums).toFixed(2)),
      min: Number(Math.min(...hums).toFixed(2)),
      max: Number(Math.max(...hums).toFixed(2)),
    },
    lightRaw: {
      avg: Math.round(avg(lights)),
      min: Math.round(Math.min(...lights)),
      max: Math.round(Math.max(...lights)),
    },
  };
}

export const simulationRepository = {
  driver: 'simulation',

  async findUserByEmail(email) {
    return state.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
  },

  async findUserById(id) {
    return state.users.find((u) => u.id === id) || null;
  },

  async updateUserLastLogin(id) {
    const user = state.users.find((u) => u.id === id);
    if (user) {
      user.lastLoginAt = new Date().toISOString();
      user.updatedAt = user.lastLoginAt;
      persistState();
    }
  },

  async updateUserProfile(id, { fullName, email }) {
    const user = state.users.find((u) => u.id === id);
    if (!user) return null;
    const conflict = state.users.find(
      (u) => u.id !== id && u.email.toLowerCase() === email.toLowerCase()
    );
    if (conflict) {
      const err = new Error('Email sudah digunakan oleh akun lain.');
      err.status = 409;
      throw err;
    }
    user.fullName = fullName;
    user.email = email.toLowerCase();
    user.updatedAt = new Date().toISOString();
    persistState();
    return user;
  },

  async updateUserPassword(id, passwordHash) {
    const user = state.users.find((u) => u.id === id);
    if (user) {
      user.passwordHash = passwordHash;
      user.updatedAt = new Date().toISOString();
      persistState();
    }
  },

  async listDevices({ includeInactive = true } = {}) {
    const list = includeInactive ? state.devices : state.devices.filter((d) => d.isActive);
    return [...list]
      .sort((a, b) => Number(b.isActive) - Number(a.isActive))
      .map(enrichDevice);
  },

  async getDeviceById(id) {
    const dev = state.devices.find((d) => d.id === id);
    return dev ? enrichDevice(dev) : null;
  },

  async getDeviceByCode(deviceCode) {
    const dev = state.devices.find(
      (d) => d.deviceCode.toUpperCase() === deviceCode.toUpperCase()
    );
    return dev ? enrichDevice(dev) : null;
  },

  async createDevice(data, adminUserId) {
    const dup = state.devices.find(
      (d) => d.deviceCode.toUpperCase() === data.deviceCode.toUpperCase()
    );
    if (dup) {
      const err = new Error(`Device ID "${data.deviceCode.toUpperCase()}" sudah terdaftar.`);
      err.status = 409;
      throw err;
    }
    const nowIso = new Date().toISOString();
    const device = {
      id: crypto.randomUUID(),
      deviceCode: data.deviceCode.toUpperCase(),
      name: data.name,
      locationName: data.locationName,
      address: data.address,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      description: data.description || '',
      sensors: data.sensors,
      status: data.status || 'offline',
      isActive: data.status !== 'inactive',
      lastSeenAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    state.devices.push(device);
    await this.insertEvent(
      device.id,
      'CREATED',
      `Perangkat baru ${device.deviceCode} ditambahkan di lokasi ${device.locationName}.`,
      { locationName: device.locationName },
      adminUserId
    );
    persistState();
    return enrichDevice(device);
  },

  async updateDevice(id, data, adminUserId) {
    const idx = state.devices.findIndex((d) => d.id === id);
    if (idx === -1) return null;
    const prev = state.devices[idx];
    const isActive = data.status === 'inactive' ? false : data.isActive ?? prev.isActive;
    const nextStatus = isActive === false ? 'inactive' : data.status || prev.status;

    const updated = {
      ...prev,
      name: data.name,
      locationName: data.locationName,
      address: data.address,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      description: data.description ?? '',
      sensors: data.sensors,
      status: nextStatus,
      isActive,
      updatedAt: new Date().toISOString(),
    };
    state.devices[idx] = updated;

    const locationChanged =
      prev.locationName !== updated.locationName ||
      prev.address !== updated.address ||
      prev.latitude !== updated.latitude ||
      prev.longitude !== updated.longitude;

    await this.insertEvent(
      id,
      locationChanged ? 'LOCATION_UPDATED' : 'CONFIG_UPDATED',
      locationChanged
        ? `Lokasi pemasangan diubah dari "${prev.locationName}" ke "${updated.locationName}". Riwayat data sensor tetap dipertahankan.`
        : `Konfigurasi perangkat ${updated.deviceCode} diperbarui.`,
      locationChanged
        ? {
            previousLocation: prev.locationName,
            newLocation: updated.locationName,
            previousAddress: prev.address,
            newAddress: updated.address,
          }
        : { status: updated.status },
      adminUserId
    );

    persistState();
    return enrichDevice(updated);
  },

  async setDeviceActiveStatus(id, isActive, adminUserId) {
    const dev = state.devices.find((d) => d.id === id);
    if (!dev) return null;
    dev.isActive = isActive;
    dev.status = isActive ? 'online' : 'inactive';
    dev.updatedAt = new Date().toISOString();
    const preservedReadings = state.readings.filter((r) => r.deviceId === id).length;

    await this.insertEvent(
      id,
      isActive ? 'REACTIVATED' : 'DEACTIVATED',
      isActive
        ? `Perangkat ${dev.deviceCode} diaktifkan kembali.`
        : `Perangkat ${dev.deviceCode} dinonaktifkan. ${preservedReadings} riwayat pembacaan tetap dipertahankan.`,
      { preservedReadings },
      adminUserId
    );
    persistState();
    return enrichDevice(dev);
  },

  async deleteDevice(id) {
    const idx = state.devices.findIndex((d) => d.id === id);
    if (idx === -1) return { deleted: false, reason: 'NOT_FOUND' };
    const count = state.readings.filter((r) => r.deviceId === id).length;
    if (count > 0) {
      return { deleted: false, reason: 'HAS_HISTORY', readingCount: count };
    }
    state.devices.splice(idx, 1);
    state.events = state.events.filter((e) => e.deviceId !== id);
    persistState();
    return { deleted: true };
  },

  async touchDeviceSeen(deviceId, status = 'online') {
    const dev = state.devices.find((d) => d.id === deviceId);
    if (dev) {
      dev.lastSeenAt = new Date().toISOString();
      if (dev.isActive) dev.status = status;
      dev.updatedAt = dev.lastSeenAt;
    }
  },

  async insertReading(reading) {
    const entry = {
      id: state.nextReadingId++,
      deviceId: reading.deviceId,
      temperature: Number(reading.temperature),
      humidity: Number(reading.humidity),
      lightRaw: Math.round(Number(reading.lightRaw)),
      lightPercent: Number(reading.lightPercent),
      lightCategory: reading.lightCategory,
      environmentCondition: reading.environmentCondition,
      isSimulated: Boolean(reading.isSimulated),
      recordedAt: reading.recordedAt || new Date().toISOString(),
    };
    state.readings.push(entry);
    // Jaga agar file simulasi lokal tetap ringan (maks 3500 baris)
    if (state.readings.length > 3500) {
      state.readings.splice(0, state.readings.length - 3500);
    }
    persistState();
    return enrichReading(entry);
  },

  async getLatestReading(deviceId = null) {
    const filtered = deviceId
      ? state.readings.filter((r) => r.deviceId === deviceId)
      : state.readings;
    if (!filtered.length) return null;
    const latest = filtered.reduce((acc, cur) =>
      new Date(cur.recordedAt) > new Date(acc.recordedAt) ? cur : acc
    );
    return enrichReading(latest);
  },

  async getReadings({ deviceId = null, startDate = null, endDate = null, rangeHours = null, limit = 200, order = 'DESC' } = {}) {
    let list = state.readings;
    if (deviceId) list = list.filter((r) => r.deviceId === deviceId);
    if (rangeHours) {
      const cutoff = Date.now() - Number(rangeHours) * 3600 * 1000;
      list = list.filter((r) => new Date(r.recordedAt).getTime() >= cutoff);
    }
    if (startDate) {
      const startTs = new Date(startDate).getTime();
      list = list.filter((r) => new Date(r.recordedAt).getTime() >= startTs);
    }
    if (endDate) {
      const endTs = new Date(endDate).getTime();
      list = list.filter((r) => new Date(r.recordedAt).getTime() <= endTs);
    }

    const stats = computeStats(list);
    const totalAvailable = list.length;

    const sorted = [...list].sort((a, b) => {
      const diff = new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime();
      return order === 'ASC' ? diff : -diff;
    });

    return {
      readings: sorted.slice(0, Number(limit)).map(enrichReading),
      totalAvailable,
      stats,
    };
  },

  async insertEvent(deviceId, eventType, message, metadata = {}, createdBy = null) {
    const ev = {
      id: state.nextEventId++,
      deviceId,
      eventType,
      message,
      metadata,
      createdBy,
      createdAt: new Date().toISOString(),
    };
    state.events.unshift(ev);
    if (state.events.length > 500) state.events.length = 500;
    persistState();
    return ev;
  },

  async getEventsByDevice(deviceId, limit = 30) {
    return state.events
      .filter((e) => e.deviceId === deviceId)
      .slice(0, limit)
      .map((e) => {
        const user = e.createdBy ? state.users.find((u) => u.id === e.createdBy) : null;
        return { ...e, createdByName: user?.fullName || null };
      });
  },

  async getSettings() {
    return { ...state.settings };
  },

  async updateSettings(payload) {
    state.settings = {
      ...state.settings,
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    persistState();
    return { ...state.settings };
  },

  async getSystemMetrics() {
    return {
      totalDevices: state.devices.length,
      activeDevices: state.devices.filter((d) => d.isActive).length,
      totalReadings: state.readings.length,
    };
  },
};

