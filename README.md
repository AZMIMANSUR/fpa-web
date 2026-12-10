# FPA Spare Part – Aplikasi Persetujuan

Aplikasi mobile untuk approver menyetujui atau menolak FPA spare part, beserta API-nya.

```
fpa-app/
├── backend/   API Node.js + Express + TypeScript → PostgreSQL transaksi (database Balrich)
└── mobile/    Aplikasi React Native (Expo SDK 58, Expo Router) → login lewat Supabase Auth
```

**Pembagian peran**

| Bagian | Dipakai untuk |
| --- | --- |
| Supabase Auth | login email + password, OTP (Supabase MFA Phone lewat WhatsApp/SMS) |
| PostgreSQL transaksi | semua data FPA, user, role, persetujuan |
| API Express | memverifikasi token Supabase, mencocokkan email ke tabel `users`, melayani data FPA |

Alur: **Login** (email + password, Supabase) → **Daftarkan nomor HP** (hanya login pertama) → **OTP** 6 digit → **Daftar FPA** → **Detail FPA** → **Detail spare part** → **Setujui / Tolak**.

Aturan bisnis:

- Sumber FPA = `maintenances` (kolom `fpa_code`). Status FPA di kolom baru `maintenances.fpa_status_id`.
- Spare part yang tampil dan dihitung hanya `maintenance_details` dengan `is_internal_item = false` (NULL dianggap false). FPA tanpa spare part non-internal tidak muncul di daftar.
- Approver bisa lebih dari satu, tetapi **cukup 1 orang** yang menyetujui/menolak. Jika dua approver menekan bersamaan, yang kedua mendapat pesan "sudah diproses".
- Detail FPA menampilkan **satu** approver: yang memutuskan, atau (saat Pending) yang terakhir membuka FPA.
- Harga PO = harga di PO terbaru (`po.po_date`) untuk item yang sama. Selisih total hanya dihitung dari item yang punya harga PO.
- Akun Supabase dicocokkan ke `users` lewat **email** (tanpa beda huruf besar/kecil). Email harus milik tepat satu user aktif.

---

## 1. Siapkan Supabase (sekali)

Di dashboard project Supabase:

1. **Authentication → Sign In / Providers → Email**: aktif. Matikan pendaftaran publik (sign up) jika akun hanya dibuat admin.
2. **Authentication → Multi-Factor**: aktifkan **Phone** (enroll dan verify).
3. **Authentication → Sign In / Providers → Phone**: isi provider SMS yang mendukung WhatsApp (mis. Twilio dengan WhatsApp sender). Tanpa provider, kode OTP tidak terkirim.
4. **Buat akun approver** (Authentication → Users → Add user / Invite) memakai **email yang sama** dengan kolom `users.email` di database Balrich.
5. Catat **Project URL** dan **Publishable key** (Project Settings → API Keys).
6. Cek jenis JWT di Project Settings → JWT Keys: jika project memakai **signing key asimetris** (ECC/RSA), backend memakai `SUPABASE_AUTH_MODE=jwks` (disarankan). Jika masih memakai **JWT secret lama**, pakai `SUPABASE_AUTH_MODE=remote`.

Cek email ganda di database Balrich (harus kosong):

```sql
SELECT lower(trim(email)) AS email, COUNT(*)
  FROM users
 WHERE email IS NOT NULL AND (end_date IS NULL OR end_date >= CURRENT_DATE)
 GROUP BY 1 HAVING COUNT(*) > 1;
```

## 2. Backend

Butuh Node.js 20+ dan akses ke PostgreSQL Balrich.

```bash
cd backend
npm install
cp .env.example .env      # isi DATABASE_URL, SUPABASE_URL, SUPABASE_AUTH_MODE, INTERNAL_API_KEY
npm run migrate           # tabel/kolom baru + data master
npm run dev               # http://localhost:3000
```

Produksi: `npm run build && npm start`.

### Yang dibuat oleh migrasi (`backend/migrations/`)

| File | Isi |
| --- | --- |
| `001_fpa_approvals.sql` | tabel `maintenance_fpa_approvals`, kolom `maintenances.fpa_status_id` |
| `002_extensions.sql` | extension `dblink` (dipakai trigger log ke database `balrich_logs`), jika belum terpasang |
| `003_master_data.sql` | status `FPA Pending` / `FPA Disetujui` / `FPA Ditolak`, page `Persetujuan Spare Part`, permission `Approve`, relasinya di `page_permissions` |
| `004_user_otps.sql` | tabel `user_otps` untuk OTP sementara (`OTP_MODE=display`) |

