/** Jalankan file SQL di folder migrations/ yang belum pernah dijalankan (urut nama file). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db.js';

// Cari folder migrations/: jalan via tsx (scripts/) atau hasil build (dist/scripts/), atau MIGRATIONS_DIR
const here = path.dirname(fileURLToPath(import.meta.url));
const candidates = [
  process.env.MIGRATIONS_DIR,
  path.join(here, '..', 'migrations'),
  path.join(here, '..', '..', 'migrations'),
  path.join(process.cwd(), 'migrations'),
].filter((d): d is string => !!d);
const found = candidates.find((d) => fs.existsSync(d));
if (!found) {
  console.error('Folder migrations/ tidak ditemukan. Dicari di:\n  ' + candidates.join('\n  '));
  process.exit(1);
}
const dir: string = found;
console.log(`Folder migrasi: ${dir}`);

async function main() {
  await pool.query(`CREATE TABLE IF NOT EXISTS public.fpa_app_migrations (
    name varchar PRIMARY KEY, applied_at timestamp NOT NULL DEFAULT now())`);
  const done = new Set(
    (await pool.query<{ name: string }>('SELECT name FROM public.fpa_app_migrations')).rows.map((r) => r.name),
  );
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    if (done.has(file)) continue;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(fs.readFileSync(path.join(dir, file), 'utf8'));
      await client.query('INSERT INTO public.fpa_app_migrations (name) VALUES ($1)', [file]);
      await client.query('COMMIT');
      console.info(`✔ ${file}`);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error(`✘ ${file}`);
      throw err;
    } finally {
      client.release();
    }
  }
  console.info('Migrasi selesai');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
