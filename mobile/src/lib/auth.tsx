import type { Factor } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, ApiError, setUnauthorizedHandler } from './api';
import { supabase } from './supabase';
import type { OtpChannel, User } from './types';

/**
 * Tahap login:
 * - signedOut: belum login
 * - mfa: password benar (aal1), perlu OTP lewat WhatsApp/SMS (Supabase MFA phone)
 * - ready: sudah OTP (aal2) dan terdaftar sebagai approver di database Balrich
 */
export type Phase = 'loading' | 'signedOut' | 'mfa' | 'ready';

export interface MfaState {
  /**
   * enroll  = nomor HP belum terdaftar di Supabase MFA
   * verify  = tinggal masukkan kode dari WhatsApp/SMS (Supabase MFA)
   * display = kode dibuat backend: ditampilkan di layar (OTP_MODE=display)
   *           atau dikirim ke WhatsApp users.phone (OTP_MODE=whatsapp)
   */
  mode: 'enroll' | 'verify' | 'display';
  /** Kode yang ditampilkan di layar (OTP_MODE=display) */
  displayCode?: string;
  /** Nomor tujuan WhatsApp yang sudah disamarkan (OTP_MODE=whatsapp) */
  destination?: string;
  /** Untuk mode 'display': kode tampil di layar atau dikirim ke WhatsApp */
  kind?: 'display' | 'whatsapp';
  factorId?: string;
  phone?: string;
  challengeId?: string;
  channel: OtpChannel;
  /** waktu (ms) kode terakhir dikirim, untuk hitung mundur kirim ulang */
  sentAt?: number;
}

interface AuthContextValue {
  phase: Phase;
  user: User | null;
  mfa: MfaState | null;
  /** Pesan untuk layar login (mis. akun tidak punya akses) */
  notice: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  enrollPhone: (phone: string) => Promise<void>;
  sendCode: (channel?: OtpChannel) => Promise<void>;
  verifyCode: (code: string) => Promise<void>;
  signOut: (notice?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Ubah error Supabase menjadi pesan berbahasa Indonesia. */
export function authMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  const err = e as { code?: string; message?: string; status?: number } | null;
  switch (err?.code) {
    case 'invalid_credentials':
      return 'Email atau password salah';
    case 'email_not_confirmed':
      return 'Email belum dikonfirmasi. Cek kotak masuk email Anda.';
    case 'mfa_verification_failed':
    case 'otp_expired':
      return 'Kode salah atau sudah tidak berlaku';
    case 'mfa_challenge_expired':
      return 'Kode sudah kedaluwarsa. Silakan kirim ulang kode.';
    case 'over_request_rate_limit':
    case 'over_sms_send_rate_limit':
      return 'Terlalu sering. Tunggu sebentar lalu coba lagi.';
    case 'mfa_phone_enroll_not_enabled':
    case 'mfa_phone_verify_not_enabled':
      return 'Verifikasi lewat nomor HP belum diaktifkan di Supabase. Hubungi admin.';
    case 'sms_send_failed':
      return 'Gagal mengirim kode. Periksa nomor HP atau coba lewat SMS.';
  }
  if (err?.status === 0 || /network/i.test(err?.message ?? '')) {
    return 'Tidak bisa terhubung ke server. Periksa koneksi internet.';
  }
  return err?.message || 'Terjadi kesalahan, coba lagi';
}

function verifiedPhone(factors: { phone: Factor[] } | null): Factor | undefined {
  return factors?.phone?.[0];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [mfa, setMfa] = useState<MfaState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const mfaRef = useRef<MfaState | null>(null);
  mfaRef.current = mfa;
  /** Cara OTP dari backend (GET /auth/config): supabase atau display */
  const otpModeRef = useRef<'supabase' | 'display' | 'whatsapp' | null>(null);

  const signOut = useCallback(async (message?: string) => {
    await supabase.auth.signOut().catch(() => undefined);
    setUser(null);
    setMfa(null);
    setNotice(message ?? null);
    setPhase('signedOut');
  }, []);

  const challenge = useCallback(async (factorId: string, channel: OtpChannel) => {
    const { data, error } = await supabase.auth.mfa.challenge({ factorId, channel });
    if (error) throw error;
    setMfa((m) => ({ ...(m ?? { mode: 'verify' }), factorId, channel, challengeId: data.id, sentAt: Date.now() }));
  }, []);

  /** Mode display: minta kode baru ke backend lalu simpan untuk ditampilkan. */
  const requestDisplayCode = useCallback(async () => {
    try {
      const res = await api.requestOtp();
      setMfa({
        mode: 'display',
        channel: 'whatsapp',
        kind: res.otp.mode,
        displayCode: res.otp.code,
        destination: res.otp.destination,
        sentAt: Date.now(),
      });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'otp_too_soon') {
        // Kode sudah diminta sebelumnya (mis. aplikasi dibuka ulang): tunggu lalu minta lagi
        const wait = Number(e.data.retryAfterSeconds ?? 60);
        setMfa((m) => ({
          ...(m ?? { mode: 'display', channel: 'whatsapp', kind: otpModeRef.current === 'whatsapp' ? 'whatsapp' : 'display' }),
          sentAt: Date.now() - (60 - wait) * 1000,
        }));
        setNotice(`Kode sebelumnya masih berlaku. Minta kode baru dalam ${wait} detik.`);
        return;
      }
      throw e;
    }
  }, []);