Aman dijalankan ulang (`IF NOT EXISTS`); yang sudah jalan dicatat di tabel `fpa_app_migrations`. Password tetap di Supabase.

### Mode OTP (`OTP_MODE` di `backend/.env`)

| Nilai | Cara kerja |
| --- | --- |
| `display` | **Sementara.** Setelah login Supabase, backend membuat kode 6 digit dan aplikasi menampilkannya di layar OTP (ada tombol "Isi otomatis"). Tidak perlu provider SMS/WhatsApp maupun MFA Supabase. Kode berlaku 5 menit, kode baru bisa diminta setelah 60 detik, salah 3 kali kode dibatalkan. Satu kode berlaku untuk satu sesi login. |
| `whatsapp` | Kode dibuat backend dan dikirim lewat WhatsApp ke nomor di `users.phone` (database Balrich), tidak tampil di aplikasi. Provider diatur dengan `WHATSAPP_PROVIDER`: `console` (hanya ditulis ke log backend, untuk uji), `http` (server WhatsApp sendiri), `fonnte`, atau `twilio`. Aturan kode sama dengan `display`. User tanpa `users.phone` ditolak dengan `400 no_phone`. |
| `supabase` | OTP sungguhan lewat Supabase MFA Phone (WhatsApp/SMS); token harus berlevel aal2. Butuh langkah 2–3 di bagian Supabase. |

Aplikasi mobile membaca mode ini otomatis dari `GET /auth/config`, jadi cukup diubah di backend. Mode `display` **tidak aman untuk produksi**, karena siapa pun yang tahu password bisa langsung melihat kodenya.

Mengaktifkan WhatsApp lewat Fonnte: daftar di fonnte.com, sambungkan nomor WhatsApp pengirim, salin token device, lalu isi:

```dotenv
OTP_MODE=whatsapp
WHATSAPP_PROVIDER=fonnte
FONNTE_TOKEN=token-dari-dashboard-fonnte
```

Memakai server WhatsApp sendiri (wa-listener): backend mengirim `POST` JSON ke `WHATSAPP_HTTP_URL`. Bentuk body diatur dengan `WHATSAPP_HTTP_BODY` agar sesuai API server Anda, contoh:

```dotenv
OTP_MODE=whatsapp
WHATSAPP_PROVIDER=http
WHATSAPP_HTTP_URL=http://localhost:8000/send-message
WHATSAPP_HTTP_AUTH_HEADER=x-api-key
WHATSAPP_HTTP_AUTH_VALUE=kunci-server-wa
WHATSAPP_HTTP_BODY={"number":"{{chatId}}","message":"{{message}}"}
```

Placeholder: `{{phone}}` (`628xxx`), `{{chatId}}` (`628xxx@c.us`, whatsapp-web.js), `{{jid}}` (`628xxx@s.whatsapp.net`, Baileys), `{{message}}` (teks lengkap), `{{code}}` (6 digit saja). Pengiriman dianggap gagal jika HTTP bukan 2xx atau respons JSON berisi `status`/`success`/`ok` bernilai `false`.

Cek pengiriman tanpa login: `npm run test-whatsapp -- 081234567890` atau `npm run test-whatsapp -- --email nama@domain` (memakai `users.phone` milik email itu). Saat backend menyala, Terminal menampilkan `OTP_MODE` dan provider yang aktif; setiap pengiriman tercatat sebagai `[whatsapp] terkirim ...` atau `[whatsapp] gagal kirim ...`.

Format nomor di `users.phone` bebas (`0812...`, `62812...`, `+62 812-...`); backend mengubahnya ke `62812...`. Jika pengiriman gagal, API membalas `502 whatsapp_failed` dan alasannya tercatat di log backend.

### Langkah manual setelah migrasi

1. **Beri akses approver.** Hubungkan role approver ke page permission:

   ```sql
   INSERT INTO role_page_permissions (role_id, page_permission_id, is_access)
   SELECT r.id, pp.id, true
     FROM roles r
     JOIN page_permissions pp ON true
     JOIN pages pg ON pg.id = pp.page_id AND pg.name = 'Persetujuan Spare Part'
     JOIN permissions pm ON pm.id = pp.permission_id AND pm.name = 'Approve'
    WHERE r.name = 'Kepala Bengkel';
   ```

   Hanya user dengan role tersebut yang bisa memakai aplikasi ini.

