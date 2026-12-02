# Laporan Verifikasi Manual DAST, Analisis Fuzzing, & Evaluasi Keamanan — BrewSpace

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

Verifikasi manual dilakukan terhadap hasil pemindaian **OWASP ZAP 2.17.1 (Automation Framework — Baseline Scan)** yang dikonfigurasi melalui `zap.yaml` (`spider` `maxDuration: 1` menit, `passiveScan-config` `maxAlertsPerRule: 10`, `passiveScan-wait`) pada target `http://host.docker.internal:3000` (dieksekusi pada **Rabu, 2 Desember 2026 pukul 09:07:26 UTC**).

- **Ringkasan Hasil & Insights ZAP (`zap-baseline-report.html` / `.json` / `.md`):**
  - **Total Alert:** **0 High, 2 Medium, 6 Low, 3 Informational** (total 11 jenis alert unik, 0 *false positive* bawaan ZAP).
  - **Cakupan Endpoint Spider:** **26 total endpoint** (`100%` metode `GET`), terdiri dari `86%` respons `2xx` dan `13%` respons `4xx` (distribusi tipe konten: `34%` `application/javascript`, `30%` `text/html`, `15%` `text/css`, `11%` `font/woff2`, `3%` `image/png`, `3%` `image/x-icon`).
- **Artefak Pembanding:** Bukti header produksi lokal `docs/testing/evidence/headers-production.jpg` (`curl.exe -I http://localhost:3000`, diambil pada `Wed, 02 Dec 2026 08:50:47 GMT`) serta inspeksi langsung kode sumber (`next.config.ts`, `app/api/**`, `lib/**`).

### 2.1 Verifikasi Seluruh Alert OWASP ZAP Baseline (`zap-baseline-report.*`)

