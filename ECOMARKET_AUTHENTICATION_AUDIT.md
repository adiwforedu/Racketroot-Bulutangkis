# Audit Sistem Autentikasi & Otorisasi – RACKETROOT & Rencana EcoMarket

Dokumen ini merupakan hasil audit menyeluruh terhadap mekanisme autentikasi, otorisasi, manajemen sesi, dan hak akses pada aplikasi **RACKETROOT** sebelum integrasi modul **EcoMarket**.

---

## 1. Ringkasan Pola Autentikasi Existing

Aplikasi RACKETROOT menggunakan **3 pola akses yang berbeda** sesuai konteks halaman dan tingkat sensitivitas operasi:

1. **Akses Publik Tanpa Autentikasi (Read-Only)**:
   - Digunakan pada `index.html` untuk membaca data berstatus `Published` (Ensiklopedia, Panduan Budidaya, Multimedia, Jurnal Pertumbuhan, Jadwal Piket, Artikel, Pengaturan publik).
   - Backend (`backend/Code.gs` -> `doGet`) hanya mengembalikan entitas dalam `PUBLIC_READABLE_ENTITIES` dengan filter status `Published`.
2. **Akses Kode Editor Publik (`editor_access_code`)**:
   - Digunakan di `index.html` untuk operasi **Tambah & Edit** pada `Plant_Journals` dan `Plant_Schedules` tanpa login username/password.
   - Kode default: `RACKETROOT2026` (dapat diubah admin di sheet `Settings` key `editor_access_code`, fallback di `PropertiesService` key `RACKETROOT_EDITOR_ACCESS_CODE`).
   - Validasi dilakukan di backend (`handleVerifyAccessCode`) yang menerbitkan **HMAC-SHA256 token** ber-scope `public_editor` (TTL 6 jam), disimpan di `sessionStorage` (`racketroot_editor_token`).
   - **Batasan**: Token `public_editor` **ditolak** untuk operasi `delete` dan ditolak untuk entitas selain `Plant_Journals` dan `Plant_Schedules` (dicek di `requireAuthOrEditor`).
3. **Akses Login Username & Password + RBAC (`Admin_Users`)**:
   - Digunakan pada `admin.html` dan persetujuan hapus di `index.html` (`openSuperadminDeleteModal`).
   - Password di-hash menggunakan **SHA-256 + salt** (`password_salt` + `password_hash`) di `Admin_Users`.
   - Login (`handleLogin`) menerbitkan **HMAC-SHA256 token** (disimpan di `sessionStorage` `racketroot_admin_token` & `racketroot_admin_user`).
   - **Role Existing**:
     - `superadmin`: Akses penuh ke seluruh 14 entitas, `Admin_Users`, `Settings`, `backupDatabase`, dan persetujuan hapus.
     - `editor`: CRUD pada entitas konten/jurnal/jadwal, **dilarang** mengakses `Admin_Users` dan `Settings`.
     - `observer`: Hanya dapat `create`/`update` pada `Plant_Journals`, **dilarang** menghapus (`delete`) dan mengelola entitas lain.

---

## 2. Pemetaan Autentikasi Halaman & Fitur Existing

| Halaman / Fitur | Metode Autentikasi | Role / Scope Diizinkan | Batasan Akses |
| :--- | :--- | :--- | :--- |
| `index.html` (Beranda, Ensiklopedia, Budidaya, Multimedia, Artikel, Tentang) | Publik (Tanpa Login) | Semua pengunjung | Read-only data `Published`. |
| `index.html` (`#jurnal` & `#jadwal` – Lihat/Filter/Export) | Publik (Tanpa Login) | Semua pengunjung | Read-only. |
| `index.html` (`#jurnal` & `#jadwal` – Tambah/Edit) | Kode Akses Editor (`verifyAccessCode`) atau Login Admin | `public_editor`, `observer` (hanya Jurnal), `editor`, `superadmin` | `public_editor` tidak bisa hapus atau akses entitas lain. |
| `index.html` (`#jurnal` & `#jadwal` – Hapus) | Persetujuan Kredensial Superadmin | `superadmin` | Wajib verifikasi username & password `superadmin`. |
| `admin.html` (Login & Dashboard Admin) | Username + Password (`login`) | `superadmin`, `editor`, `observer` | Disesuaikan dengan `enforceWritePermission`. |
| `admin.html` (`Admin_Users`, `Settings`, `backupDatabase`) | Username + Password (`login`) | `superadmin` | `editor` & `observer` ditolak di backend. |

---

## 3. Rencana Pemetaan Autentikasi Modul EcoMarket

Sesuai aturan wajib, **EcoMarket tidak mengubah atau menyeragamkan mekanisme autentikasi existing**:

| Fitur / Halaman EcoMarket | Metode Autentikasi | Role / Scope | Aturan Keamanan Backend |
| :--- | :--- | :--- | :--- |
| Katalog Produk & Detail Produk | Publik (Tanpa Login) | Semua pengunjung | Hanya tampilkan produk `Active` / `Published`. |
| Keranjang Belanja & Checkout Online | Publik (Tanpa Login) | Pembeli / Pengunjung | Harga & stok **wajib dihitung ulang di backend** (`EM_Products`). |
| Riwayat Pesanan Publik (berdasarkan OrderID / Kode) | Publik (Tanpa Login) | Pembeli terkait | Hanya mengembalikan ringkasan pesanan spesifik, bukan daftar semua pelanggan. |
| Pencatatan Produksi Murid (`EM_Production`) | Kode Akses Editor (`public_editor`) atau Login Admin | `public_editor`, `observer`, `editor`, `superadmin` | Tidak otomatis menambah stok sebelum validasi/persetujuan pengelola. |
| Kasir / POS (`WALK_IN`), Manajemen Pesanan, Verifikasi Pembayaran, Manajemen Produk, Stok, Laporan | Login Username & Password (`admin.html`) | `superadmin`, `editor` | Validasi token & role di backend (`requireAuth`). |
| Pengaturan EcoMarket (`EM_Settings`, Payment Gateway, Hapus Permanen) | Login Username & Password (`admin.html`) | `superadmin` | Hanya `superadmin` yang dapat mengubah konfigurasi sensitif. |

---

## 4. Kesimpulan Keamanan
- Seluruh validasi hak akses EcoMarket akan ditempatkan di backend (`backend/Code.gs`) menggunakan `requireAuth` dan `requireAuthOrEditor` yang sudah ada.
- Tidak ada kredensial, API key payment gateway, atau password yang disimpan di frontend.
