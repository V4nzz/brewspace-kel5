# Laporan Verifikasi Manual DAST, Analisis Fuzzing, & Evaluasi Keamanan — BrewSpace

**Proyek:** BrewSpace: Portal Ulasan dan Diskusi Cafe Lokal  
**Repositori:** https://github.com/V4nzz/brewspace-kel5  
**Disusun oleh:** Aditya Ronal Maruli (123140093) — Security Lead  
**Tanggal Verifikasi:** 2 Desember 2026  
**Baseline Commit:** `78780fe` (`main`)

---

## 1. Review Pemetaan Test Case terhadap Seluruh Security Requirement (SR)

Review dilakukan terhadap dokumen `docs/testing/test-cases-and-log.md` (22 Test Case) dan dibandingkan langsung dengan implementasi kode pada `app/api/`, `lib/`, dan `.gitignore`.

### 1.1 Ringkasan Cakupan SR

Seluruh **18 Security Requirement (SR)** dari proposal telah memiliki minimal 1 Test Case yang mencakup kategori **Positive**, **Negative**, **Boundary**, dan **Real-World Attack Simulation**:

| Kelompok SR | ID SR Terpetakan | TC Terkait | Status Cakupan |
| :--- | :--- | :--- | :--- |
| Autentikasi | `SR-AUTH-01` s.d. `SR-AUTH-04` | `TC-01`, `TC-02`, `TC-03`, `TC-04` | Tercakup lengkap |
| Manajemen Sesi | `SR-SESS-01` | `TC-05`, `TC-06` | Tercakup lengkap |
| Otorisasi & Akses Data | `SR-AUTHZ-01`, `SR-AUTHZ-02`, `SR-DATA-01` | `TC-07`, `TC-08`, `TC-09`, `TC-10`, `TC-11`, `TC-22` | Tercakup lengkap |
| Validasi Input & Anti-Abuse | `SR-INP-01` s.d. `SR-INP-07` | `TC-12`, `TC-13`, `TC-14`, `TC-15`, `TC-16`, `TC-17`, `TC-18` | Tercakup lengkap (`TC-18` Failed) |
| Konfigurasi, Audit Log, & Dependensi | `SR-CONF-01`, `SR-LOG-01`, `SR-DEP-01` | `TC-19`, `TC-20`, `TC-21` | Tercakup dengan catatan review |

### 1.2 Catatan Review Security Lead terhadap Pemetaan & Implementasi

1. **Ketidaksesuaian istilah status moderasi (`TC-09` & `TC-12`):** Pada dokumen uji tertulis `"approved"`, sedangkan kode aktual di `app/api/admin/reviews/[id]/route.ts` dan `docs/demo-scenario-m4.md` menggunakan nilai `'pending'`, `'published'`, dan `'rejected'`.
2. **Mekanisme filter ujaran kebencian (`TC-15` / `SR-INP-04`):** `lib/validation.ts` (`validateReviewInput`) belum memiliki daftar kata terlarang otomatis; mitigasi saat ini mengandalkan penetapan status awal `'pending'` di `app/api/reviews/route.ts` dan `app/api/reviews/[id]/route.ts` agar ulasan tidak tampil ke publik sebelum dimoderasi Admin.
3. **Cakupan `TC-19` (`SR-CONF-01`):** Pengujian baru memverifikasi error JSON generik dan `.gitignore` pada `.env.local`, belum memverifikasi konfigurasi HTTP Security Headers pada `next.config.ts`.
4. **Kelengkapan bukti `TC-21`:** `docs/testing/test-cases-and-log.md` merujuk ke `docs/testing/evidence/tc21-npm-audit-retest.jpeg`, namun berkas gambar tersebut belum tersedia di repositori (meski hasil `npm audit` telah diverifikasi bersih).

---

## 2. Verifikasi Manual Temuan DAST (True Positive vs False Positive)

Verifikasi manual dilakukan terhadap server produksi lokal (`next start`) serta inspeksi kode sumber pada `next.config.ts`, `app/api/**`, dan `lib/**` untuk memisahkan temuan **True Positive** dari **False Positive**.

