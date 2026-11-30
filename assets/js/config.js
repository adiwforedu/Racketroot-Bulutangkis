/**
 * ROCKETROOT - Konfigurasi Aplikasi Frontend
 * 
 * Catatan Keamanan:
 * - JANGAN PERNAH menyimpan password, API secret, atau token admin di file ini.
 * - URL Web App Google Apps Script bersifat publik (endpoint API), sedangkan
 *   seluruh otorisasi dan validasi sesi dilakukan di sisi backend (Google Apps Script).
 */
window.ROCKETROOT_CONFIG = {
  APP_NAME: 'ROCKETROOT',
  APP_TAGLINE: 'Ensiklopedia Digital Tanaman & Jurnal Pertumbuhan',
  // Ganti URL di bawah ini dengan URL Web App hasil deployment Google Apps Script Anda
  // Contoh: 'https://script.google.com/macros/s/AKfycbx.../exec'
  API_URL: localStorage.getItem('rocketroot_api_url') || '',
  
  // Mode fallback lokal: jika API_URL belum diisi, aplikasi menggunakan data awal Stroberi
  // dari assets/data/seed-strawberry.js agar halaman publik tetap bisa dieksplorasi,
  // sementara operasi tulis (Admin/Jurnal) meminta konfigurasi API_URL yang aktif.
  ENABLE_LOCAL_SEED_FALLBACK: true,
  
  // Batas ukuran upload gambar dari frontend ke GAS (dalam bytes, 3 MB)
  MAX_IMAGE_SIZE_BYTES: 3 * 1024 * 1024,
  
  // Durasi cache respons publik di sessionStorage (dalam milidetik, 2 menit)
  PUBLIC_CACHE_TTL_MS: 2 * 60 * 1000,
  
  VERSION: '1.0.0'
};
