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

  // Hanya seed akun Admin awal — perangkat ESP32 & lokasi kosong sampai ESP32 asli terhubung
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

  console.log(
    `[DB Seed] Akun Admin siap: username="${adminRes.rows[0].username}" (${adminRes.rows[0].email}). Perangkat ESP32 akan terdeteksi otomatis saat terhubung.`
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