| Alert OWASP ZAP (Plugin ID / CWE / WASC) | Risk Level & Confidence ZAP | Jumlah Instance | Klasifikasi Manual | Analisis Teknis & Bukti |
| :--- | :--- | :--- | :--- | :--- |
| **Content Security Policy (CSP) Header Not Set** (`10038` / CWE-693 / WASC-15) | Medium *(High)* | Systemic *(5 tercatat: `/`, `/robots.txt`, `/sitemap.xml`, `/%2Flogobs.png&w=96&q=75`)* | **True Positive** *(Open)* | Header `Content-Security-Policy` tidak ditemukan pada `headers-production.jpg` karena `next.config.ts` belum mengonfigurasi fungsi `headers()`. |
| **Missing Anti-clickjacking Header** (`10020` / CWE-1021 / WASC-15) | Medium *(Medium)* | 5 *(`/`, `/login`, `/login?next=...`, `/register`)* | **True Positive** *(Open)* | Header `X-Frame-Options` maupun direktif `CSP frame-ancestors` tidak dikirim pada respons HTML, sehingga halaman autentikasi & publik rentan disematkan dalam `<iframe>`. |
| **Cross-Origin-Opener-Policy Header Missing or Invalid** (`90004-3` / CWE-693 / WASC-14) | Low *(Medium)* | 2 *(`http://host.docker.internal:3000` & `/`)* | **True Positive** *(Open — Hardening)* | Header `Cross-Origin-Opener-Policy` belum disetel pada dokumen utama; direkomendasikan `same-origin` di `next.config.ts`. |
| **Cross-Origin-Resource-Policy Header Missing or Invalid** (`90004-1` / CWE-693 / WASC-14) | Low *(Medium)* | Systemic *(5 tercatat pada aset `/_next/static/chunks/*.js`, `*.css`, dan `/_next/static/media/*.woff2`)* | **True Positive** *(Open — Hardening)* | Header `Cross-Origin-Resource-Policy` belum disetel pada aset statis Next.js; dapat dikonfigurasi di `next.config.ts` (`same-origin` / `same-site`). |
| **Cross-Origin-Embedder-Policy Header Missing or Invalid** (`90004-2` / CWE-693 / WASC-14) | Low *(Medium)* | 2 *(`http://host.docker.internal:3000` & `/`)* | **True Positive** *(Accepted Risk / Opsional)* | Mengaktifkan `COEP: require-corp` berisiko memblokir pemuatan gambar eksternal kafe (`lh3.googleusercontent.com`) apabila server eksternal tidak mengirimkan header CORP/CORS eksplisit. |
| **Permissions Policy Header Not Set** (`10063` / CWE-693 / WASC-15) | Low *(Medium)* | Systemic *(5 tercatat: `/`, aset JS chunks, `/sitemap.xml`)* | **True Positive** *(Open)* | Header `Permissions-Policy` belum disetel untuk membatasi akses fitur browser (kamera, mikrofon, geolokasi). |
| **Server Leaks Information via "X-Powered-By" HTTP Response Header Field(s)** (`10037` / CWE-497 / WASC-13) | Low *(Medium)* | Systemic *(5 tercatat: `/`, `/robots.txt`, `/sitemap.xml`, `/%2Flogobs.png&w=96&q=75`)* | **True Positive** *(Open)* | Bukti eksplisit `X-Powered-By: Next.js` terkonfirmasi baik di output ZAP maupun pada `headers-production.jpg` (baris 8); `poweredByHeader: false` belum disetel di `next.config.ts`. |
| **X-Content-Type-Options Header Missing** (`10021` / CWE-693 / WASC-15) | Low *(Medium)* | Systemic *(4 tercatat pada aset `/_next/static/chunks/*.css` & `/_next/static/media/*.woff2`)* | **True Positive** *(Open)* | Header `X-Content-Type-Options: nosniff` belum disetel di `next.config.ts` untuk mencegah *MIME-sniffing*. |
| **Modern Web Application** (`10109`) | Informational *(Medium)* | Systemic *(5 tercatat)* | **False Positive** *(Info Only)* | Penanda otomatis ZAP bahwa aplikasi menggunakan bundel skrip modern (`/_next/static/chunks/*.js`), bukan kerentanan keamanan. |
| **Storable and Cacheable Content** (`10049-3` / CWE-524 / WASC-13) | Informational *(Medium)* | Systemic *(5 tercatat pada aset statis `/_next/static/*` dengan `max-age=31536000`)* | **False Positive** *(Public Static Assets)* | Pada laporan ZAP (`max-age=31536000`) maupun `headers-production.jpg` (`Cache-Control: s-maxage=31536000`, `x-nextjs-cache: HIT`, `x-nextjs-stale-time: 300`), caching berlaku pada aset statis ber-hash dan halaman publik non-sensitif. Endpoint API privat dilindungi sesi `HttpOnly` *(opsional menambahkan `Cache-Control: no-store, private` pada route API privat)*. |
| **Storable but Non-Cacheable Content** (`10049-2` / CWE-524 / WASC-13) | Informational *(Medium)* | 1 *(`/favicon.ico?favicon.117ezoe8m31dk.ico`, `max-age=0`)* | **False Positive** *(Info Only)* | Respons aset ikon memiliki `max-age=0` sehingga wajib divalidasi ulang ke server asal sebelum disajikan dari cache. |

### 2.2 Verifikasi Manual Tambahan (Kode, Dependensi, & Probe Endpoint)

