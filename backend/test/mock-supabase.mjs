// Server Supabase Auth tiruan untuk pengujian: JWKS + GET /auth/v1/user.
// Juga mengekspor fungsi pembuat token (dipakai e2e.mjs).
import http from 'node:http';
import { exportJWK, generateKeyPair, jwtVerify, SignJWT, createLocalJWKSet } from 'jose';

export const PORT = Number(process.env.MOCK_SUPABASE_PORT ?? 54321);
export const ISSUER = `http://localhost:${PORT}/auth/v1`;

const { publicKey, privateKey } = await generateKeyPair('ES256');
const jwk = { ...(await exportJWK(publicKey)), kid: 'test-key', alg: 'ES256', use: 'sig' };
const localJwks = createLocalJWKSet({ keys: [jwk] });

export async function makeToken({ sub = crypto.randomUUID(), email, aal = 'aal2', sessionId = crypto.randomUUID(), expiresIn = '1h', key = privateKey } = {}) {
  return new SignJWT({ email, aal, role: 'authenticated', session_id: sessionId })
    .setProtectedHeader({ alg: 'ES256', kid: 'test-key' })
    .setSubject(sub)
    .setIssuer(ISSUER)
    .setAudience('authenticated')
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(key);
}

export async function otherKey() {
  return (await generateKeyPair('ES256')).privateKey;
}

// Akun uji: email apa pun dengan password ini dianggap benar
export const TEST_PASSWORD = 'rahasia123';
const refreshTokens = new Map(); // refresh_token -> { email, sessionId }

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}

async function issue(email, sessionId) {
  const refresh = crypto.randomUUID();
  refreshTokens.set(refresh, { email, sessionId });
  return {
    access_token: await makeToken({ email, aal: 'aal1', sessionId }),
    refresh_token: refresh,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    // seperti Supabase asli: supabase-js menolak sesi tanpa objek user
    user: { id: 'sb-' + email, aud: 'authenticated', role: 'authenticated', email, factors: [] },
  };
}

// Pesan WhatsApp yang "terkirim" lewat provider tiruan (Fonnte / Twilio)
export const sentWhatsApp = [];

async function readForm(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return Object.fromEntries(new URLSearchParams(raw));
}

export const server = http.createServer(async (req, res) => {
  const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (req.method === 'POST' && req.url === '/wa/send-message') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    if (req.headers['x-api-key'] !== 'wa-key') return send(401, { success: false, message: 'unauthorized' });
    const b = JSON.parse(raw);
    if (String(b.number).startsWith('62899')) return send(200, { success: false, message: 'number not on whatsapp' });
    sentWhatsApp.push({ provider: 'http', to: b.number, text: b.text, otp: b.otp });
    return send(200, { success: true, id: 'ABC' });
  }
  if (req.method === 'POST' && req.url === '/fonnte/send') {
    if (req.headers.authorization !== 'fonnte-test-token') return send(200, { Status: false, reason: 'token invalid' });
    const f = await readForm(req);
    sentWhatsApp.push({ provider: 'fonnte', to: f.target, text: f.message });
    return send(200, { detail: 'success! message in queue', status: true, target: [f.target] });
  }
  if (req.method === 'POST' && req.url === '/twilio/2010-04-01/Accounts/ACtest/Messages.json') {
    const expected = 'Basic ' + Buffer.from('ACtest:twilio-secret').toString('base64');
    if (req.headers.authorization !== expected) return send(401, { message: 'Authenticate' });
    const f = await readForm(req);
    sentWhatsApp.push({ provider: 'twilio', to: f.To, from: f.From, text: f.Body });
    return send(201, { sid: 'SM1', status: 'queued' });
  }
  if (req.url?.startsWith('/auth/v1/token') || req.url?.split('?')[0] === '/auth/v1/logout') {
    if (!req.headers.apikey) return send(401, { message: 'No API key found in request' });
  }
  if (req.method === 'POST' && req.url === '/auth/v1/token?grant_type=password') {
    const { email, password } = await readJson(req);
    if (password !== TEST_PASSWORD) return send(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    return send(200, await issue(email, crypto.randomUUID()));
  }
  if (req.method === 'POST' && req.url === '/auth/v1/token?grant_type=refresh_token') {
    const { refresh_token } = await readJson(req);
    const s = refreshTokens.get(refresh_token);
    if (!s) return send(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
    refreshTokens.delete(refresh_token);
    return send(200, await issue(s.email, s.sessionId));
  }
  if (req.method === 'POST' && req.url?.split('?')[0] === '/auth/v1/logout') {
    res.writeHead(204); return res.end();
  }
  if (req.url === '/auth/v1/.well-known/jwks.json') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ keys: [jwk] }));
  }
  if (req.url === '/auth/v1/user') {
    const token = (req.headers.authorization ?? '').replace(/^Bearer /, '');
    if (!req.headers.apikey) { res.writeHead(401); return res.end('{}'); }
    try {
      const { payload } = await jwtVerify(token, localJwks, { issuer: ISSUER });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ id: payload.sub, email: payload.email }));
    } catch {
      res.writeHead(401); return res.end('{}');
    }
  }
  res.writeHead(404); res.end();
});

await new Promise((r) => server.listen(PORT, r));
