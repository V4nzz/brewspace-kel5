# Approved Tools & Unsafe Function Analysis (Minggu 3)

Dokumen ini disusun untuk memenuhi artefak **Minggu 3 — Implementation II** berdasarkan format Tabel 20 dan Tabel 21 pada *Panduan Proyek Akhir Keamanan Perangkat Lunak*.

## 1. Tabel Approved Tools

| Lapisan | Alat dan Versi | Alasan Keamanan |
|---|---|---|
| Bahasa & Runtime | TypeScript `^5`, Node.js `>=18` | Pemeriksaan tipe statis mengurangi bug tipe/null; modul bawaan `node:crypto` menyediakan RNG kriptografis dan hashing SHA-256. |
| Framework | Next.js `16.4.6` (App Router), React `19.3.0` | Auto-escaping JSX mencegah XSS secara bawaan; pemisahan Server/Client dengan `server-only` menjaga kredensial/DB hanya di server. |
| Database Client | `pg` `^8.23.1` | Mendukung parameterized query (`$1, $2, ...`) untuk mencegah SQL Injection. |
| Hash Password | `bcrypt` `^6.0.0` | Algoritma hashing khusus password dengan salt otomatis dan work factor (cost 10). |
| Linter & Typecheck | ESLint `^9` (`eslint-config-next 16.4.6`), `tsc` | Mendeteksi variabel tak terpakai, directive usang, dan kesalahan tipe sebelum runtime. |
| SAST | SonarQube for IDE (VS Code Extension) | Mendeteksi pola kode berisiko (ReDoS, `TODO`, unused assignment, impor modul Node.js tanpa prefix `node:`). |
| SCA / Audit Dependensi | `npm audit` | Mendeteksi kerentanan yang diketahui (CVE) pada dependensi `package-lock.json`. |

## 2. Tabel Unsafe Function Analysis

Pemindaian dilakukan terhadap direktori `app/` dan `lib/` pada repositori proyek:

| Pola Berisiko | Cara Mencari | Jumlah | Tindak Lanjut |
|---|---|---|---|
| Output HTML tanpa escape (`dangerouslySetInnerHTML`, `innerHTML`) | `git grep -nE "dangerouslySetInnerHTML\|innerHTML" app/ lib/` | 0 | — (seluruh tampilan memakai auto-escaping JSX React) |
| Eksekusi kode dinamis (`eval`, `new Function`, `child_process`) | `git grep -nE "eval\(\|new Function\|child_process" app/ lib/` | 0 | — |
| Interpolasi string pada query SQL (`SELECT/INSERT/UPDATE/DELETE` dengan `${...}`) | `git grep -nE '\$\{.*\}.*(SELECT\|INSERT\|UPDATE\|DELETE)' app/ lib/` | 0 | — (seluruh nilai query memakai parameterized binding `$1, $2, ...`; `INTERVAL` pada `app/api/auth/login/route.ts` dan `lib/auth.ts` keduanya sudah menggunakan `make_interval(mins => $...)`; klausa filter dinamis di `app/api/cafes/route.ts` hanya menyusun fragmen kondisi statis dengan placeholder `$1, $2` tanpa interpolasi input user) |
| Pola Regex berpotensi ReDoS (`typescript:S8786`) | SonarQube for IDE (`docs/evidence/sonarqube-m3.txt`) | 1 | Diperbaiki pada `app/api/auth/register/route.ts` (`SAST-01` & `SAST-02`) serta disinkronkan ke `scripts/create-admin.ts` |
| Variabel tak terpakai & komentar `TODO` (`S1854`, `S1135`) | SonarQube for IDE & `npm run lint` | 2 | Komentar `TODO` dibersihkan dan event `LOGOUT` diintegrasikan ke `auth_app.audit_logs` pada `app/api/auth/logout/route.ts` (didukung `migrations/006_hardening_rls_audit_and_cafes.sql`) |

## 3. Catatan Penguatan Keamanan Tambahan (Hardening)

- **Database Isolation & RLS**: Tabel `auth_app.*` terisolasi dari schema `public`, dan tabel `public.cafes`, `public.reviews`, serta `auth_app.audit_logs` mengaktifkan Row Level Security (RLS) dengan pencabutan grant `anon`/`authenticated`/`PUBLIC` di `migrations/006_hardening_rls_audit_and_cafes.sql`.
- **Proteksi CSRF & Session Expiry**: `verifySameOrigin()` di `lib/auth.ts` menerapkan kebijakan *fail-closed* pada seluruh endpoint mutasi (`POST`, `PATCH`, `DELETE`), dan validasi kedaluwarsa sesi dievaluasi langsung oleh PostgreSQL (`s.expires_at <= NOW()`).
- **Validasi Path Gambar & Rate Limiting**: `parseCafeImage()` di `lib/validation.ts` menolak protocol-relative URL (`//...`), path traversal (`..`), dan skema non-HTTPS; `lib/rate-limit.ts` membatasi percobaan berulang pada endpoint login, register, dan pengiriman ulasan.
