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
   - `migrations/003_create_audit_log.sql` — Membuat tabel `auth_app.audit_logs` untuk pencatatan aktivitas autentikasi.
   - `migrations/004_verify_audit_logs.sql` — *(Opsional)* Verifikasi struktur tabel audit log.
   - `migrations/005_create_cafes_and_reviews.sql` — Membuat tabel `public.cafes` & `public.reviews` beserta seed awal (`kedai-sela`, `ruang-seduh`).
   - `migrations/006_hardening_rls_audit_and_cafes.sql` — Mengaktifkan RLS & mencabut grant publik, memperluas `audit_logs`, melengkapi kolom detail kafe, dan menegakkan aturan 1 ulasan per user per kafe (`uq_reviews_cafe_user`).
   - `migrations/007_verify_hardening_schema.sql` — *(Opsional)* Verifikasi RLS, grant, dan constraint hasil migrasi `006`.
   - `migrations/008_seed_real_bandar_lampung_cafes.sql` — Mengisi 12 kafe nyata di sekitar ITERA & Bandar Lampung (data Google Maps) menggantikan 2 kafe sampel awal.
   - `migrations/009_update_cafe_images_from_gmaps.sql` — Memperbarui kolom foto ke-12 kafe dengan URL foto asli dari Google Maps.

5. **Buat Akun Admin Demo (Opsional)**
   ```bash
   npm run create:admin
   ```

6. **Jalankan Server Development**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser untuk memastikan aplikasi berjalan.

> **Catatan Uji API (`curl`/Postman):** Seluruh endpoint mutasi (`POST`, `PATCH`, `DELETE`) dilindungi pengecekan `verifySameOrigin` (*fail-closed*). Sertakan header `Origin: http://localhost:3000` saat menguji endpoint mutasi di luar browser.

---

## Ringkasan Endpoint API
- **Autentikasi (`/api/auth/*`)**:
  - `POST /api/auth/register` — Registrasi akun role `user` (bcrypt + rate limit + audit log `REGISTER`).
  - `POST /api/auth/login` — Login via `username` atau `email` (`HttpOnly` cookie `brewspace_session` + rate limit + audit log).
  - `POST /api/auth/logout` — Hapus sesi di DB, clear cookie, dan catat audit log `LOGOUT`.
  - `GET /api/auth/me` — Ambil profil sesi pengguna aktif.
- **Kafe & Ulasan Publik/Pengguna**:
  - `GET /api/cafes` — Daftar kafe + agregasi rating & pemeringkatan `featured` otomatis (Bayesian weighted rating) berdasarkan ulasan `published` (mendukung filter `?q=` dan `?facility=`).
  - `GET /api/cafes/[id]` — Detail lengkap kafe beserta ulasan `published`.
  - `POST /api/reviews` — Kirim ulasan baru (status `pending`, dibatasi 1 ulasan per user per kafe).
  - `GET /api/reviews/me` — Daftar ulasan milik pengguna yang sedang login.
  - `GET / PATCH / DELETE /api/reviews/[id]` — Baca detail untuk edit, perbarui ulasan (kembali ke `pending`), atau hapus ulasan dengan validasi kepemilikan (*ownership check*).
- **Admin & Moderasi (`/api/admin/*`)**:
  - `GET /api/admin` — Verifikasi akses role `admin`.
  - `GET / POST /api/admin/cafes` & `PATCH / DELETE /api/admin/cafes/[id]` — CRUD kafe oleh admin (`PATCH` mendukung partial update).
  - `GET /api/admin/reviews` & `PATCH /api/admin/reviews/[id]` — Antrean & keputusan moderasi ulasan (`published` / `rejected` beserta alasan penolakan).

---

## Struktur Direktori Utama
- `app/` — Halaman antarmuka pengguna (Jelajahi Kafe, Detail Kafe, Tulis/Edit Ulasan, Ulasan Saya, Login, Register, Admin Moderasi) berbasis Next.js App Router
- `app/api/` — Route Handlers REST API (`auth`, `cafes`, `reviews`, `admin`)
- `lib/db.ts` — Konfigurasi koneksi PostgreSQL (`pg` connection pool)
- `lib/auth.ts` — Manajemen sesi sliding-window, hashing token SHA-256, `verifySameOrigin` CSRF guard, dan RBAC (`requireAuth`, `requireAdmin`)
- `lib/validation.ts` — Validasi input ulasan, kafe (termasuk partial update), path gambar, dan serializer
- `lib/audit.ts` — Modul pencatatan audit log keamanan & moderasi (`auth_app.audit_logs`)
- `lib/rate-limit.ts` — Pembatasan request per namespace & IP/user
- `migrations/` — Skrip SQL migrasi dan verifikasi skema database
- `scripts/` — Utilitas CLI (`test-db.ts`, `create-admin.ts`, `audit-report.mjs`)
- `docs/` — Dokumentasi pengujian, bukti SAST/SCA, dan keamanan

---

*Last updated for BrewSpace Backend & Integration Hardening by Ivan Nandira.*