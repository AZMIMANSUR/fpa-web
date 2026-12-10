/**
 * Cek kenapa token Supabase diterima/ditolak backend.
 * Pemakaian (dari folder backend):  npm run check-token -- <access_token>
 */
import { decodeJwt, decodeProtectedHeader } from 'jose';
import { config } from '../src/config.js';
import { explainTokenProblem, verifySupabaseToken } from '../src/auth/supabase.js';

const token = (process.argv[2] ?? '').replace(/^Bearer\s+/i, '').trim();
if (!token) {
  console.error('Pemakaian: npm run check-token -- <access_token>');
  process.exit(1);
}

const issuer = config.supabase.jwtIssuer ?? `${config.supabase.url}/auth/v1`;
const authBase = `${config.supabase.url}/auth/v1`;
console.log('== Pengaturan backend ==');
console.log('SUPABASE_URL       :', config.supabase.url);
console.log('SUPABASE_AUTH_MODE :', config.supabase.authMode);
console.log('OTP_MODE           :', config.otp.mode);
console.log('iss yang diharapkan:', issuer);

console.log('\n== Isi token ==');
try {
  const h = decodeProtectedHeader(token);
  const p = decodeJwt(token);
  console.log('alg / kid :', h.alg, '/', h.kid ?? '-');
  console.log('iss       :', p.iss);
  console.log('aud       :', p.aud);
  console.log('email     :', p.email);
  console.log('aal       :', p.aal, ' session_id:', p.session_id ?? '-');
  console.log('kedaluwarsa:', typeof p.exp === 'number' ? new Date(p.exp * 1000).toLocaleString() : '-');
} catch {
  console.log('Tidak bisa dibaca sebagai JWT. Pastikan yang disalin adalah access_token (bukan refresh_token).');
  process.exit(1);
}

console.log('\n== JWKS Supabase ==');
try {
  const res = await fetch(`${authBase}/.well-known/jwks.json`);
  const body = (await res.json()) as { keys?: unknown[] };
  console.log(`HTTP ${res.status}, jumlah key: ${body.keys?.length ?? 0}`);
  if (!body.keys?.length) console.log('-> Tidak ada key asimetris: pakai SUPABASE_AUTH_MODE=remote.');
} catch (e) {
  console.log('Gagal mengambil JWKS:', (e as Error).message);
}

console.log('\n== Hasil verifikasi ==');
try {
  const claims = await verifySupabaseToken(token);
  console.log('DITERIMA. email:', claims.email, ' aal:', claims.aal);
  console.log('Langkah berikutnya backend: cocokkan email ke tabel users dan cek akses approver.');
} catch (e) {
  console.log('DITOLAK.');
  if (config.supabase.authMode === 'jwks') console.log('Alasan:', explainTokenProblem(token, e));
}
process.exit(0);
