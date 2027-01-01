# 🌱 RACKETROOT – Ensiklopedia Digital Tanaman, Jurnal Pertumbuhan & EcoMarket

Platform edukasi botani dan kewirausahaan sekolah interaktif berbasis web untuk **SMAN 2 Ciamis** yang mencakup ensiklopedia tanaman, panduan budidaya bertahap, galeri multimedia pembelajaran, **Jurnal Pertumbuhan Tanaman**, **Jadwal Piket Perawatan Tanaman Multi-Ekstrakurikuler**, serta **EcoMarket – Marketplace Kewirausahaan Sekolah**.

Dibangun dengan arsitektur *serverless* ringan dan cepat:
- **Frontend**: HTML5, CSS3 Modern (responsif desktop & mobile portrait), Vanilla JavaScript (ES6+), siap di-host di **GitHub Pages**.
- **Backend / API**: **Google Apps Script** Web App (`backend/Code.gs` & `backend/EcoMarket.gs`).
- **Database**: **Google Sheets** (14 sheet inti RACKETROOT + 9 sheet terpisah `EM_*` untuk EcoMarket dengan inisialisasi otomatis & *backward-compatible*).
- **Penyimpanan Media**: **Google Drive** (upload gambar & backup database) + Embed Multi-Platform (YouTube, TikTok, Instagram, Google Drive, Vimeo, MP4).
- **Optimasi Performa**: Caching koneksi spreadsheet per eksekusi (`_CACHED_SPREADSHEET`), penanda inisialisasi skema `EM_ensureReady()`, dan *Stale-While-Revalidate* `sessionStorage` cache pada frontend agar perpindahan halaman terasa instan.

---

## ✨ Fitur Utama

### 1. Halaman Publik (`index.html`)
- **Popup Selamat Datang & Kutipan Inspiratif (`assets/js/welcome.js`)**
  - Tampil **1x per sesi kunjungan** dengan kutipan acak tanpa pengulangan berturut-turut dari perspektif *Ekologi & Lingkungan*, *Filsafat Islam*, *Nilai Islam*, dan *Filsafat & Ilmu Pengetahuan*.
- **Beranda & Ensiklopedia Tanaman (`#beranda`, `#ensiklopedia`, `#tanaman/<slug>`)**
  - Pencarian & filter kategori tanaman, profil botani lengkap (klasifikasi APG IV, sejarah, siklus hidup, morfologi 6 bagian, varietas, syarat tumbuh, manfaat, fakta menarik, dan referensi ilmiah).
  - Mendukung **Download CSV (UTF-8 BOM)** dan **Cetak / Export PDF (A4 Portrait)**.
- **Panduan Budidaya Bertahap (`#budidaya`)**
  - Langkah budidaya berurutan per tanaman dan fase (*Persiapan* hingga *Pascapanen*), dilengkapi **Download CSV** dan **Cetak / Export PDF**.
- **Galeri Multimedia Pembelajaran (`#multimedia`)**
  - Submenu **Infografis**, **Video Grafis** (YouTube, TikTok, IG, Drive, Vimeo, MP4), dan **Galeri Foto**, lengkap dengan **Cetak / Export PDF (A4 Landscape)**.
- **Jurnal Pertumbuhan Tanaman Publik (`#jurnal`, `assets/js/journal.js`)**
  - Mode baca publik, filter tanaman/kode, formulir 4 panel terstruktur, riwayat otomatis per kode/ID tanaman, grafik SVG perkembangan aktual, upload/link foto Drive, unduh CSV, & cetak PDF multi-kertas.
- **Jadwal Piket Ekstrakurikuler Multi-Ekskul (`#jadwal`)**
  - Mendukung seluruh ekstrakurikuler SMAN 2 Ciamis dengan pencarian, filter ekskul/hari/minggu, dan cetak PDF dinamis.
- **🛒 EcoMarket – Marketplace Kewirausahaan Sekolah (`#ecomarket`, `assets/js/ecomarket.js`)**
  - **Katalog Produk**: pencarian, filter kategori dinamis, tampilan kartu responsif, dan **popup detail produk profesional** (foto, kategori, harga/satuan, stok, produsen, ID produk, deskripsi, & tombol tambah ke keranjang).
  - **Keranjang Belanja & Checkout Online**: mendukung metode pemenuhan **Ambil di Sekolah (`SCHOOL_PICKUP`)** dengan **kode pengambilan unik (`PKP-xxxxxx`)** dan **Pengiriman (`DELIVERY`)**, serta metode pembayaran manual. Harga dan stok **wajib dihitung ulang di backend** menggunakan `LockService`.
  - **Lacak Pesanan**: cek status pembayaran dan pesanan menggunakan `OrderID` dan nomor telepon.
  - **Catat Produksi Murid**: buka akses langsung di tab produksi menggunakan **Kode Akses Editor** (atau sesi Admin), hitung otomatis **Layak Jual** (`Jumlah Produksi − Rusak`), dan simpan ke `EM_Production` berstatus `PENDING_VALIDATION` (stok baru bertambah setelah divalidasi admin).
