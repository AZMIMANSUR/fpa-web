import { supabase } from './supabase';
import { API_URL } from './endpoints';
import type { FpaDetail, FpaList, FpaStatus, User } from './types';

const BASE_URL = API_URL;

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public data: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

let onUnauthorized: ((code: string) => void) | null = null;

/** Dipanggil saat API membalas 401 (sesi Supabase habis / belum OTP). */
export function setUnauthorizedHandler(fn: ((code: string) => void) | null) {
  onUnauthorized = fn;
}

/** Access token Supabase terbaru (diperpanjang otomatis oleh supabase-js). */
async function currentToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = await currentToken();
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network', 'Tidak bisa terhubung ke server. Periksa koneksi internet.');
  }

  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = json?.error ?? {};
    // Endpoint /auth/* dipakai saat proses login itu sendiri: jangan memicu handler (hindari loop)
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.(err.code ?? 'unauthorized');
    throw new ApiError(res.status, err.code ?? 'error', err.message ?? `Terjadi kesalahan (${res.status})`, err);
  }
  return json as T;
}

export interface DisplayOtp {
  /** display = kode ditampilkan di layar; whatsapp = kode dikirim ke WhatsApp */
  mode: 'display' | 'whatsapp';
  /** Kode OTP yang ditampilkan di layar (hanya mode display) */
  code?: string;
  /** Nomor tujuan yang disamarkan, mis. 0812 •••• 4410 (hanya mode whatsapp) */
  destination?: string;
  expiresInSeconds: number;
  resendInSeconds: number;
}

export const api = {
  config: () => request<{ otpMode: 'supabase' | 'display' | 'whatsapp' }>('GET', '/auth/config'),

  me: () => request<{ user: User }>('GET', '/auth/me'),

  /** OTP_MODE=display/whatsapp: minta kode baru untuk sesi login ini */
  requestOtp: () => request<{ user: User; otp: DisplayOtp }>('POST', '/auth/otp/request'),

  /** OTP_MODE=display/whatsapp: cocokkan kode */
  verifyOtp: (code: string) => request<{ user: User }>('POST', '/auth/otp/verify', { code }),

  listFpa: (params: { status?: FpaStatus; q?: string; offset?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.q) qs.set('q', params.q);
    qs.set('limit', String(params.limit ?? 30));
    qs.set('offset', String(params.offset ?? 0));
    return request<FpaList>('GET', `/fpa?${qs.toString()}`);
  },

  getFpa: (id: string) => request<FpaDetail>('GET', `/fpa/${encodeURIComponent(id)}`),

  openFpa: (id: string) => request<void>('POST', `/fpa/${encodeURIComponent(id)}/open`),

  approve: (id: string, notes?: string) =>
    request<FpaDetail>('POST', `/fpa/${encodeURIComponent(id)}/approve`, { notes: notes || undefined }),

  reject: (id: string, notes: string) =>
    request<FpaDetail>('POST', `/fpa/${encodeURIComponent(id)}/reject`, { notes }),
};
