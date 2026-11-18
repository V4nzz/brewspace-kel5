import dotenv from 'dotenv';
import path from 'path';
import { Pool } from 'pg';

// Load .env.local explicitly for test script
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('\x1b[31m[ERROR]\x1b[0m DATABASE_URL belum ada di .env.local');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

async function testConnection() {
  console.log('[1/2] Mencoba menghubungkan ke PostgreSQL via DATABASE_URL...');
  try {
    const client = await pool.connect();
    console.log('\x1b[32m[SUCCESS]\x1b[0m Koneksi ke database berhasil terhubung!');

    const res = await client.query(`
      SELECT 
        current_database() AS db_name, 
        current_user AS user_name,
        NOW() AS server_time,
        (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'auth_app') AS auth_tables_count;
    `);

    console.log('[2/2] Info Server:');
    console.table(res.rows);

    client.release();
    await pool.end();
    console.log('\x1b[32m[DONE]\x1b[0m Pengecekan koneksi selesai.');
  } catch (err: unknown) {
    const error = err as Error;
    console.error('\x1b[31m[FAILED]\x1b[0m Gagal terhubung ke database:', error.message);
    await pool.end();
    process.exit(1);
  }
}

testConnection();