| ID Temuan | Sumber / Target Probe | Deskripsi Temuan / Alert | Klasifikasi | Analisis Teknis & Bukti Kode |
| :--- | :--- | :--- | :--- | :--- |
| **DAST-01** | HTTP Response Header Inspection (`GET /`, `GET /login`, `GET /api/cafes`) | Header keamanan (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`) tidak dikirim (`MISSING`), serta header `X-Powered-By: Next.js` masih terekspos pada `/` dan `/login`. | **True Positive** *(Open — Keparahan: Sedang)* | `next.config.ts` belum mengonfigurasi fungsi `headers()` maupun `poweredByHeader: false`, dan tidak terdapat `middleware.ts`. |
| **DAST-02** | Dynamic & Code Verification (`POST /api/reviews`) | Ambang *rate limiter* pengiriman ulasan dikonfigurasi `maxAttempts: 10` per menit, lebih longgar daripada kontrak proposal `3` request/menit (`SR-INP-07`). | **True Positive** *(Open — Keparahan: Sedang)* | Terverifikasi pada `app/api/reviews/route.ts` baris 16–19 (`maxAttempts: 10`). Request ke-1 s.d. ke-10 lolos sebelum blokir `429` di request ke-11. |
| **DAST-03** | Dependency Audit (`npm audit --audit-level=high`) | Kerentanan *Command Injection* pada paket `cross-spawn` (`GHSA-ghv9-86vm-4v8m`, Critical) yang sempat terdeteksi pada pemindaian awal Minggu 4. | **True Positive** *(Closed & Retested)* | Verifikasi ulang `npm audit --audit-level=high` pada baseline `78780fe` mengembalikan `found 0 vulnerabilities`. |
| **DAST-04** | Build Environment Verification (`npm run build` / `app/layout.tsx`) | `app/layout.tsx` mengimpor `Barlow_Condensed` dan `DM_Sans` dari `next/font/google`, sehingga `npm run build` gagal bila dijalankan tanpa akses ke `fonts.googleapis.com`. | **True Positive** *(Open / Operational — Keparahan: Rendah)* | Terverifikasi langsung: build gagal di lingkungan terisolasi/offline, namun berhasil (`exit code 0`) saat akses jaringan eksternal aktif. |
| **DAST-05** | Cookie Attribute Inspection (`POST /api/auth/login`) | Flag `Secure` pada cookie `brewspace_session` tidak aktif ketika diuji pada `http://localhost` non-HTTPS. | **False Positive** *(Expected in Local HTTP)* | Pada `app/api/auth/login/route.ts`, atribut `secure: process.env.NODE_ENV === "production"` sudah diterapkan secara dinamis agar aktif saat rilis produksi HTTPS. |
| **DAST-06** | Error Handling & Access Control Probe (`POST /api/auth/login`, `POST /api/reviews`, `/api/admin*`) | Probe DAST menerima status `422 INVALID_JSON`, `403 CSRF_FORBIDDEN`, `401 UNAUTHORIZED`, dan `404` pada path `/.env.local` serta `/.git/config`. | **False Positive** *(Control Verified)* | Seluruh respons mengembalikan JSON/404 standar tanpa membocorkan *stack trace*, struktur tabel DB, maupun kredensial. |

---

## 3. Analisis Hasil Fuzzing & Test Case yang Failed

### 3.1 Analisis Hasil Fuzzing

Pengujian *fuzzing* dilakukan langsung terhadap server produksi lokal (`next start`) pada endpoint input utama:

| Target Endpoint | Kategori Payload Uji | Respons Aktual Server | Analisis Keamanan |
| :--- | :--- | :--- | :--- |
| **`GET /api/cafes?q=` & `?facility=`** | SQL Injection (`' OR 1=1 --`, `'; DROP TABLE public.cafes; --`, `" UNION SELECT NULL,NULL--`), XSS (`<script>alert('XSS')</script>`, `<img src=x onerror=alert(1)>`), string panjang (`500` karakter), karakter spesial (`\'"{}[]()%`), dan SQLi pada `facility`. | HTTP `200 OK` dengan `{"data":[]}` (tanpa error SQL maupun kebocoran data). | **Aman.** `app/api/cafes/route.ts` membatasi panjang `q` (`slice(0, 100)`) dan `facility` (`slice(0, 50)`) serta memakai parameterized query (`$1`, `$2`). |
| **`GET /api/cafes?q=%00%0d%0a`** | Injeksi *Null Byte* (`\x00`) dan CRLF (`\r\n`). | **HTTP `500 INTERNAL_SERVER_ERROR`** dengan body generik `{"error":{"code":"INTERNAL_SERVER_ERROR","message":"Gagal memuat daftar kafe"}}`; log server mencatat error PostgreSQL `invalid byte sequence for encoding "UTF8": 0x00`. | **Temuan Fuzzing (`FUZZ-01` — Rendah/Sedang).** Tidak ada *stack trace* yang bocor ke klien, namun karakter `\x00` lolos ke query PostgreSQL dan memicu error `500`. |
| **`GET /api/cafes/[id]`** | Path traversal (`..%2f..%2fetc%2fpasswd`) dan ID tidak dikenal. | HTTP `400 INVALID_ID` untuk traversal; HTTP `404 NOT_FOUND` untuk ID tidak ada. | **Aman.** Validasi slug di route detail menolak karakter non-slug. |
| **`POST /api/auth/login`** | JSON rusak (`{broken_json`), JSON array (`[]`), tipe objek pada `password` (`{"$ne":""}`), tanpa `Origin`, dan `Origin: https://evil.example`. | HTTP `422 INVALID_JSON` (JSON rusak/array), HTTP `401` generik (password non-string), dan HTTP `403 CSRF_FORBIDDEN` (Origin tidak valid/kosong). | **Aman.** `verifySameOrigin` berjalan fail-closed di awal handler dan validasi tipe menolak objek non-string tanpa memicu *crash*. |
| **`POST /api/reviews`** | Permintaan tanpa `Origin`, `Origin` lintas domain, dan permintaan tanpa sesi (`Origin` sah, tanpa cookie). | HTTP `403 CSRF_FORBIDDEN` (tanpa/salah `Origin`) dan HTTP `401 UNAUTHORIZED` (tanpa cookie). Validasi isi pada `lib/validation.ts` membatasi `rating` bulat `1–5`, `text` `20–1000` karakter, serta `facilities` maks. 10 item (`<= 50` karakter). | **Aman pada layer CSRF/Auth/Schema**, namun masih memiliki kelemahan konfigurasi *rate limit* (`TC-18`). |

### 3.2 Analisis Test Case yang Failed (`TC-18` — `SR-INP-07`)

- **Gejala:** Pada `docs/testing/test-cases-and-log.md`, pengiriman 11 request `POST /api/reviews` berturut-turut dalam 1 menit meloloskan request ke-1 s.d. ke-10 (`201 Created`) dan baru memblokir request ke-11 (`429 Too Many Requests`).
- **Akar Masalah:** Pada `app/api/reviews/route.ts` baris 16–19, `checkRateLimit` dikonfigurasi `maxAttempts: 10` (padahal spesifikasi `SR-INP-07` pada proposal menetapkan batas maksimal **3 request/menit**). Selain itu, `lib/rate-limit.ts` menyimpan state pada `Map` in-memory per instance server.
- **Dampak:** Pengguna terautentikasi masih dapat mengirim hingga 10 ulasan dalam 1 menit pada kafe berbeda sebelum diblokir.

---

## 4. Evaluasi Keamanan & Rencana Tindak Lanjut (SLA Bug Bar)

| ID | Temuan | Keparahan | Batas SLA Proposal | Status Saat Ini | Tindak Lanjut & Penanggung Jawab |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DAST-03** | Kerentanan dependensi `cross-spawn` (`GHSA-ghv9-86vm-4v8m`) pada audit awal. | **Kritis / Tinggi** | Maks. 24–72 jam | **Closed (Verified)** | `npm audit --audit-level=high` sudah `0 vulnerabilities`. Lengkapi unggahan bukti `tc21-npm-audit-retest.jpeg` oleh QA/Tester (Raisya). |
| **DAST-01** | HTTP Security Headers belum dikonfigurasi pada `next.config.ts` dan `X-Powered-By: Next.js` masih aktif. | **Sedang** | Maks. 7 hari kalender | **Open** | Backend Lead (Ivan) menambahkan `headers()` (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) dan `poweredByHeader: false` di `next.config.ts`. |
| **DAST-02 / TC-18** | Ambang *rate limit* `POST /api/reviews` masih `10x/menit` (kontrak `SR-INP-07`: `3x/menit`). | **Sedang** | Maks. 7 hari kalender | **Open** | Backend Lead (Ivan) mengubah `maxAttempts: 10` menjadi `maxAttempts: 3` pada `app/api/reviews/route.ts`, dilanjutkan *retest* oleh QA (Raisya). |
| **FUZZ-01** | Input *null byte* (`%00`) pada `GET /api/cafes?q=` memicu HTTP `500` dari PostgreSQL (`0x00`). | **Rendah / Sedang** | Maks. 7–30 hari | **Open** | Backend Lead (Ivan) menyaring/menghapus karakter kontrol `\x00` (atau menolak dengan `400`) sebelum menjalankan query `ILIKE` di `app/api/cafes/route.ts`. |
| **DAST-04** | `next/font/google` pada `app/layout.tsx` gagal saat build tanpa internet. | **Rendah** | Maks. 30 hari | **Open (Accepted for Dev)** | Frontend (Fadzilah) / DevOps (Arkan) mempertimbangkan `next/font/local` bila diperlukan build offline penuh. |

---

## 5. Audit Ulang Penyamaran Data Sensitif di Kode & Semua Bukti

Pemeriksaan ulang dilakukan terhadap implementasi logging/session di kode sumber dan seluruh berkas bukti pada `docs/`:

| Artefak / Berkas Diperiksa | Status Penyamaran | Temuan & Catatan Audit |
| :--- | :--- | :--- |
| `lib/auth.ts` & `lib/audit.ts` | **Aman** | Password di-hash `bcrypt`, token sesi di-hash `SHA-256` sebelum disimpan di DB, dan `recordAuditLog` tidak mencatat password maupun token sesi. |
| `.gitignore` & tracking Git (`origin/main`) | **Aman** | `.env.local` tercantum di `.gitignore` baris 34 dan sudah dihapus dari tracking Git sejak commit `e4e9218`. |
| `docs/bukti uji login gagal-berhasil.csv` | **Aman** | Hanya memuat `id`, `user_id`, `identifier`, `action`, `ip_address`, `created_at` tanpa password maupun token sesi. |
| `docs/testing/evidence/tc01-04-register-ratelimit.jpeg` | **Aman** *(Catatan kualitas)* | Tidak ada password atau token yang bocor. *(Catatan: baris output `Pesan User Tidak Ada :` dan `Pesan Password Salah :` tercetak kosong).* |
| `docs/testing/evidence/tc05-07-session-rbac.jpeg` | **Perlu Perbaikan Sensor** | Kotak sensor *"Rahasia"* hanya menutup bagian awal nilai cookie `brewspace_session`; **23 karakter hex terakhir (`...5bd24a74121a5507a953bd1`) masih terlihat**. Meskipun sesi di-logout pada TC-05, sensor wajib diperlebar hingga menutupi seluruh nilai token. |
| `docs/testing/evidence/tc08-18-22-admin-ratelimit.jpeg` | **Aman** | Tidak ada password, `DATABASE_URL`, atau token sesi yang terekspos. |
| `docs/testing/evidence/tc09-17-reviews-idor-xss-sqli.jpeg` | **Aman** | Tidak ada data sensitif yang terekspos. |
| `docs/testing/evidence/tc19-error-gitignore.jpeg` | **Aman** *(Catatan kualitas)* | Tidak ada rahasia `.env.local` yang tampil. *(Catatan: baris `Response :` tercetak kosong).* |
| `docs/evidence/crud-read-reviews-me-status.png` | **Catatan Minor** | Pada header request `Cookie: brewspace_session=a5ea...`, 4 karakter awal token masih terbaca sebelum area blur; disarankan disamarkan penuh pada presentasi. |
| `docs/evidence/crud-create-reviews-response.png`, `crud-create-reviews-status.png`, `crud-read-reviews-me-response.png`, `sonarqube-m3.png` | **Aman** | Tidak ada password, token sesi, maupun kredensial database yang terekspos. |
