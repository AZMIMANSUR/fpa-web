import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { badRequest, HttpError, notFound } from '../lib/http.js';
import { requestOtp, verifyOtp } from '../otp/otp.service.js';
import { requireAuth, requireUser, resolveUser } from './middleware.js';
import { explainTokenProblem, verifySupabaseToken } from './supabase.js';
import { logout, passwordLogin, refreshSession, sessionResponse } from './supabase-auth.js';
import { publicUser } from './users.repo.js';

export const authRouter = Router();

/** Aplikasi menanyakan cara OTP yang dipakai server. */
authRouter.get('/config', (_req, res) => {
  res.json({ otpMode: config.otp.mode });
});

const loginBody = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

/**
 * Login lewat backend (untuk Postman / klien selain aplikasi mobile).
 * Backend meneruskan email + password ke Supabase, memastikan akun terdaftar sebagai approver,
 * lalu (OTP_MODE=display/whatsapp) langsung membuat kode OTP: ditampilkan di respons (display)
 * atau dikirim ke WhatsApp users.phone (whatsapp).
 * Langkah berikutnya: POST /auth/otp/verify dengan header Authorization: Bearer <access_token>.
 */
authRouter.post('/login', async (req, res) => {
  const { email, password } = loginBody.parse(req.body);
  const session = await passwordLogin(email, password);

  let claims;
  try {
    claims = await verifySupabaseToken(session.access_token);
  } catch (err) {
    // Password benar, tapi token dari Supabase ditolak backend: salah konfigurasi
    throw new HttpError(500, 'token_rejected', `Login Supabase berhasil, tetapi token ditolak backend. ${explainTokenProblem(session.access_token, err)}`);
  }
  const user = await resolveUser(claims);

  let otp: unknown;
  if (config.otp.mode !== 'supabase') {
    if (!claims.sessionId) throw badRequest('no_session', 'Token Supabase tidak punya session_id');
    otp = await requestOtp(user, claims.sessionId);
  } else {
    otp = {
      mode: 'supabase',
      message: 'Lanjutkan OTP lewat Supabase MFA (challenge + verify) memakai access_token ini',
    };
  }

  res.json({ ...sessionResponse(session), user: publicUser(user), otp });
});

const refreshBody = z.object({ refresh_token: z.string().min(1) });

/** Perpanjang token tanpa login ulang. Sesi sama, jadi OTP tidak perlu diulang. */
authRouter.post('/refresh', async (req, res) => {
  const { refresh_token } = refreshBody.parse(req.body);
  res.json(sessionResponse(await refreshSession(refresh_token)));
});

/** Akhiri sesi di Supabase. */
authRouter.post('/logout', async (req, res) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme === 'Bearer' && token) await logout(token);
  res.status(204).end();
});

/**
 * Dipanggil aplikasi setelah login Supabase + OTP berhasil, untuk memastikan
 * akun tersebut terdaftar di data user Balrich dan punya akses approver.
 * 401 otp_required / mfa_required = OTP belum dimasukkan.
 */
authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user!) });
});

// ---- OTP buatan backend (OTP_MODE=display atau whatsapp) ----

function displayModeOnly() {
  if (config.otp.mode === 'supabase') {
    throw notFound('Endpoint ini hanya aktif jika OTP_MODE=display atau whatsapp');
  }
}

function sessionIdOf(claims: { sessionId: string | null } | undefined): string {
  if (!claims?.sessionId) throw badRequest('no_session', 'Token Supabase tidak punya session_id');
  return claims.sessionId;
}

authRouter.post('/otp/request', requireUser, async (req, res) => {
  displayModeOnly();
  res.json({ user: publicUser(req.user!), otp: await requestOtp(req.user!, sessionIdOf(req.claims)) });
});

const verifyBody = z.object({ code: z.string().regex(/^\d{6}$/, 'Kode OTP harus 6 digit angka') });

authRouter.post('/otp/verify', requireUser, async (req, res) => {
  displayModeOnly();
  const { code } = verifyBody.parse(req.body);
  await verifyOtp(req.user!.id, sessionIdOf(req.claims), code);
  res.json({ user: publicUser(req.user!) });
});
