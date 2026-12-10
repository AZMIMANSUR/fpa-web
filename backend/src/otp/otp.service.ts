/**
 * OTP buatan backend, satu kode per sesi login Supabase:
 * - OTP_MODE=display  (SEMENTARA): kode dikembalikan ke aplikasi dan ditampilkan di layar
 * - OTP_MODE=whatsapp: kode dikirim lewat WhatsApp ke users.phone, tidak dikembalikan
 */
import crypto from 'node:crypto';
import { config } from '../config.js';
import { pool, withTx } from '../db.js';
import { badRequest, HttpError } from '../lib/http.js';
import { maskPhone, otpMessage, sendWhatsApp } from './whatsapp.js';

function hashCode(userId: string, sessionId: string, code: string): string {
  return crypto.createHmac('sha256', config.otp.secret).update(`${userId}:${sessionId}:${code}`).digest('hex');
}

function generateCode(): string {
  return crypto.randomInt(0, 10 ** config.otp.length).toString().padStart(config.otp.length, '0');
}

export async function isSessionVerified(userId: string, sessionId: string): Promise<boolean> {
  const r = await pool.query(
    `SELECT 1 FROM user_otps
      WHERE user_id = $1 AND auth_session_id = $2 AND verified_date IS NOT NULL
      LIMIT 1`,
    [userId, sessionId],
  );
  return (r.rowCount ?? 0) > 0;
}

/** Buat kode baru untuk sesi ini (dan kirim lewat WhatsApp jika mode whatsapp). Kode lama dibatalkan. */
export async function requestOtp(user: { id: string; phone: string | null }, sessionId: string) {
  const userId = user.id;
  const { ttlMinutes, resendSeconds, maxAttempts } = config.otp;
  const viaWhatsApp = config.otp.mode === 'whatsapp';
  if (viaWhatsApp && !user.phone?.replace(/\D/g, '')) {
    throw badRequest('no_phone', 'Nomor HP belum terisi di data user Balrich (users.phone). Hubungi admin.');
  }
  const code = generateCode();

  await withTx(async (db) => {
    // Kunci baris user agar dua permintaan bersamaan tidak lolos cek jeda
    await db.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);

    const last = await db.query<{ wait: number }>(
      `SELECT GREATEST(0, CEIL($3 - EXTRACT(EPOCH FROM (now() - created_date))))::int AS wait
         FROM user_otps
        WHERE user_id = $1 AND auth_session_id = $2
        ORDER BY created_date DESC LIMIT 1`,
      [userId, sessionId, resendSeconds],
    );
    const wait = last.rows[0]?.wait ?? 0;
    if (wait > 0) {
      throw new HttpError(429, 'otp_too_soon', `Tunggu ${wait} detik sebelum meminta kode baru`, {
        retryAfterSeconds: wait,
      });
    }

    await db.query(
      `UPDATE user_otps SET invalidated_date = now()
        WHERE user_id = $1 AND auth_session_id = $2
          AND verified_date IS NULL AND invalidated_date IS NULL`,
      [userId, sessionId],
    );
    await db.query(
      `INSERT INTO user_otps (user_id, auth_session_id, otp_hash, expires_at, max_attempts)
       VALUES ($1, $2, $3, now() + make_interval(mins => $4), $5)`,
      [userId, sessionId, hashCode(userId, sessionId, code), ttlMinutes, maxAttempts],
    );

    // Kirim di dalam transaksi: kalau WhatsApp gagal, kode tidak tersimpan dan bisa diminta lagi
    if (viaWhatsApp) await sendWhatsApp(user.phone!, otpMessage(code, ttlMinutes), code);
  });

  const base = { expiresInSeconds: ttlMinutes * 60, resendInSeconds: resendSeconds };
  return viaWhatsApp
    ? { mode: 'whatsapp' as const, channel: 'whatsapp' as const, destination: maskPhone(user.phone!), ...base }
    : { mode: 'display' as const, /** ditampilkan di aplikasi */ code, ...base };
}

export async function verifyOtp(userId: string, sessionId: string, code: string): Promise<void> {
  const result = await withTx(async (db) => {
    const res = await db.query<{ id: string; otp_hash: string; attempts: number; max_attempts: number }>(
      `SELECT id, otp_hash, attempts, max_attempts
         FROM user_otps
        WHERE user_id = $1 AND auth_session_id = $2
          AND verified_date IS NULL AND invalidated_date IS NULL
          AND expires_at > now()
        ORDER BY created_date DESC
        LIMIT 1
        FOR UPDATE`,
      [userId, sessionId],
    );
    const otp = res.rows[0];
    if (!otp) throw badRequest('otp_expired', 'Kode sudah tidak berlaku. Silakan minta kode baru.');

    const expected = Buffer.from(otp.otp_hash, 'hex');
    const actual = Buffer.from(hashCode(userId, sessionId, code), 'hex');
    if (expected.length === actual.length && crypto.timingSafeEqual(expected, actual)) {
      await db.query('UPDATE user_otps SET verified_date = now() WHERE id = $1', [otp.id]);
      await db.query('UPDATE users SET last_login = now() WHERE id = $1', [userId]);
      return { ok: true as const };
    }

    const attempts = otp.attempts + 1;
    await db.query(
      `UPDATE user_otps
          SET attempts = $2,
              invalidated_date = CASE WHEN $2 >= max_attempts THEN now() END
        WHERE id = $1`,
      [otp.id, attempts],
    );
    return { ok: false as const, remaining: Math.max(0, otp.max_attempts - attempts), max: otp.max_attempts };
  });

  if (!result.ok) {
    // Dilempar di luar transaksi supaya penambahan attempts tetap tersimpan
    throw badRequest(
      result.remaining > 0 ? 'otp_wrong' : 'otp_locked',
      result.remaining > 0
        ? `Kode salah. Sisa ${result.remaining} kali percobaan.`
        : `Kode salah ${result.max} kali. Silakan minta kode baru.`,
      { remainingAttempts: result.remaining },
    );
  }
}
