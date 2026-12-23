# 🌱 RACKETROOT – Ensiklopedia Digital Tanaman & Jurnal Pertumbuhan

Platform edukasi botani interaktif berbasis web untuk **SMAN 2 Ciamis** yang mencakup ensiklopedia tanaman, panduan budidaya bertahap, galeri multimedia pembelajaran, **Jurnal Pertumbuhan Tanaman**, serta **Jadwal Piket Perawatan Tanaman Multi-Ekstrakurikuler**.

Dibangun dengan arsitektur *serverless* ringan:
- **Frontend**: HTML5, CSS3 Modern (responsif desktop & mobile portrait), Vanilla JavaScript (ES6+), siap di-host di **GitHub Pages**.
- **Backend / API**: **Google Apps Script** Web App (`backend/Code.gs`).
- **Database**: **Google Sheets** (14 sheet terrelasi dengan migrasi kolom otomatis yang *backward-compatible*).
- **Penyimpanan Media**: **Google Drive** (upload gambar & backup database) + Embed Multi-Platform (YouTube, TikTok, Instagram, Google Drive, Vimeo, MP4).

---

## ✨ Fitur Utama

### 1. Halaman Publik (`index.html`)
- **Popup Selamat Datang & Kutipan Inspiratif (`assets/js/welcome.js`)**
  - Tampil **1x per sesi kunjungan** (tidak muncul kembali saat berpindah menu).
  - Menampilkan kutipan acak tanpa pengulangan berturut-turut dari perspektif *Ekologi & Lingkungan*, *Filsafat Islam*, *Nilai Islam*, dan *Filsafat & Ilmu Pengetahuan*, lengkap dengan label kategori dan jenis kutipan (*Asli*, *Terjemahan*, *Parafrasa Pemikiran*).
- **Beranda & Ensiklopedia Tanaman (`#beranda`, `#ensiklopedia`, `#tanaman/<slug>`)**
  - Pencarian & filter kategori tanaman, profil botani lengkap (klasifikasi APG IV, sejarah, siklus hidup, morfologi 6 bagian, varietas, syarat tumbuh, manfaat, fakta menarik, dan referensi ilmiah).
  - Mendukung **Download CSV (UTF-8 BOM)** dan **Cetak / Export PDF (A4 Portrait)** dengan tata letak dokumen khusus.
- **Panduan Budidaya Bertahap (`#budidaya`)**
  - Langkah budidaya berurutan per tanaman dan fase (*Persiapan* hingga *Pascapanen*), dilengkapi **Download CSV** dan **Cetak / Export PDF (A4 Portrait)**.
- **Galeri Multimedia Pembelajaran (`#multimedia`)**
  - Submenu **Infografis**, **Video Grafis** (YouTube, TikTok, IG, Drive, Vimeo, MP4), dan **Galeri Foto**.
  - **Cetak / Export PDF (A4 Landscape)** terisolasi sesuai submenu yang sedang dipilih (termasuk grid 3 kolom 50% gambar / 50% teks untuk Galeri Foto, serta thumbnail & tautan URL untuk Video Grafis).
- **Jurnal Pertumbuhan Tanaman Publik (`#jurnal`, `assets/js/journal.js`)**
  - Dapat diakses publik (mode baca, filter tanaman/kode, unduh CSV, & cetak PDF).
  - **Formulir 4 Panel Terstruktur**: *(1) Kondisi Lingkungan* (cuaca, suhu °C, kelembapan & fisik media), *(2) Parameter Pertumbuhan/Morfologi* (tinggi cm & jumlah daun opsional, fase pertumbuhan, kondisi daun/batang/bunga/buah), *(3) Kesehatan Tanaman* (hama/penyakit, gejala, penanganan), dan *(4) Perawatan & Tindakan Hari Ini* (penyiraman, penyiangan, pemupukan, perawatan lainnya).
  - **Riwayat Otomatis per Kode/ID Tanaman**: menampilkan histori kronologis sebelumnya sebagai referensi tanpa menimpa input baru.
  - **Ringkasan & Perbandingan Aktual per Kode Tanaman**: menghitung periode pengamatan, selisih tinggi & jumlah daun dua pengamatan terakhir (tanpa mencampur antar-kode dan tanpa menganggap nilai kosong sebagai nol), serta grafik SVG perkembangan aktual.
  - **Dokumentasi Foto Proporsional & Opsi Cetak Lengkap**: mendukung upload langsung ke Drive maupun link Google Drive, kotak centang **Sertakan Foto/Gambar**, pilihan ukuran kertas (**A4, A3, A5, Letter, Legal**) dan orientasi (**Landscape / Portrait**), footer halaman otomatis (`RACKETROOT • Ensiklopedia Digital Tanaman` & `Halaman X dari Y`), serta penamaan file PDF dinamis.
