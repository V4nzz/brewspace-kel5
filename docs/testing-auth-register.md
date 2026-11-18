# Laporan Pengujian API Autentikasi (Testing & Verification)
**Proyek**: BrewSpace - Portal Ulasan Cafe Lokal  
**Mata Kuliah**: Tugas Besar Konstruksi Perangkat Lunak (KPL)  
**Kelompok**: 5  
**Tanggal Pengujian**: 18 November 2026  
**Penguji / Lead Dev**: Ivan Nandira Mangunang  

---

## 1. Lingkup Pengujian
Pengujian modul backend untuk endpoint registrasi pengguna:
- **Endpoint**: `POST /api/auth/register`
- **Tabel Target**: `auth_app.users` (PostgreSQL via Supabase)
- **Mekanisme Keamanan**: Hashing password dengan `bcrypt` (10 rounds), validasi server-side, pengecekan constraint unik (username & email).

---

## 2. Tabel Hasil Pengujian (Test Cases)

| ID Uji | Skenario Pengujian | Input Request (JSON) | Ekspektasi Respon | Status HTTP | Hasil Aktual | Kesimpulan |
| :--- | :--- | :--- | :--- | :---: | :--- | :---: |
| **TC-REG-01** | **Registrasi Berhasil (Happy Path)** | `username`: `"fadzilah"`<br>`name`: `"Fadzilah"`<br>`email`: `"fadzilah@itera.ac.id"`<br>`password`: `"password123"` | Akun baru tersimpan di database. Respon mengembalikan data user (id, username, email, role, created_at) **tanpa password/hash**. | `201 Created` | Data user berhasil dibuat dengan role `user` dan password ter-hash aman di database. | **PASS** ✅ |
| **TC-REG-02** | **Validasi Password Lemah (< 8 Karakter)** | `username`: `"ivan"`<br>`name`: `"Ivan"`<br>`email`: `"ivan@itera.ac.id"`<br>`password`: `"123"` | Ditolak oleh server. Respon mengembalikan pesan validasi error. | `422 Unprocessable Entity` | Respon: `{"error":{"code":"VALIDATION_ERROR","message":"Password is required and must be at least 8 characters long"}}` | **PASS** ✅ |
| **TC-REG-03** | **Duplikasi Username (Unique Constraint)** | `username`: `"fadzilah"` *(sudah terdaftar)*<br>`name`: `"Fadzilah Baru"`<br>`email`: `"fadzilah.baru@itera.ac.id"`<br>`password`: `"password123"` | Ditolak oleh server karena pelanggaran constraint unik username. | `409 Conflict` | Respon: `{"error":{"code":"USERNAME_ALREADY_EXISTS","message":"Username is already registered. Please choose another username."}}` | **PASS** ✅ |
| **TC-REG-04** | **Duplikasi Email (Unique Constraint)** | `username`: `"user_unik"`<br>`name`: `"User Unik"`<br>`email`: `"fadzilah@itera.ac.id"` *(sudah terdaftar)*<br>`password`: `"password123"` | Ditolak oleh server karena pelanggaran constraint unik email. | `409 Conflict` | Respon: `{"error":{"code":"EMAIL_ALREADY_EXISTS","message":"Email is already registered. Please use another email address."}}` | **PASS** ✅ |

---

## 3. Catatan Keamanan & Implementasi
1. **Password Hashing**: Menggunakan `bcrypt` sebelum disimpan ke database, mencegah penyimpanan plain-text password.
2. **Data Minimization**: Field sensitif seperti `password_hash` tidak pernah disertakan dalam payload respon JSON ke client.
3. **Role Enforcing**: Nilai `role` di-set secara kaku (`'user'`) pada tingkat query server untuk mencegah eskalasi privilege (misal upaya injeksi role `admin`).
4. **Isolated Schema**: Tabel pengguna diletakkan pada schema `auth_app`, terlindung dari akses publik otomatis Supabase PostgREST Data API.