  /** Tentukan tahap berikutnya dari sesi Supabase saat ini. */
  const evaluate = useCallback(async () => {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) {
      setPhase('signedOut');
      return;
    }

    if (otpModeRef.current === null) {
      try {
        otpModeRef.current = (await api.config()).otpMode;
      } catch (e) {
        setNotice(authMessage(e));
        setPhase('signedOut');
        return;
      }
    }

    if (otpModeRef.current !== 'supabase') {
      try {
        const res = await api.me();
        setUser(res.user);
        setMfa(null);
        setNotice(null);
        setPhase('ready');
      } catch (e) {
        if (e instanceof ApiError && e.code === 'otp_required') {
          setPhase('mfa');
          setMfa({ mode: 'display', channel: 'whatsapp', kind: otpModeRef.current === 'whatsapp' ? 'whatsapp' : 'display' });
          try {
            await requestDisplayCode();
          } catch (err) {
            setNotice(authMessage(err));
          }
        } else if (e instanceof ApiError && e.status !== 0) {
          await signOut(e.message);
        } else {
          setNotice(authMessage(e));
          setPhase('signedOut');
        }
      }
      return;
    }

    const { data: aal, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || !aal.currentLevel) {
      setPhase('signedOut');
      return;
    }

    if (aal.currentLevel === 'aal2') {
      // Pastikan email terdaftar sebagai approver di database Balrich
      try {
        const res = await api.me();
        setUser(res.user);
        setMfa(null);
        setNotice(null);
        setPhase('ready');
      } catch (e) {
        if (e instanceof ApiError && e.status !== 0) await signOut(e.message);
        else {
          setNotice(authMessage(e));
          setPhase('signedOut');
        }
      }
      return;
    }

    // aal1: password benar, lanjut OTP
    const { data: factors, error: fErr } = await supabase.auth.mfa.listFactors();
    if (fErr) throw fErr;
    const phone = verifiedPhone(factors);
    if (phone) {
      setMfa({ mode: 'verify', factorId: phone.id, phone: (phone as { phone?: string }).phone, channel: 'whatsapp' });
      setPhase('mfa');
      try {
        await challenge(phone.id, 'whatsapp');
      } catch (e) {
        setNotice(authMessage(e));
      }
    } else {
      setMfa({ mode: 'enroll', channel: 'whatsapp' });
      setPhase('mfa');
    }
  }, [challenge, signOut, requestDisplayCode]);

  // Pulihkan sesi saat aplikasi dibuka
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) await evaluate().catch(() => setPhase('signedOut'));
      else setPhase('signedOut');
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setMfa(null);
        setPhase('signedOut');
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [evaluate]);

  useEffect(() => {
    setUnauthorizedHandler((code) => {
      if (code === 'mfa_required' || code === 'otp_required') void evaluate();
      else void signOut('Sesi sudah habis, silakan login ulang');
    });
    return () => setUnauthorizedHandler(null);
  }, [evaluate, signOut]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setNotice(null);
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await evaluate();
    },
    [evaluate],
  );

  const enrollPhone = useCallback(
    async (phone: string) => {
      // Hapus pendaftaran nomor yang belum selesai sebelumnya
      const { data: factors } = await supabase.auth.mfa.listFactors();
      for (const f of factors?.all ?? []) {
        if (f.factor_type === 'phone' && f.status === 'unverified') {
          await supabase.auth.mfa.unenroll({ factorId: f.id });
        }
      }
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'phone', phone, friendlyName: 'HP' });
      if (error) throw error;
      setMfa({ mode: 'verify', factorId: data.id, phone, channel: 'whatsapp' });
      await challenge(data.id, 'whatsapp');
    },
    [challenge],
  );

  const sendCode = useCallback(
    async (channel?: OtpChannel) => {
      const m = mfaRef.current;
      if (m?.mode === 'display') {
        setNotice(null);
        await requestDisplayCode();
        return;
      }
      if (!m?.factorId) throw new Error('Nomor HP belum terdaftar');
      await challenge(m.factorId, channel ?? m.channel);
    },
    [challenge, requestDisplayCode],
  );

  const verifyCode = useCallback(
    async (code: string) => {
      const m = mfaRef.current;
      if (m?.mode === 'display') {
        await api.verifyOtp(code);
        await evaluate();
        return;
      }
      if (!m?.factorId || !m.challengeId) throw new Error('Kirim kode terlebih dahulu');
      const { error } = await supabase.auth.mfa.verify({ factorId: m.factorId, challengeId: m.challengeId, code });
      if (error) throw error;
      await evaluate();
    },
    [evaluate],
  );

  const value = useMemo(
    () => ({ phase, user, mfa, notice, signIn, enrollPhone, sendCode, verifyCode, signOut }),
    [phase, user, mfa, notice, signIn, enrollPhone, sendCode, verifyCode, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
