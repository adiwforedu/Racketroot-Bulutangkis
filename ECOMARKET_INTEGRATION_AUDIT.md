# Laporan Audit & Rencana Integrasi EcoMarket – RACKETROOT

Dokumen ini berisi hasil audit menyeluruh aplikasi **RACKETROOT** dan rancangan integrasi non-destruktif untuk modul **EcoMarket – Marketplace Kewirausahaan Sekolah**.

---

## 1. Gambaran Arsitektur Aplikasi
- **Frontend**: Single Page Application (SPA) berbasis HTML5, CSS3, dan Vanilla JavaScript (`index.html` untuk publik, `admin.html` untuk dashboard pengelola), siap di-host di GitHub Pages.
- **Backend**: Google Apps Script Web App (`backend/Code.gs`) dengan entry point `doGet(e)` (publik read-only) dan `doPost(e)` (autentikasi, CRUD, upload Drive, backup).
- **Database**: Google Sheets terintegrasi (14 sheet existing) dengan inisialisasi idempoten (`setupRacketrootDatabase()`).
- **Storage**: Google Drive untuk upload foto dan backup spreadsheet.

## 2. Struktur File & Fungsi Penting
- `index.html` & `assets/js/app.js`: Router hash SPA publik, navigasi sidebar/topbar, modal publik, dan integrasi modul.
- `admin.html` & `assets/js/admin.js`: Dashboard admin terpisah dengan login HMAC-SHA256 dan manajemen 14 entitas.
- `assets/js/api.js`: Klien API terpusat (`getPublicBootstrap`, `postRequest`, manajemen token `sessionStorage`, sanitasi XSS).
- `assets/js/config.js`: Konfigurasi `API_URL`, batas upload 3 MB, TTL cache 2 menit, dan kode akses lokal fallback.
- `backend/Code.gs`: API router, `SHEETS_SCHEMA`, `PUBLIC_READABLE_ENTITIES`, `ADMIN_CRUD_ENTITIES`, `requireAuth`, `requireAuthOrEditor`, `generatePrefixId`, `LockService`.

## 3. Kondisi Database Existing
Database menggunakan 14 sheet: `Plants`, `Categories`, `Classifications`, `Cultivation_Guides`, `Articles`, `Infographics`, `Videos`, `Gallery`, `Plant_Journals`, `Plant_Schedules`, `Extracurriculars`, `Admin_Users`, `References`, `Settings`.
- Semua sheet memiliki kolom `id` dengan prefix unik (mis. `PLT-xxxxxxxx`).
- `ensureSheetSchemaColumns` memastikan penambahan kolom bersifat *backward-compatible* tanpa menghapus data lama.

## 4. Pemetaan Autentikasi & Peran Pengguna
*(Detail lengkap tersedia di `ECOMARKET_AUTHENTICATION_AUDIT.md`)*
- Publik: Read-only data `Published`.
- `public_editor` (Kode Akses `RACKETROOT2026`): Tambah/Edit `Plant_Journals` dan `Plant_Schedules` (serta akan diperluas ke pencatatan produksi `EM_Production`).
- `observer`, `editor`, `superadmin`: Login via `admin.html` dengan RBAC di backend.

## 5. Identitas Visual (UI/UX)
- **Font**: `'Plus Jakarta Sans', sans-serif`.
- **Warna Utama**: `--green-dark: #1b4332`, `--green-primary: #2d6a4f`, `--green-accent: #40916c`, `--green-light: #d8f3dc`, `--berry-red: #e63946`.
- **Layout**: Sidebar kiri + Topbar + Area konten utama responsif (desktop & mobile). EcoMarket akan menggunakan komponen kartu, tombol, modal, dan tabel yang sama persis.

## 6. Rencana Integrasi EcoMarket (Additive & Non-Destructive)

### A. Daftar File Baru yang Akan Ditambahkan
1. `assets/js/ecomarket.js`: Modul frontend publik EcoMarket (Beranda, Katalog, Detail Produk, Keranjang, Checkout, Riwayat Pesanan, Pencatatan Produksi Murid).
2. `assets/js/ecomarket-admin.js`: Modul frontend admin EcoMarket (Dashboard EcoMarket, Manajemen Produk & Kategori, Manajemen Pesanan, Verifikasi Pembayaran, Kasir/POS, Manajemen Stok & Produksi, Laporan Penjualan, Pengaturan).
3. `assets/css/ecomarket.css`: Gaya tambahan khusus komponen e-commerce/POS yang mewarisi variabel warna `--green-*` dan `--berry-*` dari `style.css`.
4. `backend/EcoMarket.gs` (atau modul terpisah di dalam project GAS): Fungsi-fungsi backend ber-prefix `EM_` (katalog, checkout dengan kalkulasi ulang harga/stok di server, POS walk-in, manajemen stok, produksi, laporan, dan arsitektur webhook payment gateway).