2. **Ajukan FPA ke approver** dari sistem back-office setiap FPA dibuat atau diajukan ulang setelah ditolak:

   ```bash
   curl -X POST http://localhost:3000/fpa/<maintenance_id>/submit -H "X-Internal-Key: <INTERNAL_API_KEY>"
   ```

   Status menjadi `FPA Pending` dan daftar approver diisi semua user yang punya akses. Saat diajukan ulang, keputusan sebelumnya dikosongkan.

### Endpoint

`/auth/login` butuh `SUPABASE_PUBLISHABLE_KEY` terisi di `backend/.env`. Endpoint ini untuk Postman atau klien lain; aplikasi mobile login langsung ke Supabase.

Semua (kecuali login, refresh, config, submit dan health) butuh header `Authorization: Bearer <access token Supabase>`. Endpoint FPA dan `/auth/me` juga mewajibkan OTP sudah berhasil.

| Method | Path | Keterangan |
| --- | --- | --- |
| POST | `/auth/login` | `{email, password}` → `access_token`, `refresh_token`, data user, dan kode OTP (mode `display`) atau kirim OTP ke WhatsApp (mode `whatsapp`). Tanpa token. |
| POST | `/auth/refresh` | `{refresh_token}` → token baru (sesi sama, OTP tidak diulang) |
| POST | `/auth/logout` | akhiri sesi Supabase |
| GET | `/auth/config` | `{otpMode}` (tanpa token) |
| GET | `/auth/me` | cek akun: email cocok ke `users`, punya akses approver, sudah OTP |
| POST | `/auth/otp/request` | `OTP_MODE=display`: kode baru dikembalikan untuk ditampilkan. `OTP_MODE=whatsapp`: kode dikirim ke WhatsApp, respons berisi nomor tujuan yang disamarkan |
| POST | `/auth/otp/verify` | `OTP_MODE=display`/`whatsapp`: `{code}` |
| GET | `/fpa?status=pending\|approved\|rejected&q=&limit=&offset=` | daftar FPA milik approver + jumlah per status |
| GET | `/fpa/:id` | detail: total, aset, pool, ringkasan PO, 1 approver, spare part, biaya tambahan, `canAct` |
| POST | `/fpa/:id/open` | catat approver membuka FPA ("Sedang review") |
| POST | `/fpa/:id/approve` | `{notes?}` |
| POST | `/fpa/:id/reject` | `{notes}` (wajib) |
| POST | `/fpa/:id/submit` | back-office, header `X-Internal-Key` |
| GET | `/health` | cek koneksi database |

Kode error penting: `401 otp_required` / `401 mfa_required` (belum OTP), `403` (email tidak terdaftar / bukan approver), `409 email_not_unique`, `409 already_decided`.

### Uji manual dengan Postman

Import `backend/test/FPA-Approval.postman_collection.json` dan `backend/test/FPA-Lokal.postman_environment.json`, pilih environment **FPA Lokal**, isi `email` dan `password`, lalu jalankan folder **Login** nomor 1–6 berurutan. Token dan kode OTP tersimpan otomatis. Jika token ditolak, jalankan `npm run check-token -- <access_token>` untuk melihat alasannya.

### Uji otomatis

`backend/test/` berisi skema Balrich (dibuat dari file struktur tabel), data contoh, server Supabase Auth tiruan, dan skrip uji (70 pengecekan: token palsu/kedaluwarsa, belum OTP, email tidak terdaftar/ganda, bukan approver, submit, daftar, pencarian, detail, perbandingan PO, setujui bersamaan, tolak, mode `jwks` dan `remote`, OTP sementara `display`, login/refresh/logout lewat backend, serta OTP WhatsApp lewat server sendiri, Fonnte dan Twilio tiruan). Skrip menyalakan API sendiri. Jalankan di database **kosong khusus uji**:

```bash
createdb balrich_test
psql -d balrich_test -f test/schema_balrich.sql
export DATABASE_URL=postgres://.../balrich_test SUPABASE_URL=http://localhost:54321
npm run migrate
psql -d balrich_test -f test/seed.sql
node test/e2e.mjs
```

### Deploy backend ke server lokal dengan Docker

File yang dipakai (di `backend/`): `Dockerfile` (build TypeScript lalu image runtime `node:22-alpine`, jalan sebagai user `node`, healthcheck `/health`), `.dockerignore`, dan `docker-compose.yml` dengan dua service:

| Service | Fungsi |
| --- | --- |
| `fpa-api` | API, port `3000`, `restart: unless-stopped`, log dibatasi 5 × 10 MB |
| `fpa-migrate` | Menjalankan migrasi sekali lalu berhenti (profile `migrate`, tidak ikut `up`) |

