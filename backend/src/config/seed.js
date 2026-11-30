import bcrypt from 'bcryptjs';
import { env } from './env.js';
import { getPool, closePool } from './database.js';
import { classifyLight, classifyEnvironmentPoint } from '../services/analysisService.js';

async function seedDatabase() {
  if (!env.adminInitialEmail || !env.adminInitialPassword) {
    throw new Error(
      'ADMIN_INITIAL_EMAIL dan ADMIN_INITIAL_PASSWORD wajib diisi di file backend/.env sebelum menjalankan db:seed.'
    );
  }

  if (env.adminInitialPassword.length < 8) {
    throw new Error('ADMIN_INITIAL_PASSWORD harus memiliki minimal 8 karakter.');
  }

  const pool = getPool();
  const passwordHash = await bcrypt.hash(env.adminInitialPassword, 12);

  // 1. Seed akun Admin awal (tanpa password plaintext di source code)
  const adminRes = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, updated_at = NOW()
     RETURNING id, email`,
    [env.adminInitialName, env.adminInitialEmail.toLowerCase(), passwordHash]
  );
  const adminId = adminRes.rows[0].id;
  console.log(`[DB Seed] Akun Admin siap: ${adminRes.rows[0].email}`);

  // 2. Seed perangkat IoT awal
  const seedDevices = [
    {
      deviceCode: 'WEATHER-001',
      name: 'Stasiun Taman Riset Utama',
      locationName: 'Taman Riset Fakultas Teknik',
      address: 'Jl. Telekomunikasi No. 1, Area Terbuka Gedung Lab IoT, Lantai Rooftop',
      latitude: -6.973316,
      longitude: 107.630348,
      description: 'Unit ESP32 DevKit V1 utama dengan sensor DHT11 dan LDR terlindung pelindung radiasi surya.',
      sensors: ['DHT11 (Suhu & Kelembapan Udara)', 'LDR GL5528 (Intensitas Cahaya ADC)'],
      status: 'online',
    },
    {
      deviceCode: 'WEATHER-002',
      name: 'Stasiun Greenhouse Hidroponik',
      locationName: 'Greenhouse Zona Barat',
      address: 'Kompleks Kebun Percobaan Blok B-04, Area Rumah Kaca',
      latitude: -6.97412,
      longitude: 107.631512,
      description: 'Pemantauan mikroklimat ruang tanam tertutup untuk kontrol kelembapan dan pencahayaan.',
      sensors: ['DHT11 (Suhu & Kelembapan Udara)', 'LDR GL5528 (Intensitas Cahaya ADC)'],
      status: 'online',
    },
  ];

  const deviceIds = [];
  for (const d of seedDevices) {
    const res = await pool.query(
      `INSERT INTO devices (
        device_code, name, location_name, address, latitude, longitude,
        description, sensors, status, is_active, last_seen_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,TRUE,NOW())
      ON CONFLICT (device_code) DO UPDATE SET updated_at = NOW()
      RETURNING id, device_code`,
      [
        d.deviceCode,
        d.name,
        d.locationName,
        d.address,
        d.latitude,
        d.longitude,
        d.description,
        JSON.stringify(d.sensors),
        d.status,
      ]
    );
    deviceIds.push({ id: res.rows[0].id, code: res.rows[0].device_code });

    await pool.query(
      `INSERT INTO device_events (device_id, event_type, message, metadata, created_by)
       VALUES ($1, 'CREATED', $2, $3::jsonb, $4)`,
      [
        res.rows[0].id,
        `Perangkat ${d.deviceCode} terdaftar di lokasi ${d.locationName}.`,
        JSON.stringify({ locationName: d.locationName }),
        adminId,
      ]
    );
  }

  // 3. Seed riwayat pembacaan simulasi 24 jam terakhir jika tabel masih kosong
  const countRes = await pool.query('SELECT COUNT(*)::int AS total FROM sensor_readings');
  if (countRes.rows[0].total === 0) {
    const now = Date.now();
    const totalPoints = 96; // setiap 15 menit selama 24 jam
    for (const dev of deviceIds) {
      const offsetTemp = dev.code === 'WEATHER-002' ? 1.4 : 0;
      const offsetHum = dev.code === 'WEATHER-002' ? 5.5 : 0;

      for (let i = totalPoints; i >= 1; i--) {
        const ts = new Date(now - i * 15 * 60 * 1000);
        const hour = ts.getHours() + ts.getMinutes() / 60;
        const solarWave = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));

        const temperature = Number(
          (24.2 + solarWave * 7.4 + offsetTemp + (Math.sin(i * 0.7) * 0.6)).toFixed(1)
        );
        const humidity = Number(
          Math.min(96, Math.max(38, 82 - solarWave * 21 + offsetHum + Math.cos(i * 0.5) * 2.5)).toFixed(1)
        );
        const lightRaw = Math.round(
          Math.min(4050, Math.max(120, 260 + solarWave * 3150 + Math.sin(i * 1.1) * 180))
        );
        const { lightPercent, lightCategory } = classifyLight(lightRaw);
        const condition = classifyEnvironmentPoint(temperature, humidity, lightRaw);

        await pool.query(
          `INSERT INTO sensor_readings
            (device_id, temperature, humidity, light_raw, light_percent, light_category, environment_condition, is_simulated, recorded_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE,$8)`,
          [dev.id, temperature, humidity, lightRaw, lightPercent, lightCategory, condition, ts]
        );
      }
    }
    console.log('[DB Seed] Data historis simulasi 24 jam (berlabel is_simulated=true) berhasil dibuat.');
  } else {
    console.log('[DB Seed] Data sensor_readings sudah ada, melewati pengisian awal.');
  }
}

seedDatabase()
  .then(async () => {
    await closePool();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[DB Seed] Gagal:', err.message);
    await closePool();
    process.exit(1);
  });

