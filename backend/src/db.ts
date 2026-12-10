import 'dotenv/config';
import pg from 'pg';

const databaseUrl = process.env.DATABASE_URL?.trim().replace(/^(['"])(.*)\1$/, '$2');
if (!databaseUrl) throw new Error('Environment variable DATABASE_URL wajib diisi (lihat .env.example)');

export const pool = new pg.Pool({ connectionString: databaseUrl, max: 10 });

// Koneksi idle yang terputus (DB restart / jaringan) jangan sampai mematikan proses API;
// pool akan membuka koneksi baru pada query berikutnya.
pool.on('error', (err) => {
  console.error('[db] koneksi idle terputus:', err.message);
});

export type Db = pg.Pool | pg.PoolClient;

/** Jalankan fn di dalam satu transaksi; rollback otomatis jika error. */
export async function withTx<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
