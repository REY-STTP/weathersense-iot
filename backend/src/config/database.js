import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

let pool = null;

export function getPool() {
  if (!pool) {
    const config = env.databaseUrl
      ? {
          connectionString: env.databaseUrl,
          connectionTimeoutMillis: 3000,
          idleTimeoutMillis: 30000,
          max: 15,
        }
      : {
          host: env.pgHost,
          port: env.pgPort,
          user: env.pgUser,
          password: env.pgPassword,
          database: env.pgDatabase,
          connectionTimeoutMillis: 3000,
          idleTimeoutMillis: 30000,
          max: 15,
        };

    pool = new Pool(config);
    pool.on('error', (err) => {
      console.error('[PostgreSQL] Pool error:', err.message);
    });
  }
  return pool;
}

export async function testDatabaseConnection() {
  try {
    const client = await getPool().connect();
    await client.query('SELECT 1');
    client.release();
    return { connected: true, error: null };
  } catch (err) {
    return { connected: false, error: err.message };
  }
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

