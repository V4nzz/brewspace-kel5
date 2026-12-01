# Security Test Plan — BrewSpace

**Proyek:** BrewSpace: Portal Ulasan dan Diskusi Cafe Lokal  
**Repositori:** https://github.com/V4nzz/brewspace-kel5  
**Disusun oleh:** Raisya Syifa Saleh (123140169) — QA / Security Tester  
**Direview oleh:** Aditya Ronal Maruli (123140093) — Security Lead

---

## 1. Tujuan Pengujian

Pengujian keamanan ini bertujuan untuk memverifikasi bahwa seluruh kontrol keamanan (_Security Requirements_) yang dirancang pada aplikasi **BrewSpace** berfungsi sesuai kriteria lulus uji sebelum aplikasi dirilis atau didemonstrasikan. Fokus utama pengujian adalah memastikan perlindungan terhadap kerentanan utama OWASP Top 10 dan ancaman pada _Threat Model_ STRIDE, meliputi:

- Autentikasi dan manajemen sesi (`SR-AUTH-01` s.d. `SR-AUTH-04`, `SR-SESS-01`).
- Kontrol akses berbasis peran (RBAC) dan pencegahan IDOR (`SR-AUTHZ-01`, `SR-AUTHZ-02`, `SR-DATA-01`).
- Validasi input, pencegahan SQL Injection, Stored XSS, CSRF, dan _rate limiting_ spam ulasan (`SR-INP-01` s.d. `SR-INP-07`).
- Konfigurasi aman, pencatatan _audit log_ tanpa kebocoran kredensial, serta audit dependensi (`SR-CONF-01`, `SR-LOG-01`, `SR-DEP-01`).

---

## 2. Ruang Lingkup (Scope & Out of Scope)

### 2.1 In-Scope (Dalam Ruang Lingkup Pengujian)

Pengujian mencakup seluruh _attack surface_ aplikasi BrewSpace pada lingkungan lokal:

- **Modul Autentikasi & Sesi:** `/register`, `/login`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, pengelolaan cookie sesi (`HttpOnly`, `SameSite`, `Secure`), dan _session timeout_.
- **Modul Katalog & Pencarian Kafe:** Halaman publik katalog, detail kafe, pencarian dan filter (`GET /api/cafes`), serta operasi CRUD kafe oleh Admin.
- **Modul Ulasan & Moderasi:** Penambahan, pengubahan, dan penghapusan ulasan (`POST/PUT/DELETE /api/reviews`), batasan 1 ulasan per _user_ per kafe, filter ujaran kebencian, _output encoding_ (XSS), serta moderasi Admin (`pending` / `approved` / `rejected`).
- **Modul Profil & Hak Akses Admin:** Pengubahan profil/password (`PATCH /api/profile`), proteksi rute `/admin/*` dan `/api/admin/*`, serta pencegahan _Mass Assignment_.
- **Konfigurasi, Audit Log & Dependensi:** Verifikasi header keamanan HTTP, penonaktifan mode _debug_ (`NODE_ENV=production`), kelengkapan pencatatan `audit_logs`, dan hasil `npm audit`.

### 2.2 Out of Scope (Di Luar Ruang Lingkup Pengujian)

- Pengujian serangan DDoS volumetrik skala jaringan terhadap infrastruktur _cloud_ Supabase atau penyedia _hosting_.
- Pengujian eksploitasi keamanan fisik perangkat keras atau sistem operasi _host_.
- Pengujian penetrasi pada layanan pihak ketiga di luar kode sumber dan konfigurasi proyek BrewSpace.

---

## 3. Lingkungan Pengujian (Test Environment)

Pengujian dijalankan secara terkontrol pada lingkungan lokal dengan konfigurasi produksi agar perilaku penanganan galat dan header keamanan sesuai standar rilis:

- **Sistem Operasi:** Windows 11 (Localhost)
- **Runtime & Framework:** Node.js & Next.js (Full-Stack Monorepo)
- **Database:** PostgreSQL (Supabase Cloud — Skema terisolasi untuk pengujian)
- **URL Target Lokal:** `http://localhost:3000`
- **Mode Eksekusi Server:** Production Build (`npm run build && npm run start`) dengan mode _debug_ nonaktif.

---

## 4. Akun dan Peran Pengujian (Test Accounts)

Pengujian menggunakan pemisahan peran (_Role Separation_) sesuai Matriks Hak Akses BrewSpace. _(Catatan: Kredensial asli disimpan secara lokal di `.env.local` dan tidak dicantumkan pada dokumentasi repositori)._

