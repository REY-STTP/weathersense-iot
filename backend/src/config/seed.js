import bcrypt from 'bcryptjs';
import { env } from './env.js';
import { getPool, closePool } from './database.js';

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

  // 1. Seed akun Admin awal
  const adminRes = await pool.query(
    `INSERT INTO users (full_name, username, email, password_hash, role)
     VALUES ($1, LOWER($2), LOWER($3), $4, 'admin')
     ON CONFLICT (email) DO UPDATE
       SET full_name = EXCLUDED.full_name,
           username = EXCLUDED.username,
           password_hash = EXCLUDED.password_hash,
           updated_at = NOW()
     RETURNING id, username, email`,
    [env.adminInitialName, env.adminInitialUsername, env.adminInitialEmail, passwordHash]
  );
  const adminId = adminRes.rows[0].id;
  console.log(`[DB Seed] Akun Admin siap: username="${adminRes.rows[0].username}" (${adminRes.rows[0].email})`);

  // 2. Seed inventaris perangkat ESP32 yang siap dipilih saat Admin menambahkan lokasi
  //    (Lokasi sengaja dibiarkan kosong hingga Admin menambahkannya di halaman Manajemen Admin)
  const seedDevices = [
    {
      deviceCode: 'WEATHER-001',
      name: 'ESP32 DevKit V1 — Unit 01',
      description: 'Modul ESP32 DevKit V1 siap pasang dengan sensor DHT11 dan LDR.',
      sensors: ['DHT11 (Suhu & Kelembapan Udara)', 'LDR (Intensitas Cahaya ADC)'],
    },
    {
      deviceCode: 'WEATHER-002',
      name: 'ESP32 DevKit V1 — Unit 02',
      description: 'Modul ESP32 DevKit V1 cadangan dengan sensor DHT11 dan LDR.',
      sensors: ['DHT11 (Suhu & Kelembapan Udara)', 'LDR (Intensitas Cahaya ADC)'],
    },
  ];

  for (const d of seedDevices) {
    const res = await pool.query(
      `INSERT INTO devices (
        device_code, name, location_name, address, description, sensors, status, is_active
      )
      VALUES ($1, $2, '', '', $3, $4::jsonb, 'offline', TRUE)
      ON CONFLICT (device_code) DO NOTHING
      RETURNING id`,
      [d.deviceCode, d.name, d.description, JSON.stringify(d.sensors)]
    );

    if (res.rows[0]) {
      await pool.query(
        `INSERT INTO device_events (device_id, event_type, message, metadata, created_by)
         VALUES ($1, 'CREATED', $2, '{}'::jsonb, $3)`,
        [
          res.rows[0].id,
          `Perangkat ${d.deviceCode} terdaftar di inventaris (belum dipasangkan ke lokasi).`,
          adminId,
        ]
      );
    }
  }

  console.log(
    '[DB Seed] Inventaris ESP32 siap. Tabel lokasi sengaja dibiarkan kosong hingga Admin menambahkan lokasi.'
  );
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