### B. Daftar File Existing yang Perlu Disentuh (Minimal & Aman)
1. `index.html`: Menambahkan link menu `🛒 EcoMarket` di sidebar, memuat `ecomarket.css` dan `ecomarket.js`.
2. `admin.html`: Menambahkan grup menu `EcoMarket` di sidebar admin dan memuat `ecomarket-admin.js`.
3. `assets/js/app.js`: Menambahkan case routing `#ecomarket` pada hash router tanpa mengubah rute existing.
4. `assets/js/admin.js`: Menambahkan routing section `EM_*` pada dashboard admin tanpa mengubah section existing.
5. `backend/Code.gs`: Menambahkan `EM_*` ke `SHEETS_SCHEMA`, `PUBLIC_READABLE_ENTITIES`, `ADMIN_CRUD_ENTITIES`, serta mendelegasikan action `em_*` di `doGet`/`doPost` ke fungsi `EM_*` tanpa mengubah perilaku endpoint lama.

### C. Rancangan Penambahan Sheet Google Sheets (`EM_*`)
Penambahan 9 sheet baru secara idempoten (tidak menyentuh 14 sheet existing):
1. `EM_Products` (`ProductID`, `ProductName`, `Category`, `Description`, `ImageURL`, `Price`, `CostPrice`, `Unit`, `Stock`, `MinimumStock`, `Producer`, `Status`, `CreatedAt`, `UpdatedAt`)
2. `EM_Orders` (`OrderID`, `OrderDate`, `CustomerID`, `CustomerName`, `CustomerPhone`, `FulfillmentMethod`, `PaymentMethod`, `Subtotal`, `ShippingCost`, `Total`, `PaymentStatus`, `OrderStatus`, `PickupCode`, `ShippingAddress`, `Notes`, `CreatedAt`, `UpdatedAt`)
3. `EM_OrderDetails` (`DetailID`, `OrderID`, `ProductID`, `ProductName`, `Quantity`, `UnitPrice`, `Subtotal`)
4. `EM_Customers` (`CustomerID`, `CustomerName`, `Phone`, `Email`, `Address`, `CreatedAt`)
5. `EM_Payments` (`PaymentID`, `OrderID`, `PaymentMethod`, `Amount`, `PaymentReference`, `ProofURL`, `PaymentStatus`, `VerifiedBy`, `VerifiedAt`, `CreatedAt`)
6. `EM_Stock` (`StockID`, `ProductID`, `TransactionType`, `Quantity`, `ReferenceID`, `Notes`, `CreatedAt`, `CreatedBy`)
7. `EM_Production` (`ProductionID`, `ProductID`, `ProductionDate`, `GroupName`, `QuantityProduced`, `QuantityAccepted`, `QuantityRejected`, `Notes`, `Status`, `CreatedAt`)
8. `EM_Shipping` (`ShippingID`, `OrderID`, `RecipientName`, `RecipientPhone`, `Address`, `ShippingMethod`, `TrackingNumber`, `ShippingStatus`, `UpdatedAt`)
9. `EM_Settings` (`SettingKey`, `SettingValue`, `Description`, `UpdatedAt`)

## 7. Risiko Integrasi & Solusi
1. **Race Condition Stok / Double Deduction**: Diselesaikan dengan `LockService.getScriptLock()` di GAS saat checkout/POS dan validasi status pesanan sebelum pengurangan stok.
2. **Manipulasi Harga di Frontend**: Diselesaikan dengan menghitung ulang `Subtotal` dan `Total` di backend berdasarkan harga di `EM_Products`.
3. **Konflik Deployment GAS**: Tidak mengubah `doGet`/`doPost` existing secara destruktif; seluruh fitur baru menggunakan prefix `em_` / `EM_`.
4. **Payment Gateway Belum Memiliki Kredensial**: Disiapkan arsitektur webhook + verifikasi signature di backend, namun statusnya non-aktif hingga kredensial resmi dimasukkan oleh `superadmin`.

## 8. Strategi Pengujian & Rencana Pemulihan
- **Pengujian**: Regression test seluruh fitur existing (`Plants`, `Plant_Journals`, `Plant_Schedules`, `Admin_Users`), uji autentikasi (Publik, Kode Akses, Admin RBAC), uji transaksi (`DELIVERY`, `SCHOOL_PICKUP`, `WALK_IN`), dan uji responsivitas UI.
- **Pemulihan**: Backup spreadsheet sebelum migrasi (`createSpreadsheetBackup`), serta pemisahan modul `EM_*` sehingga jika terjadi kendala, menu/routing EcoMarket dapat dinonaktifkan tanpa memengaruhi aplikasi utama.
