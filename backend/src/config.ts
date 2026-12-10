import crypto from 'node:crypto';
import 'dotenv/config';

/** Baca env: buang spasi dan tanda kutip di awal/akhir; string kosong dianggap tidak diisi. */
function env(name: string): string | undefined {
  const raw = process.env[name];
  if (raw === undefined) return undefined;
  const v = raw.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  return v === '' ? undefined : v;
}

function required(name: string): string {
  const v = env(name);
  if (!v) throw new Error(`Environment variable ${name} wajib diisi (lihat .env.example)`);
  return v;
}

function int(name: string, fallback: number): number {
  const v = env(name);
  if (v === undefined) return fallback;
  const n = Number.parseInt(v, 10);
  if (Number.isNaN(n)) throw new Error(`Environment variable ${name} harus angka`);
  return n;
}

const authMode = (env('SUPABASE_AUTH_MODE') ?? 'jwks').toLowerCase();
if (authMode !== 'jwks' && authMode !== 'remote') {
  throw new Error(
    `SUPABASE_AUTH_MODE harus "jwks" atau "remote" (sekarang terbaca: ${JSON.stringify(process.env.SUPABASE_AUTH_MODE)})`,
  );
}

export const config = {
  port: int('PORT', 3000),
  supabase: {
    /** mis. https://abcd1234.supabase.co (alamat yang bisa dijangkau backend) */
    url: required('SUPABASE_URL').replace(/\/$/, ''),
    /**
     * Penerbit token (klaim iss). Default: <SUPABASE_URL>/auth/v1.
     * Isi jika backend menjangkau Supabase lewat alamat lain dari yang tertulis di token,
     * mis. di Docker: SUPABASE_URL=http://host.docker.internal:54321 tetapi
     * iss token = http://127.0.0.1:54321/auth/v1
     */
    jwtIssuer: env('SUPABASE_JWT_ISSUER')?.replace(/\/$/, ''),
    /** Dipakai untuk mode "remote" (cek token ke server Supabase) */
    publishableKey: env('SUPABASE_PUBLISHABLE_KEY') ?? '',
    /**
     * jwks   = verifikasi lokal dengan public key project (signing key asimetris, disarankan)
     * remote = tanya ke GET /auth/v1/user (untuk project yang masih memakai JWT secret lama)
     */
    authMode: authMode as 'jwks' | 'remote',
    /** Mode OTP_MODE=supabase: wajib sudah lolos OTP (MFA, aal2) sebelum boleh memanggil API FPA */
    requireMfa: (env('REQUIRE_MFA') ?? 'true').toLowerCase() !== 'false',
  },
  otp: {
    /**
     * supabase = OTP lewat Supabase MFA Phone (WhatsApp/SMS), token harus aal2
     * display  = SEMENTARA: kode dibuat backend dan ditampilkan di aplikasi (tanpa SMS/WhatsApp)
     * whatsapp = kode dibuat backend dan dikirim lewat WhatsApp ke users.phone (lihat WHATSAPP_PROVIDER)
     */
    mode: (env('OTP_MODE') ?? 'supabase').toLowerCase() as 'supabase' | 'display' | 'whatsapp',
    /** Rahasia untuk hash kode OTP; jika kosong dibuat acak saat server menyala */
    secret: env('OTP_SECRET') ?? crypto.randomBytes(32).toString('hex'),
    length: 6,
    ttlMinutes: int('OTP_TTL_MINUTES', 5),
    resendSeconds: int('OTP_RESEND_SECONDS', 60),
    maxAttempts: int('OTP_MAX_ATTEMPTS', 3),
  },
  whatsapp: {
    /** console = hanya ditulis ke log server; http = server WhatsApp sendiri (wa-listener); fonnte; twilio */
    provider: (env('WHATSAPP_PROVIDER') ?? 'console').toLowerCase() as 'console' | 'http' | 'fonnte' | 'twilio',
    /** Provider http: endpoint server WhatsApp sendiri, mis. http://localhost:8000/send-message */
    httpUrl: env('WHATSAPP_HTTP_URL') ?? '',
    /** Nama header untuk token (default Authorization) dan nilainya (dikirim apa adanya) */
    httpAuthHeader: env('WHATSAPP_HTTP_AUTH_HEADER') ?? 'Authorization',
    httpAuthValue: env('WHATSAPP_HTTP_AUTH_VALUE') ?? '',
    /**
     * Body JSON yang dikirim. Placeholder: {{phone}} (628xxx), {{jid}} (628xxx@s.whatsapp.net),
     * {{chatId}} (628xxx@c.us), {{message}}, {{code}}
     */
    httpBody: env('WHATSAPP_HTTP_BODY') ?? '{"phone":"{{phone}}","message":"{{message}}"}',
    fonnteToken: env('FONNTE_TOKEN') ?? '',
    fonnteUrl: env('FONNTE_API_URL') ?? 'https://api.fonnte.com/send',
    twilioAccountSid: env('TWILIO_ACCOUNT_SID') ?? '',
    twilioAuthToken: env('TWILIO_AUTH_TOKEN') ?? '',
    /** Nomor pengirim WhatsApp Twilio, mis. +14155238886 (sandbox) */
    twilioFrom: env('TWILIO_WHATSAPP_FROM') ?? '',
    twilioUrl: env('TWILIO_API_URL') ?? 'https://api.twilio.com',
  },
  names: {
    statusPending: env('FPA_STATUS_PENDING') ?? 'FPA Pending',
    statusApproved: env('FPA_STATUS_APPROVED') ?? 'FPA Disetujui',
    statusRejected: env('FPA_STATUS_REJECTED') ?? 'FPA Ditolak',
    approvalPage: env('FPA_APPROVAL_PAGE') ?? 'Persetujuan Spare Part',
    approvalPermission: env('FPA_APPROVAL_PERMISSION') ?? 'Approve',
  },
  corsOrigin: env('CORS_ORIGIN') ?? '*',
};