**1. Salin folder `backend/` ke server** (tanpa `node_modules`, `dist`, `.env`), lalu buat `.env` dari `.env.example`.

**2. Sesuaikan `.env` untuk container.** Di dalam container, `localhost` adalah container itu sendiri, bukan server:

```env
PORT=3000
# Postgres di server lain: pakai IP/hostname server itu
DATABASE_URL=postgres://user:password@192.168.1.20:5432/balrich
# Postgres/Supabase di server yang sama dengan Docker: pakai host.docker.internal
SUPABASE_URL=http://host.docker.internal:54321
# Nilai iss token tidak ikut berubah, jadi isi sesuai token Supabase (CLI lokal biasanya ini)
SUPABASE_JWT_ISSUER=http://127.0.0.1:54321/auth/v1
SUPABASE_AUTH_MODE=jwks
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
INTERNAL_API_KEY=<hasil: openssl rand -hex 32>
OTP_SECRET=<hasil: openssl rand -hex 32>
OTP_MODE=whatsapp
WHATSAPP_PROVIDER=http
WHATSAPP_HTTP_URL=http://1xx.86.75.119:3200/send
WHATSAPP_HTTP_AUTH_VALUE=Bearer <token-wa-listener>
WHATSAPP_HTTP_BODY={"to":"{{phone}}","message":"{{message}}"}
```

Catatan:

- Tidak yakin nilai `iss`? Login sekali di Postman, lalu jalankan `docker compose run --rm fpa-api node dist/scripts/check-token.js <access_token>`. Jika muncul pesan `iss token = "..."`, salin nilai itu ke `SUPABASE_JWT_ISSUER`.
- Isi `OTP_SECRET` dengan nilai tetap. Jika kosong, nilainya acak setiap container start, dan kode OTP yang sudah terkirim jadi tidak berlaku setelah restart.
- Jika Postgres ada di server yang sama, Postgres harus menerima koneksi dari jaringan Docker: `listen_addresses = '*'` di `postgresql.conf` dan baris `host balrich all 172.16.0.0/12 scram-sha-256` di `pg_hba.conf`, lalu restart Postgres.
- Jika `host.docker.internal` tidak terjangkau, pakai IP LAN server (cek dengan `hostname -I` di Linux atau `ipconfig getifaddr en0` di Mac).
- Server wa-listener harus bisa dijangkau dari container. Uji dengan `docker compose run --rm fpa-api node dist/scripts/test-whatsapp.js 0812xxxxxxx`.

**3. Build, migrasi, jalankan:**

```bash
cd backend
docker compose build
docker compose --profile migrate run --rm fpa-migrate   # sekali, dan setiap ada file migrasi baru
docker compose up -d
docker compose ps                                       # STATUS harus "healthy"
curl http://localhost:3000/health
docker compose logs -f fpa-api                          # baris OTP_MODE=... harus sesuai .env
```

Ganti port luar tanpa mengubah `.env`: `API_PORT=8080 docker compose up -d`. Buka port tersebut di firewall server (`sudo ufw allow 3000/tcp` di Ubuntu).

**4. Aplikasi mobile:** isi `EXPO_PUBLIC_API_URL=http://<IP-server>:3000`, dan `EXPO_PUBLIC_SUPABASE_URL=http://<IP-server>:54321` jika Supabase juga di server itu. HP harus satu jaringan dengan server (atau lewat VPN).

**Update versi baru:**

```bash
docker compose build
docker compose --profile migrate run --rm fpa-migrate
docker compose up -d        # container lama diganti; berhenti dengan rapi (SIGTERM)
docker image prune -f       # hapus image lama
```

Tanpa Docker, cara yang sama: `npm ci && npm run build`, `npm run migrate:prod`, `npm start`.

### Versi web (dibuka dari browser HP)

Aplikasi yang sama juga bisa dibuka lewat Chrome/Safari di HP, tanpa install. Service `fpa-web` di `backend/docker-compose.yml` membangun versi web dari folder `mobile/` (`mobile/Dockerfile.web`) dan menyajikannya dengan Caddy (`mobile/Caddyfile`). Semua lewat **satu alamat**:

| Alamat | Diteruskan ke |
| --- | --- |
| `/` | halaman aplikasi (file statis) |
| `/api/*` | `fpa-api:3000` (prefix `/api` dibuang) |
| `/auth/v1/*` | Supabase Auth (`SUPABASE_UPSTREAM`) |

Karena satu alamat, tidak perlu pengaturan CORS, dan hasil build web tidak menyimpan IP server (alamat diambil dari halaman yang dibuka).