| Peran (Role)                 | Identifier / Akun Uji        | Hak Akses & Tujuan Penggunaan                                                                                                   |
| :--------------------------- | :--------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| **Guest (Pengunjung)**       | Tanpa sesi / Tanpa Cookie    | Menguji akses publik (lihat katalog & ulasan _approved_) dan memastikan penolakan (`401`) pada endpoint tertutup.               |
| **User Biasa (Pelanggan A)** | `qa_user_a` (Role: `user`)   | Menguji registrasi, login, pembuatan ulasan, edit/hapus ulasan sendiri, _rate limit_ ulasan, dan penolakan akses Admin (`403`). |
| **User Biasa (Pelanggan B)** | `qa_user_b` (Role: `user`)   | Akun pembanding untuk menguji kerentanan **IDOR** (mencoba mengubah/menghapus ulasan milik `qa_user_a`).                        |
| **Admin (Pengelola)**        | `admin_brew` (Role: `admin`) | Menguji manajemen katalog kafe, moderasi ulasan (_approve/reject_), penghapusan ulasan pengguna, dan pembacaan `audit_logs`.    |

---

## 5. Perangkat Pengujian (Testing Tools)

- **PowerShell (`Invoke-RestMethod` / `Invoke-WebRequest`):** Eksekusi skrip pengujian API otomatis (registrasi, login, _rate limiter_, RBAC, IDOR, CSRF, dan validasi payload).
- **Web Browser (Chrome / Edge DevTools):** Pengujian antarmuka pengguna (UI), inspeksi atribut cookie sesi (`HttpOnly`, `SameSite`), verifikasi _rendering_ XSS, dan pemeriksaan _HTTP Response Headers_.
- **PostgreSQL / Supabase SQL Editor:** Verifikasi langsung integritas data di database (hashing `bcrypt`, status `pending/approved`, _unique constraint_, dan catatan `audit_logs`).
- **OWASP ZAP / Nuclei & Skrip Fuzzing:** Pemindaian DAST dan _fuzzing_ input (dijalankan oleh Integration & DevOps, diverifikasi manual oleh QA & Security Lead).

---

## 6. Kategori Pengujian & Kriteria Lulus/Gagal

### 6.1 Kategori Skenario Test Case

1. **Positive Test:** Memastikan alur fungsional dan keamanan berjalan semestinya dengan input dan hak akses yang sah.
2. **Negative Test:** Memastikan sistem menolak input tidak valid, akses tanpa izin (`401`/`403`), atau request tanpa token CSRF.
3. **Boundary Test:** Menguji batas minimum/maksimum sistem (contoh: panjang password 7 vs 8 karakter, percobaan login ke-5 vs ke-6, pengiriman ulasan ke-3 vs ke-4 per menit).
4. **Real-World Attack Simulation:** Simulasi serangan nyata sesuai STRIDE (Brute Force, IDOR, Stored XSS, SQL Injection, Mass Assignment).

### 6.2 Kriteria Lulus (Pass/Fail Criteria)

- **PASSED:** Respons HTTP (status code & pesan galat generik), perubahan state di database, dan pencatatan _audit log_ sepenuhnya sesuai dengan _Expected Result_ pada _Security Requirements_ terkait.
- **FAILED:** Sistem gagal memblokir serangan, mengembalikan status code yang salah, membocorkan _stack trace_ / data sensitif, atau tidak mencatat aktivitas kritis di `audit_logs`.
- **Kriteria Kelayakan Rilis (Release Gate):** Tidak boleh ada kerentanan tingkat **Kritis** (SLA 1x24 jam) dan **Tinggi** (SLA 3x24 jam) yang berstatus _Open/Failed_ sebelum presentasi dan demo final.

---

## 7. Jadwal Pelaksanaan Pengujian (Minggu 4 – Minggu 5)

| Tahap        | Aktivitas Utama                                                                                      | Penanggung Jawab                | Output / Artefak                                        |
| :----------- | :--------------------------------------------------------------------------------------------------- | :------------------------------ | :------------------------------------------------------ |
| **Hari 1**   | Penyusunan `security-test-plan.md` dan perancangan minimal 20 Test Case terpetakan ke seluruh SR.    | Raisya (QA/Security Tester)     | `docs/testing/security-test-plan.md`                    |
| **Hari 2–3** | Eksekusi seluruh Test Case (API & UI), pengisian Test Log, serta pengumpulan & penyamaran bukti uji. | Raisya (QA/Security Tester)     | `docs/testing/test-cases-and-log.md` & folder bukti uji |
| **Hari 4**   | Review pemetaan SR, verifikasi manual temuan DAST (_true/false positive_), & analisis hasil Fuzzing. | Aditya (Security Lead) & Raisya | `docs/security/` (Laporan Verifikasi & Evaluasi)        |
| **Hari 5**   | _Retest_ bug yang telah diperbaiki oleh Developer dan finalisasi materi presentasi (Komponen 3–9).   | Seluruh Tim                     | Update Test Log (_Retest Passed_) & Slide PPT           |
