import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, '../../data/simulation-store.json');

let state = null;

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
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8'));
      if (Array.isArray(parsed.locations)) {
        state = parsed;
        await ensureAdminInStore();
        return;
      }
      // Migrasi bersih dari snapshot lama (sebelum tabel locations dipisahkan)
      console.log('[SimulationStore] Memperbarui struktur store dengan tabel locations awal kosong.');
    } catch {
      console.warn('[SimulationStore] File snapshot rusak, membangun ulang data awal.');
    }
  }

  const nowIso = new Date().toISOString();
  const device1Id = crypto.randomUUID();
  const device2Id = crypto.randomUUID();

  // Inventaris perangkat ESP32 yang tersedia untuk dipilih Admin saat menambahkan lokasi
  // Lokasi sengaja KOSONG ([]) sampai Admin menambahkan lokasi & memilih ESP32-nya
  const devices = [
    {
      id: device1Id,
      deviceCode: 'WEATHER-001',
      name: 'ESP32 DevKit V1 — Unit 01',
      locationName: '',
      address: '',
      latitude: null,
      longitude: null,
      description: 'Unit ESP32 DevKit V1 siap pasang dengan sensor DHT11 dan LDR.',
      sensors: ['DHT11 (Suhu & Kelembapan Udara)', 'LDR (Intensitas Cahaya ADC)'],
      status: 'offline',
      isActive: true,
      lastSeenAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: device2Id,
      deviceCode: 'WEATHER-002',
      name: 'ESP32 DevKit V1 — Unit 02',
      locationName: '',
      address: '',
      latitude: null,
      longitude: null,
      description: 'Unit ESP32 DevKit V1 cadangan dengan sensor DHT11 dan LDR.',
      sensors: ['DHT11 (Suhu & Kelembapan Udara)', 'LDR (Intensitas Cahaya ADC)'],
      status: 'offline',
      isActive: true,
      lastSeenAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  state = {
    users: [],
    locations: [], // Kosong sampai Admin menambahkan lokasi dan memilih ESP32
    devices,
    readings: [], // Kosong sampai lokasi & ESP32 diaktifkan atau mengirim data
    events: [
      {
        id: 1,
        deviceId: device1Id,
        eventType: 'CREATED',
        message: 'Perangkat WEATHER-001 terdaftar di inventaris (belum dipasangkan ke lokasi).',
        metadata: {},
        createdBy: null,
        createdAt: nowIso,
      },
      {
        id: 2,
        deviceId: device2Id,
        eventType: 'CREATED',
        message: 'Perangkat WEATHER-002 terdaftar di inventaris (belum dipasangkan ke lokasi).',
        metadata: {},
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
    nextReadingId: 1,
    nextEventId: 3,
  };

  await ensureAdminInStore();
  persistState();
}

async function ensureAdminInStore() {
  if (!env.adminInitialEmail || !env.adminInitialPassword) {
    if (state.users.length === 0) {
      console.warn('[Auth] ADMIN_INITIAL_EMAIL / ADMIN_INITIAL_PASSWORD belum diatur di backend/.env.');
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
      username: (env.adminInitialUsername || 'admin').toLowerCase(),
      email: env.adminInitialEmail.toLowerCase(),
      passwordHash,
      role: 'admin',
      avatarUrl: null,
      lastLoginAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    persistState();
  } else if (existing && !existing.username) {
    existing.username = (env.adminInitialUsername || 'admin').toLowerCase();
    persistState();
  }
}

function enrichLocation(loc) {
  const dev = loc.deviceId ? state.devices.find((d) => d.id === loc.deviceId) : null;
  return {
    ...loc,
    deviceCode: dev?.deviceCode || null,
    deviceName: dev?.name || null,
    deviceStatus: dev?.status || null,
    deviceSensors: dev?.sensors || [],
    deviceLastSeenAt: dev?.lastSeenAt || null,
  };
}

function enrichDevice(d) {
  const loc = state.locations.find((l) => l.deviceId === d.id) || null;
  const readingCount = state.readings.filter((r) => r.deviceId === d.id).length;
  return {
    ...d,
    locationId: loc?.id || null,
    locationName: loc?.name || d.locationName || '',
    address: loc?.address || d.address || '',
    latitude: loc ? loc.latitude : d.latitude,
    longitude: loc ? loc.longitude : d.longitude,
    readingCount,
  };
}

function enrichReading(r) {
  const dev = state.devices.find((d) => d.id === r.deviceId);
  const loc = dev ? state.locations.find((l) => l.deviceId === dev.id) : null;
  return {
    ...r,
    deviceCode: dev?.deviceCode || 'UNKNOWN',
    deviceName: dev?.name || 'Perangkat Tidak Dikenal',
    locationName: loc?.name || dev?.locationName || '-',
  };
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

  async findUserByUsernameOrEmail(identifier) {
    const idLower = String(identifier || '').trim().toLowerCase();
    return (
      state.users.find(
        (u) =>
          (u.username && u.username.toLowerCase() === idLower) ||
          u.email.toLowerCase() === idLower
      ) || null
    );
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

  // ===================== LOCATIONS =====================
  async listLocations({ includeInactive = true, onlyWithDevice = false } = {}) {
    let list = [...state.locations];
    if (!includeInactive) list = list.filter((l) => l.isActive);
    if (onlyWithDevice) {
      list = list.filter((l) => {
        if (!l.deviceId) return false;
        const dev = state.devices.find((d) => d.id === l.deviceId);
        return Boolean(dev && dev.isActive);
      });
    }
    return list
      .sort((a, b) => Number(b.isActive) - Number(a.isActive))
      .map(enrichLocation);
  },

  async getLocationById(id) {
    const loc = state.locations.find((l) => l.id === id);
    return loc ? enrichLocation(loc) : null;
  },

  async createLocation(data, adminUserId) {
    const deviceId = data.deviceId || null;
    if (deviceId) {
      const dev = state.devices.find((d) => d.id === deviceId);
      if (!dev) {
        const err = new Error('Perangkat ESP32 yang dipilih tidak ditemukan.');
        err.status = 404;
        throw err;
      }
      const assignedElsewhere = state.locations.find((l) => l.deviceId === deviceId);
      if (assignedElsewhere) {
        const err = new Error(
          `Perangkat ${dev.deviceCode} sudah terpasang di lokasi "${assignedElsewhere.name}". Pilih ESP32 lain atau lepas terlebih dahulu.`
        );
        err.status = 409;
        throw err;
      }
    }

    const nowIso = new Date().toISOString();
    const loc = {
      id: crypto.randomUUID(),
      name: data.name,
      address: data.address,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      description: data.description || '',
      deviceId,
      isActive: data.isActive ?? true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    state.locations.unshift(loc);

    if (deviceId) {
      const dev = state.devices.find((d) => d.id === deviceId);
      if (dev) {
        dev.locationName = loc.name;
        dev.address = loc.address;
        dev.latitude = loc.latitude;
        dev.longitude = loc.longitude;
        if (dev.isActive) dev.status = 'online';
        dev.updatedAt = nowIso;
      }
      await this.insertEvent(
        deviceId,
        'LOCATION_ASSIGNED',
        `Perangkat dipasang ke lokasi baru "${loc.name}".`,
        { locationName: loc.name, address: loc.address },
        adminUserId
      );
    }

    persistState();
    return enrichLocation(loc);
  },

  async updateLocation(id, data, adminUserId) {
    const idx = state.locations.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    const prev = state.locations[idx];
    const nextDeviceId = data.deviceId || null;

    if (nextDeviceId && nextDeviceId !== prev.deviceId) {
      const dev = state.devices.find((d) => d.id === nextDeviceId);
      if (!dev) {
        const err = new Error('Perangkat ESP32 yang dipilih tidak ditemukan.');
        err.status = 404;
        throw err;
      }
      const conflict = state.locations.find((l) => l.id !== id && l.deviceId === nextDeviceId);
      if (conflict) {
        const err = new Error(
          `Perangkat ${dev.deviceCode} sedang digunakan pada lokasi "${conflict.name}".`
        );
        err.status = 409;
        throw err;
      }
    }

    const nowIso = new Date().toISOString();
    const updated = {
      ...prev,
      name: data.name,
      address: data.address,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      description: data.description ?? '',
      deviceId: nextDeviceId,
      isActive: data.isActive ?? prev.isActive,
      updatedAt: nowIso,
    };
    state.locations[idx] = updated;

    if (prev.deviceId && prev.deviceId !== nextDeviceId) {
      const oldDev = state.devices.find((d) => d.id === prev.deviceId);
      if (oldDev) {
        oldDev.locationName = '';
        oldDev.address = '';
        oldDev.updatedAt = nowIso;
      }
      await this.insertEvent(
        prev.deviceId,
        'LOCATION_UNASSIGNED',
        `Perangkat dilepas dari lokasi "${prev.name}". Riwayat pengukuran tetap aman.`,
        { previousLocation: prev.name },
        adminUserId
      );
    }

    if (nextDeviceId) {
      const newDev = state.devices.find((d) => d.id === nextDeviceId);
      if (newDev) {
        newDev.locationName = updated.name;
        newDev.address = updated.address;
        newDev.latitude = updated.latitude;
        newDev.longitude = updated.longitude;
        if (newDev.isActive && newDev.status === 'offline') newDev.status = 'online';
        newDev.updatedAt = nowIso;
      }
      await this.insertEvent(
        nextDeviceId,
        'LOCATION_UPDATED',
        `Lokasi pemasangan diperbarui menjadi "${updated.name}". Riwayat data sensor tetap dipertahankan.`,
        { locationName: updated.name, address: updated.address },
        adminUserId
      );
    }

    persistState();
    return enrichLocation(updated);
  },

  async deleteLocation(id, adminUserId) {
    const idx = state.locations.findIndex((l) => l.id === id);
    if (idx === -1) return { deleted: false };
    const existing = state.locations[idx];

    if (existing.deviceId) {
      const dev = state.devices.find((d) => d.id === existing.deviceId);
      if (dev) {
        dev.locationName = '';
        dev.address = '';
        dev.status = 'offline';
        dev.updatedAt = new Date().toISOString();
      }
      await this.insertEvent(
        existing.deviceId,
        'LOCATION_REMOVED',
        `Lokasi "${existing.name}" dihapus oleh Admin. Perangkat kembali tersedia dan riwayat pengukuran tetap tersimpan.`,
        { previousLocation: existing.name },
        adminUserId
      );
    }

    state.locations.splice(idx, 1);
    persistState();
    return { deleted: true };
  },

  // ===================== DEVICES =====================
  async listDevices({ includeInactive = true, onlyAssignedActive = false } = {}) {
    let list = [...state.devices];
    if (!includeInactive) list = list.filter((d) => d.isActive);
    if (onlyAssignedActive) {
      list = list.filter((d) => {
        if (!d.isActive) return false;
        const loc = state.locations.find((l) => l.deviceId === d.id);
        return Boolean(loc && loc.isActive);
      });
    }
    return list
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
      locationName: data.locationName || '',
      address: data.address || '',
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
      `Perangkat ESP32 ${device.deviceCode} (${device.name}) ditambahkan ke inventaris.`,
      {},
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
      locationName: data.locationName ?? prev.locationName,
      address: data.address ?? prev.address,
      latitude: data.latitude ?? prev.latitude,
      longitude: data.longitude ?? prev.longitude,
      description: data.description ?? '',
      sensors: data.sensors,
      status: nextStatus,
      isActive,
      updatedAt: new Date().toISOString(),
    };
    state.devices[idx] = updated;

    // Sinkronkan bila perangkat terhubung ke sebuah lokasi
    const loc = state.locations.find((l) => l.deviceId === id);
    if (loc && data.locationName) {
      loc.name = data.locationName;
      loc.address = data.address ?? loc.address;
      loc.latitude = data.latitude ?? loc.latitude;
      loc.longitude = data.longitude ?? loc.longitude;
      loc.updatedAt = updated.updatedAt;
    }

    await this.insertEvent(
      id,
      'CONFIG_UPDATED',
      `Konfigurasi perangkat ${updated.deviceCode} diperbarui.`,
      { status: updated.status },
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
    // Lepas dari lokasi jika masih terkait
    state.locations.forEach((l) => {
      if (l.deviceId === id) l.deviceId = null;
    });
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
      activeLocations: state.locations.filter((l) => l.isActive).length,
      totalReadings: state.readings.length,
    };
  },
};
