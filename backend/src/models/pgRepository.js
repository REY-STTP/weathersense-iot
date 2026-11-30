import { getPool } from '../config/database.js';

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    avatarUrl: row.avatar_url,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDevice(row) {
  if (!row) return null;
  return {
    id: row.id,
    deviceCode: row.device_code,
    name: row.name,
    locationName: row.location_name,
    address: row.address,
    latitude: row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null,
    description: row.description || '',
    sensors: Array.isArray(row.sensors) ? row.sensors : [],
    status: row.status,
    isActive: Boolean(row.is_active),
    lastSeenAt: row.last_seen_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    readingCount: row.reading_count !== undefined ? Number(row.reading_count) : undefined,
  };
}

function mapReading(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    deviceId: row.device_id,
    deviceCode: row.device_code,
    deviceName: row.device_name,
    locationName: row.location_name,
    temperature: Number(row.temperature),
    humidity: Number(row.humidity),
    lightRaw: Number(row.light_raw),
    lightPercent: Number(row.light_percent),
    lightCategory: row.light_category,
    environmentCondition: row.environment_condition,
    isSimulated: Boolean(row.is_simulated),
    recordedAt: row.recorded_at,
  };
}

function mapEvent(row) {
  return {
    id: Number(row.id),
    deviceId: row.device_id,
    eventType: row.event_type,
    message: row.message,
    metadata: row.metadata || {},
    createdBy: row.created_by || null,
    createdByName: row.created_by_name || null,
    createdAt: row.created_at,
  };
}

function mapSettings(row) {
  return {
    sendIntervalSeconds: Number(row.send_interval_seconds),
    tempMinThreshold: Number(row.temp_min_threshold),
    tempMaxThreshold: Number(row.temp_max_threshold),
    humidityMinThreshold: Number(row.humidity_min_threshold),
    humidityMaxThreshold: Number(row.humidity_max_threshold),
    lightDarkThreshold: Number(row.light_dark_threshold),
    lightBrightThreshold: Number(row.light_bright_threshold),
    notificationsEnabled: Boolean(row.notifications_enabled),
    emailAlertsEnabled: Boolean(row.email_alerts_enabled),
    alertEmail: row.alert_email || '',
    simulationEnabled: Boolean(row.simulation_enabled),
    defaultTheme: row.default_theme === 'dark' ? 'dark' : 'light',
    updatedAt: row.updated_at,
  };
}