- **Jadwal Piket Ekstrakurikuler Multi-Ekskul (`#jadwal`)**
  - Mendukung seluruh ekstrakurikuler SMAN 2 Ciamis (dengan data awal Ekskul Bulutangkis tetap terjaga).
  - Pencarian cepat dan filter berdasarkan **Ekstrakurikuler**, **Hari**, dan **Periode/Minggu**.
  - Setiap kartu menampilkan identitas ekskul, **Tanaman Dirawat** (dinamis, multi-tanaman, otomatis tersembunyi jika kosong), **Anggota Piket**, **Tugas Perawatan**, dan **Catatan**.
  - **Cetak / Export PDF** dengan pemisahan halaman cerdas (*page-break management*) dan nama file dinamis (`Jadwal Piket_Ekskul <Nama Ekskul>.pdf`).
- **Artikel & Pengetahuan (`#artikel`)** serta **Tentang Aplikasi (`#tentang`)**.

### 2. Keamanan & Pemisahan Hak Akses
- **Kode Akses Editor Publik (`RACKETROOT2026`, dapat diubah admin pada sheet `Settings`):** digunakan untuk **Tambah & Edit** pada **Jurnal Pertumbuhan** dan **Jadwal Piket** langsung dari halaman publik tanpa login admin.
- **Persetujuan Superadmin:** setiap aksi **Hapus** pada Jurnal Pertumbuhan dan Jadwal Piket wajib diverifikasi kredensial akun ber-role `superadmin` (di UI dan server).
- **Dashboard Admin (`admin.html`):** dilindungi autentikasi token HMAC-SHA256 dan RBAC (`superadmin`, `editor`, `observer`) untuk mengelola seluruh 14 sheet termasuk **Master Ekstrakurikuler** (tambah, edit, arsip tanpa menghapus riwayat jadwal), **Pengaturan Brand & Logo Bulat Dinamis**, **Popup Selamat Datang & Kutipan**, serta **Backup Database ke Google Drive**.

---

## 📁 Struktur Folder Proyek

```text
racketroot/
├── index.html                      # Halaman publik utama (SPA Hash Router)
├── admin.html                      # Dashboard Admin terpisah (Login & manajemen penuh)
├── README.md                       # Dokumentasi utama proyek
├── assets/
│   ├── css/
│   │   ├── style.css               # UI/UX utama, tema hijau botani, responsif mobile, & aturan cetak PDF
│   │   └── admin.css               # Gaya khusus Dashboard Admin & cetak laporan admin
│   ├── data/
│   │   └── seed-strawberry.js      # Data awal fallback read-only (Stroberi, jurnal awal, & jadwal Bulutangkis)
│   ├── img/
│   │   ├── brand-logo.jpg          # Logo brand bulat Badminton Doea Smandacis
│   │   └── infografis-stroberi.svg # Infografis bawaan anatomi stroberi
│   └── js/
│       ├── config.js               # Konfigurasi URL API GAS (JANGAN timpa di GitHub jika sudah berisi URL produksi)
│       ├── api.js                  # Klien API terpusat, sanitasi XSS, normalisasi URL Drive, & manajemen token
│       ├── welcome.js              # Modul Popup Selamat Datang & koleksi kutipan inspiratif terkurasi
│       ├── export.js               # Modul ekspor CSV (UTF-8 BOM) & PDF terisolasi (Ensiklopedia, Budidaya, Multimedia)
│       ├── journal.js              # Modul Jurnal Pertumbuhan, ringkasan per kode, grafik SVG, & cetak multi-kertas
│       ├── app.js                  # Logika halaman publik, form 4-panel jurnal, jadwal multi-ekskul, & kontrol akses
│       └── admin.js                # Logika Dashboard Admin, CRUD 14 entitas, pengaturan popup/kutipan, & upload Drive
├── backend/
│   └── Code.gs                     # Google Apps Script (API router, HMAC auth, RBAC, migrasi kolom aman, Drive & Backup)
└── docs/
    ├── PANDUAN_INSTALASI.md        # Panduan instalasi GAS, Google Sheets, GitHub Pages, & Admin
    └── TEMPLATE_SHEETS.md          # Spesifikasi struktur sheet Google Sheets
```

---

## 🚀 Panduan Singkat Update & Deployment

1. **Backend (Google Apps Script):**
   - Salin isi [`backend/Code.gs`](backend/Code.gs) ke editor Google Apps Script dan simpan (**Ctrl+S**).
   - Jalankan fungsi `setupRacketrootDatabase()` sekali untuk membuat sheet baru (seperti `Extracurriculars`) dan menambahkan kolom baru secara aman tanpa menghapus data lama.
   - Klik **Deploy → Manage Deployments → Edit → New version → Deploy**.
2. **Frontend (GitHub Pages):**
   - Pastikan [`assets/js/config.js`](assets/js/config.js) di repositori GitHub sudah terisi `API_URL` Web App (`/exec`) Anda agar seluruh perangkat (Android, iPhone, Desktop) memuat data langsung dari Google Sheets.
   - **Jangan menimpa** `assets/js/config.js` di GitHub dengan file lokal yang URL-nya masih kosong.

## 📚 Dokumentasi Pendukung

- Panduan instalasi, deployment GAS, GitHub Pages, dan penggunaan Admin: [PANDUAN_INSTALASI.md](docs/PANDUAN_INSTALASI.md)
- Spesifikasi struktur Google Sheets: [TEMPLATE_SHEETS.md](docs/TEMPLATE_SHEETS.md)