- **Artikel & Pengetahuan (`#artikel`)** serta **Tentang Aplikasi (`#tentang`)**.

### 2. Dashboard Admin & Kasir (`admin.html`)
- **Manajemen Konten RACKETROOT**: CRUD penuh untuk seluruh 14 sheet inti, Master Ekstrakurikuler, Backup database ke Google Drive, serta **Pengaturan Situs**.
- **Pengaturan EcoMarket Dinamis** (di menu **⚙️ Pengaturan Situs**): ubah Nama Toko, Subjudul Banner, Daftar Kategori Produk, Metode Pembayaran Manual, Info Rekening, Lokasi Ambil di Sekolah, Biaya Pengiriman Standar, Nomor WhatsApp Pengelola, serta posisi/ikon/label menu **EcoMarket** di sidebar publik.
- **Modul Admin EcoMarket (`assets/js/ecomarket-admin.js`)**:
  - **Dashboard EcoMarket**: ringkasan total produk, produk aktif, stok habis, total pesanan, menunggu pembayaran, diproses, selesai, dan total penjualan.
  - **Kasir / POS (`WALK_IN`)**: transaksi langsung dengan **pengurangan stok *real-time*** saat item dipilih di keranjang, tombol `−`/`+`, pembaruan stok otomatis setelah transaksi selesai, dan pembuatan struk.
  - **Produk EcoMarket**: tambah, edit, hapus produk, kategori dinamis dari Pengaturan Situs, serta **upload foto produk langsung ke Google Drive**.
  - **Pesanan & Pembayaran**: verifikasi pembayaran manual (`PAID`) dan selesaikan pesanan (`COMPLETED`).
  - **Produksi Murid**: tabel validasi lengkap (nama produk, kode, jumlah produksi, layak jual, rusak, catatan) dengan tombol **Validasi & Tambah Stok** yang otomatis memperbarui `EM_Products` dan mencatat riwayat `IN_PRODUCTION` di `EM_Stock`.
  - **Laporan Penjualan**: ringkasan transaksi lunas dan total omzet.

### 3. Keamanan & Pemisahan Hak Akses
- **Kode Akses Editor Publik (`RACKETROOT2026`, dapat diubah admin pada sheet `Settings` key `editor_access_code`)**: untuk **Tambah & Edit** pada Jurnal Pertumbuhan, Jadwal Piket, dan **Catat Produksi Murid** tanpa login admin.
- **Persetujuan Superadmin**: setiap aksi **Hapus** pada Jurnal Pertumbuhan dan Jadwal Piket wajib diverifikasi kredensial `superadmin`.
- **Autentikasi Dashboard Admin**: token **HMAC-SHA256**, password hash SHA-256 + salt, dan RBAC (`superadmin`, `editor`, `observer`) yang divalidasi di backend.
- **Integrasi Payment Gateway**: arsitektur webhook `EM_handlePaymentWebhook` dengan validasi signature HMAC-SHA256 siap dikonfigurasi oleh `superadmin` (non-aktif hingga kredensial resmi dimasukkan).

---

## 📁 Struktur Folder Proyek

