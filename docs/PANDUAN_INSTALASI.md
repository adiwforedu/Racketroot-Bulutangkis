# Panduan Instalasi, Deployment, & Penggunaan GREENPEDIA

Dokumen ini menjelaskan langkah demi langkah menghubungkan **Google Sheets + Google Apps Script** sebagai backend, meng-host frontend di **GitHub Pages**, mengonfigurasi URL API, serta menggunakan **Dashboard Admin & Jurnal Pertumbuhan Tanaman**.

---

## 1. Deployment Backend (Google Sheets & Google Apps Script)

1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru bernama **`GREENPEDIA_Database`**.
2. Pada menu atas Google Sheets, klik **Extensions (Ekstensi) → Apps Script**.
3. Hapus kode bawaan di `Code.gs`, lalu salin seluruh isi file [`backend/Code.gs`](../backend/Code.gs) ke editor Apps Script tersebut dan simpan (**Ctrl+S**).
4. **Jalankan Setup Database Otomatis (Sekali Saja):**
   - Pada toolbar editor Apps Script, pilih fungsi **`setupGreenpediaDatabase`** lalu klik **Run**.
   - Berikan izin (*Review Permissions → Allow*) agar script dapat membuat 12 sheet, folder Google Drive (`GREENPEDIA_Media` & `GREENPEDIA_Backups`), serta mengisi data awal tanaman **Stroberi** dan akun admin default.
   - Buka **Execution Log** di bagian bawah editor untuk melihat informasi:
     - Username awal: `admin`
     - Password sementara: `Greenpedia@2026!` *(wajib segera diganti setelah login pertama!)*.
5. **Deploy sebagai Web App:**
   - Klik **Deploy → New deployment**.
   - Pilih tipe **Web app**.
   - **Execute as:** `Me` (akun Google Anda).
   - **Who has access:** `Anyone` (wajib agar frontend di GitHub Pages dapat memanggil endpoint publik & login; keamanan tetap dikontrol oleh token HMAC-SHA256 di dalam `Code.gs`).
   - Klik **Deploy**, lalu salin **Web App URL** yang berakhiran `/exec`.

---

## 2. Hosting Frontend di GitHub Pages

1. Buat repository baru di GitHub (misalnya `greenpedia`).
2. Unggah seluruh isi folder `greenpedia/` (pastikan `index.html` dan `admin.html` berada di root folder yang dipublikasikan oleh GitHub Pages).
3. Buka **Settings → Pages** pada repository GitHub Anda.
4. Pada **Source**, pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
5. Tunggu 1–2 menit hingga situs aktif di `https://<username>.github.io/greenpedia/`.

> **Keamanan Repository Publik:** Jangan pernah menuliskan password admin, token, atau secret key ke dalam `config.js` atau file lain di GitHub.

---

## 3. Konfigurasi URL API

Ada dua cara menghubungkan frontend ke Google Apps Script Web App:

1. **Melalui Browser (Paling Mudah):**
   - Buka halaman `admin.html`.
   - Tempelkan URL Web App (`/exec`) pada kolom **URL Web App Google Apps Script**, lalu login. URL akan tersimpan di `localStorage` browser.
2. **Melalui Kode (`assets/js/config.js`):**
   - Jika ingin semua pengunjung publik otomatis terhubung ke Google Sheets Anda, isi nilai `API_URL` di `assets/js/config.js`:
     ```javascript
     API_URL: localStorage.getItem('greenpedia_api_url') || 'https://script.google.com/macros/s/ID_ANDA/exec',
     ```
   - URL `/exec` ini aman ditaruh di `config.js` karena hanya berupa alamat endpoint publik, bukan kredensial.

---

## 4. Panduan Penggunaan Dashboard Admin

1. **Login & Ganti Password:**
   - Masuk ke `admin.html` menggunakan username `admin` dan password sementara `Greenpedia@2026!`.
   - Pada menu **Ringkasan**, klik **Ubah Password Saya** untuk mengganti password default.
2. **Peran Pengguna (RBAC):**
   - `superadmin`: Akses penuh ke seluruh 12 sheet, manajemen `Admin_Users`, `Settings`, dan tombol **Backup Sheets** ke Google Drive.
   - `editor`: Dapat menambah, mengubah, dan menghapus konten tanaman, panduan, artikel, multimedia, referensi, serta jurnal.
   - `observer`: Khusus pengamat/peserta didik yang hanya dapat menambah dan memperbarui **Jurnal Pertumbuhan Tanaman**.
3. **Menambahkan Tanaman Baru Secara Dinamis:**
   - Buka menu **Data Tanaman → + Tambah Data Tanaman**.
   - Isi nama lokal, nama ilmiah, morfologi, varietas, syarat tumbuh, manfaat, dan fakta unik.
   - Upload foto langsung ke Google Drive melalui tombol **Upload ke Drive** (maks. 3 MB) atau masukkan URL gambar.
   - Pilih status **`Published`** agar langsung tampil di halaman publik, atau **`Draft`** untuk menyimpannya sementara.
   - Tambahkan taksonominya di menu **Klasifikasi Biologi** dan langkah budidayanya di **Panduan Budidaya**.
4. **Menggunakan Jurnal Pertumbuhan Tanaman:**
   - Buka menu **Jurnal Pertumbuhan → + Catat Jurnal Baru**.
   - Isi tanggal pengamatan, tanggal tanam (umur tanaman dihitung otomatis oleh sistem), tinggi (cm), jumlah daun, kondisi, perawatan, hama/kendala, serta foto dokumentasi.
   - Gunakan tab **Grafik Pertumbuhan** untuk melihat grafik aktual (hanya dari data yang tersimpan), **Timeline Perkembangan**, **Galeri Foto**, serta tombol **Ekspor CSV** dan **Cetak / PDF**.

---

## 5. Catatan Keterbatasan Teknis & Solusi Arsitektur

| Keterbatasan Platform | Solusi yang Diterapkan di GREENPEDIA |
| :--- | :--- |
| **GAS Web App tidak mendukung CORS preflight (`OPTIONS`)** untuk `application/json` | Frontend mengirim `POST` dengan `Content-Type: text/plain;charset=utf-8` (simple request tanpa preflight) dan `Code.gs` mem-parsing `JSON.parse(e.postData.contents)`. |
| **GitHub Pages hanya melayani file statis** (tanpa backend server) | Seluruh autentikasi, hashing password (SHA-256 + salt), token sesi HMAC-SHA256, dan RBAC dijalankan di sisi server Google Apps Script. |
| **Batas payload upload `POST` GAS** | Validasi ukuran gambar maksimal 3 MB di frontend dan backend sebelum disimpan ke folder `GREENPEDIA_Media` di Google Drive. |
