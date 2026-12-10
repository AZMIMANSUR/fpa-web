-- Kode OTP untuk OTP_MODE=display (sementara: kode dibuat backend dan ditampilkan di aplikasi).
-- Satu kode berlaku untuk satu sesi login Supabase (auth_session_id).
CREATE TABLE IF NOT EXISTS public.user_otps (
  id               uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          uuid NOT NULL REFERENCES public.users(id),
  auth_session_id  uuid NOT NULL,             -- klaim session_id dari token Supabase
  otp_hash         varchar NOT NULL,          -- HMAC kode, bukan kode asli
  expires_at       timestamp NOT NULL,
  attempts         integer NOT NULL DEFAULT 0,
  max_attempts     integer NOT NULL DEFAULT 3,
  verified_date    timestamp,                 -- terisi jika kode benar
  invalidated_date timestamp,                 -- terisi jika diganti kode baru / salah berkali-kali
  created_date     timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_otps_session_idx ON public.user_otps (user_id, auth_session_id, created_date DESC);