export const pgRepository = {
  driver: 'postgresql',

  async findUserByEmail(email) {
    const { rows } = await getPool().query('SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1', [email]);
    return mapUser(rows[0]);
  },

  async findUserById(id) {
    const { rows } = await getPool().query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
    return mapUser(rows[0]);
  },

  async updateUserLastLogin(id) {
    await getPool().query('UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1', [id]);
  },

  async updateUserProfile(id, { fullName, email }) {
    const { rows } = await getPool().query(
      `UPDATE users
       SET full_name = $2, email = LOWER($3), updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, fullName, email]
    );
    return mapUser(rows[0]);
  },

  async updateUserPassword(id, passwordHash) {
    await getPool().query('UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1', [id, passwordHash]);
  },

  async listDevices({ includeInactive = true } = {}) {
    const whereClause = includeInactive ? '' : 'WHERE d.is_active = TRUE';
    const { rows } = await getPool().query(
      `SELECT d.*,
              (SELECT COUNT(*)::int FROM sensor_readings sr WHERE sr.device_id = d.id) AS reading_count
       FROM devices d
       ${whereClause}
       ORDER BY d.is_active DESC, d.created_at ASC`
    );
    return rows.map(mapDevice);
  },

  async getDeviceById(id) {
    const { rows } = await getPool().query(
      `SELECT d.*,
              (SELECT COUNT(*)::int FROM sensor_readings sr WHERE sr.device_id = d.id) AS reading_count
       FROM devices d
       WHERE d.id = $1
       LIMIT 1`,
      [id]
    );
    return mapDevice(rows[0]);
  },

  async getDeviceByCode(deviceCode) {
    const { rows } = await getPool().query(
      `SELECT d.*,
              (SELECT COUNT(*)::int FROM sensor_readings sr WHERE sr.device_id = d.id) AS reading_count
       FROM devices d
       WHERE UPPER(d.device_code) = UPPER($1)
       LIMIT 1`,
      [deviceCode]
    );
    return mapDevice(rows[0]);
  },

  async createDevice(data, adminUserId) {
    const { rows } = await getPool().query(
      `INSERT INTO devices (
        device_code, name, location_name, address, latitude, longitude,
        description, sensors, status, is_active
      )
      VALUES (UPPER($1), $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
      RETURNING *`,
      [
        data.deviceCode,
        data.name,
        data.locationName,
        data.address,
        data.latitude ?? null,
        data.longitude ?? null,
        data.description || '',
        JSON.stringify(data.sensors),
        data.status || 'offline',
        data.status !== 'inactive',
      ]
    );
    const created = mapDevice({ ...rows[0], reading_count: 0 });
    await this.insertEvent(created.id, 'CREATED', `Perangkat baru ${created.deviceCode} ditambahkan di lokasi ${created.locationName}.`, { locationName: created.locationName }, adminUserId);
    return created;
  },

  async updateDevice(id, data, adminUserId) {
    const existing = await this.getDeviceById(id);
    if (!existing) return null;

    const isActive = data.status === 'inactive' ? false : data.isActive ?? existing.isActive;
    const nextStatus = isActive === false ? 'inactive' : data.status || existing.status;

    const { rows } = await getPool().query(
      `UPDATE devices
       SET name = $2,
           location_name = $3,
           address = $4,
           latitude = $5,
           longitude = $6,
           description = $7,
           sensors = $8::jsonb,
           status = $9,
           is_active = $10,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        data.name,
        data.locationName,
        data.address,
        data.latitude ?? null,
        data.longitude ?? null,
        data.description ?? '',
        JSON.stringify(data.sensors),
        nextStatus,
        isActive,
      ]
    );

    const updated = mapDevice({ ...rows[0], reading_count: existing.readingCount });

    const locationChanged =
      existing.locationName !== updated.locationName ||
      existing.address !== updated.address ||
      existing.latitude !== updated.latitude ||
      existing.longitude !== updated.longitude;

    if (locationChanged) {
      await this.insertEvent(
        id,
        'LOCATION_UPDATED',
        `Lokasi pemasangan diubah dari "${existing.locationName}" ke "${updated.locationName}". Riwayat data sensor tetap dipertahankan.`,
        {
          previousLocation: existing.locationName,
          newLocation: updated.locationName,
          previousAddress: existing.address,
          newAddress: updated.address,
        },
        adminUserId
      );
    } else {
      await this.insertEvent(
        id,
        'CONFIG_UPDATED',
        `Konfigurasi perangkat ${updated.deviceCode} diperbarui.`,
        { status: updated.status },
        adminUserId
      );
    }

    return updated;
  },

  async setDeviceActiveStatus(id, isActive, adminUserId) {
    const existing = await this.getDeviceById(id);
    if (!existing) return null;

    const nextStatus = isActive ? 'online' : 'inactive';
    const { rows } = await getPool().query(
      `UPDATE devices
       SET is_active = $2, status = $3, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, isActive, nextStatus]
    );

    await this.insertEvent(
      id,
      isActive ? 'REACTIVATED' : 'DEACTIVATED',
      isActive
        ? `Perangkat ${existing.deviceCode} diaktifkan kembali.`
        : `Perangkat ${existing.deviceCode} dinonaktifkan. Seluruh riwayat pengukuran tetap tersimpan di database.`,
      { preservedReadings: existing.readingCount || 0 },
      adminUserId
    );

    return mapDevice({ ...rows[0], reading_count: existing.readingCount });
  },

  async deleteDevice(id) {
    const existing = await this.getDeviceById(id);
    if (!existing) return { deleted: false, reason: 'NOT_FOUND' };
    if ((existing.readingCount || 0) > 0) {
      return { deleted: false, reason: 'HAS_HISTORY', readingCount: existing.readingCount };
    }
    await getPool().query('DELETE FROM devices WHERE id = $1', [id]);
    return { deleted: true };
  },

  async touchDeviceSeen(deviceId, status = 'online') {
    await getPool().query(
      `UPDATE devices
       SET last_seen_at = NOW(),
           status = CASE WHEN is_active THEN $2 ELSE status END,
           updated_at = NOW()
       WHERE id = $1`,
      [deviceId, status]
    );
  },

  async insertReading(reading) {
    const { rows } = await getPool().query(
      `INSERT INTO sensor_readings (
        device_id, temperature, humidity, light_raw, light_percent,
        light_category, environment_condition, is_simulated, recorded_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8, COALESCE($9, NOW()))
      RETURNING *`,
      [
        reading.deviceId,
        reading.temperature,
        reading.humidity,
        reading.lightRaw,
        reading.lightPercent,
        reading.lightCategory,
        reading.environmentCondition,
        Boolean(reading.isSimulated),
        reading.recordedAt || null,
      ]
    );

    const device = await this.getDeviceById(reading.deviceId);
    return mapReading({
      ...rows[0],
      device_code: device?.deviceCode,
      device_name: device?.name,
      location_name: device?.locationName,
    });
  },

  async getLatestReading(deviceId = null) {
    const params = [];
    let where = '';
    if (deviceId) {
      params.push(deviceId);
      where = 'WHERE sr.device_id = $1';
    }
    const { rows } = await getPool().query(
      `SELECT sr.*, d.device_code, d.name AS device_name, d.location_name
       FROM sensor_readings sr
       JOIN devices d ON d.id = sr.device_id
       ${where}
       ORDER BY sr.recorded_at DESC
       LIMIT 1`,
      params
    );
    return mapReading(rows[0]);
  },

  async getReadings({ deviceId = null, startDate = null, endDate = null, rangeHours = null, limit = 200, order = 'DESC' } = {}) {
    const conditions = [];
    const params = [];

    if (deviceId) {
      params.push(deviceId);
      conditions.push(`sr.device_id = $${params.length}`);
    }
    if (rangeHours) {
      params.push(Number(rangeHours));
      conditions.push(`sr.recorded_at >= NOW() - ($${params.length} || ' hours')::INTERVAL`);
    }
    if (startDate) {
      params.push(new Date(startDate));
      conditions.push(`sr.recorded_at >= $${params.length}`);
    }
    if (endDate) {
      params.push(new Date(endDate));
      conditions.push(`sr.recorded_at <= $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const safeOrder = order === 'ASC' ? 'ASC' : 'DESC';

    const countQuery = await getPool().query(
      `SELECT COUNT(*)::int AS total FROM sensor_readings sr ${where}`,
      params
    );

    const statsQuery = await getPool().query(
      `SELECT
        COUNT(*)::int AS count,
        COALESCE(AVG(temperature), 0) AS temp_avg,
        COALESCE(MIN(temperature), 0) AS temp_min,
        COALESCE(MAX(temperature), 0) AS temp_max,
        COALESCE(AVG(humidity), 0) AS hum_avg,
        COALESCE(MIN(humidity), 0) AS hum_min,
        COALESCE(MAX(humidity), 0) AS hum_max,
        COALESCE(AVG(light_raw), 0) AS light_avg,
        COALESCE(MIN(light_raw), 0) AS light_min,
        COALESCE(MAX(light_raw), 0) AS light_max
       FROM sensor_readings sr ${where}`,
      params
    );

    const limitParams = [...params, Number(limit)];
    const { rows } = await getPool().query(
      `SELECT sr.*, d.device_code, d.name AS device_name, d.location_name
       FROM sensor_readings sr
       JOIN devices d ON d.id = sr.device_id
       ${where}
       ORDER BY sr.recorded_at ${safeOrder}
       LIMIT $${limitParams.length}`,
      limitParams
    );

    const st = statsQuery.rows[0];
    return {
      readings: rows.map(mapReading),
      totalAvailable: countQuery.rows[0].total,
      stats: {
        count: Number(st.count),
        temperature: {
          avg: Number(Number(st.temp_avg).toFixed(2)),
          min: Number(Number(st.temp_min).toFixed(2)),
          max: Number(Number(st.temp_max).toFixed(2)),
        },
        humidity: {
          avg: Number(Number(st.hum_avg).toFixed(2)),
          min: Number(Number(st.hum_min).toFixed(2)),
          max: Number(Number(st.hum_max).toFixed(2)),
        },
        lightRaw: {
          avg: Math.round(Number(st.light_avg)),
          min: Math.round(Number(st.light_min)),
          max: Math.round(Number(st.light_max)),
        },
      },
    };
  },

  async insertEvent(deviceId, eventType, message, metadata = {}, createdBy = null) {
    const { rows } = await getPool().query(
      `INSERT INTO device_events (device_id, event_type, message, metadata, created_by)
       VALUES ($1, $2, $3, $4::jsonb, $5)
       RETURNING *`,
      [deviceId, eventType, message, JSON.stringify(metadata), createdBy]
    );
    return mapEvent(rows[0]);
  },

  async getEventsByDevice(deviceId, limit = 30) {
    const { rows } = await getPool().query(
      `SELECT de.*, u.full_name AS created_by_name
       FROM device_events de
       LEFT JOIN users u ON u.id = de.created_by
       WHERE de.device_id = $1
       ORDER BY de.created_at DESC
       LIMIT $2`,
      [deviceId, limit]
    );
    return rows.map(mapEvent);
  },

  async getSettings() {
    const { rows } = await getPool().query('SELECT * FROM system_settings WHERE id = 1 LIMIT 1');
    if (!rows[0]) {
      await getPool().query('INSERT INTO system_settings (id) VALUES (1) ON CONFLICT DO NOTHING');
      const retry = await getPool().query('SELECT * FROM system_settings WHERE id = 1 LIMIT 1');
      return mapSettings(retry.rows[0]);
    }
    return mapSettings(rows[0]);
  },

  async updateSettings(payload) {
    const { rows } = await getPool().query(
      `UPDATE system_settings
       SET send_interval_seconds = $1,
           temp_min_threshold = $2,
           temp_max_threshold = $3,
           humidity_min_threshold = $4,
           humidity_max_threshold = $5,
           light_dark_threshold = $6,
           light_bright_threshold = $7,
           notifications_enabled = $8,
           email_alerts_enabled = $9,
           alert_email = $10,
           simulation_enabled = $11,
           default_theme = $12,
           updated_at = NOW()
       WHERE id = 1
       RETURNING *`,
      [
        payload.sendIntervalSeconds,
        payload.tempMinThreshold,
        payload.tempMaxThreshold,
        payload.humidityMinThreshold,
        payload.humidityMaxThreshold,
        payload.lightDarkThreshold,
        payload.lightBrightThreshold,
        payload.notificationsEnabled,
        payload.emailAlertsEnabled,
        payload.alertEmail || '',
        payload.simulationEnabled,
        payload.defaultTheme,
      ]
    );
    return mapSettings(rows[0]);
  },

  async getSystemMetrics() {
    const [devRes, readRes] = await Promise.all([
      getPool().query('SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE is_active)::int AS active FROM devices'),
      getPool().query('SELECT COUNT(*)::int AS total FROM sensor_readings'),
    ]);
    return {
      totalDevices: devRes.rows[0].total,
      activeDevices: devRes.rows[0].active,
      totalReadings: readRes.rows[0].total,
    };
  },
};

