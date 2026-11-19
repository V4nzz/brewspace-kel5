# brewspace-kel5
**BrewSpace: Portal Ulasan Cafe Lokal (Tugas Besar KPL Kelompok 5)**

Aplikasi web portal ulasan kafe lokal yang dibangun menggunakan Next.js (App Router), TypeScript, dan PostgreSQL (Supabase) dengan modul autentikasi berbasis sesi (`HttpOnly` cookie) serta pencatatan audit log keamanan.

---

## Prasyarat Sistem
- **Node.js** versi 18.x atau lebih baru (`npm` terpasang)
- **PostgreSQL** atau akun proyek **Supabase**
- **Git**

---

## Petunjuk Setup & Instalasi (Clean Clone)

1. **Clone repositori**
   ```bash
   git clone [https://github.com/V4nzz/brewspace-kel5.git](https://github.com/V4nzz/brewspace-kel5.git)
   cd brewspace-kel5
   ```

2. **Pasang seluruh dependensi**
   ```bash
   npm install
   ```

3. **Konfigurasi Environment Variables**
   Salin file `.env.example` menjadi `.env.local`, lalu isi `DATABASE_URL` sesuai kredensial database proyek:
   ```bash
   cp .env.example .env.local
   ```
   *(Pada Windows PowerShell, gunakan perintah `Copy-Item .env.example .env.local`)*.

4. **Jalankan Migrasi Database**
   Buka **SQL Editor** pada dashboard Supabase (atau klien PostgreSQL) dan jalankan skrip migrasi secara berurutan dari folder `migrations/`:
   - `migrations/001_create_auth_schema_and_tables.sql` — Membuat skema `auth_app` beserta tabel `users` dan `sessions`.
   - `migrations/002_verify_auth_schema.sql` — *(Opsional)* Verifikasi struktur tabel autentikasi.
   - `migrations/003_create_audit_logs.sql` — Membuat tabel `auth_app.audit_logs` untuk pencatatan aktivitas login.
   - `migrations/004_verify_audit_logs.sql` — *(Opsional)* Verifikasi struktur tabel audit log.

5. **Jalankan Server Development**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser untuk memastikan aplikasi berjalan.

---

## Struktur Direktori Utama
- `app/` — Halaman antarmuka pengguna (Landing, Login, Register, dan Admin Dashboard) berbasis Next.js App Router
- `app/api/auth/` — Endpoint API autentikasi (`POST /api/auth/login`, dll.)
- `app/api/admin/` — Endpoint API pengelolaan data admin
- `lib/db.ts` — Konfigurasi koneksi PostgreSQL (`pg` connection pool)
- `lib/auth.ts` — Utilitas manajemen sesi, hashing token SHA-256, dan validasi cookie
- `lib/audit.ts` — Modul pencatatan audit log (`LOGIN_SUCCESS` dan `LOGIN_FAILED`) tanpa menyimpan data sensitif
- `lib/rate-limit.ts` — Utilitas pembatasan request (rate limiting) untuk perlindungan endpoint dari serangan brute-force
- `migrations/` — Skrip SQL pembuatan dan verifikasi skema database `auth_app`
- `docs/` — Dokumentasi teknis, bukti pengujian, dan diagram arsitektur sistem

---

*Last deployed via Vercel Production Build trigger by Ivan Nandira.*