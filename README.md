# ROCKETROOT – Ensiklopedia Digital Tanaman

Platform edukasi interaktif berbasis web untuk mempelajari botani, klasifikasi ilmiah, morfologi, panduan budidaya, galeri multimedia, serta **Jurnal Harian Pertumbuhan Tanaman** secara dinamis.

Dikembangkan dengan arsitektur terpisah:
- **Frontend**: HTML5, CSS3 Modern, Vanilla JavaScript (ES6+), siap di-host di **GitHub Pages**.
- **Backend / API**: **Google Apps Script** Web App.
- **Database**: **Google Sheets** (12 sheet terrelasi).
- **Penyimpanan Media**: **Google Drive** (upload gambar & dokumen) + **YouTube Embed** (video edukasi).

## Struktur Folder Proyek

```text
greenpedia/
├── index.html                  # Halaman publik utama (Beranda, Ensiklopedia, Budidaya, Galeri, Artikel, Tentang)
├── admin.html                  # Dashboard Admin terpisah (Login, CRUD 12 entitas, Jurnal Pertumbuhan)
├── README.md                   # Ringkasan proyek & quick start
├── assets/
│   ├── css/
│   │   ├── style.css           # Desain UI/UX utama (Nature-inspired, hijau-putih-stroberi, responsif)
│   │   └── admin.css           # Gaya khusus Dashboard Admin, form, tabel responsif, & cetak laporan
│   ├── data/
│   │   └── seed-strawberry.js  # Data awal ilmiah tanaman Stroberi (fallback read-only jika API belum dihubungkan)
│   └── js/
│       ├── config.js           # Konfigurasi URL API GAS (tanpa kredensial/secret)
│       ├── api.js              # Klien API terpusat (fetch wrapper, sanitasi XSS, error handling, session token)
│       ├── app.js              # Logika halaman publik, routing SPA hash, detail tanaman, filter, multimedia
│       ├── admin.js            # Logika Dashboard Admin, CRUD dinamis, preview, konfirmasi, notifikasi
│       └── journal.js          # Modul Jurnal Pertumbuhan Tanaman, kalkulasi umur otomatis, grafik aktual, ekspor CSV/PDF
├── backend/
│   └── Code.gs                 # Google Apps Script lengkap (API router, auth HMAC, RBAC, CRUD, Drive upload, setup & seed)
└── docs/
    ├── PANDUAN_INSTALASI.md    # Panduan lengkap GAS, Google Sheets, GitHub Pages, konfigurasi API, & Admin
    └── TEMPLATE_SHEETS.md      # Spesifikasi 12 sheet Google Sheets beserta nama kolom, tipe data, & relasi
```

## Dokumentasi Lengkap

- Panduan instalasi, deployment GAS, GitHub Pages, dan penggunaan Admin: [PANDUAN_INSTALASI.md](docs/PANDUAN_INSTALASI.md)
- Struktur & nama kolom 12 Google Sheets: [TEMPLATE_SHEETS.md](docs/TEMPLATE_SHEETS.md)
