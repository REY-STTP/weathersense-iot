import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getPool, closePool } from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf-8');

  console.log('[DB Init] Menjalankan skema database PostgreSQL WeatherSense...');
  const pool = getPool();
  await pool.query(sql);
  console.log('[DB Init] Semua tabel (users, devices, sensor_readings, device_events, system_settings) berhasil disiapkan.');
}

initDatabase()
  .then(async () => {
    await closePool();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[DB Init] Gagal inisialisasi database:', err.message);
    await closePool();
    process.exit(1);
  });

