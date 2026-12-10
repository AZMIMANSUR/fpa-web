#!/usr/bin/env bash
# Uji alur login ke backend FPA: Supabase (email + password) -> OTP -> /auth/me -> /fpa
#
# Pemakaian (dari folder backend, backend & Supabase lokal sudah jalan):
#   SUPABASE_KEY=sb_publishable_xxx ./scripts/test-login.sh rina@balrich.co.id passwordnya
#
# Variabel opsional:
#   SUPABASE_URL (default http://127.0.0.1:54321)
#   API_URL      (default http://localhost:3000)
set -euo pipefail

EMAIL="${1:?Pemakaian: $0 <email> <password>}"
PASSWORD="${2:?Pemakaian: $0 <email> <password>}"
SUPABASE_URL="${SUPABASE_URL:-http://127.0.0.1:54321}"
API_URL="${API_URL:-http://localhost:3000}"
: "${SUPABASE_KEY:?Isi SUPABASE_KEY dengan publishable/anon key (lihat: supabase status)}"

# ambil nilai dari JSON tanpa butuh jq: json '<teks>' 'a.b.c'
json() { node -e 'const o=JSON.parse(process.argv[1]);const v=process.argv[2].split(".").reduce((a,k)=>a==null?a:a[k],o);console.log(v==null?"":typeof v==="object"?JSON.stringify(v):v)' "$1" "$2"; }
step() { printf '\n\033[1m== %s ==\033[0m\n' "$1"; }

step "1. Backend hidup?"
curl -sS "$API_URL/health" && echo
CONFIG=$(curl -sS "$API_URL/auth/config")
echo "$CONFIG"
MODE=$(json "$CONFIG" otpMode)

step "2. Login Supabase ($EMAIL)"
LOGIN=$(curl -sS -X POST "$SUPABASE_URL/auth/v1/token?grant_type=password" \
  -H "apikey: $SUPABASE_KEY" -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
TOKEN=$(json "$LOGIN" access_token)
if [ -z "$TOKEN" ]; then
  echo "Login Supabase gagal:"; echo "$LOGIN"; exit 1
fi
echo "OK, access token didapat (${#TOKEN} karakter)"
AUTH="Authorization: Bearer $TOKEN"

step "3. /auth/me sebelum OTP (harusnya 401 otp_required / mfa_required)"
curl -sS -w '  [HTTP %{http_code}]\n' "$API_URL/auth/me" -H "$AUTH"

if [ "$MODE" = "display" ]; then
  step "4. Minta kode OTP"
  REQ=$(curl -sS -X POST "$API_URL/auth/otp/request" -H "$AUTH")
  echo "$REQ"
  CODE=$(json "$REQ" otp.code)
  if [ -z "$CODE" ]; then echo "Gagal minta kode (lihat pesan di atas)"; exit 1; fi
  echo "Kode OTP: $CODE"

  step "5. Verifikasi kode"
  curl -sS -w '  [HTTP %{http_code}]\n' -X POST "$API_URL/auth/otp/verify" \
    -H "$AUTH" -H "Content-Type: application/json" -d "{\"code\":\"$CODE\"}"
else
  echo
  echo "OTP_MODE=supabase: OTP lewat Supabase MFA tidak bisa diuji dari skrip ini."
  echo "Untuk uji cepat, set OTP_MODE=display di backend/.env lalu restart backend."
  exit 0
fi

step "6. /auth/me setelah OTP (harusnya 200 + data user)"
curl -sS -w '  [HTTP %{http_code}]\n' "$API_URL/auth/me" -H "$AUTH"

step "7. Daftar FPA"
curl -sS -w '  [HTTP %{http_code}]\n' "$API_URL/fpa?limit=5" -H "$AUTH"

printf '\nSelesai. Token untuk uji manual:\nexport TOKEN=%s\n' "$TOKEN"
