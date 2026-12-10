// Uji API end-to-end dengan Supabase Auth tiruan.
// Pemakaian (dari folder backend, database KHUSUS UJI sudah berisi schema + migrasi + seed):
//   DATABASE_URL=postgres://.../balrich_test node test/e2e.mjs
import { spawn } from 'node:child_process';
import { makeToken, otherKey, PORT as MOCK_PORT, sentWhatsApp, server as mockServer } from './mock-supabase.mjs';

const API_PORT = 3999;
const API = `http://localhost:${API_PORT}`;
const FPA = '00000000-0000-0000-0000-000000000301';
const INTERNAL = 'test-internal-key';
let fails = 0;

const check = (name, cond, extra) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (!cond) {
    fails++;
    if (extra !== undefined) console.log('      ', JSON.stringify(extra).slice(0, 600));
  }
};

async function call(method, path, body, token, headers = {}) {
  const r = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  return { status: r.status, body: text ? JSON.parse(text) : null };
}

async function startApi(extraEnv) {
  try {
    await fetch(`${API}/health`);
    throw new Error(`Port ${API_PORT} sudah dipakai proses lain; hentikan dulu`);
  } catch (e) {
    if (String(e.message).startsWith('Port')) throw e;
  }
  // Satu proses node (bukan lewat npx) supaya bisa dimatikan dengan pasti
  // E2E_USE_DIST=1 -> uji hasil build (dist/), sama seperti di container Docker
  const args = process.env.E2E_USE_DIST === '1' ? ['dist/src/server.js'] : ['--import', 'tsx', 'src/server.ts'];
  const child = spawn(process.execPath, args, {
    env: {
      ...process.env,
      PORT: String(API_PORT),
      SUPABASE_URL: process.env.E2E_SUPABASE_URL ?? `http://localhost:${MOCK_PORT}`,
      INTERNAL_API_KEY: INTERNAL,
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${API}/health`)).ok) return child;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  child.kill();
  throw new Error('API tidak menyala');
}

async function stop(child) {
  if (child.exitCode === null) {
    await new Promise((r) => {
      child.once('exit', r);
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 3000).unref();
    });
  }
  // pastikan port sudah bebas sebelum server berikutnya dinyalakan
  for (let i = 0; i < 40; i++) {
    try { await fetch(`${API}/health`); } catch { return; }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Port ${API_PORT} masih dipakai proses lain`);
}

// ---------------- Mode JWKS (default) ----------------
let api = await startApi({ SUPABASE_AUTH_MODE: 'jwks' });
console.log('== mode jwks ==');

const budi = await makeToken({ email: 'BUDI@balrich.co.id' });
const rina = await makeToken({ email: 'rina@balrich.co.id' });

let r = await call('GET', '/auth/me');
check('tanpa token -> 401', r.status === 401, r);
r = await call('GET', '/auth/me', null, await makeToken({ email: 'budi@balrich.co.id', key: await otherKey() }));
check('token ditandatangani key lain -> 401', r.status === 401, r);
r = await call('GET', '/auth/me', null, await makeToken({ email: 'budi@balrich.co.id', expiresIn: '-1m' }));
check('token kedaluwarsa -> 401', r.status === 401, r);
r = await call('GET', '/auth/me', null, await makeToken({ email: 'budi@balrich.co.id', aal: 'aal1' }));
check('baru password (aal1), belum OTP -> 401 mfa_required', r.status === 401 && r.body.error.code === 'mfa_required', r);
r = await call('GET', '/auth/me', null, await makeToken({ email: 'tidakada@balrich.co.id' }));
check('email tidak ada di tabel users -> 403', r.status === 403, r);
r = await call('GET', '/auth/me', null, await makeToken({ email: 'andi@balrich.co.id' }));
check('user tanpa akses approver -> 403', r.status === 403, r);
r = await call('GET', '/auth/me', null, await makeToken({ email: 'dobel@balrich.co.id' }));
check('email dipakai 2 user -> 409', r.status === 409 && r.body.error.code === 'email_not_unique', r);
r = await call('GET', '/auth/me', null, budi);
check('budi (email beda huruf besar/kecil) -> 200', r.status === 200 && r.body.user.initials === 'BS' && r.body.user.job === 'Supervisor Workshop', r);

// --- submit
r = await call('POST', `/fpa/${FPA}/submit`, null, null, { 'X-Internal-Key': 'salah-key-xxxxxx' });
check('submit tanpa kunci benar -> 403', r.status === 403, r);
r = await call('POST', `/fpa/${FPA}/submit`, null, null, { 'X-Internal-Key': INTERNAL });
check('submit -> 2 approver', r.status === 200 && r.body.approverCount === 2, r);
r = await call('POST', `/fpa/00000000-0000-0000-0000-000000000302/submit`, null, null, { 'X-Internal-Key': INTERNAL });
check('submit FPA item-gudang saja', r.status === 200, r);

// --- list
r = await call('GET', '/fpa', null, budi);
check('daftar: 1 FPA (FPA item gudang saja disembunyikan)', r.status === 200 && r.body.items.length === 1 && r.body.counts.all === 1 && r.body.counts.pending === 1, r.body);
const it = r.body.items?.[0] ?? {};
check('daftar: 5 item, 11 pcs, 230.000 + 350.000 = 580.000', it.itemCount === 5 && it.pcs === 11 && it.spareParts === 230000 && it.fees === 350000 && it.grandTotal === 580000, it);
r = await call('GET', '/fpa?q=kalmar', null, budi);
check('cari nama part', r.body.items.length === 1, r.body);
r = await call('GET', '/fpa?q=BG-1', null, budi);
check('cari part gudang tidak ketemu', r.body.items.length === 0, r.body);
r = await call('GET', '/fpa?status=approved', null, budi);
check('filter approved kosong, counts tetap', r.body.items.length === 0 && r.body.counts.all === 1, r.body);

// --- detail
r = await call('GET', `/fpa/${FPA}`, null, budi);
const d = r.body;
check('detail: status pending, canAct', d.status === 'pending' && d.canAct === true, d);
check('detail: aset & pool', d.policeNo === 'B 9512 TXA' && d.poolName === 'Pool Cakung', d);
check('detail: 5 item non-internal', d.items?.length === 5 && !d.items.some((x) => x.partNumber === 'BG-1'), d.items);
check('detail: harga PO dari PO terbaru (125.000)', d.items[0].poPrice === 125000 && d.items[0].poStatus === 'below', d.items[0]);
check('detail: ringkasan PO 200.000 vs 947.500 = -747.500', d.poSummary.maintenanceWithPo === 200000 && d.poSummary.poTotal === 947500 && d.poSummary.diff === -747500, d.poSummary);
check('detail: 3 bawah, 1 atas, 1 tanpa', d.poSummary.below === 3 && d.poSummary.above === 1 && d.poSummary.none === 1, d.poSummary);
check('detail: belum ada approver tampil', d.approver === null, d.approver);
check('detail: biaya tambahan', d.feesTotal === 350000 && d.fees.length === 1 && d.fees[0].amount === 350000, d.fees);

await call('POST', `/fpa/${FPA}/open`, null, budi);
await new Promise((res) => setTimeout(res, 50));
await call('POST', `/fpa/${FPA}/open`, null, rina);
r = await call('GET', `/fpa/${FPA}`, null, budi);
check('approver tampil = yang terakhir membuka (rina, reviewing)', r.body.approver?.name === 'Rina Wulandari' && r.body.approver.state === 'reviewing' && r.body.approver.job === 'Kepala Bengkel', r.body.approver);

// --- tolak tanpa alasan, lalu setujui bersamaan
r = await call('POST', `/fpa/${FPA}/reject`, { notes: '  ' }, rina);
check('tolak tanpa alasan -> 400', r.status === 400, r);
const [a1, a2] = await Promise.all([
  call('POST', `/fpa/${FPA}/approve`, { notes: 'OK' }, budi),
  call('POST', `/fpa/${FPA}/approve`, {}, rina),
]);
const statuses = [a1.status, a2.status].sort();
check('dua approver bersamaan: satu 200, satu 409', statuses[0] === 200 && statuses[1] === 409, [a1, a2]);
const winner = a1.status === 200 ? a1.body : a2.body;
check('setelah disetujui: status approved, approver = pemutus', winner.status === 'approved' && winner.approver?.state === 'approved' && winner.canAct === false, winner.approver);
r = await call('GET', `/fpa/${FPA}`, null, a1.status === 200 ? rina : budi);
check('approver lain: canAct false', r.body.canAct === false && r.body.status === 'approved', r.body);
r = await call('POST', `/fpa/${FPA}/reject`, { notes: 'telat' }, rina);
check('tolak setelah disetujui -> 409', r.status === 409, r);
r = await call('GET', '/fpa?status=approved', null, rina);
check('daftar approved = 1', r.body.items.length === 1 && r.body.counts.approved === 1, r.body);
r = await call('GET', '/fpa/not-a-uuid', null, rina);
check('id tidak valid -> 400', r.status === 400, r);

await stop(api);

// ---------------- Mode remote (JWT secret lama) ----------------
api = await startApi({ SUPABASE_AUTH_MODE: 'remote', SUPABASE_PUBLISHABLE_KEY: 'test-publishable' });
console.log('== mode remote ==');
r = await call('GET', '/auth/me', null, await makeToken({ email: 'rina@balrich.co.id' }));
check('remote: token sah -> 200', r.status === 200 && r.body.user.initials === 'RW', r);
r = await call('GET', '/auth/me', null, await makeToken({ email: 'rina@balrich.co.id', key: await otherKey() }));
check('remote: token palsu -> 401', r.status === 401, r);
r = await call('GET', '/auth/me', null, await makeToken({ email: 'rina@balrich.co.id', aal: 'aal1' }));
check('remote: aal1 -> 401 mfa_required', r.status === 401 && r.body.error.code === 'mfa_required', r);
await stop(api);

// ---------------- OTP_MODE=display (sementara) ----------------
api = await startApi({ SUPABASE_AUTH_MODE: 'jwks', OTP_MODE: 'display', OTP_SECRET: 'rahasia-uji', SUPABASE_PUBLISHABLE_KEY: 'test-publishable' });
console.log('== OTP_MODE=display ==');
r = await call('GET', '/auth/config');
check('config: otpMode display', r.body.otpMode === 'display', r);
const sesi = crypto.randomUUID();
const budiAal1 = await makeToken({ email: 'budi@balrich.co.id', aal: 'aal1', sessionId: sesi });
r = await call('GET', '/fpa', null, budiAal1);
check('belum OTP -> 401 otp_required', r.status === 401 && r.body.error.code === 'otp_required', r);
r = await call('POST', '/auth/otp/request', null, await makeToken({ email: 'andi@balrich.co.id', aal: 'aal1' }));
check('minta OTP oleh non-approver -> 403', r.status === 403, r);
r = await call('POST', '/auth/otp/request', null, budiAal1);
const kode = r.body.otp?.code;
check('minta OTP -> kode 6 digit dikembalikan', r.status === 200 && /^\d{6}$/.test(kode ?? ''), r);
r = await call('POST', '/auth/otp/request', null, budiAal1);
check('minta lagi < 60 dtk -> 429', r.status === 429 && r.body.error.retryAfterSeconds > 0, r);
const salah = kode === '000000' ? '111111' : '000000';
r = await call('POST', '/auth/otp/verify', { code: salah }, budiAal1);
check('kode salah -> sisa 2', r.status === 400 && r.body.error.remainingAttempts === 2, r);
r = await call('POST', '/auth/otp/verify', { code: kode }, await makeToken({ email: 'budi@balrich.co.id', aal: 'aal1' }));
check('kode dari sesi lain ditolak', r.status === 400, r);
r = await call('POST', '/auth/otp/verify', { code: kode }, budiAal1);
check('kode benar -> 200', r.status === 200 && r.body.user.initials === 'BS', r);
r = await call('GET', '/fpa', null, budiAal1);
check('setelah OTP: daftar FPA bisa dibuka', r.status === 200 && Array.isArray(r.body.items), r);
r = await call('GET', '/auth/me', null, await makeToken({ email: 'budi@balrich.co.id', aal: 'aal1' }));
check('sesi login baru tetap wajib OTP', r.status === 401 && r.body.error.code === 'otp_required', r);
r = await call('POST', '/auth/otp/verify', { code: kode }, budiAal1);
check('kode yang sudah dipakai tidak bisa dipakai lagi', r.status === 400, r);
// ---- Login lewat backend (POST /auth/login) ----
console.log('== POST /auth/login (display) ==');
r = await call('POST', '/auth/login', { email: 'rina@balrich.co.id', password: 'salah' });
check('login: password salah -> 401 invalid_credentials', r.status === 401 && r.body.error.code === 'invalid_credentials', r);
r = await call('POST', '/auth/login', { email: 'andi@balrich.co.id', password: 'rahasia123' });
check('login: bukan approver -> 403', r.status === 403, r);
r = await call('POST', '/auth/login', { email: 'tidak-email', password: 'x' });
check('login: email tidak valid -> 400', r.status === 400, r);
r = await call('POST', '/auth/login', { email: 'Rina@Balrich.co.id', password: 'rahasia123' });
check('login: berhasil -> token + kode OTP', r.status === 200 && !!r.body.access_token && !!r.body.refresh_token && /^\d{6}$/.test(r.body.otp?.code ?? '') && r.body.user.initials === 'RW', r);
const loginTok = r.body.access_token, loginCode = r.body.otp?.code, loginRefresh = r.body.refresh_token;
r = await call('GET', '/auth/me', null, loginTok);
check('login: sebelum OTP -> 401 otp_required', r.status === 401 && r.body.error.code === 'otp_required', r);
r = await call('POST', '/auth/otp/verify', { code: loginCode }, loginTok);
check('login: verifikasi kode dari respons login -> 200', r.status === 200, r);
r = await call('GET', '/fpa', null, loginTok);
check('login: setelah OTP daftar FPA bisa dibuka', r.status === 200, r);
r = await call('POST', '/auth/refresh', { refresh_token: loginRefresh });
check('refresh: token baru didapat', r.status === 200 && !!r.body.access_token, r);
r = await call('GET', '/fpa', null, r.body.access_token);
check('refresh: sesi sama, tidak perlu OTP ulang', r.status === 200, r);
r = await call('POST', '/auth/refresh', { refresh_token: loginRefresh });
check('refresh: refresh token lama tidak bisa dipakai lagi -> 401', r.status === 401, r);
r = await call('POST', '/auth/logout', null, loginTok);
check('logout -> 204', r.status === 204, r);
await stop(api);

// tanpa SUPABASE_PUBLISHABLE_KEY -> pesan konfigurasi jelas
api = await startApi({ SUPABASE_AUTH_MODE: 'jwks', OTP_MODE: 'display', SUPABASE_PUBLISHABLE_KEY: '' });
r = await call('POST', '/auth/login', { email: 'rina@balrich.co.id', password: 'rahasia123' });
check('login tanpa SUPABASE_PUBLISHABLE_KEY -> pesan jelas', r.status === 500 && /SUPABASE_PUBLISHABLE_KEY/.test(r.body.error.message), r);
await stop(api);

// ---------------- OTP_MODE=whatsapp ----------------
const MOCK = `http://localhost:${MOCK_PORT}`;
const codeFrom = (text) => text?.match(/: (\d{6})/)?.[1];
api = await startApi({
  OTP_MODE: 'whatsapp', WHATSAPP_PROVIDER: 'fonnte', FONNTE_TOKEN: 'fonnte-test-token',
  FONNTE_API_URL: `${MOCK}/fonnte/send`, SUPABASE_PUBLISHABLE_KEY: 'test-publishable',
});
console.log('== OTP_MODE=whatsapp (fonnte) ==');
r = await call('GET', '/auth/config');
check('config: otpMode whatsapp', r.body.otpMode === 'whatsapp', r);
let before = sentWhatsApp.length;
r = await call('POST', '/auth/login', { email: 'budi@balrich.co.id', password: 'rahasia123' });
const waMsg = sentWhatsApp[sentWhatsApp.length - 1];
check('login: kode TIDAK ada di respons, tujuan disamarkan', r.status === 200 && r.body.otp.code === undefined && r.body.otp.destination === '0812 •••• 4410', r.body.otp);
check('fonnte: pesan terkirim ke 6281234564410', sentWhatsApp.length === before + 1 && waMsg.to === '6281234564410' && /^\d{6}$/.test(codeFrom(waMsg.text) ?? ''), waMsg);
const waTok = r.body.access_token;
r = await call('POST', '/auth/otp/verify', { code: codeFrom(waMsg.text) }, waTok);
check('verifikasi kode dari WhatsApp -> 200', r.status === 200, r);
r = await call('GET', '/fpa', null, waTok);
check('setelah OTP WhatsApp: daftar FPA bisa dibuka', r.status === 200, r);
r = await call('POST', '/auth/login', { email: 'rina@balrich.co.id', password: 'rahasia123' });
check('user tanpa nomor HP -> 400 no_phone', r.status === 400 && r.body.error.code === 'no_phone', r);
await stop(api);

api = await startApi({
  OTP_MODE: 'whatsapp', WHATSAPP_PROVIDER: 'fonnte', FONNTE_TOKEN: 'token-salah',
  FONNTE_API_URL: `${MOCK}/fonnte/send`, SUPABASE_PUBLISHABLE_KEY: 'test-publishable',
});
r = await call('POST', '/auth/login', { email: 'budi@balrich.co.id', password: 'rahasia123' });
check('fonnte gagal (token salah) -> 502 whatsapp_failed', r.status === 502 && r.body.error.code === 'whatsapp_failed', r);
await stop(api);

api = await startApi({
  OTP_MODE: 'whatsapp', WHATSAPP_PROVIDER: 'twilio', TWILIO_ACCOUNT_SID: 'ACtest', TWILIO_AUTH_TOKEN: 'twilio-secret',
  TWILIO_WHATSAPP_FROM: '+14155238886', TWILIO_API_URL: `${MOCK}/twilio`, SUPABASE_PUBLISHABLE_KEY: 'test-publishable',
});
console.log('== OTP_MODE=whatsapp (twilio) ==');
before = sentWhatsApp.length;
r = await call('POST', '/auth/login', { email: 'budi@balrich.co.id', password: 'rahasia123' });
const tw = sentWhatsApp[sentWhatsApp.length - 1];
check('twilio: terkirim ke whatsapp:+6281234564410', r.status === 200 && sentWhatsApp.length === before + 1 && tw.to === 'whatsapp:+6281234564410' && tw.from === 'whatsapp:+14155238886', tw);
r = await call('POST', '/auth/otp/verify', { code: codeFrom(tw.text) }, r.body.access_token);
check('twilio: verifikasi kode -> 200', r.status === 200, r);
await stop(api);

// ---------------- OTP_MODE=whatsapp, server WhatsApp sendiri (http) ----------------
const httpEnv = {
  OTP_MODE: 'whatsapp', WHATSAPP_PROVIDER: 'http', WHATSAPP_HTTP_URL: `${MOCK}/wa/send-message`,
  WHATSAPP_HTTP_AUTH_HEADER: 'X-API-KEY', WHATSAPP_HTTP_AUTH_VALUE: 'wa-key',
  WHATSAPP_HTTP_BODY: '{"number":"{{chatId}}","text":"{{message}}","otp":"{{code}}"}',
  SUPABASE_PUBLISHABLE_KEY: 'test-publishable',
};
api = await startApi(httpEnv);
console.log('== OTP_MODE=whatsapp (http / wa-listener sendiri) ==');
before = sentWhatsApp.length;
r = await call('POST', '/auth/login', { email: 'budi@balrich.co.id', password: 'rahasia123' });
const hw = sentWhatsApp[sentWhatsApp.length - 1];
check('http: body sesuai template (chatId, text multi-baris, otp)', r.status === 200 && sentWhatsApp.length === before + 1 && hw.to === '6281234564410@c.us' && hw.text.includes('\n') && /^\d{6}$/.test(hw.otp), hw);
r = await call('POST', '/auth/otp/verify', { code: hw.otp }, r.body.access_token);
check('http: verifikasi kode -> 200', r.status === 200, r);
await stop(api);

api = await startApi({ ...httpEnv, WHATSAPP_HTTP_AUTH_VALUE: 'salah' });
r = await call('POST', '/auth/login', { email: 'budi@balrich.co.id', password: 'rahasia123' });
check('http: server menolak (401) -> 502 whatsapp_failed', r.status === 502 && r.body.error.code === 'whatsapp_failed', r);
await stop(api);

mockServer.close();
console.log(fails ? `\n${fails} GAGAL` : '\nSEMUA LULUS');
process.exit(fails ? 1 : 0);