**Tambahkan ke `backend/.env`:**

```env
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...   # dipakai juga saat build web
SITE_ADDRESS=:80                              # lihat pilihan di bawah
SUPABASE_UPSTREAM=host.docker.internal:54321  # atau https://xxxx.supabase.co
```

Pilihan `SITE_ADDRESS`:

| Nilai | Hasil |
| --- | --- |
| `:80` | HTTP biasa, `http://<IP-server>`. Hanya untuk uji coba di jaringan kantor: password lewat jaringan tanpa enkripsi |
| `https://192.168.1.20` | HTTPS dengan sertifikat lokal buatan Caddy. Pasang root CA di setiap HP (lihat di bawah) |
| `fpa.perusahaan.co.id` | HTTPS otomatis Let's Encrypt. Domain harus mengarah ke server dan port 80/443 terbuka dari internet |

**Jalankan:**

```bash
cd backend
docker compose build                 # membangun fpa-api dan fpa-web
docker compose up -d
```

Buka `http://<IP-server>` (atau alamat HTTPS) di browser HP, login, lalu **Tambahkan ke Layar Utama** supaya tampil seperti aplikasi.

**Sertifikat lokal (`https://<IP>`):** ambil root CA dengan `docker compose cp fpa-web:/data/caddy/pki/authorities/local/root.crt ./caddy-root.crt`, kirim ke HP, lalu pasang:
- iPhone: buka file, Pengaturan → Profil Terunduh → Instal, lalu Pengaturan → Umum → Info → Pengaturan Kepercayaan Sertifikat → aktifkan.
- Android: Setelan → Keamanan → Enkripsi & kredensial → Instal sertifikat → Sertifikat CA.

**Catatan:**
- Publishable key ikut tertanam saat build. Jika diganti, jalankan `docker compose build fpa-web` lagi.
- Sesi login disimpan di browser (localStorage) dan tetap ada setelah halaman di-refresh. Tombol keluar memakai dialog konfirmasi browser.
- Port lain: `WEB_HTTP_PORT=8080 WEB_HTTPS_PORT=8443` di `.env`.
- Aplikasi Expo Go / APK tetap bisa memakai alamat yang sama: `EXPO_PUBLIC_API_URL=https://<alamat>/api` dan `EXPO_PUBLIC_SUPABASE_URL=https://<alamat>`.

Yang sudah diuji: hasil build web dijalankan di Chrome dengan tampilan HP (Pixel 7), lewat rute yang sama dengan Caddyfile, melawan API hasil build dan Supabase tiruan. Alur yang lulus: login, OTP (diketik), daftar, refresh halaman (sesi tetap), detail, setujui, dan keluar, tanpa error JavaScript. Image Docker dan Caddy sendiri belum bisa diuji di sini.

---

## 3. Mobile (Expo)

```bash
cd mobile
npm install --legacy-peer-deps
cp .env.example .env       # EXPO_PUBLIC_API_URL, EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npx expo start
```

Di HP, `localhost` menunjuk ke HP itu sendiri: isi `EXPO_PUBLIC_API_URL` dengan IP komputer yang menjalankan backend. Build untuk dipasang: `npx eas-cli@latest build`.

Layar (`src/app/`):

| File | Layar |
| --- | --- |
| `login.tsx` | Login email + password (Supabase) |
| `otp.tsx` | Mode `display`: kode tampil di layar. Mode `supabase`: login pertama daftarkan nomor HP, lalu kode OTP (hitung mundur kirim ulang, ganti WhatsApp/SMS) |
| `index.tsx` | Daftar FPA: tab status, pencarian, tarik untuk refresh, muat lebih banyak |
| `fpa/[id]/index.tsx` | Detail FPA |
| `fpa/[id]/items.tsx` | Detail spare part (Sebelumnya / Berikutnya) |
| `fpa/[id]/approve.tsx` | Sheet Setujui (catatan opsional, peringatan harga) |
| `fpa/[id]/reject.tsx` | Sheet Tolak (alasan wajib, alasan cepat) |

Sesi Supabase disimpan di AsyncStorage dan diperpanjang otomatis. Setelah OTP berhasil, aplikasi memanggil `/auth/me`; jika email tidak terdaftar atau bukan approver, aplikasi logout dan menampilkan alasannya di layar Login. Ketuk avatar di Daftar FPA untuk keluar.

Pemeriksaan yang sudah dijalankan: `npx tsc --noEmit` dan bundling Android (`npx expo export --platform android`) berhasil. Aplikasi belum dicoba di HP/emulator dengan project Supabase sungguhan.