```text
racketroot/
├── index.html                          # Halaman publik utama (SPA Hash Router)
├── admin.html                          # Dashboard Admin & Kasir POS terpisah
├── README.md                           # Dokumentasi utama proyek
├── ECOMARKET_INTEGRATION_AUDIT.md      # Laporan audit integrasi EcoMarket
├── ECOMARKET_AUTHENTICATION_AUDIT.md   # Laporan audit autentikasi & otorisasi
├── ECOMARKET_IMPLEMENTATION_REPORT.md  # Laporan hasil implementasi EcoMarket
├── assets/
│   ├── css/
│   │   ├── style.css                   # UI/UX utama RACKETROOT, responsif, & aturan cetak PDF
│   │   ├── admin.css                   # Gaya khusus Dashboard Admin
│   │   └── ecomarket.css               # Gaya modul EcoMarket (mewarisi palet RACKETROOT)
│   ├── data/
│   │   └── seed-strawberry.js          # Data awal fallback read-only
│   ├── img/
│   │   ├── brand-logo.jpg              # Logo brand bulat
│   │   └── infografis-stroberi.svg     # Infografis bawaan
│   └── js/
│       ├── config.js                   # Konfigurasi URL API GAS (JANGAN timpa di GitHub jika sudah berisi URL produksi)
│       ├── api.js                      # Klien API terpusat (window.RacketrootAPI), sanitasi XSS, & manajemen token
│       ├── welcome.js                  # Modul Popup Selamat Datang & kutipan inspiratif
│       ├── export.js                   # Modul ekspor CSV (UTF-8 BOM) & PDF
│       ├── journal.js                  # Modul Jurnal Pertumbuhan & grafik SVG
│       ├── app.js                      # Logika halaman publik & router hash (termasuk #ecomarket)
│       ├── admin.js                    # Logika Dashboard Admin & Pengaturan Situs dinamis
│       ├── ecomarket.js                # Modul frontend publik EcoMarket (katalog, checkout, produksi)
│       └── ecomarket-admin.js          # Modul frontend admin EcoMarket (POS, produk, pesanan, validasi)
├── backend/
│   ├── Code.gs                         # Backend utama GAS (router doGet/doPost, cache spreadsheet, auth, CRUD)
│   └── EcoMarket.gs                    # Backend modul EcoMarket (9 sheet EM_*, POS, stok, produksi, webhook)
└── docs/
    ├── PANDUAN_INSTALASI.md            # Panduan instalasi GAS, Google Sheets, GitHub Pages, & Admin
    └── TEMPLATE_SHEETS.md              # Spesifikasi struktur Google Sheets
```

---

## 🗄️ Database Google Sheets

- **14 Sheet Inti RACKETROOT**: `Plants`, `Categories`, `Classifications`, `Cultivation_Guides`, `Articles`, `Infographics`, `Videos`, `Gallery`, `Plant_Journals`, `Plant_Schedules`, `Extracurriculars`, `Admin_Users`, `References`, `Settings`.
- **9 Sheet EcoMarket (otomatis & idempoten)**: `EM_Products`, `EM_Orders`, `EM_OrderDetails`, `EM_Customers`, `EM_Payments`, `EM_Stock`, `EM_Production`, `EM_Shipping`, `EM_Settings`.

---

## 🚀 Panduan Update & Deployment

1. **Backend (Google Apps Script):**
   - Salin isi [`backend/Code.gs`](backend/Code.gs) ke file `Code.gs` di editor Google Apps Script.
   - Tambahkan file Script baru bernama **`EcoMarket`** dan salin isi [`backend/EcoMarket.gs`](backend/EcoMarket.gs).
   - Simpan (**Ctrl+S**). Jika baru pertama kali menambahkan EcoMarket, Anda dapat menjalankan fungsi `EM_setupSheets()` sekali (atau otomatis berjalan saat halaman EcoMarket diakses pertama kali).
   - Klik **Deploy → Manage Deployments → Edit → New version → Deploy**.
2. **Frontend (GitHub Pages):**
   - Upload / perbarui file frontend yang berubah (`index.html`, `admin.html`, `assets/css/ecomarket.css`, `assets/js/app.js`, `assets/js/admin.js`, `assets/js/ecomarket.js`, `assets/js/ecomarket-admin.js`, dan `README.md`).
   - **Jangan menimpa** `assets/js/config.js` di GitHub apabila sudah terisi `API_URL` Web App (`/exec`) produksi Anda.
   - Lakukan *Hard Refresh* (`Ctrl + F5`) di browser setelah deploy.

## 📚 Dokumentasi Pendukung

- Panduan instalasi & penggunaan: [PANDUAN_INSTALASI.md](docs/PANDUAN_INSTALASI.md)
- Spesifikasi struktur Google Sheets: [TEMPLATE_SHEETS.md](docs/TEMPLATE_SHEETS.md)
- Laporan audit & implementasi EcoMarket: [ECOMARKET_INTEGRATION_AUDIT.md](ECOMARKET_INTEGRATION_AUDIT.md) · [ECOMARKET_AUTHENTICATION_AUDIT.md](ECOMARKET_AUTHENTICATION_AUDIT.md) · [ECOMARKET_IMPLEMENTATION_REPORT.md](ECOMARKET_IMPLEMENTATION_REPORT.md)
