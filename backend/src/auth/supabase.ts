import crypto from 'node:crypto';
import { createRemoteJWKSet, decodeJwt, decodeProtectedHeader, errors as joseErrors, jwtVerify, type JWTPayload } from 'jose';
import { config } from '../config.js';
import { unauthorized } from '../lib/http.js';

export interface SupabaseClaims {
  /** id user di Supabase (auth.users.id) */
  sub: string;
  email: string | null;
  /** aal1 = baru password, aal2 = sudah lolos OTP / MFA */
  aal: string | null;
  /** id sesi login Supabase (berbeda tiap kali login) */
  sessionId: string | null;
}

/** Alamat Auth yang dihubungi backend */
const authBase = `${config.supabase.url}/auth/v1`;
/** Nilai iss yang diharapkan di token */
const issuer = config.supabase.jwtIssuer ?? authBase;

// Public key project Supabase (di-cache oleh jose, maksimal 10 menit sesuai saran Supabase)
const jwks = createRemoteJWKSet(new URL(`${authBase}/.well-known/jwks.json`), {
  cacheMaxAge: 10 * 60 * 1000,
  cooldownDuration: 30 * 1000,
});

function toClaims(p: JWTPayload): SupabaseClaims {
  if (typeof p.sub !== 'string') throw unauthorized();
  return {
    sub: p.sub,
    email: typeof p.email === 'string' && p.email ? p.email : null,
    aal: typeof p.aal === 'string' ? p.aal : null,
    sessionId: typeof p.session_id === 'string' ? p.session_id : null,
  };
}

/**
 * Jelaskan kenapa token ditolak, dalam bahasa yang bisa langsung ditindaklanjuti.
 * Hanya ditulis ke log server (tidak dikirim ke aplikasi).
 */
export function explainTokenProblem(token: string, err: unknown): string {
  let header: { alg?: string; kid?: string } = {};
  let payload: JWTPayload = {};
  try {
    header = decodeProtectedHeader(token);
    payload = decodeJwt(token);
  } catch {
    return 'Bukan token JWT yang valid (cek header Authorization: "Bearer <access_token>", tanpa spasi/kutip berlebih, dan bukan refresh_token).';
  }
  const tips: string[] = [];
  if (config.supabase.authMode === 'jwks' && header.alg === 'HS256') {
    tips.push(
      'Token ditandatangani HS256 (JWT secret lama), tidak bisa dicek dengan JWKS. ' +
        'Set SUPABASE_AUTH_MODE=remote dan isi SUPABASE_PUBLISHABLE_KEY di backend/.env.',
    );
  }
  if (payload.iss !== issuer) {
    tips.push(
      `iss token = ${JSON.stringify(payload.iss)}, backend mengharapkan "${issuer}". ` +
        'Samakan SUPABASE_URL, atau isi SUPABASE_JWT_ISSUER dengan nilai iss token (mis. saat berjalan di Docker).',
    );
  }
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes('authenticated')) tips.push(`aud token = ${JSON.stringify(payload.aud)}, harus "authenticated".`);
  if (typeof payload.exp === 'number' && payload.exp * 1000 < Date.now()) tips.push('Token sudah kedaluwarsa, login ulang.');
  if (err instanceof joseErrors.JWKSNoMatchingKey) {
    tips.push(`Tidak ada public key dengan kid ${JSON.stringify(header.kid)} di ${authBase}/.well-known/jwks.json (token dari project Supabase lain?).`);
  }
  if (err instanceof Error && /fetch|ECONNREFUSED|JWKSTimeout/i.test(`${err.name} ${err.message}`)) {
    tips.push(`Backend tidak bisa mengambil ${authBase}/.well-known/jwks.json. Pastikan Supabase jalan dan SUPABASE_URL benar.`);
  }
  if (!tips.length) tips.push(`${err instanceof Error ? `${err.name}: ${err.message}` : String(err)}`);
  return tips.join(' | ');
}

async function verifyWithJwks(token: string): Promise<SupabaseClaims> {
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer, audience: 'authenticated' });
    return toClaims(payload);
  } catch (err) {
    console.warn(`[auth] token ditolak: ${explainTokenProblem(token, err)}`);
    if (err instanceof joseErrors.JWTExpired) throw unauthorized('Sesi sudah habis, silakan login ulang');
    throw unauthorized();
  }
}

// Mode remote: hasil cek ke server Supabase di-cache sebentar agar tidak dipanggil tiap request
const remoteCache = new Map<string, { claims: SupabaseClaims; until: number }>();
const REMOTE_CACHE_MS = 30 * 1000;

async function verifyWithServer(token: string): Promise<SupabaseClaims> {
  const key = crypto.createHash('sha256').update(token).digest('hex');
  const hit = remoteCache.get(key);
  if (hit && hit.until > Date.now()) return hit.claims;

  let res: Response;
  try {
    res = await fetch(`${authBase}/user`, {
      headers: { apikey: config.supabase.publishableKey, Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error('Tidak bisa menghubungi server Supabase');
  }
  if (!res.ok) {
    console.warn(
      `[auth] token ditolak oleh ${authBase}/user (HTTP ${res.status}). ` +
        (res.status === 401 && !config.supabase.publishableKey
          ? 'SUPABASE_PUBLISHABLE_KEY kosong.'
          : 'Cek token dari project Supabase yang sama dan SUPABASE_PUBLISHABLE_KEY benar.'),
    );
    throw unauthorized();
  }

  // Token sudah dinyatakan sah oleh Supabase; klaim dibaca dari isi token
  const payload = decodeJwt(token);
  const claims = toClaims(payload);
  const exp = typeof payload.exp === 'number' ? payload.exp * 1000 : Date.now();
  remoteCache.set(key, { claims, until: Math.min(Date.now() + REMOTE_CACHE_MS, exp) });
  if (remoteCache.size > 5000) remoteCache.clear();
  return claims;
}

export function verifySupabaseToken(token: string): Promise<SupabaseClaims> {
  return config.supabase.authMode === 'jwks' ? verifyWithJwks(token) : verifyWithServer(token);
}
