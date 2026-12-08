/**
 * RACKETROOT - Konfigurasi Aplikasi Frontend
 * 
 * Catatan Keamanan:
 * - JANGAN PERNAH menyimpan password, API secret, atau token admin di file ini.
 * - URL Web App Google Apps Script bersifat publik (endpoint API), sedangkan
 *   seluruh otorisasi dan validasi sesi dilakukan di sisi backend (Google Apps Script).
 */
window.RACKETROOT_CONFIG = {
  APP_NAME: 'RACKETROOT',
  APP_TAGLINE: 'Ensiklopedia Digital Tanaman & Jurnal Pertumbuhan',
  // Ganti URL di bawah ini dengan URL Web App hasil deployment Google Apps Script Anda
  // Contoh: 'https://script.google.com/macros/s/AKfycbx.../exec'
  API_URL: localStorage.getItem('racketroot_api_url') || 'https://script.google.com/macros/s/AKfycbx124Gkdv-bh1JSoyVLjasCj8DzWHlU0ggm78MYu9jwuyq_Aqi72-4pFkfwg6wSsksS/exec',
  
  // Mode fallback lokal: jika API_URL belum diisi, aplikasi menggunakan data awal Stroberi
  // dari assets/data/seed-strawberry.js agar halaman publik tetap bisa dieksplorasi,
  // sementara operasi tulis (Admin/Jurnal) meminta konfigurasi API_URL yang aktif.
  ENABLE_LOCAL_SEED_FALLBACK: true,
  
  // Batas ukuran upload gambar dari frontend ke GAS (dalam bytes, 3 MB)
  MAX_IMAGE_SIZE_BYTES: 3 * 1024 * 1024,
  
  // Durasi cache respons publik di sessionStorage (dalam milidetik, 2 menit)
  PUBLIC_CACHE_TTL_MS: 2 * 60 * 1000,

  // Kode akses editor fallback saat mode lokal (tanpa GAS API). Saat GAS aktif, kode diverifikasi di server.
  LOCAL_EDITOR_ACCESS_CODE: 'RACKETROOT2026',

  VERSION: '1.1.0'
};
