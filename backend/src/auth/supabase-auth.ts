/**
 * Panggilan ke Supabase Auth dari backend (dipakai endpoint /auth/login, /auth/refresh, /auth/logout),
 * supaya klien seperti Postman cukup memanggil backend.
 */
import { config } from '../config.js';
import { HttpError } from '../lib/http.js';

export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
  token_type: string;
}

function requireKey(): string {
  if (!config.supabase.publishableKey) {
    throw new HttpError(500, 'config', 'SUPABASE_PUBLISHABLE_KEY belum diisi di backend/.env (lihat: supabase status)');
  }
  return config.supabase.publishableKey;
}

async function call(path: string, init: { method: string; body?: unknown; token?: string }) {
  const apikey = requireKey();
  let res: Response;
  try {
    res = await fetch(`${config.supabase.url}/auth/v1${path}`, {
      method: init.method,
      headers: {
        apikey,
        'Content-Type': 'application/json',
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new HttpError(502, 'supabase_unreachable', `Backend tidak bisa menghubungi Supabase di ${config.supabase.url}`);
  }
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { res, json };
}

function supabaseError(status: number, json: Record<string, unknown>): HttpError {
  const code = String(json.error_code ?? json.error ?? 'supabase_error');
  if (code === 'invalid_credentials' || code === 'invalid_grant') {
    return new HttpError(401, 'invalid_credentials', 'Email atau password salah');
  }
  if (code === 'email_not_confirmed') {
    return new HttpError(401, code, 'Email belum dikonfirmasi di Supabase');
  }
  if (code === 'refresh_token_not_found' || code === 'refresh_token_already_used') {
    return new HttpError(401, code, 'Refresh token tidak berlaku, silakan login ulang');
  }
  const msg = String(json.msg ?? json.error_description ?? json.message ?? 'Supabase menolak permintaan');
  return new HttpError(status >= 500 ? 502 : status, code, msg);
}

export async function passwordLogin(email: string, password: string): Promise<SupabaseSession> {
  const { res, json } = await call('/token?grant_type=password', { method: 'POST', body: { email, password } });
  if (!res.ok) throw supabaseError(res.status, json);
  return json as unknown as SupabaseSession;
}

export async function refreshSession(refreshToken: string): Promise<SupabaseSession> {
  const { res, json } = await call('/token?grant_type=refresh_token', {
    method: 'POST',
    body: { refresh_token: refreshToken },
  });
  if (!res.ok) throw supabaseError(res.status, json);
  return json as unknown as SupabaseSession;
}

export async function logout(accessToken: string): Promise<void> {
  const { res, json } = await call('/logout', { method: 'POST', token: accessToken });
  if (!res.ok && res.status !== 401) throw supabaseError(res.status, json);
}

export function sessionResponse(s: SupabaseSession) {
  return {
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    token_type: 'bearer',
    expires_in: s.expires_in,
    expires_at: s.expires_at,
  };
}
