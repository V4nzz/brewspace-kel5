# Skenario Demo & Ringkasan Fitur — BrewSpace (Minggu 4)

**Proyek:** BrewSpace: Portal Ulasan dan Diskusi Cafe Lokal  
**Repositori:** https://github.com/V4nzz/brewspace-kel5  
**Frontend Developer:** Fadzilah Saputri (123140149)  
**Lingkungan Demo:** Localhost Production Build (`npm run build && npm run start` — `http://localhost:3000`, mode debug nonaktif)

---

## 1. Ringkasan Fitur Berdasarkan Hak Akses (Role)

| Peran (Role) | Fitur & Akses yang Tersedia | Batasan Akses (Security Guardrails) |
| :--- | :--- | :--- |
| **Guest** *(Belum Login)* | • Menjelajahi beranda & katalog 12 kafe lokal Bandar Lampung.<br>• Mencari kafe (`?q=`) dan memfilter fasilitas (`?facility=`).<br>• Melihat detail kafe, rating agregasi, dan ulasan berstatus `published`.<br>• Mengakses halaman `/login` dan `/register`. | • Tidak dapat mengakses `/ulasan-saya`, `/kafe/[id]/ulas`, maupun `/admin` (diarahkan ke `/login` atau ditolak `401`).<br>• Tidak dapat melihat ulasan berstatus `pending` atau `rejected`. |
| **User** *(Pengguna Terdaftar)* | • Seluruh fitur Guest.<br>• Mengirim ulasan baru pada kafe (status awal `pending`, maksimal 1 ulasan per kafe).<br>• Melihat daftar & status ulasan pribadi di `/ulasan-saya` (`pending`, `published`, `rejected` beserta alasan penolakan).<br>• Mengedit atau menghapus ulasan milik sendiri sesuai aturan status. | • Tidak dapat mengakses `/admin` atau `/api/admin/*` (ditolak `403 Forbidden`).<br>• Tidak dapat mengubah/menghapus ulasan milik pengguna lain (*ownership check* / anti-IDOR).<br>• Ulasan yang sudah `published` dikunci tombol editnya di UI. |
| **Admin** *(`admin_brew`)* | • Mengakses panel moderasi `/admin` dan endpoint `/api/admin/*`.<br>• Meninjau antrean ulasan masuk dan melakukan keputusan moderasi (`published` atau `rejected` dengan alasan penolakan).<br>• Mengelola data katalog kafe (CRUD kafe) serta menghapus ulasan yang melanggar aturan. | • Seluruh aksi mutasi dilindungi pengecekan sesi `HttpOnly`, verifikasi `role === 'admin'` di server, proteksi CSRF (`verifySameOrigin`), dan tercatat di `auth_app.audit_logs`. |

---

## 2. Persiapan Sebelum Presentasi
1. Jalankan aplikasi dalam mode produksi lokal agar mode *debug* dan *stack trace* nonaktif:
   ```powershell
   npm run build
   npm run start
   ```

2. Siapkan 2 jendela browser (atau 1 browser normal + 1 jendela Incognito) agar perpindahan sesi antara Guest/User dan Admin berlangsung cepat tanpa perlu berulang kali login-logout.

3. Siapkan akun uji yang sudah terdaftar (qa_user_a untuk role user, dan admin_brew untuk role admin).

4. Pastikan tidak ada data sensitif (password, token, atau nilai cookie sesi mentah) yang terekspos saat membagikan layar.

## 3. Alur Demonstrasi Aplikasi Lengkap (Per Role)
### Tahap 1 — Perspektif Guest (Publik)
1. Buka `http://localhost:3000` untuk menampilkan katalog 12 kafe lokal dan pemeringkatan featured.

2. Uji kolom pencarian dan filter fasilitas untuk menunjukkan respons dinamis dari `GET /api/cafes`.

3. Buka salah satu halaman detail kafe `(/kafe/[id])` untuk menunjukkan informasi kafe serta ulasan yang hanya berstatus `published`.

4. Coba akses langsung `/admin` dan `/ulasan-saya` tanpa login untuk menunjukkan proteksi rute terproteksi.

### Tahap 2 — Perspektif User (Autentikasi & CRUD Ulasan)
1. Masuk melalui `/login` menggunakan akun `qa_user_a`.

2. Buka salah satu kafe yang belum pernah diulas, lalu kirim ulasan baru melalui `/kafe/[id]/ulas`.

3. Buka `/ulasan-saya` untuk menunjukkan bahwa ulasan baru berstatus `Menunggu Moderasi (pending)` dan belum muncul di halaman publik kafe tersebut.

4. Uji coba pengiriman ulasan kedua di kafe yang sama untuk menunjukkan proteksi maksimal 1 ulasan per user per kafe (HTTP 409).

### Tahap 3 — Perspektif Admin (Moderasi Konten)
1. Masuk menggunakan akun `admin_brew` di jendela browser terpisah, lalu buka `/admin`.

2. Tunjukkan antrean ulasan `pending` yang baru saja dikirim oleh `qa_user_a`.

3. Lakukan aksi Approve (`published`) pada satu ulasan (atau Reject beserta alasan penolakan pada ulasan uji lain).

4. Kembali ke halaman detail kafe pada sesi Guest/User, refresh halaman, dan tunjukkan bahwa ulasan yang disetujui kini tampil ke publik dan memperbarui rating kafe.

5. Lakukan Logout untuk memastikan sesi di database dan cookie `brewspace_session` langsung diinvalidasi.

