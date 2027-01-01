/**
 * RACKETROOT - Dashboard Admin & Pengelola CRUD Lengkap
 */
(function () {
  const API = window.RacketrootAPI;
  const { escapeHtml, sanitizeUrl } = API;

  let ADMIN_STATE = {
    user: null,
    data: {},
    activeSection: 'overview',
    searchQuery: '',
    statusFilter: ''
  };

  // Definisi form CRUD untuk setiap entitas Google Sheets
  const ENTITY_SCHEMAS = {
    Plants: {
      label: 'Data Tanaman',
      columns: ['local_name', 'scientific_name', 'status', 'is_featured'],
      fields: [
        { name: 'local_name', label: 'Nama Lokal', type: 'text', required: true },
        { name: 'scientific_name', label: 'Nama Ilmiah', type: 'text', required: true },
        { name: 'slug', label: 'Slug URL (otomatis jika kosong)', type: 'text' },
        { name: 'category_id', label: 'Kategori', type: 'relation', relEntity: 'Categories', relLabel: 'name' },
        { name: 'image_url', label: 'Foto Tanaman (URL atau Upload Drive)', type: 'image', full: true },
        { name: 'short_description', label: 'Pengertian Singkat', type: 'textarea', full: true },
        { name: 'characteristics', label: 'Karakteristik Umum', type: 'textarea', full: true },
        { name: 'history_origin', label: 'Sejarah & Asal Tanaman', type: 'textarea', full: true },
        { name: 'life_cycle', label: 'Siklus Hidup & Fase Pertumbuhan', type: 'textarea', full: true },
        { name: 'morphology_root', label: 'Morfologi Akar', type: 'textarea' },
        { name: 'morphology_stem', label: 'Morfologi Batang', type: 'textarea' },
        { name: 'morphology_leaf', label: 'Morfologi Daun', type: 'textarea' },
        { name: 'morphology_flower', label: 'Morfologi Bunga', type: 'textarea' },
        { name: 'morphology_fruit', label: 'Morfologi Buah', type: 'textarea' },
        { name: 'morphology_seed', label: 'Morfologi Biji', type: 'textarea' },
        { name: 'varieties', label: 'Jenis & Varietas', type: 'textarea', full: true },
        { name: 'habitat_requirements', label: 'Habitat & Syarat Tumbuh', type: 'textarea', full: true },
        { name: 'benefits_contents', label: 'Kandungan & Manfaat', type: 'textarea', full: true },
        { name: 'fun_facts', label: 'Fakta Menarik & Teknologi', type: 'textarea', full: true },
        { name: 'is_featured', label: 'Tampilkan di Unggulan?', type: 'select', options: ['true', 'false'] },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'], required: true }
      ]
    },
    Classifications: {
      label: 'Klasifikasi Biologi',
      columns: ['plant_id', 'kingdom', 'family', 'species', 'status'],
      fields: [
        { name: 'plant_id', label: 'Tanaman', type: 'relation', relEntity: 'Plants', relLabel: 'local_name', required: true },
        { name: 'kingdom', label: 'Kingdom', type: 'text', required: true },
        { name: 'division', label: 'Divisi', type: 'text', required: true },
        { name: 'class_name', label: 'Kelas', type: 'text', required: true },
        { name: 'order_name', label: 'Ordo', type: 'text', required: true },
        { name: 'family', label: 'Famili', type: 'text', required: true },
        { name: 'genus', label: 'Genus', type: 'text', required: true },
        { name: 'species', label: 'Spesies', type: 'text', required: true },
        { name: 'taxonomy_notes', label: 'Catatan Sistem Klasifikasi', type: 'textarea', full: true },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'] }
      ]
    },
    Cultivation_Guides: {
      label: 'Panduan Budidaya',
      columns: ['step_number', 'step_title', 'phase_group', 'status'],
      fields: [
        { name: 'plant_id', label: 'Tanaman', type: 'relation', relEntity: 'Plants', relLabel: 'local_name', required: true },
        { name: 'step_number', label: 'Urutan Tahap', type: 'number', required: true },
        { name: 'step_title', label: 'Judul Tahap', type: 'text', required: true },
        { name: 'phase_group', label: 'Kelompok Fase', type: 'select', options: ['Persiapan', 'Penanaman', 'Perawatan', 'Perlindungan', 'Generatif', 'Panen', 'Pascapanen'] },
        { name: 'description', label: 'Penjelasan Langkah', type: 'textarea', full: true, required: true },
        { name: 'tools_materials', label: 'Alat & Bahan', type: 'textarea', full: true },
        { name: 'tips', label: 'Tips Praktis', type: 'textarea', full: true },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'] }
      ]
    },
    Categories: {
      label: 'Kategori Tanaman',
      columns: ['name', 'slug', 'icon', 'status'],
      fields: [
        { name: 'name', label: 'Nama Kategori', type: 'text', required: true },
        { name: 'slug', label: 'Slug', type: 'text' },
        { name: 'icon', label: 'Ikon / Emoji', type: 'text' },
        { name: 'color', label: 'Warna Hex', type: 'text' },
        { name: 'description', label: 'Deskripsi', type: 'textarea', full: true },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'] }
      ]
    },
    Articles: {
      label: 'Artikel Edukasi',
      columns: ['title', 'category_tag', 'author', 'status'],
      fields: [
        { name: 'plant_id', label: 'Tanaman Terkait', type: 'relation', relEntity: 'Plants', relLabel: 'local_name' },
        { name: 'title', label: 'Judul Artikel', type: 'text', required: true, full: true },
        { name: 'category_tag', label: 'Kategori / Tag', type: 'select', options: ['Artikel Edukasi', 'Tips Budidaya', 'Fakta Ilmiah', 'Permasalahan Tanaman', 'Inovasi Pertanian'] },
        { name: 'author', label: 'Penulis', type: 'text' },
        { name: 'published_date', label: 'Tanggal Publikasi', type: 'date' },
        { name: 'cover_image', label: 'Gambar Sampul', type: 'image', full: true },
        { name: 'summary', label: 'Ringkasan', type: 'textarea', full: true },
        { name: 'content', label: 'Isi Lengkap Artikel', type: 'textarea', full: true, required: true },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'] }
      ]
    },
    Infographics: {
      label: 'Infografis',
      columns: ['title', 'topic', 'source_credit', 'status'],
      fields: [
        { name: 'plant_id', label: 'Tanaman Terkait', type: 'relation', relEntity: 'Plants', relLabel: 'local_name' },
        { name: 'title', label: 'Judul Infografis', type: 'text', required: true },
        { name: 'topic', label: 'Topik', type: 'text' },
        { name: 'image_url', label: 'File / URL Infografis', type: 'image', full: true, required: true },
        { name: 'description', label: 'Deskripsi', type: 'textarea', full: true },
        { name: 'source_credit', label: 'Sumber / Kredit', type: 'text' },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'] }
      ]
    },
    Videos: {
      label: 'Video Edukasi (Multi-Platform)',
      columns: ['title', 'category_tag', 'duration', 'status'],
      fields: [
        { name: 'plant_id', label: 'Tanaman Terkait', type: 'relation', relEntity: 'Plants', relLabel: 'local_name' },
        { name: 'title', label: 'Judul Video', type: 'text', required: true },
        { name: 'category_tag', label: 'Kategori / Platform (mis. Tutorial Budidaya / TikTok / IG)', type: 'text' },
        { name: 'youtube_url', label: 'URL Video (YouTube, TikTok, Instagram, Google Drive, Vimeo, MP4)', type: 'url', required: true, full: true },
        { name: 'duration', label: 'Durasi (misal 08:45)', type: 'text' },
        { name: 'description', label: 'Deskripsi Video', type: 'textarea', full: true },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'] }
      ]
    },
    Gallery: {
      label: 'Galeri Foto',
      columns: ['title', 'photo_type', 'taken_date', 'status'],
      fields: [
        { name: 'plant_id', label: 'Tanaman Terkait', type: 'relation', relEntity: 'Plants', relLabel: 'local_name' },
        { name: 'title', label: 'Judul Foto', type: 'text', required: true },
        { name: 'photo_type', label: 'Jenis Foto', type: 'text' },
        { name: 'taken_date', label: 'Tanggal Pengambilan', type: 'date' },
        { name: 'image_url', label: 'Foto (URL / Upload Drive)', type: 'image', full: true, required: true },
        { name: 'caption', label: 'Keterangan Foto', type: 'textarea', full: true },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'] }
      ]
    },
    References: {
      label: 'Referensi Ilmiah',
      columns: ['title', 'authors', 'year', 'status'],
      fields: [
        { name: 'plant_id', label: 'Tanaman Terkait', type: 'relation', relEntity: 'Plants', relLabel: 'local_name' },
        { name: 'title', label: 'Judul Publikasi / Buku', type: 'text', required: true, full: true },
        { name: 'authors', label: 'Penulis / Institusi', type: 'text', required: true },
        { name: 'year', label: 'Tahun', type: 'text' },
        { name: 'publisher_journal', label: 'Penerbit / Jurnal', type: 'text' },
        { name: 'ref_type', label: 'Jenis Referensi', type: 'text' },
        { name: 'url_doi', label: 'URL / DOI', type: 'text', full: true },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'] }
      ]
    },
    Settings: {
      label: 'Pengaturan Situs',
      columns: ['setting_key', 'setting_value', 'description'],
      fields: [
        { name: 'setting_key', label: 'Kunci Pengaturan', type: 'text', required: true },
        { name: 'setting_value', label: 'Nilai', type: 'textarea', full: true, required: true },
        { name: 'description', label: 'Keterangan', type: 'text', full: true }
      ]
    },
    Admin_Users: {
      label: 'Pengguna Admin',
      columns: ['username', 'full_name', 'role', 'is_active'],
      fields: [
        { name: 'username', label: 'Username', type: 'text', required: true },
        { name: 'full_name', label: 'Nama Lengkap', type: 'text', required: true },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'role', label: 'Peran (RBAC)', type: 'select', options: ['superadmin', 'editor', 'observer'], required: true },
        { name: 'password', label: 'Password (min. 8 karakter; kosongkan jika tidak ubah saat edit)', type: 'password' },
        { name: 'is_active', label: 'Aktif?', type: 'select', options: ['true', 'false'] }
      ]
    },
    Plant_Journals: {
      label: 'Jurnal Pertumbuhan Tanaman',
      columns: ['observation_date', 'plant_name', 'plant_code', 'height_cm'],
      fields: [
        { name: 'observation_date', label: 'Tanggal Pengamatan', type: 'date', required: true },
        { name: 'planting_date', label: 'Tanggal Tanam (untuk hitung umur otomatis)', type: 'date' },
        { name: 'plant_id', label: 'Referensi Tanaman', type: 'relation', relEntity: 'Plants', relLabel: 'local_name' },
        { name: 'plant_name', label: 'Nama Tanaman', type: 'text', required: true },
        { name: 'plant_code', label: 'Nomor / Kode Tanaman (mis. STR-01)', type: 'text', required: true },
        { name: 'plant_condition', label: 'Kondisi Umum Tanaman', type: 'select', options: ['Sangat Sehat', 'Sehat', 'Cukup Baik', 'Kurang Sehat', 'Sakit / Kritis'] },
        { name: 'weather_condition', label: 'Cuaca', type: 'text' },
        { name: 'temperature_c', label: 'Suhu Lingkungan (°C)', type: 'number' },
        { name: 'media_moisture', label: 'Kelembapan Media Tanam', type: 'text' },
        { name: 'growth_phase', label: 'Fase Pertumbuhan', type: 'text' },
        { name: 'height_cm', label: 'Tinggi Tanaman (cm) - opsional', type: 'number' },
        { name: 'leaf_count', label: 'Jumlah Daun (helai) - opsional', type: 'number' },
        { name: 'stem_leaf_condition', label: 'Kondisi / Warna Daun & Batang', type: 'text' },
        { name: 'flower_fruit_condition', label: 'Kondisi Bunga & Buah', type: 'text' },
        { name: 'media_condition', label: 'Kondisi Media Tanam', type: 'text' },
        { name: 'watering_status', label: 'Penyiraman', type: 'text' },
        { name: 'weeding_status', label: 'Penyiangan', type: 'text' },
        { name: 'fertilizing_status', label: 'Pemupukan', type: 'text' },
        { name: 'care_actions', label: 'Tindakan Perawatan', type: 'textarea', full: true },
        { name: 'pest_disease', label: 'Gangguan Hama / Penyakit', type: 'text' },
        { name: 'issues_found', label: 'Kendala yang Ditemukan', type: 'text' },
        { name: 'handling_actions', label: 'Tindakan Penanganan', type: 'textarea', full: true },
        { name: 'progress_notes', label: 'Catatan Perkembangan', type: 'textarea', full: true },
        { name: 'photo_url', label: 'Dokumentasi Foto (URL / Upload Drive)', type: 'image', full: true }
      ]
    },
    Extracurriculars: {
      label: 'Master Ekstrakurikuler',
      columns: ['icon', 'name', 'is_active', 'sort_order'],
      fields: [
        { name: 'name', label: 'Nama Ekstrakurikuler', type: 'text', required: true },
        { name: 'slug', label: 'Slug (otomatis jika kosong)', type: 'text' },
        { name: 'icon', label: 'Ikon Emoji', type: 'text' },
        { name: 'sort_order', label: 'Urutan Tampil', type: 'number' },
        { name: 'description', label: 'Keterangan / Area Taman', type: 'textarea', full: true },
        { name: 'is_active', label: 'Status Aktif (false = Arsip)', type: 'select', options: ['true', 'false'] }
      ]
    },
    Plant_Schedules: {
      label: 'Jadwal Piket Ekskul',
      columns: ['ekskul_name', 'week_label', 'day_name', 'status'],
      fields: [
        { name: 'ekskul_id', label: 'Ekstrakurikuler', type: 'relation', relEntity: 'Extracurriculars', relLabel: 'name', required: true },
        { name: 'ekskul_name', label: 'Nama Ekstrakurikuler', type: 'text' },
        { name: 'week_label', label: 'Label Minggu / Periode', type: 'text', required: true },
        { name: 'day_name', label: 'Hari', type: 'select', options: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], required: true },
        { name: 'day_order', label: 'Urutan Hari (1-6)', type: 'number' },
        { name: 'schedule_date', label: 'Tanggal Jadwal (Opsional)', type: 'date' },
        { name: 'plants_json', label: 'Tanaman yang Dirawat (JSON)', type: 'textarea', full: true },
        { name: 'members_json', label: 'Daftar Anggota Piket (JSON)', type: 'textarea', full: true },
        { name: 'tasks', label: 'Tugas Perawatan', type: 'textarea', full: true },
        { name: 'notes', label: 'Catatan Tambahan', type: 'textarea', full: true },
        { name: 'status', label: 'Status Publikasi', type: 'select', options: ['Published', 'Draft'] }
      ]
    }
  };

  // DOM refs
  const loginView = document.getElementById('loginView');
  const dashboardView = document.getElementById('dashboardView');
  const apiUrlInput = document.getElementById('apiUrlInput');
  const loginForm = document.getElementById('loginForm');
  const loginError = document.getElementById('loginError');
  const adminContent = document.getElementById('adminContent');
  const sectionHeading = document.getElementById('sectionHeading');
  const adminUserBadge = document.getElementById('adminUserBadge');
  const adminSidebar = document.getElementById('adminSidebar');
  const adminModal = document.getElementById('adminModal');
  const adminModalTitle = document.getElementById('adminModalTitle');
  const adminModalBody = document.getElementById('adminModalBody');
  const backupDbBtn = document.getElementById('backupDbBtn');
  const navUsersBtn = document.getElementById('navUsersBtn');

  function showToast(msg, type = 'success') {
    const box = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 4000);
  }

  function openModal(title, html) {
    adminModalTitle.textContent = title;
    adminModalBody.innerHTML = html;
    adminModal.classList.add('open');
  }

  function closeModal() {
    adminModal.classList.remove('open');
    adminModalBody.innerHTML = '';
  }

  function init() {
    const savedApi = API.getApiUrl();
    apiUrlInput.value = savedApi;
    const apiUrlBox = document.getElementById('apiUrlBox');
    const apiUrlNote = document.getElementById('apiUrlConfiguredNote');
    const toggleApiBtn = document.getElementById('toggleApiUrlBtn');

    if (API.hasApiUrl()) {
      apiUrlBox.hidden = true;
      apiUrlNote.hidden = false;
    }
    if (toggleApiBtn) {
      toggleApiBtn.addEventListener('click', () => {
        apiUrlBox.hidden = !apiUrlBox.hidden;
      });
    }
    document.getElementById('adminModalClose').addEventListener('click', closeModal);
    adminModal.addEventListener('click', (e) => { if (e.target === adminModal) closeModal(); });

    document.getElementById('adminMobileMenuBtn').addEventListener('click', () => {
      adminSidebar.classList.toggle('open');
    });

    document.querySelectorAll('.sidebar-btn[data-section]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ADMIN_STATE.activeSection = btn.dataset.section;
        ADMIN_STATE.searchQuery = '';
        ADMIN_STATE.statusFilter = '';
        adminSidebar.classList.remove('open');
        document.querySelectorAll('.sidebar-btn[data-section]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderSection();
      });
    });

    document.getElementById('refreshDataBtn').addEventListener('click', loadAdminData);
    document.getElementById('logoutBtn').addEventListener('click', () => {
      API.clearSession();
      dashboardView.hidden = true;
      loginView.hidden = false;
      showToast('Anda telah keluar dari sesi admin.', 'info');
    });

    backupDbBtn.addEventListener('click', async () => {
      if (!confirm('Buat salinan backup Google Sheets di Google Drive sekarang?')) return;
      try {
        const res = await API.postRequest({ action: 'backupDatabase', token: API.getToken() });
        showToast(res.message || 'Backup berhasil dibuat.');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    loginForm.addEventListener('submit', handleLoginSubmit);

    // Cek sesi yang masih aktif
    const existingToken = API.getToken();
    const existingUser = API.getUser();
    if (existingToken && existingUser && API.hasApiUrl()) {
      ADMIN_STATE.user = existingUser;
      enterDashboard();
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    loginError.hidden = true;
    const urlVal = apiUrlInput.value.trim();
    if (!urlVal) {
      loginError.textContent = 'Masukkan URL Web App Google Apps Script terlebih dahulu.';
      loginError.hidden = false;
      return;
    }
    API.setApiUrl(urlVal);

    const btn = document.getElementById('loginSubmitBtn');
    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
    try {
      const res = await API.postRequest({
        action: 'login',
        username: document.getElementById('loginUsername').value.trim(),
        password: document.getElementById('loginPassword').value
      });
      API.setSession(res.token, res.user);
      ADMIN_STATE.user = res.user;
      enterDashboard();
      showToast('Selamat datang, ' + (res.user.fullName || res.user.username) + '!');
    } catch (err) {
      loginError.textContent = err.message;
      loginError.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Masuk ke Dashboard';
    }
  }

  async function enterDashboard() {
    loginView.hidden = true;
    dashboardView.hidden = false;
    const u = ADMIN_STATE.user || {};
    adminUserBadge.textContent = `Masuk sebagai: ${u.fullName || u.username} (Peran: ${u.role})`;
    backupDbBtn.hidden = u.role !== 'superadmin';
    navUsersBtn.hidden = u.role !== 'superadmin';
    await loadAdminData();
  }

  function applyAdminBranding() {
    const rows = ADMIN_STATE.data.Settings || [];
    const getS = (k, def) => {
      const f = rows.find((r) => r.setting_key === k);
      return (f && f.setting_value) ? f.setting_value : def;
    };
    const siteTitle = getS('site_title', 'RACKETROOT');
    const brandIcon = getS('brand_icon', 'assets/img/brand-logo.jpg');
    const brandImgUrl = (API.normalizeImageUrl || API.sanitizeUrl)(brandIcon);

    const adminBrandEl = document.querySelector('.admin-brand');
    if (adminBrandEl) {
      const iconHtml = brandImgUrl
        ? `<img src="${escapeHtml(brandImgUrl)}" alt="${escapeHtml(siteTitle)}" class="admin-brand-logo">`
        : `<span>${escapeHtml(brandIcon)}</span>`;
      adminBrandEl.innerHTML = `${iconHtml}<span>${escapeHtml(siteTitle)}</span>`;
    }
    const mobileBarTitle = document.querySelector('.mobile-admin-bar strong');
    if (mobileBarTitle) {
      mobileBarTitle.textContent = brandImgUrl ? `${siteTitle} Admin` : `${brandIcon} ${siteTitle} Admin`;
    }
    const u = ADMIN_STATE.user || {};
    const rawName = u.fullName || u.username || 'Admin';
    const dynamicName = rawName.replace(/racketroot/gi, siteTitle);
    adminUserBadge.textContent = `Masuk sebagai: ${dynamicName} (Peran: ${u.role || 'admin'})`;
    document.title = `Dashboard Admin – ${siteTitle}`;
  }

  const ADMIN_CACHE_KEY = 'racketroot_admin_bootstrap_cache';

  async function loadAdminData() {
    let usedCache = false;
    try {
      const cached = JSON.parse(sessionStorage.getItem(ADMIN_CACHE_KEY) || 'null');
      if (cached && cached.data && typeof cached.data === 'object') {
        ADMIN_STATE.data = cached.data;
        applyAdminBranding();
        renderSection();
        usedCache = true;
      }
    } catch (e) {}

    if (!usedCache) {
      adminContent.innerHTML = '<div class="admin-card">Memuat data dari Google Sheets...</div>';
    }

    try {
      const res = await API.postRequest({ action: 'getAdminBootstrap', token: API.getToken() });
      ADMIN_STATE.data = res.data || {};
      try {
        sessionStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: ADMIN_STATE.data }));
      } catch (e) {}
      applyAdminBranding();
      // Jangan menimpa tampilan jika admin sudah berpindah ke modul EcoMarket saat sinkronisasi latar belakang
      if (!(ADMIN_STATE.activeSection && ADMIN_STATE.activeSection.startsWith('EM_'))) {
        renderSection();
      }
    } catch (err) {
      if (!usedCache) {
        showToast(err.message, 'error');
      }
      if (/sesi|token|kedaluwarsa/i.test(err.message)) {
        sessionStorage.removeItem(ADMIN_CACHE_KEY);
        API.clearSession();
        dashboardView.hidden = true;
        loginView.hidden = false;
      }
    }
  }

  function renderSection() {
    const sec = ADMIN_STATE.activeSection;
    if (sec && sec.startsWith('EM_') && window.EcoMarketAdmin) {
      sectionHeading.textContent = 'EcoMarket – ' + sec.replace('EM_', '');
      window.EcoMarketAdmin.renderSection(sec, adminContent);
      return;
    }
    if (sec === 'overview') {
      sectionHeading.textContent = 'Ringkasan Dashboard';
      renderOverview();
      return;
    }
    if (sec === 'Plant_Journals') {
      sectionHeading.textContent = 'Jurnal Pertumbuhan Tanaman';
      window.RacketrootJournal.render(adminContent, ADMIN_STATE.data, {
        openCreateJournal: (plants) => openEntityForm('Plant_Journals', null, plants),
        openEditJournal: (rec, plants) => openEntityForm('Plant_Journals', rec, plants),
        deleteJournal: (id) => handleDelete('Plant_Journals', id)
      });
      return;
    }
    if (sec === 'Settings') {
      sectionHeading.textContent = 'Pengaturan Tampilan, Menu & Situs';
      renderSettingsManager();
      return;
    }
    const schema = ENTITY_SCHEMAS[sec];
    sectionHeading.textContent = schema ? schema.label : sec;
    renderEntityTable(sec);
  }

  async function upsertSetting(key, value, description) {
    const rows = ADMIN_STATE.data.Settings || [];
    const existing = rows.find((r) => r.setting_key === key);
    if (existing) {
      await API.postRequest({
        action: 'updateEntity',
        token: API.getToken(),
        entity: 'Settings',
        id: existing.id,
        payload: { setting_key: key, setting_value: value, description: description || existing.description || '' }
      });
    } else {
      await API.postRequest({
        action: 'createEntity',
        token: API.getToken(),
        entity: 'Settings',
        payload: { setting_key: key, setting_value: value, description: description || '' }
      });
    }
  }

  function renderSettingsManager() {
    const rows = ADMIN_STATE.data.Settings || [];
    const getVal = (k, def) => {
      const f = rows.find((r) => r.setting_key === k);
      return f ? f.setting_value : def;
    };

    const defaultMenus = [
      { id: 'beranda', label: 'Beranda', icon: '🏠', target: 'beranda', group: '' },
      { id: 'ensiklopedia', label: 'Ensiklopedia Tanaman', icon: '🪴', target: 'ensiklopedia', group: '' },
      { id: 'budidaya', label: 'Panduan Budidaya', icon: '📋', target: 'budidaya', group: '' },
      { id: 'multimedia', label: 'Galeri Multimedia', icon: '🎬', target: 'multimedia', group: '' },
      { id: 'jurnal', label: 'Jurnal Pertumbuhan', icon: '📓', target: 'jurnal', group: '' },
      { id: 'jadwal', label: 'Jadwal Piket Ekskul', icon: '🏸', target: 'jadwal', group: '' },
      { id: 'ecomarket', label: 'EcoMarket', icon: '🛒', target: 'ecomarket', group: '' },
      { id: 'artikel', label: 'Artikel & Info', icon: '📰', target: 'artikel', group: 'PENGETAHUAN' },
      { id: 'tentang', label: 'Tentang Aplikasi', icon: 'ℹ️', target: 'tentang', group: 'PENGETAHUAN' }
    ];

    let menus = defaultMenus;
    try {
      const raw = getVal('nav_menus', '');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) menus = parsed;
      }
    } catch (e) {}

    adminContent.innerHTML = `
      <div class="admin-card">
        <h3 style="margin-top:0;color:var(--green-dark)">🎨 Pengaturan Brand, Sambutan Topbar, Footer &amp; Kartu Sidebar</h3>
        <form id="brandSettingsForm" class="form-grid">
          <div class="form-group">
            <label>Nama Brand (Sidebar Publik &amp; Portal Admin)</label>
            <input type="text" name="site_title" class="input-control" value="${escapeHtml(getVal('site_title', 'RACKETROOT'))}" required>
          </div>
          <div class="form-group">
            <label>Logo / Ikon Brand (URL Gambar, Upload, atau Emoji)</label>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span id="brandLogoPreviewWrap" class="brand-logo-preview-circle"></span>
              <input type="text" name="brand_icon" id="brandIconInput" class="input-control" style="flex:1;min-width:150px" value="${escapeHtml(getVal('brand_icon', 'assets/img/brand-logo.jpg'))}" placeholder="assets/img/brand-logo.jpg atau URL gambar...">
              <label class="btn btn-outline" style="padding:8px 12px;min-height:42px;cursor:pointer;white-space:nowrap">
                📤 Upload Logo
                <input type="file" accept="image/*" id="brandLogoUploadInput" style="display:none">
              </label>
            </div>
          </div>
          <div class="form-group">
            <label>Judul Sambutan (Topbar)</label>
            <input type="text" name="topbar_greeting" class="input-control" value="${escapeHtml(getVal('topbar_greeting', 'Selamat Datang di RACKETROOT'))}" required>
          </div>
          <div class="form-group">
            <label>Subjudul (Topbar)</label>
            <input type="text" name="site_subtitle" class="input-control" value="${escapeHtml(getVal('site_subtitle', 'Ensiklopedia Digital Tanaman & Edukasi Botani'))}" required>
          </div>
          <div class="form-group full">
            <label>Teks Footer Halaman Publik (kosongkan untuk otomatis memakai Brand + Subjudul)</label>
            <input type="text" name="footer_text" class="input-control" value="${escapeHtml(getVal('footer_text', ''))}" placeholder="🌱 RACKETROOT • Ensiklopedia Digital Tanaman & Jurnal Pertumbuhan">
          </div>
          <div class="form-group">
            <label>Judul Kartu Bawah Sidebar</label>
            <input type="text" name="sidebar_card_title" class="input-control" value="${escapeHtml(getVal('sidebar_card_title', 'Panel Admin & Jurnal'))}">
          </div>
          <div class="form-group">
            <label>Teks Tombol Kartu Sidebar</label>
            <input type="text" name="sidebar_card_btn" class="input-control" value="${escapeHtml(getVal('sidebar_card_btn', 'Buka Dashboard'))}">
          </div>
          <div class="form-group full">
            <label>Deskripsi Kartu Bawah Sidebar</label>
            <input type="text" name="sidebar_card_desc" class="input-control" value="${escapeHtml(getVal('sidebar_card_desc', 'Kelola data tanaman, multimedia, dan jurnal pertumbuhan harian.'))}">
          </div>
          <div class="form-group full" style="flex-direction:row;justify-content:flex-end">
            <button type="submit" class="btn btn-berry">💾 Simpan Pengaturan Tampilan</button>
          </div>
        </form>
      </div>

      <div class="admin-card">
        <h3 style="margin-top:0;color:var(--green-dark)">ℹ️ Pengaturan Konten Menu Tentang Aplikasi</h3>
        <form id="aboutSettingsForm" class="form-grid">
          <div class="form-group">
            <label>Judul Halaman Tentang</label>
            <input type="text" name="about_title" class="input-control" value="${escapeHtml(getVal('about_title', 'Tentang ' + getVal('site_title', 'RACKETROOT')))}" required>
          </div>
          <div class="form-group">
            <label>Institusi / Profil Pengembang</label>
            <input type="text" name="institution_name" class="input-control" value="${escapeHtml(getVal('institution_name', 'Program Pendidikan Koding & Kecerdasan Artifisial (KKA) Jenjang SMA'))}" required>
          </div>
          <div class="form-group full">
            <label>Tujuan Pengembangan</label>
            <textarea name="about_purpose" class="input-control" required>${escapeHtml(getVal('about_purpose', ''))}</textarea>
          </div>
          <div class="form-group full">
            <label>Deskripsi Teknologi &amp; Arsitektur</label>
            <textarea name="tech_stack_info" class="input-control">${escapeHtml(getVal('tech_stack_info', 'Frontend HTML5/CSS3/JS (GitHub Pages), Backend Google Apps Script, Database Google Sheets (12 Sheet), Media Google Drive & YouTube/Multi-Platform Embed.'))}</textarea>
          </div>
          <div class="form-group full" style="flex-direction:row;justify-content:flex-end">
            <button type="submit" class="btn btn-berry">💾 Simpan Konten Tentang Aplikasi</button>
          </div>
        </form>
      </div>

      <div class="admin-card">
        <h3 style="margin-top:0;color:var(--green-dark)">🖼️ Pengaturan Hero Banner Beranda</h3>
        <form id="heroSettingsForm" class="form-grid">
          <div class="form-group full">
            <label>Judul Utama Hero Banner</label>
            <input type="text" name="hero_title" class="input-control" value="${escapeHtml(getVal('hero_title', 'Jelajahi Dunia Tanaman Secara Ilmiah & Interaktif'))}" required>
          </div>
          <div class="form-group full">
            <label>Deskripsi Hero Banner</label>
            <textarea name="hero_description" class="input-control" required>${escapeHtml(getVal('hero_description', getVal('about_purpose', 'Media pembelajaran botani, klasifikasi ilmiah, panduan budidaya bertahap, serta jurnal pertumbuhan tanaman.')))}</textarea>
          </div>
          <div class="form-group full">
            <label>Gambar Latar Hero Banner (URL atau Upload Drive; kosongkan untuk otomatis mengikuti tanaman unggulan)</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <input type="url" name="hero_image_url" id="heroBgUrlInput" class="input-control" style="flex:1" placeholder="https://..." value="${escapeHtml(getVal('hero_image_url', ''))}">
              <label class="btn btn-outline" style="padding:8px 14px;min-height:42px;cursor:pointer">
                📤 Upload ke Drive
                <input type="file" accept="image/*" id="heroBgUploadInput" style="display:none">
              </label>
            </div>
          </div>
          <div class="form-group">
            <label>Teks Tombol Utama</label>
            <input type="text" name="hero_btn_primary_text" class="input-control" value="${escapeHtml(getVal('hero_btn_primary_text', '🍓 Jelajahi Ensiklopedia'))}">
          </div>
          <div class="form-group">
            <label>Target Tombol Utama</label>
            <select name="hero_btn_primary_target" class="input-control">
              <option value="ensiklopedia" ${getVal('hero_btn_primary_target', 'ensiklopedia') === 'ensiklopedia' ? 'selected' : ''}>Ensiklopedia</option>
              <option value="budidaya" ${getVal('hero_btn_primary_target', 'ensiklopedia') === 'budidaya' ? 'selected' : ''}>Panduan Budidaya</option>
              <option value="multimedia" ${getVal('hero_btn_primary_target', 'ensiklopedia') === 'multimedia' ? 'selected' : ''}>Galeri Multimedia</option>
              <option value="artikel" ${getVal('hero_btn_primary_target', 'ensiklopedia') === 'artikel' ? 'selected' : ''}>Artikel</option>
            </select>
          </div>
          <div class="form-group">
            <label>Teks Tombol Kedua</label>
            <input type="text" name="hero_btn_secondary_text" class="input-control" value="${escapeHtml(getVal('hero_btn_secondary_text', '🌱 Panduan Budidaya'))}">
          </div>
          <div class="form-group">
            <label>Target Tombol Kedua</label>
            <select name="hero_btn_secondary_target" class="input-control">
              <option value="budidaya" ${getVal('hero_btn_secondary_target', 'budidaya') === 'budidaya' ? 'selected' : ''}>Panduan Budidaya</option>
              <option value="ensiklopedia" ${getVal('hero_btn_secondary_target', 'budidaya') === 'ensiklopedia' ? 'selected' : ''}>Ensiklopedia</option>
              <option value="multimedia" ${getVal('hero_btn_secondary_target', 'budidaya') === 'multimedia' ? 'selected' : ''}>Galeri Multimedia</option>
              <option value="artikel" ${getVal('hero_btn_secondary_target', 'budidaya') === 'artikel' ? 'selected' : ''}>Artikel</option>
            </select>
          </div>
          <div class="form-group full" style="flex-direction:row;justify-content:flex-end">
            <button type="submit" class="btn btn-berry">💾 Simpan Hero Banner</button>
          </div>
        </form>
      </div>

      <div class="admin-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <div>
            <h3 style="margin:0;color:var(--green-dark)">🧭 Kelola Menu Navigasi Sidebar</h3>
            <small style="color:var(--text-muted)">Tambah, edit nama/ikon, atau hapus menu yang tampil di sidebar halaman publik.</small>
          </div>
          <button type="button" id="addNavMenuBtn" class="btn btn-outline">+ Tambah Menu</button>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Ikon</th>
                <th>Nama Menu</th>
                <th>Target Halaman / URL</th>
                <th>Grup (Opsional)</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="navMenuTableBody"></tbody>
          </table>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:14px">
          <button type="button" id="saveNavMenusBtn" class="btn btn-berry">💾 Simpan Daftar Menu</button>
        </div>
      </div>

      <div class="admin-card">
        <h3 style="margin-top:0;color:var(--green-dark)">🌿 Pengaturan Popup Selamat Datang &amp; Kutipan Inspiratif</h3>
        <form id="welcomePopupSettingsForm" class="form-grid" style="margin-bottom:18px">
          <div class="form-group">
            <label>Status Popup Selamat Datang</label>
            <select name="welcome_popup_enabled" class="input-control">
              <option value="true" ${String(getVal('welcome_popup_enabled', 'true')).toLowerCase() !== 'false' ? 'selected' : ''}>Aktif (Tampil 1x per sesi kunjungan)</option>
              <option value="false" ${String(getVal('welcome_popup_enabled', 'true')).toLowerCase() === 'false' ? 'selected' : ''}>Nonaktif (Tidak ditampilkan)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Judul Popup</label>
            <input type="text" name="welcome_popup_title" class="input-control" value="${escapeHtml(getVal('welcome_popup_title', (window.RacketrootWelcome && window.RacketrootWelcome.DEFAULT_TITLE) || 'Selamat Datang di RACKETROOT!'))}" required>
          </div>
          <div class="form-group full">
            <label>Pesan Sambutan</label>
            <textarea name="welcome_popup_message" class="input-control" rows="2" required>${escapeHtml(getVal('welcome_popup_message', (window.RacketrootWelcome && window.RacketrootWelcome.DEFAULT_MESSAGE) || ''))}</textarea>
          </div>
          <div class="form-group full" style="flex-direction:row;justify-content:flex-end">
            <button type="submit" class="btn btn-berry">💾 Simpan Pengaturan Popup</button>
          </div>
        </form>

        <div style="border-top:1px solid var(--border-color);padding-top:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px">
            <div>
              <h4 style="margin:0;color:var(--green-dark)">💬 Koleksi Kutipan Inspiratif (<span id="quoteCountBadge">0</span>)</h4>
              <small style="color:var(--text-muted)">Ditampilkan acak tanpa pengulangan berturut-turut saat popup muncul.</small>
            </div>
            <button type="button" id="addQuoteFormBtn" class="btn btn-outline">+ Tambah Kutipan</button>
          </div>

          <form id="quoteEditorForm" class="journal-code-history-box" style="margin-bottom:14px" hidden>
            <input type="hidden" id="qEditIdx" value="-1">
            <div class="form-grid">
              <div class="form-group full">
                <label>Teks Kutipan *</label>
                <textarea id="qTextInp" class="input-control" rows="2" placeholder="Masukkan teks kutipan atau parafrasa pemikiran..." required></textarea>
              </div>
              <div class="form-group">
                <label>Tokoh / Sumber *</label>
                <input type="text" id="qSourceInp" class="input-control" placeholder="mis. Ibnu Sina, QS. Al-A'raf: 56, John Muir" required>
              </div>
              <div class="form-group">
                <label>Kategori</label>
                <select id="qCategoryInp" class="input-control">
                  ${((window.RacketrootWelcome && window.RacketrootWelcome.CATEGORIES) || ['Ekologi & Lingkungan', 'Filsafat Islam', 'Nilai Islam', 'Filsafat & Ilmu Pengetahuan']).map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Jenis Kutipan</label>
                <select id="qTypeInp" class="input-control">
                  ${((window.RacketrootWelcome && window.RacketrootWelcome.QUOTE_TYPES) || ['Asli', 'Terjemahan', 'Parafrasa Pemikiran']).map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Status</label>
                <select id="qActiveInp" class="input-control">
                  <option value="true">Aktif</option>
                  <option value="false">Nonaktif</option>
                </select>
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px">
              <button type="button" id="qCancelEditBtn" class="btn btn-outline" style="padding:7px 14px;min-height:36px">Batal</button>
              <button type="submit" class="btn btn-berry" style="padding:7px 16px;min-height:36px">💾 Simpan Kutipan</button>
            </div>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Kutipan &amp; Sumber</th>
                  <th>Kategori &amp; Jenis</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="welcomeQuotesTableBody"></tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="admin-card">
        <h3 style="margin-top:0;color:var(--green-dark)">🛒 Pengaturan EcoMarket (Marketplace Kewirausahaan Sekolah)</h3>
        <p style="font-size:0.86rem;color:var(--text-muted);margin-top:-6px;margin-bottom:14px">
          Ubah nama toko, banner, kategori produk, rekening pembayaran, lokasi ambil di sekolah, dan ongkir secara dinamis.
        </p>
        <form id="ecomarketSettingsForm" class="form-grid">
          <div class="form-group">
            <label>Nama Toko EcoMarket</label>
            <input type="text" name="em_store_name" class="input-control" value="${escapeHtml(getVal('em_store_name', 'EcoMarket – Marketplace Kewirausahaan Sekolah'))}" required>
          </div>
          <div class="form-group">
            <label>Biaya Pengiriman Standar (Rp)</label>
            <input type="number" name="em_default_shipping_cost" class="input-control" min="0" value="${escapeHtml(getVal('em_default_shipping_cost', '5000'))}">
          </div>
          <div class="form-group full">
            <label>Subjudul / Deskripsi Banner EcoMarket</label>
            <textarea name="em_hero_subtitle" class="input-control" rows="2">${escapeHtml(getVal('em_hero_subtitle', 'Produk pupuk organik hasil produksi murid, hasil pertanian, olahan, dan karya kewirausahaan SMAN 2 Ciamis.'))}</textarea>
          </div>
          <div class="form-group full">
            <label>Daftar Kategori Produk (pisahkan dengan koma)</label>
            <input type="text" name="em_categories" class="input-control" value="${escapeHtml(getVal('em_categories', 'Pupuk Organik,Hasil Pertanian,Produk Olahan,Produk Kerajinan,Produk Kewirausahaan Murid,Produk Lainnya'))}">
          </div>
          <div class="form-group">
            <label>Metode Pembayaran Manual (pisahkan dengan koma)</label>
            <input type="text" name="em_payment_methods" class="input-control" value="${escapeHtml(getVal('em_payment_methods', 'Transfer Bank,QRIS,E-Wallet,Tunai di Sekolah'))}">
          </div>
          <div class="form-group">
            <label>Nomor WhatsApp Pengelola / Koperasi (opsional)</label>
            <input type="text" name="em_whatsapp_contact" class="input-control" placeholder="08xxxxxxxxxx" value="${escapeHtml(getVal('em_whatsapp_contact', ''))}">
          </div>
          <div class="form-group full">
            <label>Informasi Rekening / Tujuan Pembayaran Manual</label>
            <input type="text" name="em_bank_info" class="input-control" value="${escapeHtml(getVal('em_bank_info', 'Bank BRI - 0123-01-000456-50-1 a.n. Koperasi SMAN 2 Ciamis'))}">
          </div>
          <div class="form-group full">
            <label>Lokasi Pengambilan di Sekolah (pisahkan dengan koma)</label>
            <input type="text" name="em_pickup_locations" class="input-control" value="${escapeHtml(getVal('em_pickup_locations', 'Koperasi Sekolah,Greenhouse SMAN 2 Ciamis,Pos Satpam Utama'))}">
          </div>
          <div class="form-group full" style="flex-direction:row;justify-content:flex-end">
            <button type="submit" class="btn btn-berry">💾 Simpan Pengaturan EcoMarket</button>
          </div>
        </form>
      </div>

      <div id="rawSettingsWrap"></div>
    `;

    function renderMenuRows() {
      const tbody = document.getElementById('navMenuTableBody');
      tbody.innerHTML = menus.map((m, idx) => `
        <tr>
          <td style="width:76px"><input type="text" class="input-control" data-midx="${idx}" data-mfield="icon" value="${escapeHtml(m.icon || '📄')}" style="width:64px;text-align:center"></td>
          <td><input type="text" class="input-control" data-midx="${idx}" data-mfield="label" value="${escapeHtml(m.label)}" style="width:100%"></td>
          <td>
            <select class="input-control" data-midx="${idx}" data-mfield="target" style="width:100%">
              <option value="beranda" ${m.target === 'beranda' ? 'selected' : ''}>beranda (Beranda)</option>
              <option value="ensiklopedia" ${m.target === 'ensiklopedia' ? 'selected' : ''}>ensiklopedia (Ensiklopedia)</option>
              <option value="budidaya" ${m.target === 'budidaya' ? 'selected' : ''}>budidaya (Panduan Budidaya)</option>
              <option value="multimedia" ${m.target === 'multimedia' ? 'selected' : ''}>multimedia (Galeri Multimedia)</option>
              <option value="jurnal" ${m.target === 'jurnal' ? 'selected' : ''}>jurnal (Jurnal Pertumbuhan)</option>
              <option value="jadwal" ${m.target === 'jadwal' ? 'selected' : ''}>jadwal (Jadwal Piket Ekskul)</option>
              <option value="artikel" ${m.target === 'artikel' ? 'selected' : ''}>artikel (Artikel &amp; Info)</option>
              <option value="tentang" ${m.target === 'tentang' ? 'selected' : ''}>tentang (Tentang Aplikasi)</option>
            </select>
          </td>
          <td><input type="text" class="input-control" data-midx="${idx}" data-mfield="group" value="${escapeHtml(m.group || '')}" placeholder="mis. PENGETAHUAN" style="width:100%"></td>
          <td><button type="button" class="btn-sm del" data-mdel="${idx}">Hapus</button></td>
        </tr>
      `).join('');

      tbody.querySelectorAll('[data-midx]').forEach((inp) => {
        inp.addEventListener('input', () => {
          menus[Number(inp.dataset.midx)][inp.dataset.mfield] = inp.value;
        });
      });
      tbody.querySelectorAll('[data-mdel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (menus.length <= 1) {
            showToast('Minimal harus ada 1 menu navigasi.', 'error');
            return;
          }
          menus.splice(Number(btn.dataset.mdel), 1);
          renderMenuRows();
        });
      });
    }

    renderMenuRows();

    document.getElementById('addNavMenuBtn').addEventListener('click', () => {
      menus.push({ id: 'menu-' + Date.now(), label: 'Menu Baru', icon: '🌿', target: 'ensiklopedia', group: '' });
      renderMenuRows();
    });

    document.getElementById('saveNavMenusBtn').addEventListener('click', async () => {
      try {
        await upsertSetting('nav_menus', JSON.stringify(menus), 'Konfigurasi JSON menu navigasi sidebar publik');
        API.invalidatePublicCache();
        showToast('Daftar menu navigasi berhasil disimpan ke Google Sheets.');
        await loadAdminData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('brandSettingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await upsertSetting('site_title', fd.get('site_title'), 'Nama brand aplikasi');
        await upsertSetting('brand_icon', fd.get('brand_icon'), 'Logo / ikon brand (gambar atau emoji)');
        await upsertSetting('topbar_greeting', fd.get('topbar_greeting'), 'Judul sambutan topbar');
        await upsertSetting('site_subtitle', fd.get('site_subtitle'), 'Subjudul topbar');
        await upsertSetting('footer_text', fd.get('footer_text'), 'Teks footer halaman publik');
        await upsertSetting('sidebar_card_title', fd.get('sidebar_card_title'), 'Judul kartu sidebar');
        await upsertSetting('sidebar_card_btn', fd.get('sidebar_card_btn'), 'Tombol kartu sidebar');
        await upsertSetting('sidebar_card_desc', fd.get('sidebar_card_desc'), 'Deskripsi kartu sidebar');
        API.invalidatePublicCache();
        showToast('Pengaturan tampilan berhasil disimpan ke Google Sheets.');
        await loadAdminData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('aboutSettingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await upsertSetting('about_title', fd.get('about_title'), 'Judul halaman Tentang Aplikasi');
        await upsertSetting('institution_name', fd.get('institution_name'), 'Institusi pengembang');
        await upsertSetting('about_purpose', fd.get('about_purpose'), 'Tujuan pengembangan aplikasi');
        await upsertSetting('tech_stack_info', fd.get('tech_stack_info'), 'Deskripsi teknologi dan arsitektur');
        API.invalidatePublicCache();
        showToast('Konten Tentang Aplikasi berhasil disimpan ke Google Sheets.');
        await loadAdminData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    const emSettingsForm = document.getElementById('ecomarketSettingsForm');
    if (emSettingsForm) {
      emSettingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const btn = e.target.querySelector('button[type="submit"]');
        if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
        try {
          await upsertSetting('em_store_name', fd.get('em_store_name'), 'Nama toko EcoMarket');
          await upsertSetting('em_hero_subtitle', fd.get('em_hero_subtitle'), 'Subjudul banner EcoMarket');
          await upsertSetting('em_categories', fd.get('em_categories'), 'Daftar kategori produk EcoMarket');
          await upsertSetting('em_payment_methods', fd.get('em_payment_methods'), 'Metode pembayaran manual EcoMarket');
          await upsertSetting('em_bank_info', fd.get('em_bank_info'), 'Info rekening pembayaran EcoMarket');
          await upsertSetting('em_pickup_locations', fd.get('em_pickup_locations'), 'Lokasi pengambilan barang EcoMarket');
          await upsertSetting('em_default_shipping_cost', fd.get('em_default_shipping_cost'), 'Biaya pengiriman standar EcoMarket');
          await upsertSetting('em_whatsapp_contact', fd.get('em_whatsapp_contact'), 'Nomor WhatsApp pengelola EcoMarket');
          API.invalidatePublicCache();
          try {
            sessionStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: ADMIN_STATE.data }));
            sessionStorage.removeItem('racketroot_em_catalog_cache');
          } catch (errCache) {}
          showToast('Pengaturan EcoMarket berhasil disimpan!');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = '💾 Simpan Pengaturan EcoMarket'; }
        }
      });
    }

    const brandIconInp = document.getElementById('brandIconInput');
    const brandPreviewWrap = document.getElementById('brandLogoPreviewWrap');
    const brandLogoUpload = document.getElementById('brandLogoUploadInput');
    const updateBrandLogoPreview = (val) => {
      if (!brandPreviewWrap) return;
      const imgUrl = (API.normalizeImageUrl || API.sanitizeUrl)(val);
      if (imgUrl) {
        brandPreviewWrap.innerHTML = `<img src="${escapeHtml(imgUrl)}" alt="Logo">`;
      } else {
        brandPreviewWrap.textContent = String(val || '🌱').slice(0, 4);
      }
    };
    if (brandIconInp) {
      updateBrandLogoPreview(brandIconInp.value);
      brandIconInp.addEventListener('input', () => updateBrandLogoPreview(brandIconInp.value));
    }
    if (brandLogoUpload) {
      brandLogoUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > (window.RACKETROOT_CONFIG.MAX_IMAGE_SIZE_BYTES || 3145728)) {
          showToast('Ukuran gambar maksimal 3 MB.', 'error');
          return;
        }
        showToast('Mengunggah logo brand ke Google Drive...', 'info');
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const up = await API.postRequest({
              action: 'uploadImage',
              token: API.getToken(),
              fileName: file.name,
              mimeType: file.type,
              base64Data: reader.result
            });
            brandIconInp.value = up.data.url;
            updateBrandLogoPreview(up.data.url);
            showToast('Logo brand berhasil diunggah. Klik "Simpan Pengaturan Tampilan" untuk menerapkan.');
          } catch (err) {
            showToast(err.message, 'error');
          }
        };
        reader.readAsDataURL(file);
      });
    }

    const heroBgUpload = document.getElementById('heroBgUploadInput');
    if (heroBgUpload) {
      heroBgUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > (window.RACKETROOT_CONFIG.MAX_IMAGE_SIZE_BYTES || 3145728)) {
          showToast('Ukuran gambar maksimal 3 MB.', 'error');
          return;
        }
        showToast('Mengunggah gambar hero ke Google Drive...', 'info');
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const up = await API.postRequest({
              action: 'uploadImage',
              token: API.getToken(),
              fileName: file.name,
              mimeType: file.type,
              base64Data: reader.result
            });
            document.getElementById('heroBgUrlInput').value = up.data.url;
            showToast('Gambar hero berhasil diunggah ke Google Drive.');
          } catch (err) {
            showToast(err.message, 'error');
          }
        };
        reader.readAsDataURL(file);
      });
    }

    document.getElementById('heroSettingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await upsertSetting('hero_title', fd.get('hero_title'), 'Judul hero banner beranda');
        await upsertSetting('hero_description', fd.get('hero_description'), 'Deskripsi hero banner beranda');
        await upsertSetting('hero_image_url', fd.get('hero_image_url'), 'Gambar latar hero banner');
        await upsertSetting('hero_btn_primary_text', fd.get('hero_btn_primary_text'), 'Teks tombol utama hero');
        await upsertSetting('hero_btn_primary_target', fd.get('hero_btn_primary_target'), 'Target tombol utama hero');
        await upsertSetting('hero_btn_secondary_text', fd.get('hero_btn_secondary_text'), 'Teks tombol kedua hero');
        await upsertSetting('hero_btn_secondary_target', fd.get('hero_btn_secondary_target'), 'Target tombol kedua hero');
        API.invalidatePublicCache();
        showToast('Pengaturan Hero Banner berhasil disimpan ke Google Sheets.');
        await loadAdminData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Pengaturan Popup Selamat Datang & Kutipan Inspiratif
    const W = window.RacketrootWelcome;
    let quotesList = W ? W.parseQuotes(getVal('welcome_popup_quotes', '')) : [];
    const quoteFormEl = document.getElementById('quoteEditorForm');
    const qEditIdxInp = document.getElementById('qEditIdx');
    const qTextInp = document.getElementById('qTextInp');
    const qSourceInp = document.getElementById('qSourceInp');
    const qCategoryInp = document.getElementById('qCategoryInp');
    const qTypeInp = document.getElementById('qTypeInp');
    const qActiveInp = document.getElementById('qActiveInp');

    async function persistQuotes(successMsg) {
      await upsertSetting('welcome_popup_quotes', JSON.stringify(quotesList), 'Koleksi kutipan inspiratif popup selamat datang');
      API.invalidatePublicCache();
      showToast(successMsg);
      renderQuotesTable();
    }

    function renderQuotesTable() {
      const tbody = document.getElementById('welcomeQuotesTableBody');
      const countEl = document.getElementById('quoteCountBadge');
      if (countEl) countEl.textContent = String(quotesList.length);
      if (!tbody) return;
      tbody.innerHTML = quotesList.length ? quotesList.map((q, idx) => `
        <tr>
          <td style="max-width:340px">
            <div style="font-size:0.86rem;font-style:italic">“${escapeHtml(q.text)}”</div>
            <small style="color:var(--green-dark);font-weight:700">— ${escapeHtml(q.source || '-')}</small>
          </td>
          <td>
            <span class="badge">${escapeHtml(q.category)}</span><br>
            <small style="color:var(--text-muted)">${escapeHtml(q.quote_type || 'Terjemahan')}</small>
          </td>
          <td>
            <span class="status-pill ${q.active ? 'status-published' : 'status-draft'}">${q.active ? 'Aktif' : 'Nonaktif'}</span>
          </td>
          <td>
            <div class="action-btns">
              <button type="button" class="btn-sm edit" data-qedit="${idx}">Edit</button>
              <button type="button" class="btn-sm" data-qtoggle="${idx}">${q.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
              <button type="button" class="btn-sm del" data-qdel="${idx}">Hapus</button>
            </div>
          </td>
        </tr>
      `).join('') : '<tr><td colspan="4">Belum ada kutipan tersimpan.</td></tr>';

      tbody.querySelectorAll('[data-qedit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.qedit);
          const item = quotesList[idx];
          if (!item) return;
          qEditIdxInp.value = String(idx);
          qTextInp.value = item.text || '';
          qSourceInp.value = item.source || '';
          qCategoryInp.value = item.category || 'Ekologi & Lingkungan';
          qTypeInp.value = item.quote_type || 'Terjemahan';
          qActiveInp.value = item.active ? 'true' : 'false';
          quoteFormEl.hidden = false;
          qTextInp.focus();
        });
      });

      tbody.querySelectorAll('[data-qtoggle]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const idx = Number(btn.dataset.qtoggle);
          if (!quotesList[idx]) return;
          quotesList[idx].active = !quotesList[idx].active;
          try {
            await persistQuotes(`Kutipan ${quotesList[idx].active ? 'diaktifkan' : 'dinonaktifkan'}.`);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      tbody.querySelectorAll('[data-qdel]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const idx = Number(btn.dataset.qdel);
          if (!confirm('Hapus kutipan ini?')) return;
          quotesList.splice(idx, 1);
          try {
            await persistQuotes('Kutipan berhasil dihapus.');
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    }

    renderQuotesTable();

    document.getElementById('addQuoteFormBtn').addEventListener('click', () => {
      qEditIdxInp.value = '-1';
      qTextInp.value = '';
      qSourceInp.value = '';
      qCategoryInp.selectedIndex = 0;
      qTypeInp.selectedIndex = 0;
      qActiveInp.value = 'true';
      quoteFormEl.hidden = false;
      qTextInp.focus();
    });

    document.getElementById('qCancelEditBtn').addEventListener('click', () => {
      quoteFormEl.hidden = true;
    });

    quoteFormEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idx = Number(qEditIdxInp.value);
      const item = {
        id: idx >= 0 && quotesList[idx] ? quotesList[idx].id : ('QT-' + Date.now().toString(36).toUpperCase()),
        text: qTextInp.value.trim(),
        source: qSourceInp.value.trim(),
        category: qCategoryInp.value,
        quote_type: qTypeInp.value,
        active: qActiveInp.value === 'true'
      };
      if (idx >= 0 && quotesList[idx]) {
        quotesList[idx] = item;
      } else {
        quotesList.unshift(item);
      }
      try {
        await persistQuotes(idx >= 0 ? 'Kutipan berhasil diperbarui.' : 'Kutipan baru berhasil ditambahkan.');
        quoteFormEl.hidden = true;
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('welcomePopupSettingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await upsertSetting('welcome_popup_enabled', fd.get('welcome_popup_enabled'), 'Aktifkan/nonaktifkan popup selamat datang');
        await upsertSetting('welcome_popup_title', fd.get('welcome_popup_title'), 'Judul popup selamat datang');
        await upsertSetting('welcome_popup_message', fd.get('welcome_popup_message'), 'Pesan sambutan popup selamat datang');
        API.invalidatePublicCache();
        showToast('Pengaturan Popup Selamat Datang berhasil disimpan ke Google Sheets.');
        await loadAdminData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  function renderOverview() {
    const d = ADMIN_STATE.data;
    const cards = [
      { icon: '🪴', label: 'Tanaman', count: (d.Plants || []).length, sec: 'Plants' },
      { icon: '📓', label: 'Catatan Jurnal', count: (d.Plant_Journals || []).length, sec: 'Plant_Journals' },
      { icon: '📋', label: 'Panduan Budidaya', count: (d.Cultivation_Guides || []).length, sec: 'Cultivation_Guides' },
      { icon: '📰', label: 'Artikel Edukasi', count: (d.Articles || []).length, sec: 'Articles' },
      { icon: '🖼️', label: 'Infografis', count: (d.Infographics || []).length, sec: 'Infographics' },
      { icon: '🎬', label: 'Video Edukasi', count: (d.Videos || []).length, sec: 'Videos' },
      { icon: '📸', label: 'Galeri Foto', count: (d.Gallery || []).length, sec: 'Gallery' },
      { icon: '📚', label: 'Referensi Ilmiah', count: (d.References || []).length, sec: 'References' }
    ];

    adminContent.innerHTML = `
      <div class="stats-grid" style="margin-top:0;margin-bottom:20px">
        ${cards.map((c) => `
          <div class="stat-card" style="cursor:pointer" data-jump-sec="${c.sec}">
            <div class="stat-icon">${c.icon}</div>
            <div>
              <div class="stat-value">${c.count}</div>
              <div class="stat-label">${c.label}</div>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="admin-card">
        <h3 style="margin-top:0;color:var(--green-dark)">🔒 Keamanan Akun &amp; Konfigurasi</h3>
        <p style="color:var(--text-muted)">Disarankan mengganti password default segera setelah instalasi pertama.</p>
        <button id="openChangePwdBtn" class="btn btn-outline">Ubah Password Saya</button>
      </div>
    `;

    adminContent.querySelectorAll('[data-jump-sec]').forEach((el) => {
      el.addEventListener('click', () => {
        const btn = document.querySelector(`.sidebar-btn[data-section="${el.dataset.jumpSec}"]`);
        if (btn) btn.click();
      });
    });
    document.getElementById('openChangePwdBtn').addEventListener('click', openChangePasswordModal);
  }

  function renderEntityTable(entity) {
    const schema = ENTITY_SCHEMAS[entity];
    const rows = ADMIN_STATE.data[entity] || [];
    const q = ADMIN_STATE.searchQuery.toLowerCase();

    const filtered = rows.filter((r) => {
      const mStatus = !ADMIN_STATE.statusFilter || String(r.status || '') === ADMIN_STATE.statusFilter;
      const mSearch = !q || JSON.stringify(r).toLowerCase().includes(q);
      return mStatus && mSearch;
    });

    adminContent.innerHTML = `
      <div class="admin-card" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center">
        <div style="display:flex;flex-wrap:wrap;gap:10px;flex:1">
          <input type="search" id="entitySearchInput" class="input-control" style="flex:1;min-width:200px" placeholder="Cari ${escapeHtml(schema.label)}..." value="${escapeHtml(ADMIN_STATE.searchQuery)}">
          ${entity !== 'Settings' && entity !== 'Admin_Users' ? `
            <select id="entityStatusFilter" class="input-control">
              <option value="">Semua Status</option>
              <option value="Published" ${ADMIN_STATE.statusFilter === 'Published' ? 'selected' : ''}>Published</option>
              <option value="Draft" ${ADMIN_STATE.statusFilter === 'Draft' ? 'selected' : ''}>Draft</option>
            </select>
          ` : ''}
        </div>
        <button id="addNewEntityBtn" class="btn btn-berry">+ Tambah ${escapeHtml(schema.label)}</button>
      </div>

      <div class="admin-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                ${schema.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map((r) => `
                <tr>
                  <td><small>${escapeHtml(r.id)}</small></td>
                  ${schema.columns.map((c) => {
                    const val = r[c];
                    if (c === 'status') {
                      const cls = String(val).toLowerCase() === 'published' ? 'status-published' : 'status-draft';
                      return `<td><span class="status-pill ${cls}">${escapeHtml(val || 'Draft')}</span></td>`;
                    }
                    return `<td>${escapeHtml(val)}</td>`;
                  }).join('')}
                  <td>
                    <div class="action-btns">
                      <button class="btn-sm edit" data-edit-id="${escapeHtml(r.id)}">Edit</button>
                      <button class="btn-sm del" data-del-id="${escapeHtml(r.id)}">Hapus</button>
                    </div>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="${schema.columns.length + 2}">Tidak ada data ditemukan.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('entitySearchInput').addEventListener('input', (e) => {
      ADMIN_STATE.searchQuery = e.target.value;
      renderEntityTable(entity);
      const inp = document.getElementById('entitySearchInput');
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    });

    const stFilter = document.getElementById('entityStatusFilter');
    if (stFilter) {
      stFilter.addEventListener('change', (e) => {
        ADMIN_STATE.statusFilter = e.target.value;
        renderEntityTable(entity);
      });
    }

    document.getElementById('addNewEntityBtn').addEventListener('click', () => openEntityForm(entity, null));
    adminContent.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = rows.find((x) => x.id === btn.dataset.editId);
        if (row) openEntityForm(entity, row);
      });
    });
    adminContent.querySelectorAll('[data-del-id]').forEach((btn) => {
      btn.addEventListener('click', () => handleDelete(entity, btn.dataset.delId));
    });
  }

  function openEntityForm(entity, existingRow) {
    const schema = ENTITY_SCHEMAS[entity];
    const isEdit = Boolean(existingRow);

    const fieldsHtml = schema.fields.map((f) => {
      const val = existingRow && existingRow[f.name] !== undefined ? existingRow[f.name] : '';
      const fullCls = f.full ? 'full' : '';
      const reqAttr = f.required && !(isEdit && f.type === 'password') ? 'required' : '';

      if (f.type === 'textarea') {
        return `<div class="form-group ${fullCls}"><label>${escapeHtml(f.label)}</label><textarea name="${f.name}" class="input-control" ${reqAttr}>${escapeHtml(val)}</textarea></div>`;
      }
      if (f.type === 'select') {
        return `<div class="form-group ${fullCls}"><label>${escapeHtml(f.label)}</label><select name="${f.name}" class="input-control" ${reqAttr}>
          ${f.options.map((opt) => `<option value="${escapeHtml(opt)}" ${String(val) === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select></div>`;
      }
      if (f.type === 'relation') {
        const relRows = ADMIN_STATE.data[f.relEntity] || [];
        return `<div class="form-group ${fullCls}"><label>${escapeHtml(f.label)}</label><select name="${f.name}" class="input-control" ${reqAttr}>
          <option value="">-- Pilih --</option>
          ${relRows.map((rr) => `<option value="${escapeHtml(rr.id)}" ${String(val) === String(rr.id) ? 'selected' : ''}>${escapeHtml(rr[f.relLabel] || rr.id)}</option>`).join('')}
        </select></div>`;
      }
      if (f.type === 'image') {
        return `
          <div class="form-group ${fullCls}">
            <label>${escapeHtml(f.label)}</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <input type="url" name="${f.name}" id="imgUrl_${f.name}" class="input-control" style="flex:1" placeholder="https://..." value="${escapeHtml(val)}" ${reqAttr}>
              <label class="btn btn-outline" style="padding:8px 14px;min-height:42px;cursor:pointer">
                📤 Upload ke Drive
                <input type="file" accept="image/*" data-upload-target="imgUrl_${f.name}" style="display:none">
              </label>
            </div>
          </div>
        `;
      }
      return `<div class="form-group ${fullCls}"><label>${escapeHtml(f.label)}</label><input type="${f.type || 'text'}" step="any" name="${f.name}" class="input-control" value="${escapeHtml(f.type === 'password' ? '' : val)}" ${reqAttr}></div>`;
    }).join('');

    const modalTitleText = entity === 'Plant_Journals'
      ? (isEdit ? `✏️ Edit Catatan Jurnal (${existingRow.observation_date || ''})` : '➕ Catat Pengamatan Jurnal Baru')
      : ((isEdit ? 'Edit ' : 'Tambah ') + schema.label);

    openModal(modalTitleText, `
      <form id="entityCrudForm">
        <div class="form-grid">${fieldsHtml}</div>
        <div id="adminJournalCodeHistoryBox" class="journal-code-history-box" style="margin-top:14px" hidden></div>
        <div id="formPreviewBox" class="info-panel" style="margin-top:16px" hidden></div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px;flex-wrap:wrap">
          <button type="button" id="previewFormBtn" class="btn btn-outline">👁️ Preview</button>
          <button type="submit" id="saveFormBtn" class="btn btn-berry">💾 Simpan ke Google Sheets</button>
        </div>
      </form>
    `);

    const form = document.getElementById('entityCrudForm');

    if (entity === 'Plant_Journals' && window.RacketrootJournal) {
      const J = window.RacketrootJournal;
      const allJournals = ADMIN_STATE.data.Plant_Journals || [];
      const codeInp = form.querySelector('input[name="plant_code"]');
      const nameInp = form.querySelector('input[name="plant_name"]');
      const plantDateInp = form.querySelector('input[name="planting_date"]');
      const heightInp = form.querySelector('input[name="height_cm"]');
      const leafInp = form.querySelector('input[name="leaf_count"]');
      const histBox = document.getElementById('adminJournalCodeHistoryBox');

      if (codeInp) {
        const codes = [...new Set(allJournals.map((x) => x.plant_code).filter(Boolean))];
        const dlId = 'adminPlantCodeList';
        const dl = document.createElement('datalist');
        dl.id = dlId;
        dl.innerHTML = codes.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('');
        codeInp.setAttribute('list', dlId);
        codeInp.setAttribute('autocomplete', 'off');
        codeInp.parentNode.appendChild(dl);

        const refreshAdminHistory = () => {
          const code = (codeInp.value || '').trim();
          if (!code) {
            histBox.hidden = true;
            return;
          }
          const info = J.getLatestMetricsForCode(allJournals, code, isEdit ? existingRow.id : null);
          if (info.history.length > 0) {
            const recent = info.history.slice(-5);
            histBox.innerHTML = `
              <div class="journal-history-header">
                <strong>📜 Riwayat Pengamatan Kode ${escapeHtml(code)} (${info.history.length} catatan sebelumnya)</strong>
                <small>Kronologis sebagai referensi (tidak otomatis menimpa input baru)</small>
              </div>
              <div class="journal-history-mini-list">
                ${recent.map((h) => `
                  <div class="journal-history-mini-item">
                    <span>📅 <strong>${escapeHtml(h.observation_date || '-')}</strong></span>
                    <span>📏 ${J.isValidMetric(h.height_cm) ? escapeHtml(h.height_cm) + ' cm' : '-'}</span>
                    <span>🍃 ${J.isValidMetric(h.leaf_count) ? escapeHtml(h.leaf_count) + ' helai' : '-'}</span>
                    <span class="badge">${escapeHtml(h.plant_condition || '-')}</span>
                  </div>
                `).join('')}
              </div>
            `;
            histBox.hidden = false;
            if (!isEdit && info.latestRecord) {
              if (nameInp && !nameInp.value && info.latestRecord.plant_name) nameInp.value = info.latestRecord.plant_name;
              if (plantDateInp && !plantDateInp.value && info.latestRecord.planting_date) plantDateInp.value = info.latestRecord.planting_date;
            }
          } else {
            histBox.innerHTML = `<small style="color:var(--text-muted)">ℹ️ Belum ada riwayat pengamatan untuk kode <strong>${escapeHtml(code)}</strong>.</small>`;
            histBox.hidden = false;
          }
          if (heightInp) heightInp.placeholder = info.latestHeight ? `Ref terakhir: ${info.latestHeight.value} cm` : 'Opsional';
          if (leafInp) leafInp.placeholder = info.latestLeaf ? `Ref terakhir: ${info.latestLeaf.value} helai` : 'Opsional';
        };

        refreshAdminHistory();
        codeInp.addEventListener('input', refreshAdminHistory);
        codeInp.addEventListener('change', refreshAdminHistory);
      }
    }

    // Handler upload gambar ke Google Drive
    form.querySelectorAll('input[type="file"][data-upload-target]').forEach((fileInp) => {
      fileInp.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > (window.RACKETROOT_CONFIG.MAX_IMAGE_SIZE_BYTES || 3145728)) {
          showToast('Ukuran gambar maksimal 3 MB.', 'error');
          return;
        }
        showToast('Mengunggah gambar ke Google Drive...', 'info');
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const up = await API.postRequest({
              action: 'uploadImage',
              token: API.getToken(),
              fileName: file.name,
              mimeType: file.type,
              base64Data: reader.result
            });
            document.getElementById(fileInp.dataset.uploadTarget).value = up.data.url;
            showToast('Gambar berhasil diunggah ke Google Drive.');
          } catch (err) {
            showToast(err.message, 'error');
          }
        };
        reader.readAsDataURL(file);
      });
    });

    // Preview sebelum publikasi
    document.getElementById('previewFormBtn').addEventListener('click', () => {
      const fd = new FormData(form);
      const box = document.getElementById('formPreviewBox');
      let html = '<strong>Pratinjau Data:</strong><ul style="margin:8px 0 0;padding-left:18px">';
      for (const [k, v] of fd.entries()) {
        if (v) html += `<li><strong>${escapeHtml(k)}:</strong> ${escapeHtml(String(v).slice(0, 180))}</li>`;
      }
      html += '</ul>';
      box.innerHTML = html;
      box.hidden = false;
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('saveFormBtn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Menyimpan...';

      const payload = {};
      new FormData(form).forEach((v, k) => { payload[k] = v; });

      try {
        if (isEdit) {
          await API.postRequest({ action: 'updateEntity', token: API.getToken(), entity, id: existingRow.id, payload });
        } else {
          await API.postRequest({ action: 'createEntity', token: API.getToken(), entity, payload });
        }
        API.invalidatePublicCache();
        closeModal();
        showToast('Data ' + schema.label + ' berhasil disimpan.');
        await loadAdminData();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 Simpan ke Google Sheets';
      }
    });
  }

  async function handleDelete(entity, id) {
    if (!confirm('Yakin ingin menghapus data ini secara permanen dari Google Sheets?')) return;
    try {
      await API.postRequest({ action: 'deleteEntity', token: API.getToken(), entity, id });
      API.invalidatePublicCache();
      showToast('Data berhasil dihapus.');
      await loadAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function openChangePasswordModal() {
    openModal('Ubah Password Admin', `
      <form id="changePwdForm">
        <div class="form-group" style="margin-bottom:12px">
          <label>Password Lama</label>
          <input type="password" name="oldPassword" class="input-control" required>
        </div>
        <div class="form-group" style="margin-bottom:16px">
          <label>Password Baru (minimal 8 karakter)</label>
          <input type="password" name="newPassword" class="input-control" minlength="8" required>
        </div>
        <button type="submit" class="btn btn-berry">Perbarui Password</button>
      </form>
    `);
    document.getElementById('changePwdForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await API.postRequest({
          action: 'changePassword',
          token: API.getToken(),
          oldPassword: fd.get('oldPassword'),
          newPassword: fd.get('newPassword')
        });
        closeModal();
        showToast('Password berhasil diperbarui.');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  init();
})();
