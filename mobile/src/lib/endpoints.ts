import { Platform } from 'react-native';

/**
 * Alamat API dan Supabase.
 * - Aplikasi HP: wajib diisi lewat EXPO_PUBLIC_API_URL dan EXPO_PUBLIC_SUPABASE_URL.
 * - Versi web: jika dikosongkan, memakai alamat halaman itu sendiri
 *   (API di <alamat>/api, Supabase Auth di <alamat>/auth/v1, diteruskan oleh Caddy),
 *   sehingga satu hasil build bisa dipakai di alamat mana pun.
 */
function webOrigin(): string | undefined {
  return Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : undefined;
}

const trim = (v: string | undefined) => (v && v.trim() ? v.trim().replace(/\/$/, '') : undefined);

export const API_URL =
  trim(process.env.EXPO_PUBLIC_API_URL) ?? (webOrigin() ? `${webOrigin()}/api` : 'http://localhost:3000');

export const SUPABASE_URL = trim(process.env.EXPO_PUBLIC_SUPABASE_URL) ?? webOrigin();