| ID Temuan | Sumber / Target Probe | Deskripsi Temuan | Klasifikasi | Analisis Teknis |
| :--- | :--- | :--- | :--- | :--- |
| **DAST-02** | Dynamic & Code Verification (`POST /api/reviews`) | Ambang *rate limiter* ulasan disetel `maxAttempts: 10` per menit (`app/api/reviews/route.ts` baris 16–19), melebihi batas proposal `3` request/menit (`SR-INP-07`). | **True Positive** *(Open — Sedang)* | Menyebabkan `TC-18` berstatus **Failed** karena request ke-4 s.d. ke-10 tetap lolos `201 Created`. |
| **DAST-03** | Dependency Audit (`npm audit --audit-level=high`) | Kerentanan *Command Injection* pada `cross-spawn` (`GHSA-ghv9-86vm-4v8m`, Critical) pada audit awal Minggu 4. | **True Positive** *(Closed & Retested)* | Verifikasi ulang `npm audit --audit-level=high` mengembalikan `found 0 vulnerabilities`. |
| **DAST-04** | Build Environment Verification (`npm run build` / `app/layout.tsx`) | `app/layout.tsx` mengimpor font dari `next/font/google`, sehingga `npm run build` gagal bila dijalankan tanpa akses ke `fonts.googleapis.com`. | **True Positive** *(Open / Operational — Rendah)* | Terverifikasi: build gagal di lingkungan offline, berhasil (`exit code 0`) saat jaringan aktif. |
| **DAST-05** | Cookie Attribute Inspection (`POST /api/auth/login`) | Flag `Secure` pada cookie `brewspace_session` tidak aktif ketika diuji pada `http://localhost` non-HTTPS. | **False Positive** *(Expected in Local HTTP)* | Pada `app/api/auth/login/route.ts`, atribut `secure: process.env.NODE_ENV === "production"` sudah diterapkan secara dinamis untuk HTTPS produksi. |
| **DAST-06** | Error Handling & Access Control Probe (`POST /api/auth/login`, `POST /api/reviews`, `/api/admin*`) | Probe mengembalikan `422 INVALID_JSON`, `403 CSRF_FORBIDDEN`, `401 UNAUTHORIZED`, dan `404` pada `/.env.local` serta `/.git/config`. | **False Positive** *(Control Verified)* | Seluruh respons memakai pesan generik standar tanpa membocorkan *stack trace*, struktur tabel DB, maupun kredensial. |

---

## 3. Analisis Hasil Fuzzing & Test Case yang Failed

### 3.1 Analisis Hasil Fuzzing (`docs/testing/fuzz-inputs.mjs` & `fuzzing-results.png`)

Pengujian *fuzzing* dijalankan melalui `node docs/testing/fuzz-inputs.mjs` terhadap server produksi lokal (`http://localhost:3000`) pada **2 target endpoint utama (total 15 kasus uji: 6 kasus pada tahap `[1/2]` dan 9 kasus pada tahap `[2/2]`)**, disertai probe verifikasi tambahan:

