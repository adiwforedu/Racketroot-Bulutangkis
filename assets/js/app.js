/**
 * RACKETROOT - Aplikasi Publik (SPA Hash Router & Renderer Dinamis)
 */
(function () {
  const API = window.RacketrootAPI;
  const { escapeHtml, sanitizeUrl, formatMultilineHtml, resolveVideoEmbed } = API;

  let STATE = {
    data: null,
    source: '',
    currentView: 'beranda',
    selectedPlantId: '',
    plantSearch: '',
    plantCategory: '',
    guidePlantId: '',
    guidePhase: '',
    mediaTab: 'infografis',
    mediaPlantId: '',
    articleSearch: '',
    articleTag: '',
    scheduleWeek: '',
    scheduleEkskul: '',
    scheduleDay: '',
    scheduleSearch: ''
  };

  const appRoot = document.getElementById('appRoot');
  const navLinks = document.getElementById('navLinks');
  const appSidebar = document.getElementById('appSidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');
  const mobileToggle = document.getElementById('mobileToggle');
  const globalSearchInput = document.getElementById('globalSearchInput');
  const modal = document.getElementById('publicModal');
  const modalTitle = document.getElementById('publicModalTitle');
  const modalBody = document.getElementById('publicModalBody');
  const modalClose = document.getElementById('publicModalClose');

  function setSidebarOpen(open) {
    appSidebar.classList.toggle('open', open);
    sidebarBackdrop.classList.toggle('open', open);
    mobileToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  const DEFAULT_NAV_MENUS = [
    { id: 'beranda', label: 'Beranda', icon: '🏠', target: 'beranda', group: '' },
    { id: 'ensiklopedia', label: 'Ensiklopedia Tanaman', icon: '🪴', target: 'ensiklopedia', group: '' },
    { id: 'budidaya', label: 'Panduan Budidaya', icon: '📋', target: 'budidaya', group: '' },
    { id: 'multimedia', label: 'Galeri Multimedia', icon: '🎬', target: 'multimedia', group: '' },
    { id: 'jurnal', label: 'Jurnal Pertumbuhan', icon: '📓', target: 'jurnal', group: '' },
    { id: 'jadwal', label: 'Jadwal Piket Ekskul', icon: '🏸', target: 'jadwal', group: '' },
    { id: 'artikel', label: 'Artikel & Info', icon: '📰', target: 'artikel', group: 'PENGETAHUAN' },
    { id: 'tentang', label: 'Tentang Aplikasi', icon: 'ℹ️', target: 'tentang', group: 'PENGETAHUAN' }
  ];

  function renderBrandLogoHtml(iconVal, siteTitle, cls = '') {
    const raw = String(iconVal || '').trim() || 'assets/img/brand-logo.jpg';
    const imgUrl = (API.normalizeImageUrl || API.sanitizeUrl)(raw);
    if (imgUrl) {
      return `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(siteTitle || 'Logo')}"${cls ? ` class="${cls}"` : ''}>`;
    }
    return escapeHtml(raw);
  }

  function applyDynamicChrome() {
    const s = (STATE.data && STATE.data.settings) || {};
    const siteTitle = s.site_title || 'RACKETROOT';
    const brandIcon = s.brand_icon || 'assets/img/brand-logo.jpg';
    const greeting = s.topbar_greeting || ('Selamat Datang di ' + siteTitle);
    const subtitle = s.site_subtitle || 'Ensiklopedia Digital Tanaman & Edukasi Botani';

    const brandLogoEl = document.querySelector('.app-sidebar .brand .brand-logo');
    const brandSpan = document.querySelector('.app-sidebar .brand span:last-child');
    if (brandLogoEl) {
      const imgUrl = (API.normalizeImageUrl || API.sanitizeUrl)(brandIcon);
      if (imgUrl) {
        brandLogoEl.innerHTML = `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(siteTitle)}">`;
      } else {
        brandLogoEl.textContent = brandIcon;
      }
    }
    if (brandSpan) brandSpan.textContent = siteTitle;
    document.title = siteTitle + ' – Ensiklopedia Digital Tanaman';

    const topTitleEl = document.getElementById('topbarTitle');
    const topSubEl = document.getElementById('topbarSub');
    if (topTitleEl) topTitleEl.textContent = greeting;
    if (topSubEl) topSubEl.textContent = subtitle;

    const footerLeftEl = document.querySelector('.site-footer > div:first-child');
    if (footerLeftEl) {
      if (s.footer_text) {
        footerLeftEl.innerHTML = escapeHtml(s.footer_text);
      } else {
        const footerIconHtml = renderBrandLogoHtml(brandIcon, siteTitle, 'footer-brand-logo');
        footerLeftEl.innerHTML = `${footerIconHtml} <strong>${escapeHtml(siteTitle)}</strong> • ${escapeHtml(subtitle)}`;
      }
    }

    const helpTitle = document.querySelector('.sidebar-help-card h4');
    const helpDesc = document.querySelector('.sidebar-help-card p');
    const helpBtn = document.querySelector('.sidebar-help-card .help-cta-btn');
    if (helpTitle && s.sidebar_card_title) helpTitle.textContent = s.sidebar_card_title;
    if (helpDesc && s.sidebar_card_desc) helpDesc.textContent = s.sidebar_card_desc;
    if (helpBtn && s.sidebar_card_btn) helpBtn.textContent = s.sidebar_card_btn;

    let menus = DEFAULT_NAV_MENUS;
    if (s.nav_menus) {
      try {
        const parsed = JSON.parse(s.nav_menus);
        if (Array.isArray(parsed) && parsed.length > 0) {
          menus = parsed.slice();
          // Pastikan menu Jurnal & Jadwal Ekskul selalu tersedia di navigasi publik
          if (!menus.some((m) => m.target === 'jurnal')) {
            menus.splice(Math.min(4, menus.length), 0, { id: 'jurnal', label: 'Jurnal Pertumbuhan', icon: '📓', target: 'jurnal', group: '' });
          }
          if (!menus.some((m) => m.target === 'jadwal')) {
            menus.splice(Math.min(5, menus.length), 0, { id: 'jadwal', label: 'Jadwal Piket Ekskul', icon: '🏸', target: 'jadwal', group: '' });
          }
        }
      } catch (e) { }
    }

    let lastGroup = '';
    navLinks.innerHTML = menus.map((m) => {
      let divHtml = '';
      const grp = String(m.group || '').trim();
      if (grp && grp !== lastGroup) {
        divHtml = `<div class="sidebar-divider">${escapeHtml(grp)}</div>`;
        lastGroup = grp;
      }
      const target = m.target || 'beranda';
      const href = /^https?:\/\//i.test(target) ? sanitizeUrl(target) : '#' + escapeHtml(target);
      const extAttr = /^https?:\/\//i.test(target) ? 'target="_blank" rel="noopener noreferrer"' : '';
      return `${divHtml}<a href="${href}" ${extAttr} class="nav-link" data-nav="${escapeHtml(target)}"><span>${escapeHtml(m.icon || '📄')}</span> ${escapeHtml(m.label)}</a>`;
    }).join('');
    updateActiveNav();
  }

  function initEvents() {
    mobileToggle.addEventListener('click', () => setSidebarOpen(true));
    sidebarCloseBtn.addEventListener('click', () => setSidebarOpen(false));
    sidebarBackdrop.addEventListener('click', () => setSidebarOpen(false));

    navLinks.addEventListener('click', (e) => {
      if (e.target.closest('a.nav-link')) {
        setSidebarOpen(false);
      }
    });

    if (globalSearchInput) {
      globalSearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          STATE.plantSearch = globalSearchInput.value.trim();
          window.location.hash = '#ensiklopedia';
        }
      });
    }

    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    window.addEventListener('hashchange', handleHashChange);
  }

  function openModal(title, htmlContent) {
    modalTitle.textContent = title;
    modalBody.innerHTML = htmlContent;
    modal.classList.add('open');
  }

  function closeModal() {
    modal.classList.remove('open');
    modalBody.innerHTML = '';
  }

  function handleHashChange() {
    const rawHash = (window.location.hash || '#beranda').replace(/^#/, '');
    const parts = rawHash.split('/');
    const view = parts[0] || 'beranda';

    if (view === 'tanaman' && parts[1]) {
      STATE.currentView = 'detail-tanaman';
      STATE.selectedPlantId = parts[1];
    } else {
      STATE.currentView = ['beranda', 'ensiklopedia', 'budidaya', 'multimedia', 'jurnal', 'jadwal', 'artikel', 'tentang'].includes(view)
        ? view
        : 'beranda';
    }
    updateActiveNav();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateActiveNav() {
    const navTarget = STATE.currentView === 'detail-tanaman' ? 'ensiklopedia' : STATE.currentView;
    document.querySelectorAll('.nav-link').forEach((el) => {
      el.classList.toggle('active', el.dataset.nav === navTarget);
    });
  }

  function getCategoryById(id) {
    return (STATE.data.categories || []).find((c) => c.id === id) || null;
  }

  function getPlantByIdOrSlug(key) {
    return (STATE.data.plants || []).find((p) => p.id === key || p.slug === key) || null;
  }

  function resolveCategoryIcon(icon) {
    const val = String(icon || '').trim();
    const map = {
      strawberry: '🍓',
      leaf: '🥬',
      sparkles: '🌿',
      fruit: '🍎',
      flower: '🌸',
      tree: '🌳',
      herb: '🪴',
      seed: '🌱'
    };
    if (!val) return '🌿';
    if (map[val.toLowerCase()]) return map[val.toLowerCase()];
    // Jika masih teks panjang ASCII, pakai emoji default agar tidak meluap
    if (/^[a-zA-Z0-9_-]{3,}$/.test(val)) return '🌿';
    return val;
  }

  function updateTopbarHeader(title, sub) {
    const s = (STATE.data && STATE.data.settings) || {};
    const siteTitle = s.site_title || 'RACKETROOT';
    const topTitleEl = document.getElementById('topbarTitle');
    const topSubEl = document.getElementById('topbarSub');
    if (topTitleEl) topTitleEl.textContent = title || s.topbar_greeting || ('Selamat Datang di ' + siteTitle);
    if (topSubEl) topSubEl.textContent = sub || s.site_subtitle || 'Ensiklopedia Digital Tanaman & Edukasi Botani';
  }

  function render() {
    if (!STATE.data) return;
    const s = STATE.data.settings || {};
    const siteTitle = s.site_title || 'RACKETROOT';

    switch (STATE.currentView) {
      case 'beranda':
        updateTopbarHeader(
          s.topbar_greeting || ('Selamat Datang di ' + siteTitle),
          s.site_subtitle || 'Ensiklopedia Digital Tanaman & Edukasi Botani'
        );
        renderBeranda();
        break;
      case 'ensiklopedia':
        updateTopbarHeader('Ensiklopedia Tanaman', 'Informasi ilmiah, taksonomi, morfologi, dan manfaat berbagai jenis tanaman');
        renderEnsiklopedia();
        break;
      case 'detail-tanaman':
        updateTopbarHeader('Detail Tanaman', 'Profil botani, klasifikasi ilmiah, morfologi, dan referensi');
        renderPlantDetail(STATE.selectedPlantId);
        break;
      case 'budidaya':
        updateTopbarHeader('Panduan Budidaya Bertahap', 'Langkah praktis mulai dari persiapan alat, media tanam, perawatan, hingga pascapanen');
        renderBudidaya();
        break;
      case 'multimedia':
        updateTopbarHeader('Galeri Multimedia Pembelajaran', 'Infografis ilmiah, video grafis multi-platform, dan dokumentasi foto tanaman');
        renderMultimedia();
        break;
      case 'jurnal':
        updateTopbarHeader('Jurnal Pertumbuhan Tanaman', 'Rekap pengamatan berkala, grafik perkembangan, dan dokumentasi foto tanaman');
        renderJurnal();
        break;
      case 'jadwal':
        updateTopbarHeader('Jadwal Piket Tanaman Ekskul Bulutangkis', 'Pembagian jadwal perawatan tanaman harian anggota ekstrakurikuler bulutangkis');
        renderJadwal();
        break;
      case 'artikel':
        updateTopbarHeader('Artikel & Pengetahuan', 'Artikel edukasi, tips budidaya, fakta ilmiah, dan inovasi pertanian berbasis KKA');
        renderArtikel();
        break;
      case 'tentang':
        updateTopbarHeader(s.about_title || ('Tentang ' + siteTitle), s.site_subtitle || 'Ensiklopedia Digital Tanaman & Jurnal Pertumbuhan');
        renderTentang();
        break;
      default:
        updateTopbarHeader();
        renderBeranda();
    }
  }

  // 1. BERANDA (Tata Letak Plantify-Inspired)
  function renderBeranda() {
    const d = STATE.data;
    const s = d.settings || {};
    const plants = d.plants || [];
    const featured = plants.filter((p) => String(p.is_featured).toLowerCase() === 'true');
    const heroPlant = featured[0] || plants[0];
    const heroImg = sanitizeUrl(s.hero_image_url) || (heroPlant ? sanitizeUrl(heroPlant.image_url) : '') || 'https://images.unsplash.com/photo-1518635017498-87f514b751ba?auto=format&fit=crop&w=1000&q=80';
    const heroTitle = s.hero_title || 'Jelajahi Dunia Tanaman Secara Ilmiah & Interaktif';
    const heroDesc = s.hero_description || s.about_purpose || 'Media pembelajaran botani, klasifikasi ilmiah, panduan budidaya bertahap, serta jurnal pertumbuhan tanaman.';
    const heroBtn1Text = s.hero_btn_primary_text || '🍓 Jelajahi Ensiklopedia';
    const heroBtn1Target = s.hero_btn_primary_target || 'ensiklopedia';
    const heroBtn2Text = s.hero_btn_secondary_text || '🌱 Panduan Budidaya';
    const heroBtn2Target = s.hero_btn_secondary_target || 'budidaya';
    const categories = d.categories || [];
    const articles = d.articles || [];
    const totalMedia = (d.infographics || []).length + (d.videos || []).length + (d.gallery || []).length;

    appRoot.innerHTML = `
      <div class="plantify-row">
        <div class="plantify-banner" style="background-image:linear-gradient(120deg, rgba(16,44,29,0.86), rgba(27,67,50,0.68)), url('${heroImg}')">
          <h1>${escapeHtml(heroTitle)}</h1>
          <p>${escapeHtml(heroDesc)}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <a href="#${escapeHtml(heroBtn1Target)}" class="btn btn-white">${escapeHtml(heroBtn1Text)}</a>
            <a href="#${escapeHtml(heroBtn2Target)}" class="btn btn-ghost-white">${escapeHtml(heroBtn2Text)}</a>
          </div>
        </div>

        <div class="plantify-stats-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-size:1.05rem">Statistik Koleksi</strong>
            <span style="font-size:0.78rem;font-weight:700;opacity:0.8">RACKETROOT</span>
          </div>
          <div class="lime-stats-nums">
            <div class="lime-stat-item">
              <div class="lime-stat-icon">🪴</div>
              <div><strong>${plants.length}</strong><span>Tanaman</span></div>
            </div>
            <div class="lime-stat-item">
              <div class="lime-stat-icon">📋</div>
              <div><strong>${(d.guides || []).length}</strong><span>Tahap Budidaya</span></div>
            </div>
            <div class="lime-stat-item">
              <div class="lime-stat-icon">🎬</div>
              <div><strong>${totalMedia}</strong><span>Multimedia</span></div>
            </div>
            <div class="lime-stat-item">
              <div class="lime-stat-icon">📰</div>
              <div><strong>${articles.length}</strong><span>Artikel</span></div>
            </div>
          </div>
          <a href="#ensiklopedia" style="font-weight:700;font-size:0.86rem;color:var(--green-dark);position:relative;z-index:2">Lihat Ensiklopedia &rarr;</a>
          <div class="lime-deco-emoji" aria-hidden="true">🪴</div>
        </div>
      </div>

      <div class="plantify-row">
        <div>
          <div class="section-header">
            <h2 class="section-title">Tanaman Unggulan</h2>
            <a href="#ensiklopedia" class="view-all-link">Lihat Semua &gt;</a>
          </div>
          <div class="grid-3" style="margin-bottom:24px">
            ${(featured.length ? featured : plants.slice(0, 3)).map((p) => {
      const imgUrl = sanitizeUrl(p.image_url);
      return `
                <a href="#tanaman/${escapeHtml(p.slug || p.id)}" class="card" style="text-decoration:none">
                  <div class="card-media">
                    ${imgUrl ? `<img src="${imgUrl}" alt="${escapeHtml(p.local_name)}" loading="lazy">` : ''}
                  </div>
                  <div class="card-body" style="padding:14px">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                      <div>
                        <strong style="color:var(--green-dark);font-size:0.98rem">${escapeHtml(p.local_name)}</strong>
                        <div class="scientific-italic" style="margin:0;font-size:0.8rem">${escapeHtml(p.scientific_name)}</div>
                      </div>
                      <span style="color:var(--green-primary);font-weight:800">&rarr;</span>
                    </div>
                  </div>
                </a>
              `;
    }).join('')}
          </div>

          <div class="section-header">
            <h2 class="section-title">Kategori Tanaman</h2>
            <a href="#ensiklopedia" class="view-all-link">Jelajahi &gt;</a>
          </div>
          <div class="grid-3">
            ${categories.map((cat) => `
              <div class="category-mini-card" data-cat-jump="${escapeHtml(cat.id)}">
                <div class="category-mini-icon">${escapeHtml(resolveCategoryIcon(cat.icon))}</div>
                <div style="min-width:0">
                  <strong style="display:block;font-size:0.92rem;color:var(--green-dark)">${escapeHtml(cat.name)}</strong>
                  <small style="color:var(--text-muted)">Lihat koleksi &rarr;</small>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div>
          <div class="section-header">
            <h2 class="section-title">Artikel Terbaru</h2>
            <a href="#artikel" class="view-all-link">Lihat Semua &gt;</a>
          </div>
          <div class="activity-list">
            ${articles.map((art) => {
      const thumb = sanitizeUrl(art.cover_image);
      return `
                <div class="activity-item" data-read-article="${escapeHtml(art.id)}">
                  ${thumb ? `<img src="${thumb}" alt="${escapeHtml(art.title)}" class="activity-thumb">` : '<div class="activity-thumb" style="display:grid;place-items:center">📰</div>'}
                  <div style="min-width:0;flex:1">
                    <strong style="display:block;font-size:0.88rem;color:var(--green-dark);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(art.title)}</strong>
                    <small style="color:var(--text-muted)">${escapeHtml(art.category_tag || 'Artikel')} • ${escapeHtml(art.published_date || '')}</small>
                  </div>
                </div>
              `;
    }).join('')}
          </div>
        </div>
      </div>
    `;

    appRoot.querySelectorAll('[data-cat-jump]').forEach((el) => {
      el.addEventListener('click', () => {
        STATE.plantCategory = el.dataset.catJump;
        window.location.hash = '#ensiklopedia';
      });
    });
    bindArticleReadButtons();
  }

  function renderPlantCard(p) {
    const cat = getCategoryById(p.category_id);
    const imgUrl = sanitizeUrl(p.image_url);
    return `
      <article class="card">
        <div class="card-media">
          ${imgUrl ? `<img src="${imgUrl}" alt="${escapeHtml(p.local_name)}" loading="lazy">` : ''}
        </div>
        <div class="card-body">
          <span class="badge ${cat && cat.slug === 'buah-buahan' ? 'badge-berry' : ''}">${escapeHtml((cat && cat.name) || 'Tanaman')}</span>
          <h3 class="card-title">${escapeHtml(p.local_name)}</h3>
          <div class="scientific-italic">${escapeHtml(p.scientific_name)}</div>
          <p class="card-text">${escapeHtml(p.short_description)}</p>
          <a href="#tanaman/${escapeHtml(p.slug || p.id)}" class="btn btn-outline" style="width:100%">Pelajari Detail &rarr;</a>
        </div>
      </article>
    `;
  }

  // 2. ENSIKLOPEDIA TANAMAN
  function renderEnsiklopedia() {
    const plants = STATE.data.plants || [];
    const categories = STATE.data.categories || [];
    const q = STATE.plantSearch.toLowerCase();

    const filtered = plants.filter((p) => {
      const matchCat = !STATE.plantCategory || p.category_id === STATE.plantCategory;
      const matchSearch = !q ||
        (p.local_name || '').toLowerCase().includes(q) ||
        (p.scientific_name || '').toLowerCase().includes(q) ||
        (p.short_description || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });

    appRoot.innerHTML = `
      <section class="section">
        <div class="filter-bar">
          <input type="search" id="plantSearchInput" class="input-control search-input" placeholder="Cari nama lokal atau nama ilmiah tanaman..." value="${escapeHtml(STATE.plantSearch)}">
          <select id="plantCategorySelect" class="input-control" aria-label="Filter kategori">
            <option value="">Semua Kategori</option>
            ${categories.map((c) => `<option value="${escapeHtml(c.id)}" ${STATE.plantCategory === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" id="ensikExportCsvBtn" class="btn btn-outline" style="padding:8px 14px;min-height:42px">📥 Download CSV</button>
            <button type="button" id="ensikExportPdfBtn" class="btn btn-outline" style="padding:8px 14px;min-height:42px">🖨️ Cetak / PDF</button>
          </div>
        </div>

        ${filtered.length ? `<div class="grid-3">${filtered.map(renderPlantCard).join('')}</div>`
        : `<div class="info-panel">Tidak ditemukan tanaman yang sesuai dengan pencarian Anda.</div>`}
      </section>
    `;

    document.getElementById('plantSearchInput').addEventListener('input', (e) => {
      STATE.plantSearch = e.target.value;
      renderEnsiklopedia();
      const inp = document.getElementById('plantSearchInput');
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    });
    document.getElementById('plantCategorySelect').addEventListener('change', (e) => {
      STATE.plantCategory = e.target.value;
      renderEnsiklopedia();
    });
    const ensikCsvBtn = document.getElementById('ensikExportCsvBtn');
    if (ensikCsvBtn && window.RacketrootExport) {
      ensikCsvBtn.addEventListener('click', () => window.RacketrootExport.exportEncyclopediaCsv(filtered, STATE.data));
    }
    const ensikPdfBtn = document.getElementById('ensikExportPdfBtn');
    if (ensikPdfBtn && window.RacketrootExport) {
      ensikPdfBtn.addEventListener('click', () => {
        const catObj = categories.find((c) => c.id === STATE.plantCategory);
        const info = catObj ? `Kategori: ${catObj.name}` : '';
        const pName = filtered.length === 1 ? filtered[0].local_name : (catObj ? catObj.name : 'Semua Tanaman');
        window.RacketrootExport.printEncyclopediaPdf(filtered, STATE.data, info, pName);
      });
    }
  }

  // DETAIL TANAMAN
  function renderPlantDetail(plantKey) {
    const plant = getPlantByIdOrSlug(plantKey) || (STATE.data.plants || [])[0];
    if (!plant) {
      appRoot.innerHTML = `<section class="section"><div class="info-panel">Tanaman tidak ditemukan. <a href="#ensiklopedia">Kembali ke Ensiklopedia</a></div></section>`;
      return;
    }

    const cls = (STATE.data.classifications || []).find((c) => c.plant_id === plant.id);
    const refs = (STATE.data.references || []).filter((r) => r.plant_id === plant.id);
    const cat = getCategoryById(plant.category_id);
    const imgUrl = sanitizeUrl(plant.image_url);

    appRoot.innerHTML = `
      <section class="section">
        <div style="margin-bottom:16px;display:flex;gap:10px;flex-wrap:wrap">
          <a href="#ensiklopedia" class="btn btn-outline">&larr; Kembali ke Ensiklopedia</a>
          <a href="#budidaya" id="jumpGuideBtn" class="btn btn-berry">🌱 Lihat Panduan Budidaya</a>
          <button type="button" id="detailExportPdfBtn" class="btn btn-outline">🖨️ Cetak / PDF</button>
        </div>

        <div class="detail-hero">
          <div class="detail-photo">
            ${imgUrl ? `<img src="${imgUrl}" alt="${escapeHtml(plant.local_name)}">` : ''}
          </div>
          <div>
            <span class="badge badge-berry">${escapeHtml((cat && cat.name) || 'Tanaman')}</span>
            <h1 style="margin:10px 0 4px;color:var(--green-dark)">${escapeHtml(plant.local_name)}</h1>
            <div class="scientific-italic" style="font-size:1.1rem">${escapeHtml(plant.scientific_name)}</div>
            <p>${formatMultilineHtml(plant.short_description)}</p>
            <p style="color:var(--text-muted)">${formatMultilineHtml(plant.characteristics)}</p>
          </div>
        </div>

        <div class="grid-2">
          <div class="info-panel">
            <h3>🧬 Klasifikasi Biologi</h3>
            ${cls ? `
              <table class="taxonomy-table">
                <tr><th>Kingdom</th><td>${escapeHtml(cls.kingdom)}</td></tr>
                <tr><th>Divisi</th><td>${escapeHtml(cls.division)}</td></tr>
                <tr><th>Kelas</th><td>${escapeHtml(cls.class_name)}</td></tr>
                <tr><th>Ordo</th><td>${escapeHtml(cls.order_name)}</td></tr>
                <tr><th>Famili</th><td>${escapeHtml(cls.family)}</td></tr>
                <tr><th>Genus</th><td><em>${escapeHtml(cls.genus)}</em></td></tr>
                <tr><th>Spesies</th><td><em>${escapeHtml(cls.species)}</em></td></tr>
              </table>
              ${cls.taxonomy_notes ? `<p style="font-size:0.88rem;color:var(--text-muted);margin-top:12px">${escapeHtml(cls.taxonomy_notes)}</p>` : ''}
            ` : '<p>Data klasifikasi belum tersedia.</p>'}
          </div>

          <div class="info-panel">
            <h3>🌍 Sejarah, Asal &amp; Siklus Hidup</h3>
            <p>${formatMultilineHtml(plant.history_origin)}</p>
            ${plant.life_cycle ? `
              <h4 style="color:var(--green-primary);margin-bottom:6px">Siklus Hidup &amp; Fase Pertumbuhan</h4>
              <p style="margin-top:0">${formatMultilineHtml(plant.life_cycle)}</p>
            ` : ''}
          </div>
        </div>

        <div class="info-panel">
          <h3>🔬 Morfologi Tanaman</h3>
          <div class="morphology-grid">
            <div class="morph-item"><h4>Akar</h4><p>${formatMultilineHtml(plant.morphology_root)}</p></div>
            <div class="morph-item"><h4>Batang</h4><p>${formatMultilineHtml(plant.morphology_stem)}</p></div>
            <div class="morph-item"><h4>Daun</h4><p>${formatMultilineHtml(plant.morphology_leaf)}</p></div>
            <div class="morph-item"><h4>Bunga</h4><p>${formatMultilineHtml(plant.morphology_flower)}</p></div>
            <div class="morph-item"><h4>Buah</h4><p>${formatMultilineHtml(plant.morphology_fruit)}</p></div>
            <div class="morph-item"><h4>Biji</h4><p>${formatMultilineHtml(plant.morphology_seed)}</p></div>
          </div>
        </div>

        <div class="grid-2">
          <div class="info-panel">
            <h3>🌱 Jenis &amp; Varietas</h3>
            <p>${formatMultilineHtml(plant.varieties)}</p>
          </div>
          <div class="info-panel">
            <h3>☀️ Habitat &amp; Syarat Tumbuh</h3>
            <p>${formatMultilineHtml(plant.habitat_requirements)}</p>
          </div>
        </div>

        <div class="grid-2">
          <div class="info-panel">
            <h3>💊 Kandungan &amp; Manfaat</h3>
            <p>${formatMultilineHtml(plant.benefits_contents)}</p>
          </div>
          <div class="info-panel">
            <h3>✨ Fakta Menarik &amp; Inovasi</h3>
            <p>${formatMultilineHtml(plant.fun_facts)}</p>
          </div>
        </div>

        <div class="info-panel">
          <h3>📚 Referensi &amp; Sumber Ilmiah</h3>
          ${refs.length ? `
            <ul style="padding-left:20px;margin:0">
              ${refs.map((r) => `
                <li style="margin-bottom:8px">
                  <strong>${escapeHtml(r.authors)}</strong> (${escapeHtml(r.year)}). <em>${escapeHtml(r.title)}</em>. ${escapeHtml(r.publisher_journal)}.
                  ${sanitizeUrl(r.url_doi) ? `<a href="${sanitizeUrl(r.url_doi)}" target="_blank" rel="noopener noreferrer">[Tautan Sumber]</a>` : ''}
                </li>
              `).join('')}
            </ul>
          ` : '<p>Belum ada referensi ilmiah yang ditautkan.</p>'}
        </div>
      </section>
    `;

    document.getElementById('jumpGuideBtn').addEventListener('click', () => {
      STATE.guidePlantId = plant.id;
    });
    const detailPdfBtn = document.getElementById('detailExportPdfBtn');
    if (detailPdfBtn && window.RacketrootExport) {
      detailPdfBtn.addEventListener('click', () => {
        window.RacketrootExport.printEncyclopediaPdf([plant], STATE.data, `Tanaman: ${plant.local_name}`, plant.local_name);
      });
    }
  }

  // 3. PANDUAN BUDIDAYA
  function renderBudidaya() {
    const plants = STATE.data.plants || [];
    if (!STATE.guidePlantId && plants[0]) STATE.guidePlantId = plants[0].id;

    const allGuides = (STATE.data.guides || []).filter((g) => !STATE.guidePlantId || g.plant_id === STATE.guidePlantId)
      .sort((a, b) => Number(a.step_number) - Number(b.step_number));

    const phases = [...new Set(allGuides.map((g) => g.phase_group).filter(Boolean))];
    const filtered = allGuides.filter((g) => !STATE.guidePhase || g.phase_group === STATE.guidePhase);

    appRoot.innerHTML = `
      <section class="section">
        <div class="filter-bar">
          <select id="guidePlantSelect" class="input-control">
            ${plants.map((p) => `<option value="${escapeHtml(p.id)}" ${STATE.guidePlantId === p.id ? 'selected' : ''}>${escapeHtml(p.local_name)} (${escapeHtml(p.scientific_name)})</option>`).join('')}
          </select>
          <select id="guidePhaseSelect" class="input-control">
            <option value="">Semua Fase (${allGuides.length} Tahap)</option>
            ${phases.map((ph) => `<option value="${escapeHtml(ph)}" ${STATE.guidePhase === ph ? 'selected' : ''}>Fase ${escapeHtml(ph)}</option>`).join('')}
          </select>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-left:auto">
            <button type="button" id="guideExportCsvBtn" class="btn btn-outline" style="padding:8px 14px;min-height:42px">📥 Download CSV</button>
            <button type="button" id="guideExportPdfBtn" class="btn btn-outline" style="padding:8px 14px;min-height:42px">🖨️ Cetak / PDF</button>
          </div>
        </div>

        <div class="step-list">
          ${filtered.length ? filtered.map((g) => `
            <article class="step-card">
              <div class="step-num">${escapeHtml(g.step_number)}</div>
              <div>
                <span class="badge">${escapeHtml(g.phase_group || 'Tahap')}</span>
                <h3 style="margin:6px 0 8px;color:var(--green-dark)">${escapeHtml(g.step_title)}</h3>
                <p style="margin:0 0 10px">${formatMultilineHtml(g.description)}</p>
                ${g.tools_materials ? `<p style="margin:0;font-size:0.9rem"><strong>Alat &amp; Bahan:</strong> ${escapeHtml(g.tools_materials)}</p>` : ''}
                ${g.tips ? `<div class="step-tip">💡 <strong>Tips Praktis:</strong> ${escapeHtml(g.tips)}</div>` : ''}
              </div>
            </article>
          `).join('') : '<div class="info-panel">Belum ada panduan budidaya untuk tanaman ini.</div>'}
        </div>
      </section>
    `;

    document.getElementById('guidePlantSelect').addEventListener('change', (e) => {
      STATE.guidePlantId = e.target.value;
      STATE.guidePhase = '';
      renderBudidaya();
    });
    document.getElementById('guidePhaseSelect').addEventListener('change', (e) => {
      STATE.guidePhase = e.target.value;
      renderBudidaya();
    });
    const guideCsvBtn = document.getElementById('guideExportCsvBtn');
    if (guideCsvBtn && window.RacketrootExport) {
      guideCsvBtn.addEventListener('click', () => window.RacketrootExport.exportGuidesCsv(filtered, plants));
    }
    const guidePdfBtn = document.getElementById('guideExportPdfBtn');
    if (guidePdfBtn && window.RacketrootExport) {
      guidePdfBtn.addEventListener('click', () => {
        const pObj = plants.find((p) => p.id === STATE.guidePlantId);
        const infoParts = [];
        if (pObj) infoParts.push(`Tanaman: ${pObj.local_name}`);
        if (STATE.guidePhase) infoParts.push(`Fase: ${STATE.guidePhase}`);
        window.RacketrootExport.printGuidesPdf(filtered, plants, infoParts.join(' • '), pObj ? pObj.local_name : 'Semua Tanaman');
      });
    }
  }

  // 4. GALERI MULTIMEDIA
  function renderMultimedia() {
    const plants = STATE.data.plants || [];
    const infographics = (STATE.data.infographics || []).filter((x) => !STATE.mediaPlantId || x.plant_id === STATE.mediaPlantId);
    const videos = (STATE.data.videos || []).filter((x) => !STATE.mediaPlantId || x.plant_id === STATE.mediaPlantId);
    const gallery = (STATE.data.gallery || []).filter((x) => !STATE.mediaPlantId || x.plant_id === STATE.mediaPlantId);

    let contentHtml = '';
    if (STATE.mediaTab === 'infografis') {
      contentHtml = infographics.length ? `<div class="grid-2">
        ${infographics.map((inf) => `
          <article class="card">
            <div class="card-media" style="aspect-ratio:4/3;background:#fff;padding:12px">
              <img src="${sanitizeUrl(inf.image_url)}" alt="${escapeHtml(inf.title)}" style="object-fit:contain" onerror="this.onerror=null;this.src='assets/img/infografis-stroberi.svg';">
            </div>
            <div class="card-body">
              <span class="badge">${escapeHtml(inf.topic || 'Infografis')}</span>
              <h3 class="card-title">${escapeHtml(inf.title)}</h3>
              <p class="card-text">${escapeHtml(inf.description)}</p>
              <small style="color:var(--text-muted)">Sumber: ${escapeHtml(inf.source_credit || '-')}</small>
            </div>
          </article>
        `).join('')}
      </div>` : '<div class="info-panel">Belum ada infografis yang dipublikasikan.</div>';
    } else if (STATE.mediaTab === 'video') {
      contentHtml = videos.length ? `<div class="grid-2">
        ${videos.map((v) => {
        const media = resolveVideoEmbed(v.youtube_url);
        let playerHtml = '';
        if (media.type === 'iframe') {
          const extraStyle = media.aspect === '9/16' ? 'padding-bottom:135%;max-width:360px;margin:0 auto;' :
            media.aspect === '4/5' ? 'padding-bottom:110%;max-width:420px;margin:0 auto;' : '';
          playerHtml = `<div class="video-frame" style="${extraStyle}"><iframe src="${media.embedUrl}" title="${escapeHtml(v.title)}" allowfullscreen loading="lazy" allow="autoplay; encrypted-media"></iframe></div>`;
        } else if (media.type === 'video') {
          playerHtml = `<video controls style="width:100%;border-radius:10px;background:#000"><source src="${media.embedUrl}"></video>`;
        } else {
          playerHtml = `<div class="info-panel" style="margin-bottom:0;text-align:center">
              <p style="margin:0 0 10px">Video tersedia di platform eksternal (${escapeHtml(media.platform)}).</p>
              <a href="${media.originalUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-berry">▶ Tonton Video</a>
            </div>`;
        }
        return `
            <article class="card">
              <div style="padding:14px 14px 0">
                ${playerHtml}
              </div>
              <div class="card-body">
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                  <span class="badge badge-berry">${escapeHtml(media.platform)}</span>
                  <span class="badge">${escapeHtml(v.category_tag || 'Video Edukasi')}${v.duration ? ' • ' + escapeHtml(v.duration) : ''}</span>
                </div>
                <h3 class="card-title">${escapeHtml(v.title)}</h3>
                <p class="card-text">${escapeHtml(v.description)}</p>
                ${media.originalUrl ? `<a href="${media.originalUrl}" target="_blank" rel="noopener noreferrer" style="font-size:0.85rem;font-weight:700">Buka di ${escapeHtml(media.platform)} &nearr;</a>` : ''}
              </div>
            </article>
          `;
      }).join('')}
      </div>` : '<div class="info-panel">Belum ada video edukasi yang dipublikasikan.</div>';
    } else {
      contentHtml = gallery.length ? `<div class="grid-3">
        ${gallery.map((g) => `
          <article class="card">
            <div class="card-media"><img src="${sanitizeUrl(g.image_url)}" alt="${escapeHtml(g.title)}" loading="lazy"></div>
            <div class="card-body">
              <span class="badge">${escapeHtml(g.photo_type || 'Foto')}</span>
              <h3 class="card-title">${escapeHtml(g.title)}</h3>
              <p class="card-text">${escapeHtml(g.caption)}</p>
            </div>
          </article>
        `).join('')}
      </div>` : '<div class="info-panel">Belum ada foto galeri.</div>';
    }

    appRoot.innerHTML = `
      <section class="section">
        <div class="tabs">
          <button class="tab-btn ${STATE.mediaTab === 'infografis' ? 'active' : ''}" data-mtab="infografis">📊 Infografis (${infographics.length})</button>
          <button class="tab-btn ${STATE.mediaTab === 'video' ? 'active' : ''}" data-mtab="video">🎬 Video Grafis (${videos.length})</button>
          <button class="tab-btn ${STATE.mediaTab === 'galeri' ? 'active' : ''}" data-mtab="galeri">📸 Galeri Foto (${gallery.length})</button>
        </div>

        <div class="filter-bar">
          <select id="mediaPlantFilter" class="input-control">
            <option value="">Semua Tanaman</option>
            ${plants.map((p) => `<option value="${escapeHtml(p.id)}" ${STATE.mediaPlantId === p.id ? 'selected' : ''}>${escapeHtml(p.local_name)}</option>`).join('')}
          </select>
          <button type="button" id="mediaExportPdfBtn" class="btn btn-outline" style="padding:8px 14px;min-height:42px;margin-left:auto">🖨️ Cetak / PDF Katalog</button>
        </div>

        ${contentHtml}
      </section>
    `;

    appRoot.querySelectorAll('[data-mtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.mediaTab = btn.dataset.mtab;
        renderMultimedia();
      });
    });
    document.getElementById('mediaPlantFilter').addEventListener('change', (e) => {
      STATE.mediaPlantId = e.target.value;
      renderMultimedia();
    });
    const mediaPdfBtn = document.getElementById('mediaExportPdfBtn');
    if (mediaPdfBtn && window.RacketrootExport) {
      mediaPdfBtn.addEventListener('click', () => {
        const pObj = plants.find((p) => p.id === STATE.mediaPlantId);
        const tabLabelMap = {
          infografis: 'Infografis',
          video: 'Video Grafis',
          galeri: 'Galeri Foto'
        };
        window.RacketrootExport.printMultimediaPdf({
          infographics: STATE.mediaTab === 'infografis' ? infographics : [],
          videos: STATE.mediaTab === 'video' ? videos : [],
          gallery: STATE.mediaTab === 'galeri' ? gallery : [],
          filterPlantName: pObj ? pObj.local_name : 'Semua Tanaman',
          menuLabel: tabLabelMap[STATE.mediaTab] || 'Galeri Multimedia'
        });
      });
    }
  }

  // 5. ARTIKEL DAN PENGETAHUAN
  function renderArticleCard(art) {
    const img = sanitizeUrl(art.cover_image);
    return `
      <article class="card">
        ${img ? `<div class="card-media"><img src="${img}" alt="${escapeHtml(art.title)}" loading="lazy"></div>` : ''}
        <div class="card-body">
          <span class="badge">${escapeHtml(art.category_tag || 'Artikel')}</span>
          <h3 class="card-title">${escapeHtml(art.title)}</h3>
          <p class="card-text">${escapeHtml(art.summary)}</p>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:0.85rem;color:var(--text-muted)">
            <span>✍️ ${escapeHtml(art.author || 'Admin')}</span>
            <button class="btn btn-outline" data-read-article="${escapeHtml(art.id)}" style="padding:8px 16px;min-height:38px">Baca Selengkapnya</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderArtikel() {
    const articles = STATE.data.articles || [];
    const tags = [...new Set(articles.map((a) => a.category_tag).filter(Boolean))];
    const q = STATE.articleSearch.toLowerCase();

    const filtered = articles.filter((a) => {
      const mTag = !STATE.articleTag || a.category_tag === STATE.articleTag;
      const mSearch = !q || (a.title || '').toLowerCase().includes(q) || (a.summary || '').toLowerCase().includes(q);
      return mTag && mSearch;
    });

    appRoot.innerHTML = `
      <section class="section">
        <div class="filter-bar">
          <input type="search" id="artSearchInput" class="input-control search-input" placeholder="Cari judul atau topik artikel..." value="${escapeHtml(STATE.articleSearch)}">
          <select id="artTagSelect" class="input-control">
            <option value="">Semua Topik</option>
            ${tags.map((t) => `<option value="${escapeHtml(t)}" ${STATE.articleTag === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
          </select>
        </div>

        <div class="grid-2">
          ${filtered.length ? filtered.map(renderArticleCard).join('') : '<div class="info-panel">Belum ada artikel yang sesuai filter.</div>'}
        </div>
      </section>
    `;

    document.getElementById('artSearchInput').addEventListener('input', (e) => {
      STATE.articleSearch = e.target.value;
      renderArtikel();
      const inp = document.getElementById('artSearchInput');
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    });
    document.getElementById('artTagSelect').addEventListener('change', (e) => {
      STATE.articleTag = e.target.value;
      renderArtikel();
    });
    bindArticleReadButtons();
  }

  function bindArticleReadButtons() {
    appRoot.querySelectorAll('[data-read-article]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const art = (STATE.data.articles || []).find((a) => a.id === btn.dataset.readArticle);
        if (!art) return;
        const img = sanitizeUrl(art.cover_image);
        openModal(art.title, `
          ${img ? `<img src="${img}" alt="${escapeHtml(art.title)}" style="border-radius:12px;margin-bottom:16px;max-height:300px;width:100%;object-fit:cover">` : ''}
          <div style="margin-bottom:12px;display:flex;gap:10px;flex-wrap:wrap;font-size:0.86rem;color:var(--text-muted)">
            <span class="badge">${escapeHtml(art.category_tag)}</span>
            <span>✍️ ${escapeHtml(art.author)}</span>
            <span>📅 ${escapeHtml(art.published_date)}</span>
          </div>
          <p style="font-size:1rem;line-height:1.75">${formatMultilineHtml(art.content)}</p>
        `);
      });
    });
  }

  // =========================================================================
  // KODE AKSES EDITOR PUBLIK, JURNAL PERTUMBUHAN & JADWAL PIKET EKSKUL
  // =========================================================================

  function showPublicToast(msg, type = 'success') {
    let box = document.getElementById('publicToastBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'publicToastBox';
      box.className = 'toast-container';
      document.body.appendChild(box);
    }
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function isLocalFallbackMode() {
    return !API.hasApiUrl() || STATE.source === 'local-seed' || STATE.source === 'local-seed-fallback';
  }

  function saveLocalEntityFallback(typeKey, list) {
    try {
      localStorage.setItem(typeKey, JSON.stringify(list));
    } catch (e) { }
  }

  function applyLocalFallbackOverrides() {
    if (!isLocalFallbackMode() || !STATE.data) return;
    try {
      const lj = localStorage.getItem('racketroot_local_journals');
      if (lj) {
        const parsed = JSON.parse(lj);
        if (Array.isArray(parsed)) STATE.data.journals = parsed;
      }
      const ls = localStorage.getItem('racketroot_local_schedules');
      if (ls) {
        const parsedS = JSON.parse(ls);
        if (Array.isArray(parsedS)) STATE.data.schedules = parsedS;
      }
      const le = localStorage.getItem('racketroot_local_extracurriculars');
      if (le) {
        const parsedE = JSON.parse(le);
        if (Array.isArray(parsedE)) STATE.data.extracurriculars = parsedE;
      }
    } catch (e) { }
  }

  function openPhotoModal(url, title) {
    const clean = (API.normalizeImageUrl || API.sanitizeUrl)(url);
    if (!clean) return;
    openModal(title || 'Dokumentasi Foto', `
      <div style="text-align:center">
        <img src="${clean}" alt="${escapeHtml(title || 'Foto')}" style="max-width:100%;max-height:72vh;border-radius:14px;margin:0 auto;object-fit:contain;box-shadow:var(--shadow-sm)">
      </div>
    `);
  }

  function openAccessCodeModal(onSuccess) {
    openModal('🔑 Aktivasi Mode Editor', `
      <form id="accessCodeForm">
        <p style="margin-top:0;color:var(--text-muted);font-size:0.92rem">
          Masukkan <strong>Kode Akses Khusus</strong> untuk membuka fitur tambah, edit, unggah foto, dan hapus pada Jurnal Pertumbuhan &amp; Jadwal Piket.
        </p>
        <div style="margin-bottom:14px">
          <label style="display:block;font-weight:700;font-size:0.86rem;margin-bottom:6px;color:var(--green-dark)">Kode Akses</label>
          <div style="display:flex;gap:8px">
            <input type="password" id="accessCodeInput" class="input-control" style="flex:1" placeholder="Masukkan kode akses..." required autocomplete="off">
            <button type="button" id="toggleCodeVisBtn" class="btn btn-outline" style="padding:8px 12px;min-height:42px" title="Tampilkan/Sembunyikan">👁️</button>
          </div>
        </div>
        <div id="accessCodeError" style="color:var(--berry-red);font-size:0.86rem;margin-bottom:12px" hidden></div>
        <div style="display:flex;justify-content:flex-end;gap:10px">
          <button type="button" id="cancelCodeBtn" class="btn btn-outline">Batal</button>
          <button type="submit" id="verifyCodeBtn" class="btn btn-berry">🔓 Verifikasi &amp; Buka Akses</button>
        </div>
      </form>
    `);

    const inp = document.getElementById('accessCodeInput');
    const errEl = document.getElementById('accessCodeError');
    inp.focus();

    document.getElementById('toggleCodeVisBtn').addEventListener('click', () => {
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });
    document.getElementById('cancelCodeBtn').addEventListener('click', closeModal);

    document.getElementById('accessCodeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.hidden = true;
      const code = inp.value.trim();
      const btn = document.getElementById('verifyCodeBtn');
      btn.disabled = true;
      btn.textContent = 'Memeriksa...';

      try {
        if (API.hasApiUrl() && !isLocalFallbackMode()) {
          const res = await API.postRequest({ action: 'verifyAccessCode', accessCode: code });
          API.setEditorToken(res.token);
        } else {
          const expected = (window.RACKETROOT_CONFIG && window.RACKETROOT_CONFIG.LOCAL_EDITOR_ACCESS_CODE) || 'RACKETROOT2026';
          if (code !== expected) {
            throw new Error('Kode akses tidak sesuai.');
          }
          API.setEditorToken('LOCAL_EDITOR_ACTIVE');
        }
        closeModal();
        showPublicToast('Mode Editor aktif! Anda dapat menambah, mengedit, dan menghapus data.');
        if (onSuccess) onSuccess();
      } catch (err) {
        errEl.textContent = err.message || 'Kode akses tidak valid.';
        errEl.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = '🔓 Verifikasi & Buka Akses';
      }
    });
  }

  function compressImageFile(file, maxDim = 900, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function requireEditorAccess(onAuthorized) {
    if (API.isEditorUnlocked()) {
      onAuthorized();
      return;
    }
    openAccessCodeModal(onAuthorized);
  }

  function openSuperadminDeleteModal(entity, id, itemLabel, onDeleted) {
    openModal('🛡️ Persetujuan Superadmin Diperlukan', `
      <form id="superadminDeleteForm">
        <p style="margin-top:0;color:var(--text-muted);font-size:0.9rem">
          Penghapusan <strong>${escapeHtml(itemLabel)}</strong> tidak dapat dibatalkan dan memerlukan persetujuan akun <strong>Superadmin</strong>.
        </p>
        <div class="public-form-grid" style="margin-bottom:12px">
          <div class="form-group">
            <label>Username Superadmin *</label>
            <input type="text" id="saUsername" class="input-control" placeholder="mis. admin" required autocomplete="off">
          </div>
          <div class="form-group">
            <label>Password Superadmin *</label>
            <input type="password" id="saPassword" class="input-control" placeholder="Password superadmin..." required autocomplete="off">
          </div>
        </div>
        <div id="saDeleteError" style="color:var(--berry-red);font-size:0.86rem;margin-bottom:12px" hidden></div>
        <div style="display:flex;justify-content:flex-end;gap:10px">
          <button type="button" id="saCancelBtn" class="btn btn-outline">Batal</button>
          <button type="submit" id="saConfirmDelBtn" class="btn btn-berry">🗑️ Setujui &amp; Hapus Permanen</button>
        </div>
      </form>
    `);

    const userInp = document.getElementById('saUsername');
    const passInp = document.getElementById('saPassword');
    const errEl = document.getElementById('saDeleteError');
    userInp.focus();
    document.getElementById('saCancelBtn').addEventListener('click', closeModal);

    document.getElementById('superadminDeleteForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.hidden = true;
      const btn = document.getElementById('saConfirmDelBtn');
      btn.disabled = true;
      btn.textContent = 'Memverifikasi...';

      const username = userInp.value.trim();
      const password = passInp.value;

      try {
        if (API.hasApiUrl() && !isLocalFallbackMode()) {
          const loginRes = await API.postRequest({
            action: 'login',
            username,
            password
          });
          if (!loginRes.user || loginRes.user.role !== 'superadmin') {
            throw new Error('Ditolak: Hanya akun dengan peran Superadmin yang dapat menyetujui penghapusan.');
          }
          await API.postRequest({
            action: 'deleteEntity',
            token: loginRes.token,
            entity,
            id
          });
          API.invalidatePublicCache();
          const fresh = await API.getPublicBootstrap(true);
          STATE.data = fresh.data;
        } else {
          if (username.toLowerCase() !== 'admin' || password !== 'Racketroot@2026!') {
            throw new Error('Kredensial Superadmin tidak valid.');
          }
          if (entity === 'Plant_Journals') {
            const list = (STATE.data.journals || []).filter((x) => x.id !== id);
            STATE.data.journals = list;
            saveLocalEntityFallback('racketroot_local_journals', list);
          } else if (entity === 'Plant_Schedules') {
            const list = (STATE.data.schedules || []).filter((x) => x.id !== id);
            STATE.data.schedules = list;
            saveLocalEntityFallback('racketroot_local_schedules', list);
          }
        }
        closeModal();
        showPublicToast(`${itemLabel} berhasil dihapus atas persetujuan Superadmin.`, 'info');
        if (onDeleted) onDeleted();
      } catch (err) {
        errEl.textContent = err.message || 'Persetujuan Superadmin gagal.';
        errEl.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = '🗑️ Setujui & Hapus Permanen';
      }
    });
  }

  // 5B. JURNAL PERTUMBUHAN (PUBLIK + MODE EDITOR)
  function renderJurnal() {
    if (!window.RacketrootJournal) {
      appRoot.innerHTML = '<div class="info-panel">Modul Jurnal belum dimuat.</div>';
      return;
    }
    window.RacketrootJournal.render(appRoot, STATE.data, {
      isPublicMode: true,
      onOpenPhoto: (url, title) => openPhotoModal(url, title),
      onViewDetail: (rec) => openJournalDetailModal(rec),
      openCreateJournal: (plants) => requireEditorAccess(() => openJournalFormModal(null, plants)),
      openEditJournal: (rec, plants) => requireEditorAccess(() => openJournalFormModal(rec, plants)),
      deleteJournal: (id) => {
        const rec = (STATE.data.journals || []).find((x) => x.id === id);
        const label = rec ? `Jurnal ${rec.plant_name} (${rec.observation_date})` : 'Catatan Jurnal';
        openSuperadminDeleteModal('Plant_Journals', id, label, () => renderJurnal());
      }
    });
  }

  function openJournalDetailModal(rec) {
    if (!rec) return;
    const J = window.RacketrootJournal;
    const normalizeImg = API.normalizeImageUrl || API.sanitizeUrl;
    const photoSrc = normalizeImg(rec.photo_url);
    const showVal = (v, suffix = '') => (v !== undefined && v !== null && String(v).trim() !== '' ? `${escapeHtml(v)}${suffix}` : '-');
    const hTxt = J && J.isValidMetric(rec.height_cm) ? `${escapeHtml(rec.height_cm)} cm` : '-';
    const lTxt = J && J.isValidMetric(rec.leaf_count) ? `${escapeHtml(rec.leaf_count)} helai` : '-';

    openModal(`📓 Detail Jurnal • ${rec.plant_name || ''} (${rec.plant_code || '-'})`, `
      <div class="journal-detail-meta">
        <span class="badge">${escapeHtml(rec.observation_date || '-')}</span>
        <span class="badge">${escapeHtml(rec.plant_condition || '-')}</span>
        ${rec.growth_phase ? `<span class="badge">${escapeHtml(rec.growth_phase)}</span>` : ''}
        ${rec.plant_age_days !== '' && rec.plant_age_days !== undefined ? `<span class="badge">Umur ${escapeHtml(rec.plant_age_days)} hari</span>` : ''}
        ${rec.observer_name ? `<span style="font-size:0.84rem;color:var(--text-muted)">✍️ ${escapeHtml(rec.observer_name)}</span>` : ''}
      </div>

      ${photoSrc ? `
        <div style="margin:12px 0;text-align:center">
          <img src="${escapeHtml(photoSrc)}" alt="${escapeHtml(rec.plant_name)}" style="max-height:240px;max-width:100%;border-radius:12px;object-fit:contain;border:1px solid var(--border-color)">
        </div>
      ` : ''}

      <div class="journal-detail-panels">
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🌤️</span> 1. Kondisi Lingkungan</div>
          <div class="journal-detail-kv">
            <div><small>Cuaca</small><strong>${showVal(rec.weather_condition)}</strong></div>
            <div><small>Suhu</small><strong>${showVal(rec.temperature_c, ' °C')}</strong></div>
            <div><small>Kelembapan Media</small><strong>${showVal(rec.media_moisture)}</strong></div>
            <div><small>Kondisi Media Tanam</small><strong>${showVal(rec.media_condition)}</strong></div>
          </div>
        </div>

        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🌱</span> 2. Parameter Pertumbuhan (Morfologi)</div>
          <div class="journal-detail-kv">
            <div><small>Tinggi Tanaman</small><strong>${hTxt}</strong></div>
            <div><small>Jumlah Daun</small><strong>${lTxt}</strong></div>
            <div><small>Fase Pertumbuhan</small><strong>${showVal(rec.growth_phase)}</strong></div>
            <div><small>Kondisi / Warna Daun &amp; Batang</small><strong>${showVal(rec.stem_leaf_condition)}</strong></div>
            <div><small>Kondisi Bunga &amp; Buah</small><strong>${showVal(rec.flower_fruit_condition)}</strong></div>
          </div>
        </div>

        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🩺</span> 3. Kesehatan Tanaman (Hama &amp; Penyakit)</div>
          <div class="journal-detail-kv">
            <div><small>Status Kesehatan</small><strong>${showVal(rec.plant_condition)}</strong></div>
            <div><small>Pemeriksaan Hama &amp; Penyakit</small><strong>${showVal(rec.pest_disease)}</strong></div>
            <div><small>Gejala / Kendala Ditemukan</small><strong>${showVal(rec.issues_found)}</strong></div>
            <div><small>Tindakan Penanganan</small><strong>${showVal(rec.handling_actions)}</strong></div>
          </div>
        </div>

        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🧑‍🌾</span> 4. Perawatan &amp; Tindakan Hari Ini</div>
          <div class="journal-detail-kv">
            <div><small>Penyiraman</small><strong>${showVal(rec.watering_status)}</strong></div>
            <div><small>Penyiangan</small><strong>${showVal(rec.weeding_status)}</strong></div>
            <div><small>Pemupukan</small><strong>${showVal(rec.fertilizing_status)}</strong></div>
            <div><small>Tindakan Perawatan Lainnya</small><strong>${showVal(rec.care_actions)}</strong></div>
          </div>
        </div>
      </div>

      ${rec.progress_notes ? `
        <div class="info-panel" style="margin:12px 0 0;padding:12px 14px">
          <strong style="font-size:0.86rem;color:var(--green-dark)">📝 Catatan Perkembangan</strong>
          <p style="margin:6px 0 0;font-size:0.9rem">${formatMultilineHtml(rec.progress_notes)}</p>
        </div>
      ` : ''}
    `);
  }

  function openJournalFormModal(existingRec, plants) {
    const isEdit = Boolean(existingRec);
    const r = existingRec || {};
    const normalizeImg = API.normalizeImageUrl || API.sanitizeUrl;
    const todayStr = new Date().toISOString().slice(0, 10);
    const plantOpts = (plants || STATE.data.plants || []);
    const defaultPlant = plantOpts[0] || {};
    const previewInit = normalizeImg(r.photo_url || '');
    const allJournals = STATE.data.journals || STATE.data.Plant_Journals || [];
    const existingCodes = [...new Set(allJournals.map((j) => j.plant_code).filter(Boolean))];
    const initCode = r.plant_code !== undefined ? r.plant_code : (existingCodes[0] || 'STR-01');

    openModal(isEdit ? `✏️ Edit Catatan Jurnal (${r.observation_date || ''})` : '➕ Catat Pengamatan Jurnal Baru', `
      <form id="publicJournalForm">
        <!-- Identitas Tanaman & Tanggal Pengamatan -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🪴</span> Identitas Tanaman &amp; Waktu Pengamatan</div>
          <div class="public-form-grid">
            <div class="form-group">
              <label>Tanggal Pengamatan *</label>
              <input type="date" name="observation_date" class="input-control" value="${escapeHtml(r.observation_date || todayStr)}" required>
            </div>
            <div class="form-group">
              <label>Tanggal Tanam (hitung umur otomatis)</label>
              <input type="date" name="planting_date" id="pjPlantingDate" class="input-control" value="${escapeHtml(r.planting_date || defaultPlant.planting_date_default || '')}">
            </div>
            <div class="form-group">
              <label>Referensi Tanaman</label>
              <select name="plant_id" id="pjPlantId" class="input-control">
                <option value="">-- Pilih Tanaman --</option>
                ${plantOpts.map((p) => `<option value="${escapeHtml(p.id)}" data-pname="${escapeHtml(p.local_name)}" ${(r.plant_id || defaultPlant.id) === p.id ? 'selected' : ''}>${escapeHtml(p.local_name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Nama Tanaman *</label>
              <input type="text" name="plant_name" id="pjPlantName" class="input-control" value="${escapeHtml(r.plant_name || defaultPlant.local_name || 'Stroberi')}" required>
            </div>
            <div class="form-group">
              <label>Kode / ID Tanaman *</label>
              <input type="text" name="plant_code" id="pjPlantCode" list="pjPlantCodeList" class="input-control" placeholder="Pilih atau ketik kode, mis. STR-01" value="${escapeHtml(initCode)}" required autocomplete="off">
              <datalist id="pjPlantCodeList">
                ${existingCodes.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="form-group">
              <label>Nama Pengamat</label>
              <input type="text" name="observer_name" class="input-control" placeholder="Nama siswa / tim" value="${escapeHtml(r.observer_name || '')}">
            </div>
            <div id="pjCodeHistoryBox" class="form-group full journal-code-history-box" hidden></div>
          </div>
        </div>

        <!-- Panel 1: Kondisi Lingkungan -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🌤️</span> 1. Kondisi Lingkungan</div>
          <div class="public-form-grid">
            <div class="form-group">
              <label>Cuaca</label>
              <input type="text" name="weather_condition" list="pjWeatherList" class="input-control" placeholder="mis. Cerah, Berawan, Hujan" value="${escapeHtml(r.weather_condition || '')}">
              <datalist id="pjWeatherList">
                <option value="Cerah"></option>
                <option value="Cerah Berawan"></option>
                <option value="Berawan / Mendung"></option>
                <option value="Hujan Ringan"></option>
                <option value="Hujan Deras"></option>
                <option value="Panas Terik"></option>
              </datalist>
            </div>
            <div class="form-group">
              <label>Suhu Lingkungan (°C)</label>
              <input type="number" step="any" name="temperature_c" class="input-control" placeholder="mis. 24" value="${escapeHtml(r.temperature_c !== undefined && r.temperature_c !== null ? r.temperature_c : '')}">
            </div>
            <div class="form-group">
              <label>Kelembapan Media Tanam</label>
              <input type="text" name="media_moisture" list="pjMoistureList" class="input-control" placeholder="mis. Lembap Optimal, Kering, Basah" value="${escapeHtml(r.media_moisture || '')}">
              <datalist id="pjMoistureList">
                <option value="Lembap Optimal"></option>
                <option value="Agak Kering"></option>
                <option value="Kering"></option>
                <option value="Basah / Terlalu Lembap"></option>
              </datalist>
            </div>
            <div class="form-group">
              <label>Kondisi Fisik Media Tanam</label>
              <input type="text" name="media_condition" class="input-control" placeholder="mis. Gembur, pH 6.0" value="${escapeHtml(r.media_condition || '')}">
            </div>
          </div>
        </div>

        <!-- Panel 2: Parameter Pertumbuhan (Morfologi) -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🌱</span> 2. Parameter Pertumbuhan (Morfologi)</div>
          <div class="public-form-grid">
            <div class="form-group">
              <label>Tinggi Tanaman (cm) <small style="font-weight:500;color:var(--text-muted)">(opsional)</small></label>
              <input type="number" step="any" min="0" name="height_cm" id="pjHeightInput" class="input-control" placeholder="Isi jika diukur..." value="${escapeHtml(r.height_cm !== undefined && r.height_cm !== null ? r.height_cm : '')}">
              <small id="pjHeightRefHint" class="journal-ref-hint"></small>
            </div>
            <div class="form-group">
              <label>Jumlah Daun (helai) <small style="font-weight:500;color:var(--text-muted)">(opsional)</small></label>
              <input type="number" step="1" min="0" name="leaf_count" id="pjLeafInput" class="input-control" placeholder="Isi jika dihitung..." value="${escapeHtml(r.leaf_count !== undefined && r.leaf_count !== null ? r.leaf_count : '')}">
              <small id="pjLeafRefHint" class="journal-ref-hint"></small>
            </div>
            <div class="form-group">
              <label>Fase Pertumbuhan</label>
              <input type="text" name="growth_phase" list="pjPhaseList" class="input-control" placeholder="mis. Vegetatif, Stolon, Berbunga" value="${escapeHtml(r.growth_phase || '')}">
              <datalist id="pjPhaseList">
                <option value="Bibit / Adaptasi"></option>
                <option value="Vegetatif"></option>
                <option value="Pembentukan Stolon"></option>
                <option value="Berbunga"></option>
                <option value="Berbuah / Pembuahan"></option>
                <option value="Panen"></option>
              </datalist>
            </div>
            <div class="form-group">
              <label>Kondisi / Warna Daun &amp; Batang</label>
              <input type="text" name="stem_leaf_condition" class="input-control" placeholder="mis. Hijau segar, daun trifoliate sehat" value="${escapeHtml(r.stem_leaf_condition || '')}">
            </div>
            <div class="form-group full">
              <label>Kondisi Bunga, Stolon &amp; Buah</label>
              <input type="text" name="flower_fruit_condition" class="input-control" placeholder="mis. Muncul 2 kuncup bunga putih / 1 sulur stolon" value="${escapeHtml(r.flower_fruit_condition || '')}">
            </div>
          </div>
        </div>

        <!-- Panel 3: Kesehatan Tanaman (Hama & Penyakit) -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🩺</span> 3. Kesehatan Tanaman (Hama &amp; Penyakit)</div>
          <div class="public-form-grid">
            <div class="form-group">
              <label>Status Kesehatan / Kondisi Umum</label>
              <select name="plant_condition" class="input-control">
                ${['Sangat Sehat', 'Sehat', 'Cukup Baik', 'Kurang Sehat', 'Sakit / Kritis'].map((opt) =>
      `<option value="${opt}" ${(r.plant_condition || 'Sehat') === opt ? 'selected' : ''}>${opt}</option>`
    ).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Pemeriksaan Hama &amp; Penyakit</label>
              <input type="text" name="pest_disease" class="input-control" placeholder="mis. Tidak ada / Kutu daun / Bercak daun" value="${escapeHtml(r.pest_disease || '')}">
            </div>
            <div class="form-group">
              <label>Gejala / Kendala yang Ditemukan</label>
              <input type="text" name="issues_found" class="input-control" placeholder="mis. Tepi daun menguning, ujung kering" value="${escapeHtml(r.issues_found || '')}">
            </div>
            <div class="form-group">
              <label>Tindakan Penanganan</label>
              <input type="text" name="handling_actions" class="input-control" placeholder="mis. Semprot pestisida nabati, pangkas daun sakit" value="${escapeHtml(r.handling_actions || '')}">
            </div>
          </div>
        </div>

        <!-- Panel 4: Perawatan & Tindakan Hari Ini -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🧑‍🌾</span> 4. Perawatan &amp; Tindakan Hari Ini</div>
          <div class="public-form-grid">
            <div class="form-group">
              <label>Penyiraman</label>
              <input type="text" name="watering_status" class="input-control" placeholder="mis. 2x sehari (pagi &amp; sore)" value="${escapeHtml(r.watering_status || '')}">
            </div>
            <div class="form-group">
              <label>Penyiangan</label>
              <input type="text" name="weeding_status" class="input-control" placeholder="mis. Bersih, cabut gulma sekitar pot" value="${escapeHtml(r.weeding_status || '')}">
            </div>
            <div class="form-group">
              <label>Pemupukan</label>
              <input type="text" name="fertilizing_status" class="input-control" placeholder="mis. POC 5 ml/L / NPK 16-16-16" value="${escapeHtml(r.fertilizing_status || '')}">
            </div>
            <div class="form-group">
              <label>Tindakan Perawatan Lainnya</label>
              <input type="text" name="care_actions" class="input-control" placeholder="Pemangkasan daun tua, potong stolon, gemburkan media" value="${escapeHtml(r.care_actions || '')}">
            </div>
          </div>
        </div>

        <!-- Catatan Perkembangan & Dokumentasi Foto -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>📷</span> Catatan Perkembangan &amp; Dokumentasi Foto</div>
          <div class="public-form-grid">
            <div class="form-group full">
              <label>Catatan Perkembangan</label>
              <textarea name="progress_notes" class="input-control" rows="3" placeholder="Ringkasan perkembangan tanaman hari ini...">${escapeHtml(r.progress_notes || '')}</textarea>
            </div>
            <div class="form-group full">
              <label>Dokumentasi Foto (URL / Link Google Drive / Upload Langsung)</label>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <input type="text" name="photo_url" id="pjPhotoUrl" class="input-control" style="flex:1;min-width:180px" placeholder="Tempel URL gambar / link Google Drive..." value="${escapeHtml(r.photo_url || '')}">
                <label class="btn btn-outline" style="padding:8px 14px;min-height:42px;cursor:pointer">
                  📤 Upload Foto
                  <input type="file" accept="image/*" id="pjPhotoFile" style="display:none">
                </label>
              </div>
              <div id="pjPhotoPreviewWrap" style="margin-top:10px" ${previewInit ? '' : 'hidden'}>
                <img id="pjPhotoPreviewImg" src="${escapeHtml(previewInit)}" alt="Pratinjau Foto" style="max-height:160px;border-radius:12px;border:1px solid var(--border-color);object-fit:cover">
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
          <button type="button" id="pjCancelBtn" class="btn btn-outline">Batal</button>
          <button type="submit" id="pjSaveBtn" class="btn btn-berry">💾 Simpan Jurnal</button>
        </div>
      </form>
    `);

    const plantSelect = document.getElementById('pjPlantId');
    const plantNameInp = document.getElementById('pjPlantName');
    const plantCodeInp = document.getElementById('pjPlantCode');
    const plantingDateInp = document.getElementById('pjPlantingDate');
    const codeHistoryBox = document.getElementById('pjCodeHistoryBox');
    const heightInp = document.getElementById('pjHeightInput');
    const leafInp = document.getElementById('pjLeafInput');
    const heightRefHint = document.getElementById('pjHeightRefHint');
    const leafRefHint = document.getElementById('pjLeafRefHint');
    const photoUrlInp = document.getElementById('pjPhotoUrl');
    const photoFileInp = document.getElementById('pjPhotoFile');
    const previewWrap = document.getElementById('pjPhotoPreviewWrap');
    const previewImg = document.getElementById('pjPhotoPreviewImg');

    function updateCodeHistoryAndRefs() {
      const code = (plantCodeInp.value || '').trim();
      const J = window.RacketrootJournal;
      if (!J || !code) {
        codeHistoryBox.hidden = true;
        heightRefHint.innerHTML = '';
        leafRefHint.innerHTML = '';
        return;
      }

      const info = J.getLatestMetricsForCode(allJournals, code, isEdit ? r.id : null);
      if (info.history.length > 0) {
        const recentList = info.history.slice(-5); // Tampilkan kronologis hingga 5 catatan terakhir
        codeHistoryBox.innerHTML = `
          <div class="journal-history-header">
            <strong>📜 Riwayat Pengamatan Kode ${escapeHtml(code)} (${info.history.length} catatan sebelumnya)</strong>
            <small>Urutan kronologis sebagai referensi (tidak otomatis menimpa input baru)</small>
          </div>
          <div class="journal-history-mini-list">
            ${recentList.map((h) => `
              <div class="journal-history-mini-item">
                <span>📅 <strong>${escapeHtml(h.observation_date || '-')}</strong></span>
                <span>📏 ${J.isValidMetric(h.height_cm) ? escapeHtml(h.height_cm) + ' cm' : '-'}</span>
                <span>🍃 ${J.isValidMetric(h.leaf_count) ? escapeHtml(h.leaf_count) + ' helai' : '-'}</span>
                <span class="badge">${escapeHtml(h.plant_condition || '-')}</span>
              </div>
            `).join('')}
          </div>
        `;
        codeHistoryBox.hidden = false;

        if (!isEdit && info.latestRecord) {
          if (info.latestRecord.plant_name) plantNameInp.value = info.latestRecord.plant_name;
          if (info.latestRecord.planting_date) plantingDateInp.value = info.latestRecord.planting_date;
        }
      } else {
        codeHistoryBox.innerHTML = `<small style="color:var(--text-muted)">ℹ️ Belum ada riwayat pengamatan sebelumnya untuk kode <strong>${escapeHtml(code)}</strong>.</small>`;
        codeHistoryBox.hidden = false;
      }

      if (info.latestHeight) {
        heightInp.placeholder = `Ref: ${info.latestHeight.value} cm`;
        heightRefHint.innerHTML = `Ref terakhir (${escapeHtml(info.latestHeight.date)}): <strong>${info.latestHeight.value} cm</strong> <button type="button" class="btn-copy-ref" data-copy-target="pjHeightInput" data-copy-val="${info.latestHeight.value}">Gunakan</button>`;
      } else {
        heightInp.placeholder = 'Isi jika diukur...';
        heightRefHint.innerHTML = '';
      }

      if (info.latestLeaf) {
        leafInp.placeholder = `Ref: ${info.latestLeaf.value} helai`;
        leafRefHint.innerHTML = `Ref terakhir (${escapeHtml(info.latestLeaf.date)}): <strong>${info.latestLeaf.value} helai</strong> <button type="button" class="btn-copy-ref" data-copy-target="pjLeafInput" data-copy-val="${info.latestLeaf.value}">Gunakan</button>`;
      } else {
        leafInp.placeholder = 'Isi jika dihitung...';
        leafRefHint.innerHTML = '';
      }

      document.querySelectorAll('.btn-copy-ref').forEach((btn) => {
        btn.addEventListener('click', () => {
          const targetEl = document.getElementById(btn.dataset.copyTarget);
          if (targetEl) {
            targetEl.value = btn.dataset.copyVal;
            targetEl.focus();
          }
        });
      });
    }

    updateCodeHistoryAndRefs();
    plantCodeInp.addEventListener('input', updateCodeHistoryAndRefs);
    plantCodeInp.addEventListener('change', updateCodeHistoryAndRefs);

    plantSelect.addEventListener('change', () => {
      const opt = plantSelect.options[plantSelect.selectedIndex];
      if (opt && opt.dataset.pname) plantNameInp.value = opt.dataset.pname;
    });

    function updatePreview(val) {
      const norm = normalizeImg(val);
      if (norm) {
        previewImg.src = norm;
        previewWrap.hidden = false;
      } else {
        previewWrap.hidden = true;
      }
    }

    photoUrlInp.addEventListener('input', () => updatePreview(photoUrlInp.value));

    photoFileInp.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > (window.RACKETROOT_CONFIG.MAX_IMAGE_SIZE_BYTES || 3145728)) {
        showPublicToast('Ukuran gambar maksimal 3 MB.', 'error');
        return;
      }

      try {
        if (API.hasApiUrl() && !isLocalFallbackMode()) {
          showPublicToast('Mengunggah foto ke Google Drive...', 'info');
          const reader = new FileReader();
          reader.onload = async () => {
            try {
              const up = await API.postRequest({
                action: 'uploadImage',
                token: API.getActiveWriteToken(),
                fileName: file.name,
                mimeType: file.type,
                base64Data: reader.result
              });
              photoUrlInp.value = up.data.url;
              updatePreview(up.data.url);
              showPublicToast('Foto berhasil diunggah ke Google Drive!');
            } catch (err) {
              showPublicToast(err.message, 'error');
            }
          };
          reader.readAsDataURL(file);
        } else {
          const dataUrl = await compressImageFile(file);
          photoUrlInp.value = dataUrl;
          updatePreview(dataUrl);
          showPublicToast('Foto siap disimpan di rekap jurnal!');
        }
      } catch (err) {
        showPublicToast(err.message, 'error');
      }
    });

    document.getElementById('pjCancelBtn').addEventListener('click', closeModal);

    document.getElementById('publicJournalForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('pjSaveBtn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Menyimpan...';

      const payload = {};
      new FormData(e.target).forEach((v, k) => { payload[k] = v; });
      if (payload.photo_url) {
        payload.photo_url = normalizeImg(payload.photo_url) || payload.photo_url;
      }
      if (payload.planting_date && payload.observation_date) {
        payload.plant_age_days = window.RacketrootJournal.calcAgeDays(payload.planting_date, payload.observation_date);
      }

      try {
        if (API.hasApiUrl() && !isLocalFallbackMode()) {
          if (isEdit) {
            await API.postRequest({
              action: 'updateEntity',
              token: API.getActiveWriteToken(),
              entity: 'Plant_Journals',
              id: existingRec.id,
              payload
            });
          } else {
            await API.postRequest({
              action: 'createEntity',
              token: API.getActiveWriteToken(),
              entity: 'Plant_Journals',
              payload
            });
          }
          API.invalidatePublicCache();
          const fresh = await API.getPublicBootstrap(true);
          STATE.data = fresh.data;
        } else {
          const list = (STATE.data.journals || []).slice();
          if (isEdit) {
            const idx = list.findIndex((x) => x.id === existingRec.id);
            if (idx !== -1) list[idx] = { ...list[idx], ...payload };
          } else {
            payload.id = 'JRN-' + Date.now().toString(36).toUpperCase();
            list.unshift(payload);
          }
          STATE.data.journals = list;
          saveLocalEntityFallback('racketroot_local_journals', list);
        }
        closeModal();
        showPublicToast(isEdit ? 'Catatan jurnal diperbarui.' : 'Catatan jurnal baru berhasil disimpan!');
        renderJurnal();
      } catch (err) {
        showPublicToast(err.message, 'error');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 Simpan Jurnal';
      }
    });
  }

  async function handleDeleteJournal(id) {
    if (!confirm('Yakin ingin menghapus catatan jurnal ini?')) return;
    try {
      if (API.hasApiUrl() && !isLocalFallbackMode()) {
        await API.postRequest({
          action: 'deleteEntity',
          token: API.getActiveWriteToken(),
          entity: 'Plant_Journals',
          id
        });
        API.invalidatePublicCache();
        const fresh = await API.getPublicBootstrap(true);
        STATE.data = fresh.data;
      } else {
        const list = (STATE.data.journals || []).filter((x) => x.id !== id);
        STATE.data.journals = list;
        saveLocalEntityFallback('racketroot_local_journals', list);
      }
      showPublicToast('Catatan jurnal dihapus.', 'info');
      renderJurnal();
    } catch (err) {
      showPublicToast(err.message, 'error');
    }
  }

  // 5C. JADWAL PIKET TANAMAN MULTI-EKSTRAKURIKULER
  function parseJsonList(raw) {
    if (Array.isArray(raw)) return raw;
    try {
      const parsed = JSON.parse(raw || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function parseScheduleMembers(raw) {
    return parseJsonList(raw);
  }

  function parseSchedulePlants(raw) {
    return parseJsonList(raw);
  }

  function getMasterExtracurriculars() {
    const list = (STATE.data && STATE.data.extracurriculars) ? STATE.data.extracurriculars.slice() : [];
    if (!list.some((e) => e.id === 'EKS-BULUTANGKIS')) {
      list.unshift({
        id: 'EKS-BULUTANGKIS',
        name: 'Bulutangkis',
        slug: 'bulutangkis',
        icon: '🏸',
        description: 'Ekstrakurikuler Bulutangkis SMAN 2 Ciamis',
        is_active: 'true',
        sort_order: 1
      });
    }
    return list.sort((a, b) => Number(a.sort_order || 99) - Number(b.sort_order || 99) || String(a.name || '').localeCompare(String(b.name || '')));
  }

  function resolveScheduleEkskul(sch, ekskulList) {
    const targetId = sch.ekskul_id || 'EKS-BULUTANGKIS';
    const found = ekskulList.find((e) => e.id === targetId);
    if (found) return found;
    return {
      id: targetId,
      name: sch.ekskul_name || 'Bulutangkis',
      icon: '🌿',
      is_active: 'true'
    };
  }

  function renderJadwal() {
    const ekskulList = getMasterExtracurriculars();
    const schedules = (STATE.data.schedules || []).slice()
      .sort((a, b) => Number(a.day_order || 99) - Number(b.day_order || 99));

    const weeks = [...new Set(schedules.map((s) => s.week_label || 'Minggu Pertama'))];
    if (!weeks.length) weeks.push('Minggu Pertama');
    if (STATE.scheduleWeek && !weeks.includes(STATE.scheduleWeek) && STATE.scheduleWeek !== '__ALL__') {
      STATE.scheduleWeek = weeks[0];
    }
    if (!STATE.scheduleWeek) {
      STATE.scheduleWeek = weeks[0];
    }

    const activeEkskuls = ekskulList.filter((e) => String(e.is_active).toLowerCase() !== 'false');
    const q = String(STATE.scheduleSearch || '').trim().toLowerCase();

    const filteredItems = schedules.filter((s) => {
      const eks = resolveScheduleEkskul(s, ekskulList);
      const matchWeek = STATE.scheduleWeek === '__ALL__' || (s.week_label || 'Minggu Pertama') === STATE.scheduleWeek;
      const matchEks = !STATE.scheduleEkskul || eks.id === STATE.scheduleEkskul;
      const matchDay = !STATE.scheduleDay || String(s.day_name || '').toLowerCase() === STATE.scheduleDay.toLowerCase();
      if (!matchWeek || !matchEks || !matchDay) return false;
      if (!q) return true;
      const members = parseScheduleMembers(s.members_json);
      const plants = parseSchedulePlants(s.plants_json);
      const haystack = [
        eks.name, s.week_label, s.day_name, s.schedule_date, s.tasks, s.notes,
        members.map((m) => `${m.name} ${m.kelas}`).join(' '),
        plants.map((p) => `${p.name} ${p.code}`).join(' ')
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });

    const totalMembers = filteredItems.reduce((acc, item) => acc + parseScheduleMembers(item.members_json).length, 0);
    const uniqueEkskulInView = new Set(filteredItems.map((s) => resolveScheduleEkskul(s, ekskulList).id)).size;

    appRoot.innerHTML = `
      <section class="section">
        <div class="schedule-hero">
          <div class="schedule-hero-text">
            <span class="badge" style="background:rgba(255,255,255,0.22);color:#fff;margin-bottom:8px">🏫 SMAN 2 Ciamis • RACKETROOT Multi-Ekskul</span>
            <h2>Jadwal Piket Perawatan Tanaman</h2>
            <p>Pembagian jadwal harian penyiraman, pemupukan, dan pemantauan tanaman untuk seluruh ekstrakurikuler SMAN 2 Ciamis.</p>
          </div>
          <div class="schedule-hero-stats">
            <div class="schedule-mini-stat"><strong>${activeEkskuls.length} Ekskul</strong><span>Ekskul Aktif</span></div>
            <div class="schedule-mini-stat"><strong>${filteredItems.length} Jadwal</strong><span>${uniqueEkskulInView} Ekskul Tampil</span></div>
            <div class="schedule-mini-stat"><strong>${totalMembers} Siswa</strong><span>Petugas Terdaftar</span></div>
          </div>
        </div>

        <div class="filter-bar no-print" style="margin-bottom:14px">
          <input type="search" id="schSearchInput" class="input-control search-input" placeholder="Cari nama ekskul, siswa, tanaman, atau tugas..." value="${escapeHtml(STATE.scheduleSearch)}">
          <select id="schEkskulFilter" class="input-control" aria-label="Filter Ekstrakurikuler">
            <option value="">Semua Ekstrakurikuler (${ekskulList.length})</option>
            ${ekskulList.map((e) => {
              const archivedTag = String(e.is_active).toLowerCase() === 'false' ? ' (Diarsipkan)' : '';
              return `<option value="${escapeHtml(e.id)}" ${STATE.scheduleEkskul === e.id ? 'selected' : ''}>${escapeHtml(e.icon || '🌿')} ${escapeHtml(e.name)}${archivedTag}</option>`;
            }).join('')}
          </select>
          <select id="schDayFilter" class="input-control" aria-label="Filter Hari">
            <option value="">Semua Hari</option>
            ${['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((d) =>
              `<option value="${d}" ${STATE.scheduleDay === d ? 'selected' : ''}>${d}</option>`
            ).join('')}
          </select>
        </div>

        <div class="schedule-week-bar">
          <div class="tabs" style="margin-bottom:0">
            ${weeks.map((w) => `
              <button type="button" class="tab-btn ${STATE.scheduleWeek === w ? 'active' : ''}" data-sch-week="${escapeHtml(w)}">📅 ${escapeHtml(w)}</button>
            `).join('')}
            <button type="button" class="tab-btn ${STATE.scheduleWeek === '__ALL__' ? 'active' : ''}" data-sch-week="__ALL__">Semua Periode</button>
          </div>
          <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" id="schPrintBtn" class="btn btn-outline" style="padding:8px 14px;min-height:38px">🖨️ Cetak Jadwal</button>
            <button type="button" id="schManageEkskulBtn" class="btn btn-outline" style="padding:8px 14px;min-height:38px">⚙️ Kelola Ekskul</button>
            <button type="button" id="schAddBtn" class="btn btn-berry" style="padding:8px 16px;min-height:38px">+ Tambah Jadwal</button>
          </div>
        </div>

        ${filteredItems.length ? `
          <div class="schedule-grid">
            ${filteredItems.map((day) => {
      const eks = resolveScheduleEkskul(day, ekskulList);
      const isArchivedEks = String(eks.is_active).toLowerCase() === 'false';
      const members = parseScheduleMembers(day.members_json);
      const plants = parseSchedulePlants(day.plants_json);
      return `
                <article class="schedule-day-card">
                  <div class="schedule-day-header">
                    <div>
                      <div class="schedule-ekskul-pill">
                        <span>${escapeHtml(eks.icon || '🌿')}</span>
                        <span>${escapeHtml(eks.name)}</span>
                        ${isArchivedEks ? '<span class="schedule-archived-tag">Diarsipkan</span>' : ''}
                      </div>
                      <span class="schedule-week-tag">${escapeHtml(day.week_label || 'Minggu Pertama')}${day.schedule_date ? ' • ' + escapeHtml(day.schedule_date) : ''}</span>
                      <h3>${escapeHtml(day.day_name)}</h3>
                    </div>
                    <div class="no-print" style="display:flex;gap:6px;flex-shrink:0">
                      <button type="button" class="btn-sm edit" data-sch-edit="${escapeHtml(day.id)}">✏️ Edit</button>
                      <button type="button" class="btn-sm del" data-sch-del="${escapeHtml(day.id)}">Hapus</button>
                    </div>
                  </div>

                  ${plants.length ? `
                    <div class="schedule-plants-box">
                      <small style="font-weight:700;color:var(--green-dark);display:block;margin-bottom:4px">🪴 Tanaman Dirawat:</small>
                      <div class="schedule-plants-chips">
                        ${plants.map((p) => `<span class="schedule-plant-chip">${escapeHtml(p.name)}${p.code ? ` (${escapeHtml(p.code)})` : ''}</span>`).join('')}
                      </div>
                    </div>
                  ` : ''}

                  <ol class="schedule-member-list">
                    ${members.length ? members.map((m, idx) => `
                      <li class="schedule-member-item">
                        <span class="schedule-member-num">${idx + 1}</span>
                        <span class="schedule-member-name">${escapeHtml(m.name || '')}</span>
                        ${m.kelas ? `<span class="schedule-member-class">${escapeHtml(m.kelas)}</span>` : ''}
                      </li>
                    `).join('') : '<li style="color:var(--text-muted);font-size:0.86rem">Belum ada anggota terjadwal.</li>'}
                  </ol>

                  ${(day.tasks || day.notes) ? `
                    <div class="schedule-task-box">
                      ${day.tasks ? `<div><strong>🌱 Tugas:</strong> ${escapeHtml(day.tasks)}</div>` : ''}
                      ${day.notes ? `<div style="margin-top:4px;color:var(--text-muted)"><strong>📝 Catatan:</strong> ${escapeHtml(day.notes)}</div>` : ''}
                    </div>
                  ` : ''}
                </article>
              `;
    }).join('')}
          </div>
        ` : `<div class="info-panel">Belum ada jadwal yang sesuai filter saat ini.</div>`}
      </section>
    `;

    const schSearchInp = document.getElementById('schSearchInput');
    if (schSearchInp) {
      schSearchInp.addEventListener('input', (e) => {
        STATE.scheduleSearch = e.target.value;
        renderJadwal();
        const inp = document.getElementById('schSearchInput');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      });
    }
    const schEksSel = document.getElementById('schEkskulFilter');
    if (schEksSel) {
      schEksSel.addEventListener('change', (e) => {
        STATE.scheduleEkskul = e.target.value;
        renderJadwal();
      });
    }
    const schDaySel = document.getElementById('schDayFilter');
    if (schDaySel) {
      schDaySel.addEventListener('change', (e) => {
        STATE.scheduleDay = e.target.value;
        renderJadwal();
      });
    }

    appRoot.querySelectorAll('[data-sch-week]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.scheduleWeek = btn.dataset.schWeek;
        renderJadwal();
      });
    });

    const printBtn = document.getElementById('schPrintBtn');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        const prevTitle = document.title;
        const eksObj = ekskulList.find((e) => e.id === STATE.scheduleEkskul);
        const eksLabel = eksObj ? eksObj.name : 'Semua Ekskul';
        const wkLabel = STATE.scheduleWeek === '__ALL__' ? 'Semua Periode' : (STATE.scheduleWeek || 'Minggu Pertama');
        document.title = `Racketroot - Jadwal Piket - ${eksLabel} - ${wkLabel}`;
        const cleanup = () => {
          document.title = prevTitle;
          window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup);
        window.print();
      });
    }

    const manageEksBtn = document.getElementById('schManageEkskulBtn');
    if (manageEksBtn) manageEksBtn.addEventListener('click', () => requireEditorAccess(() => openExtracurricularManagerModal()));

    const addBtn = document.getElementById('schAddBtn');
    if (addBtn) addBtn.addEventListener('click', () => requireEditorAccess(() => openScheduleFormModal(null, STATE.scheduleWeek === '__ALL__' ? 'Minggu Pertama' : STATE.scheduleWeek)));

    appRoot.querySelectorAll('[data-sch-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = schedules.find((x) => x.id === btn.dataset.schEdit);
        if (item) requireEditorAccess(() => openScheduleFormModal(item, item.week_label));
      });
    });

    appRoot.querySelectorAll('[data-sch-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = schedules.find((x) => x.id === btn.dataset.schDel);
        const eks = item ? resolveScheduleEkskul(item, ekskulList) : null;
        const label = item ? `Jadwal ${eks ? eks.name + ' - ' : ''}${item.day_name} (${item.week_label})` : 'Jadwal Piket';
        openSuperadminDeleteModal('Plant_Schedules', btn.dataset.schDel, label, () => renderJadwal());
      });
    });
  }

  function openExtracurricularManagerModal() {
    const ekskulList = getMasterExtracurriculars();

    openModal('🏫 Kelola Master Ekstrakurikuler', `
      <div style="display:grid;gap:14px">
        <form id="ekskulMasterForm" class="journal-form-panel" style="margin-bottom:0">
          <div class="journal-panel-title"><span>➕</span> <span id="eksFormHeading">Tambah Ekstrakurikuler Baru</span></div>
          <input type="hidden" id="eksEditId" value="">
          <div class="public-form-grid">
            <div class="form-group">
              <label>Nama Ekstrakurikuler *</label>
              <input type="text" id="eksNameInput" class="input-control" placeholder="mis. Paskibra, Pramuka, PMR, Futsal..." required>
            </div>
            <div class="form-group">
              <label>Ikon Emoji</label>
              <input type="text" id="eksIconInput" class="input-control" placeholder="mis. 🏸, ⛺, 🩺, ⚽" value="🌿">
            </div>
            <div class="form-group full">
              <label>Keterangan / Area Taman</label>
              <input type="text" id="eksDescInput" class="input-control" placeholder="Deskripsi singkat atau lokasi tanaman ekskul...">
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px">
            <button type="button" id="eksResetFormBtn" class="btn btn-outline" style="padding:7px 12px;min-height:36px" hidden>Batal Edit</button>
            <button type="submit" id="eksSaveBtn" class="btn btn-berry" style="padding:7px 16px;min-height:36px">💾 Simpan Ekskul</button>
          </div>
        </form>

        <div class="journal-form-panel" style="margin-bottom:0">
          <div class="journal-panel-title"><span>📋</span> Daftar Master Ekstrakurikuler (${ekskulList.length})</div>
          <div style="display:grid;gap:8px;max-height:270px;overflow-y:auto">
            ${ekskulList.map((e) => {
              const isActive = String(e.is_active).toLowerCase() !== 'false';
              return `
                <div class="schedule-member-item" style="justify-content:space-between;flex-wrap:wrap">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
                    <span style="font-size:1.25rem">${escapeHtml(e.icon || '🌿')}</span>
                    <div style="min-width:0">
                      <strong style="font-size:0.9rem;color:var(--green-dark)">${escapeHtml(e.name)}</strong>
                      <span class="badge" style="margin-left:6px;${isActive ? '' : 'background:#f1f5f9;color:#64748b'}">${isActive ? 'Aktif' : 'Diarsipkan'}</span>
                      ${e.description ? `<div style="font-size:0.76rem;color:var(--text-muted)">${escapeHtml(e.description)}</div>` : ''}
                    </div>
                  </div>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="btn-sm edit" data-eks-edit="${escapeHtml(e.id)}">Edit</button>
                    <button type="button" class="btn-sm" data-eks-toggle="${escapeHtml(e.id)}">${isActive ? 'Arsipkan' : 'Aktifkan'}</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `);

    const editIdInp = document.getElementById('eksEditId');
    const headingEl = document.getElementById('eksFormHeading');
    const nameInp = document.getElementById('eksNameInput');
    const iconInp = document.getElementById('eksIconInput');
    const descInp = document.getElementById('eksDescInput');
    const resetBtn = document.getElementById('eksResetFormBtn');

    function resetEkskulForm() {
      editIdInp.value = '';
      headingEl.textContent = 'Tambah Ekstrakurikuler Baru';
      nameInp.value = '';
      iconInp.value = '🌿';
      descInp.value = '';
      resetBtn.hidden = true;
    }

    resetBtn.addEventListener('click', resetEkskulForm);

    document.querySelectorAll('[data-eks-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = ekskulList.find((x) => x.id === btn.dataset.eksEdit);
        if (!target) return;
        editIdInp.value = target.id;
        headingEl.textContent = `Edit Ekskul: ${target.name}`;
        nameInp.value = target.name || '';
        iconInp.value = target.icon || '🌿';
        descInp.value = target.description || '';
        resetBtn.hidden = false;
        nameInp.focus();
      });
    });

    document.querySelectorAll('[data-eks-toggle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const target = ekskulList.find((x) => x.id === btn.dataset.eksToggle);
        if (!target) return;
        const currActive = String(target.is_active).toLowerCase() !== 'false';
        const nextActive = currActive ? 'false' : 'true';
        try {
          if (API.hasApiUrl() && !isLocalFallbackMode()) {
            const existsInRemote = (STATE.data.extracurriculars || []).some((x) => x.id === target.id);
            if (existsInRemote) {
              await API.postRequest({
                action: 'updateEntity',
                token: API.getActiveWriteToken(),
                entity: 'Extracurriculars',
                id: target.id,
                payload: { is_active: nextActive }
              });
            } else {
              await API.postRequest({
                action: 'createEntity',
                token: API.getActiveWriteToken(),
                entity: 'Extracurriculars',
                payload: { ...target, is_active: nextActive }
              });
            }
            API.invalidatePublicCache();
            const fresh = await API.getPublicBootstrap(true);
            STATE.data = fresh.data;
          } else {
            const list = getMasterExtracurriculars().map((x) => x.id === target.id ? { ...x, is_active: nextActive } : x);
            STATE.data.extracurriculars = list;
            saveLocalEntityFallback('racketroot_local_extracurriculars', list);
          }
          showPublicToast(`${target.name} ${nextActive === 'true' ? 'diaktifkan kembali' : 'diarsipkan (riwayat jadwal tetap aman)'}.`, 'info');
          openExtracurricularManagerModal();
          renderJadwal();
        } catch (err) {
          showPublicToast(err.message, 'error');
        }
      });
    });

    document.getElementById('ekskulMasterForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('eksSaveBtn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Menyimpan...';

      const editId = editIdInp.value.trim();
      const nameVal = nameInp.value.trim();
      const iconVal = iconInp.value.trim() || '🌿';
      const descVal = descInp.value.trim();
      const slugVal = nameVal.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');

      try {
        if (API.hasApiUrl() && !isLocalFallbackMode()) {
          if (editId) {
            const existsInRemote = (STATE.data.extracurriculars || []).some((x) => x.id === editId);
            if (existsInRemote) {
              await API.postRequest({
                action: 'updateEntity',
                token: API.getActiveWriteToken(),
                entity: 'Extracurriculars',
                id: editId,
                payload: { name: nameVal, slug: slugVal, icon: iconVal, description: descVal }
              });
            } else {
              await API.postRequest({
                action: 'createEntity',
                token: API.getActiveWriteToken(),
                entity: 'Extracurriculars',
                payload: { name: nameVal, slug: slugVal, icon: iconVal, description: descVal, is_active: 'true', sort_order: 1 }
              });
            }
          } else {
            await API.postRequest({
              action: 'createEntity',
              token: API.getActiveWriteToken(),
              entity: 'Extracurriculars',
              payload: { name: nameVal, slug: slugVal, icon: iconVal, description: descVal, is_active: 'true', sort_order: ekskulList.length + 1 }
            });
          }
          API.invalidatePublicCache();
          const fresh = await API.getPublicBootstrap(true);
          STATE.data = fresh.data;
        } else {
          const list = getMasterExtracurriculars();
          if (editId) {
            const idx = list.findIndex((x) => x.id === editId);
            if (idx !== -1) list[idx] = { ...list[idx], name: nameVal, slug: slugVal, icon: iconVal, description: descVal };
          } else {
            list.push({
              id: 'EKS-' + Date.now().toString(36).toUpperCase(),
              name: nameVal,
              slug: slugVal,
              icon: iconVal,
              description: descVal,
              is_active: 'true',
              sort_order: list.length + 1
            });
          }
          STATE.data.extracurriculars = list;
          saveLocalEntityFallback('racketroot_local_extracurriculars', list);
        }
        showPublicToast(editId ? 'Data ekstrakurikuler diperbarui.' : 'Ekstrakurikuler baru berhasil ditambahkan!');
        openExtracurricularManagerModal();
        renderJadwal();
      } catch (err) {
        showPublicToast(err.message, 'error');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 Simpan Ekskul';
      }
    });
  }

  function openScheduleFormModal(existingRec, defaultWeek) {
    const isEdit = Boolean(existingRec);
    const rec = existingRec || {};
    const dayMap = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6 };
    const ekskulList = getMasterExtracurriculars();
    const currentEksId = rec.ekskul_id || (STATE.scheduleEkskul || 'EKS-BULUTANGKIS');
    const availableEks = ekskulList.filter((e) => String(e.is_active).toLowerCase() !== 'false' || e.id === currentEksId);
    const knownPlants = (STATE.data && STATE.data.plants) ? STATE.data.plants : [];

    let members = parseScheduleMembers(rec.members_json);
    if (!members.length) members = [{ name: '', kelas: '' }];

    let caredPlants = parseSchedulePlants(rec.plants_json);
    if (!caredPlants.length) caredPlants = [{ name: '', code: '' }];

    openModal(isEdit ? `✏️ Edit Jadwal (${rec.day_name})` : '➕ Tambah Jadwal Piket Ekskul', `
      <form id="scheduleEditForm">
        <!-- Bagian 1: Identitas Ekstrakurikuler -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🏫</span> 1. Identitas Ekstrakurikuler</div>
          <div class="public-form-grid">
            <div class="form-group full">
              <label>Pilih Ekstrakurikuler *</label>
              <select name="ekskul_id" id="schEkskulSelect" class="input-control" required>
                ${availableEks.map((e) =>
      `<option value="${escapeHtml(e.id)}" data-ename="${escapeHtml(e.name)}" ${e.id === currentEksId ? 'selected' : ''}>${escapeHtml(e.icon || '🌿')} ${escapeHtml(e.name)}${String(e.is_active).toLowerCase() === 'false' ? ' (Diarsipkan)' : ''}</option>`
    ).join('')}
              </select>
            </div>
          </div>
        </div>

        <!-- Bagian 2: Pengaturan Jadwal -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>📅</span> 2. Pengaturan Jadwal</div>
          <div class="public-form-grid">
            <div class="form-group">
              <label>Label Minggu / Periode *</label>
              <input type="text" name="week_label" class="input-control" placeholder="mis. Minggu Pertama / Minggu Kedua" value="${escapeHtml(rec.week_label || defaultWeek || 'Minggu Pertama')}" required>
            </div>
            <div class="form-group">
              <label>Hari *</label>
              <select name="day_name" id="schDaySelect" class="input-control" required>
                ${['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((d) =>
      `<option value="${d}" ${(rec.day_name || 'Senin') === d ? 'selected' : ''}>${d}</option>`
    ).join('')}
              </select>
            </div>
            <div class="form-group full">
              <label>Tanggal Jadwal (Opsional)</label>
              <input type="date" name="schedule_date" class="input-control" value="${escapeHtml(rec.schedule_date || '')}">
            </div>
          </div>
        </div>

        <!-- Bagian 3: Tanaman yang Dirawat -->
        <div class="journal-form-panel">
          <div class="journal-panel-title" style="justify-content:space-between">
            <span><span>🪴</span> 3. Tanaman yang Dirawat</span>
            <button type="button" id="schAddPlantRowBtn" class="btn btn-outline" style="padding:5px 10px;min-height:30px;font-size:0.78rem">+ Tambah Tanaman</button>
          </div>
          <datalist id="schPlantNamesList">
            ${knownPlants.map((p) => `<option value="${escapeHtml(p.local_name)}"></option>`).join('')}
          </datalist>
          <div id="schPlantsContainer" style="display:grid;gap:8px"></div>
        </div>

        <!-- Bagian 4: Anggota Piket -->
        <div class="journal-form-panel">
          <div class="journal-panel-title" style="justify-content:space-between">
            <span><span>👥</span> 4. Anggota Piket</span>
            <button type="button" id="schAddMemberRowBtn" class="btn btn-outline" style="padding:5px 10px;min-height:30px;font-size:0.78rem">+ Tambah Anggota</button>
          </div>
          <div id="schMembersContainer" style="display:grid;gap:8px"></div>
        </div>

        <!-- Bagian 5: Tugas Perawatan -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>🌱</span> 5. Tugas Perawatan</div>
          <div class="public-form-grid">
            <div class="form-group full">
              <label>Deskripsi Aktivitas Perawatan</label>
              <textarea name="tasks" class="input-control" rows="2" placeholder="Penyiraman, cek kelembapan media, pemupukan, bersihkan gulma...">${escapeHtml(rec.tasks || '')}</textarea>
            </div>
          </div>
        </div>

        <!-- Bagian 6: Catatan Tambahan -->
        <div class="journal-form-panel">
          <div class="journal-panel-title"><span>📝</span> 6. Catatan Tambahan</div>
          <div class="public-form-grid">
            <div class="form-group full">
              <label>Keterangan Khusus Jadwal</label>
              <input type="text" name="notes" class="input-control" placeholder="Catatan khusus untuk jadwal ini..." value="${escapeHtml(rec.notes || '')}">
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
          <button type="button" id="schCancelBtn" class="btn btn-outline">Batal</button>
          <button type="submit" id="schSaveBtn" class="btn btn-berry">💾 Simpan Jadwal</button>
        </div>
      </form>
    `);

    const plantsBox = document.getElementById('schPlantsContainer');
    function renderPlantInputs() {
      plantsBox.innerHTML = caredPlants.map((p, idx) => `
        <div class="sch-member-edit-row">
          <span class="schedule-member-num">${idx + 1}</span>
          <input type="text" list="schPlantNamesList" class="input-control" data-plt-idx="${idx}" data-plt-field="name" placeholder="Nama tanaman (mis. Stroberi, Kemangi)..." value="${escapeHtml(p.name || '')}" style="flex:2;min-width:140px">
          <input type="text" class="input-control" data-plt-idx="${idx}" data-plt-field="code" placeholder="Kode/Pot (opsional)" value="${escapeHtml(p.code || '')}" style="flex:1;min-width:105px">
          <button type="button" class="btn-sm del" data-plt-del="${idx}" title="Hapus tanaman">✕</button>
        </div>
      `).join('');

      plantsBox.querySelectorAll('[data-plt-idx]').forEach((inp) => {
        inp.addEventListener('input', () => {
          caredPlants[Number(inp.dataset.pltIdx)][inp.dataset.pltField] = inp.value;
        });
      });
      plantsBox.querySelectorAll('[data-plt-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (caredPlants.length <= 1) {
            caredPlants[0] = { name: '', code: '' };
          } else {
            caredPlants.splice(Number(btn.dataset.pltDel), 1);
          }
          renderPlantInputs();
        });
      });
    }
    renderPlantInputs();

    document.getElementById('schAddPlantRowBtn').addEventListener('click', () => {
      caredPlants.push({ name: '', code: '' });
      renderPlantInputs();
    });

    const memBox = document.getElementById('schMembersContainer');
    function renderMemberInputs() {
      memBox.innerHTML = members.map((m, idx) => `
        <div class="sch-member-edit-row">
          <span class="schedule-member-num">${idx + 1}</span>
          <input type="text" class="input-control" data-mem-idx="${idx}" data-mem-field="name" placeholder="Nama lengkap siswa..." value="${escapeHtml(m.name || '')}" style="flex:2;min-width:140px" required>
          <input type="text" class="input-control" data-mem-idx="${idx}" data-mem-field="kelas" placeholder="Kelas (mis. X-E7)" value="${escapeHtml(m.kelas || '')}" style="flex:1;min-width:95px">
          <button type="button" class="btn-sm del" data-mem-del="${idx}" title="Hapus anggota">✕</button>
        </div>
      `).join('');

      memBox.querySelectorAll('[data-mem-idx]').forEach((inp) => {
        inp.addEventListener('input', () => {
          members[Number(inp.dataset.memIdx)][inp.dataset.memField] = inp.value;
        });
      });
      memBox.querySelectorAll('[data-mem-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (members.length <= 1) {
            showPublicToast('Minimal harus ada 1 anggota piket.', 'error');
            return;
          }
          members.splice(Number(btn.dataset.memDel), 1);
          renderMemberInputs();
        });
      });
    }

    renderMemberInputs();

    document.getElementById('schAddMemberRowBtn').addEventListener('click', () => {
      members.push({ name: '', kelas: '' });
      renderMemberInputs();
    });
    document.getElementById('schCancelBtn').addEventListener('click', closeModal);

    document.getElementById('scheduleEditForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('schSaveBtn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Menyimpan...';

      const fd = new FormData(e.target);
      const eksSel = document.getElementById('schEkskulSelect');
      const selectedOpt = eksSel.options[eksSel.selectedIndex];
      const eksId = fd.get('ekskul_id');
      const eksName = selectedOpt ? (selectedOpt.dataset.ename || '') : '';
      const dayName = fd.get('day_name');
      const cleanedMembers = members.filter((m) => String(m.name || '').trim() !== '');
      const cleanedPlants = caredPlants.filter((p) => String(p.name || '').trim() !== '');
      const payload = {
        ekskul_id: eksId,
        ekskul_name: eksName,
        week_label: String(fd.get('week_label') || 'Minggu Pertama').trim(),
        day_name: dayName,
        day_order: dayMap[dayName] || 9,
        schedule_date: String(fd.get('schedule_date') || '').trim(),
        plants_json: JSON.stringify(cleanedPlants),
        members_json: JSON.stringify(cleanedMembers),
        tasks: String(fd.get('tasks') || '').trim(),
        notes: String(fd.get('notes') || '').trim(),
        status: 'Published'
      };

      try {
        if (API.hasApiUrl() && !isLocalFallbackMode()) {
          if (isEdit) {
            await API.postRequest({
              action: 'updateEntity',
              token: API.getActiveWriteToken(),
              entity: 'Plant_Schedules',
              id: existingRec.id,
              payload
            });
          } else {
            await API.postRequest({
              action: 'createEntity',
              token: API.getActiveWriteToken(),
              entity: 'Plant_Schedules',
              payload
            });
          }
          API.invalidatePublicCache();
          const fresh = await API.getPublicBootstrap(true);
          STATE.data = fresh.data;
        } else {
          const list = (STATE.data.schedules || []).slice();
          if (isEdit) {
            const idx = list.findIndex((x) => x.id === existingRec.id);
            if (idx !== -1) list[idx] = { ...list[idx], ...payload };
          } else {
            payload.id = 'SCH-' + Date.now().toString(36).toUpperCase();
            list.push(payload);
          }
          STATE.data.schedules = list;
          saveLocalEntityFallback('racketroot_local_schedules', list);
        }
        STATE.scheduleWeek = payload.week_label;
        closeModal();
        showPublicToast('Jadwal piket berhasil disimpan!');
        renderJadwal();
      } catch (err) {
        showPublicToast(err.message, 'error');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 Simpan Jadwal';
      }
    });
  }

  async function handleDeleteSchedule(id) {
    if (!confirm('Yakin ingin menghapus jadwal hari ini?')) return;
    try {
      if (API.hasApiUrl() && !isLocalFallbackMode()) {
        await API.postRequest({
          action: 'deleteEntity',
          token: API.getActiveWriteToken(),
          entity: 'Plant_Schedules',
          id
        });
        API.invalidatePublicCache();
        const fresh = await API.getPublicBootstrap(true);
        STATE.data = fresh.data;
      } else {
        const list = (STATE.data.schedules || []).filter((x) => x.id !== id);
        STATE.data.schedules = list;
        saveLocalEntityFallback('racketroot_local_schedules', list);
      }
      showPublicToast('Jadwal hari dihapus.', 'info');
      renderJadwal();
    } catch (err) {
      showPublicToast(err.message, 'error');
    }
  }

  // 6. TENTANG APLIKASI
  function renderTentang() {
    const s = STATE.data.settings || {};
    const siteTitle = s.site_title || 'RACKETROOT';
    const aboutTitle = s.about_title || ('Tentang ' + siteTitle);
    const refs = STATE.data.references || [];
    appRoot.innerHTML = `
      <section class="section">
        <div class="grid-2">
          <div class="info-panel">
            <h3>🎯 Tujuan Pengembangan</h3>
            <p>${formatMultilineHtml(s.about_purpose || siteTitle + ' dikembangkan untuk mendukung pembelajaran biologi dan Koding & Kecerdasan Artifisial (KKA) jenjang SMA melalui platform ensiklopedia tanaman dinamis serta pencatatan jurnal pertumbuhan berbasis data nyata.')}</p>
          </div>
          <div class="info-panel">
            <h3>🏫 Profil Pengembang &amp; Arsitektur</h3>
            <p><strong>Institusi:</strong> ${escapeHtml(s.institution_name || 'Program KKA SMA Kemendikdasmen RI')}</p>
            <p><strong>Teknologi:</strong> ${formatMultilineHtml(s.tech_stack_info || 'Frontend HTML5/CSS3/JS (GitHub Pages), Backend Google Apps Script, Database Google Sheets (12 Sheet), Media Google Drive & YouTube/Multi-Platform Embed.')}</p>
          </div>
        </div>

        <div class="info-panel">
          <h3>📚 Sumber Referensi Ilmiah Terdaftar</h3>
          <ul style="padding-left:20px;margin:0">
            ${refs.map((r) => `
              <li style="margin-bottom:8px">
                <strong>${escapeHtml(r.authors)}</strong> (${escapeHtml(r.year)}). <em>${escapeHtml(r.title)}</em>. ${escapeHtml(r.publisher_journal)}.
                ${sanitizeUrl(r.url_doi) ? `<a href="${sanitizeUrl(r.url_doi)}" target="_blank" rel="noopener noreferrer">[Tautan]</a>` : ''}
              </li>
            `).join('')}
          </ul>
        </div>
      </section>
    `;
  }

  async function bootstrap() {
    initEvents();
    try {
      const res = await API.getPublicBootstrap(false);
      STATE.data = res.data;
      STATE.source = res.source;
      applyLocalFallbackOverrides();
      applyDynamicChrome();
      handleHashChange();
    } catch (err) {
      appRoot.innerHTML = `
        <section class="section">
          <div class="info-panel">
            <h3>Gagal Memuat Data</h3>
            <p>${escapeHtml(err.message)}</p>
          </div>
        </section>
      `;
    }
  }

  bootstrap();
})();
