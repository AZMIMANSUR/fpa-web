import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';
import { conflict, forbidden, HttpError, unauthorized } from '../lib/http.js';
import { isSessionVerified } from '../otp/otp.service.js';
import { verifySupabaseToken, type SupabaseClaims } from './supabase.js';
import { findActiveUsersByEmail, isFpaApprover, type UserRow } from './users.repo.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: UserRow;
      claims?: SupabaseClaims;
    }
  }
}

/** Email akun Supabase harus cocok ke tepat satu user aktif yang punya akses approver. */
export async function resolveUser(claims: SupabaseClaims): Promise<UserRow> {
  if (!claims.email) throw forbidden('Akun Supabase ini tidak punya email');

  const users = await findActiveUsersByEmail(claims.email);
  if (users.length === 0) {
    throw forbidden(`Email ${claims.email} belum terdaftar sebagai user aktif di sistem Balrich`);
  }
  if (users.length > 1) {
    throw conflict('email_not_unique', `Email ${claims.email} dipakai oleh lebih dari satu user. Hubungi admin.`);
  }
  if (!(await isFpaApprover(users[0].id))) throw forbidden('Akun ini tidak punya akses persetujuan FPA');
  return users[0];
}

/** Token Supabase sah, email cocok ke satu user aktif, dan user punya akses approver. */
async function loadUser(req: Request): Promise<void> {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();

  const claims = await verifySupabaseToken(token);
  req.user = await resolveUser(claims);
  req.claims = claims;
}

/** Sudah login Supabase (password benar), OTP belum tentu. Dipakai endpoint OTP. */
export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  await loadUser(req);
  next();
}

/** Sudah login Supabase DAN sudah lolos OTP. Dipakai semua endpoint FPA. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  await loadUser(req);
  const claims = req.claims!;

  if (config.otp.mode !== 'supabase') {
    if (!claims.sessionId || !(await isSessionVerified(req.user!.id, claims.sessionId))) {
      throw new HttpError(401, 'otp_required', 'Masukkan kode OTP terlebih dahulu');
    }
  } else if (config.supabase.requireMfa && claims.aal !== 'aal2') {
    throw new HttpError(401, 'mfa_required', 'Selesaikan verifikasi OTP terlebih dahulu');
  }
  next();
}

export function currentUserId(req: Request): string {
  if (!req.user) throw unauthorized();
  return req.user.id;
}