| Target Endpoint | Kasus Uji / Payload (`fuzz-inputs.mjs`) | HTTP Status (`fuzzing-results.png`) | Analisis Keamanan |
| :--- | :--- | :--- | :--- |
| **`[1/2] GET /api/cafes?q=`** *(5 kasus aman)* | 1. `SQLi klasik` (`' OR 1=1 --`)<br>2. `XSS script tag` (`<script>alert(1)</script>`)<br>3. `Karakter khusus` (`!@#$%^&*()_+-=[]{}|;:',.<>?/`~`)<br>4. `String sangat panjang (5000 char)`<br>5. `Unicode / Emoji` (`☕🔥🚀 café`) | `200 OK` | **Aman.** `app/api/cafes/route.ts` memotong panjang `q` (`slice(0, 100)`) dan memakai parameterized query (`$1`), sehingga tidak terjadi error sintaks SQL maupun kebocoran data. |
| **`[1/2] GET /api/cafes?q=`** *(1 temuan crash 5xx)* | 6. `Null byte & newline` (`kopi\0\r\n--`) | **`500 Internal Server Error`** | **Temuan Fuzzing (`FUZZ-01` — Rendah/Sedang).** Tidak ada *stack trace* yang bocor ke client (body generik `INTERNAL_SERVER_ERROR`), namun byte `\x00` lolos ke query PostgreSQL `ILIKE` dan memicu error `invalid byte sequence for encoding "UTF8": 0x00`. |
| **`[2/2] POST /api/reviews`** *(8 kasus input anomali, terautentikasi)* | 1. `Rating negatif (-1)`<br>2. `Rating di luar batas (999)`<br>3. `Rating tipe string ("lima")`<br>4. `Teks terlalu pendek (< 20 char)`<br>5. `Teks sangat panjang (3000 char)`<br>6. `Path traversal pada cafeId (../admin)`<br>7. `Tipe facilities bukan array`<br>8. `Malformed JSON` | `400 Bad Request` | **Aman.** Seluruh payload tidak valid langsung ditolak oleh validasi `cafeId` (`/^[a-z0-9-]+$/`), pengecekan tipe JSON, dan `validateReviewInput()` di `lib/validation.ts` sebelum menyentuh database. |
| **`[2/2] POST /api/reviews`** *(1 kasus XSS valid length)* | 9. `XSS payload dalam teks ulasan (valid length)` menggunakan `cafeId: 'kedai-sela'` | `404 Not Found` | **Aman (Catatan Data Uji).** Status `404` muncul karena slug `'kedai-sela'` sudah diganti oleh `migrations/008_seed_real_bandar_lampung_cafes.sql` dengan 12 kafe nyata Bandar Lampung. Pada `TC-16` sebelumnya, tag `<script>` tetap diserialisasi sebagai teks biasa dan di-escape otomatis oleh React/JSX. |
| **Probe Tambahan (`GET /api/cafes/[id]` & `POST /api/auth/login`)** | Path traversal `..%2f..%2fetc%2fpasswd`, JSON array `[]`, password objek `{"$ne":""}`, serta CSRF tanpa/lintas `Origin`. | `400 INVALID_ID`, `422 INVALID_JSON`, `401`, `403 CSRF_FORBIDDEN` | **Aman.** Validasi parameter, *fail-closed* `verifySameOrigin`, dan pesan galat generik berfungsi tanpa kebocoran *stack trace*. |

*(Catatan artefak: sesuai output konsol pada `fuzzing-results.png`, skrip `fuzz-inputs.mjs` menghasilkan laporan lokal `docs/testing/evidence/fuzz-results.json` dan `docs/testing/evidence/fuzz-results.md`; berkas yang di-commit ke repositori adalah `docs/testing/fuzz-inputs.mjs` dan `docs/testing/evidence/fuzzing-results.png`).*

### 3.2 Analisis Test Case yang Failed (`TC-18` — `SR-INP-07`)

- **Gejala:** Pada `docs/testing/test-cases-and-log.md`, pengiriman 11 request `POST /api/reviews` berturut-turut dalam 1 menit meloloskan request ke-1 s.d. ke-10 (`201 Created`) dan baru memblokir request ke-11 (`429 Too Many Requests`).
- **Akar Masalah:** Pada `app/api/reviews/route.ts` baris 16–19, `checkRateLimit` dikonfigurasi `maxAttempts: 10` (padahal spesifikasi `SR-INP-07` pada proposal menetapkan batas maksimal **3 request/menit**). Selain itu, `lib/rate-limit.ts` menyimpan state pada `Map` in-memory per instance server.
- **Dampak:** Pengguna terautentikasi masih dapat mengirim hingga 10 ulasan dalam 1 menit pada kafe berbeda sebelum diblokir.

---

## 4. Evaluasi Keamanan & Rencana Tindak Lanjut (SLA Bug Bar)

| ID | Temuan | Keparahan | Batas SLA Proposal | Status Saat Ini | Tindak Lanjut & Penanggung Jawab |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DAST-03** | Kerentanan dependensi `cross-spawn` (`GHSA-ghv9-86vm-4v8m`) pada audit awal. | **Kritis / Tinggi** | Maks. 24–72 jam | **Closed (Verified)** | `npm audit --audit-level=high` sudah `0 vulnerabilities`. Lengkapi unggahan bukti `tc21-npm-audit-retest.jpeg` oleh QA/Tester (Raisya). |
| **ZAP-10038 / 10020** | Missing `Content-Security-Policy` (5 instance sistemik) & Anti-Clickjacking `X-Frame-Options` / `frame-ancestors` (5 instance). | **Sedang** | Maks. 7 hari kalender | **Open** | Backend Lead (Ivan) menambahkan konfigurasi `headers()` pada `next.config.ts`. |
| **DAST-02 / TC-18** | Ambang *rate limit* `POST /api/reviews` masih `10x/menit` (kontrak `SR-INP-07`: `3x/menit`). | **Sedang** | Maks. 7 hari kalender | **Open** | Backend Lead (Ivan) mengubah `maxAttempts: 10` menjadi `maxAttempts: 3` pada `app/api/reviews/route.ts`, dilanjutkan *retest* oleh QA (Raisya). |
| **ZAP-10021 / 10063 / 10037 / 90004** | Missing `X-Content-Type-Options`, `Permissions-Policy`, `COOP`/`CORP`, dan eksposur `X-Powered-By: Next.js`. | **Rendah** | Maks. 30 hari | **Open** | Backend Lead (Ivan) menambahkan `poweredByHeader: false` dan header hardening di `next.config.ts` (`COEP` bersifat opsional / *Accepted Risk* agar gambar eksternal Google Maps tidak terblokir). |
| **FUZZ-01** | Input *null byte* (`\x00`) pada `GET /api/cafes?q=` memicu HTTP `500` dari PostgreSQL (`0x00`). | **Rendah / Sedang** | Maks. 7–30 hari | **Open** | Backend Lead (Ivan) menyaring/menghapus karakter kontrol `\x00` (atau menolak dengan `400`) sebelum menjalankan query `ILIKE` di `app/api/cafes/route.ts`. |
| **DAST-04** | `next/font/google` pada `app/layout.tsx` gagal saat build tanpa internet. | **Rendah** | Maks. 30 hari | **Open (Accepted for Dev)** | Frontend (Fadzilah) / DevOps (Arkan) mempertimbangkan `next/font/local` bila diperlukan build offline penuh. |

---

## 5. Audit Ulang Penyamaran Data Sensitif di Kode & Semua Bukti

Pemeriksaan ulang dilakukan terhadap implementasi logging/session di kode sumber dan seluruh berkas bukti pada `docs/` (termasuk bukti baru dari commit `928f2e8`):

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
| `docs/testing/evidence/fuzzing-results.png` & `docs/testing/fuzz-inputs.mjs` | **Aman** | Menggunakan akun uji sementara (`=== Menyiapkan akun uji fuzzing ===`) yang langsung di-logout; tidak ada password, token sesi, maupun `DATABASE_URL` pada bukti screenshot maupun laporan `.json`/`.md`. |
| `docs/testing/evidence/headers-production.jpg`, `zap.yaml`, & `zap-baseline-report.*` | **Aman** | Hanya memuat HTTP response headers publik (`localhost:3000`, `Wed, 02 Dec 2026 08:50:47 GMT`), konfigurasi Automation Framework ZAP, dan laporan pemindaian pasif tanpa data kredensial. |
| `docs/evidence/crud-read-reviews-me-status.png` | **Catatan Minor** | Pada header request `Cookie: brewspace_session=a5ea...`, 4 karakter awal token masih terbaca sebelum area blur; disarankan disamarkan penuh pada presentasi. |
| `docs/evidence/crud-create-reviews-response.png`, `crud-create-reviews-status.png`, `crud-read-reviews-me-response.png`, `sonarqube-m3.png` | **Aman** | Tidak ada password, token sesi, maupun kredensial database yang terekspos. |
```[cite: 1, 2, 3, 4, 5, 6, 7]

### Ringkasan Penyesuaian Utama yang Diterapkan
- **Detail Konfigurasi & Eksekusi OWASP ZAP (`zap.yaml` & `zap-baseline-report.html`/`.json`):** Menambahkan versi ZAP (`2.17.1`), metode pemindaian (Automation Framework: `spider` `maxDuration: 1` menit & `passiveScan-config` `maxAlertsPerRule: 10`), stempel waktu laporan (`Wed, 2 Dec 2026 09:07:26 UTC`), serta statistik *insights* (`26` total endpoint, `100%` GET, `86%` 2xx, `13%` 4xx)[cite: 2, 3, 4].
- **Metrik Teknis Per Alert ZAP:** Melengkapi setiap alert pada tabel Bagian 2.1 dengan **Plugin ID** (termasuk sub-ref `90004-1`, `90004-2`, `90004-3` dan `10049-2`, `10049-3`), **CWE ID**, **WASC ID**, tingkat *Confidence* ZAP, serta daftar URL *instance* yang terdampak (seperti `/login`, `/register`, `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, dan aset `/_next/static/*`)[cite: 3, 4, 5].
- **Sinkronisasi Bukti Header & Fuzzing (`headers-production.jpg` & `fuzzing-results.png`):** Menyelaraskan stempel waktu pengambilan header (`Wed, 02 Dec 2026 08:50:47 GMT`), atribut cache aktual (`x-nextjs-cache: HIT`, `x-nextjs-stale-time: 300`, `Cache-Control: s-maxage=31536000`), serta struktur output tahapan `[1/2]` dan `[2/2]` dari `fuzzing-results.png`[cite: 6, 7].