if (!['supabase', 'display', 'whatsapp'].includes(config.otp.mode)) {
  throw new Error(
    `OTP_MODE harus "supabase", "display" atau "whatsapp" (sekarang terbaca: ${JSON.stringify(process.env.OTP_MODE)})`,
  );
}
if (config.otp.mode === 'whatsapp') {
  const w = config.whatsapp;
  if (!['console', 'http', 'fonnte', 'twilio'].includes(w.provider)) {
    throw new Error(
      `WHATSAPP_PROVIDER harus "console", "http", "fonnte" atau "twilio" (sekarang terbaca: ${JSON.stringify(process.env.WHATSAPP_PROVIDER)})`,
    );
  }
  if (w.provider === 'http') {
    if (!w.httpUrl) throw new Error('WHATSAPP_HTTP_URL wajib diisi untuk WHATSAPP_PROVIDER=http');
    try {
      JSON.parse(w.httpBody.replace(/\{\{\w+\}\}/g, 'x'));
    } catch {
      throw new Error(`WHATSAPP_HTTP_BODY bukan JSON yang valid: ${w.httpBody}`);
    }
  }
  if (w.provider === 'fonnte' && !w.fonnteToken) throw new Error('FONNTE_TOKEN wajib diisi untuk WHATSAPP_PROVIDER=fonnte');
  if (w.provider === 'twilio' && (!w.twilioAccountSid || !w.twilioAuthToken || !w.twilioFrom)) {
    throw new Error('TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN dan TWILIO_WHATSAPP_FROM wajib diisi untuk WHATSAPP_PROVIDER=twilio');
  }
}

if (config.supabase.authMode === 'remote' && !config.supabase.publishableKey) {
  throw new Error('SUPABASE_PUBLISHABLE_KEY wajib diisi untuk SUPABASE_AUTH_MODE=remote');
}
