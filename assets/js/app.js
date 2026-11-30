/**
 * GREENPEDIA - Aplikasi Publik (SPA Hash Router & Renderer Dinamis)
 */
(function () {
  const API = window.GreenpediaAPI;
  const { escapeHtml, sanitizeUrl, formatMultilineHtml, youtubeEmbedUrl } = API;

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
    articleTag: ''
  };

  const appRoot = document.getElementById('appRoot');
  const dataSourceBar = document.getElementById('dataSourceBar');
  const navLinks = document.getElementById('navLinks');
  const mobileToggle = document.getElementById('mobileToggle');
  const modal = document.getElementById('publicModal');
  const modalTitle = document.getElementById('publicModalTitle');
  const modalBody = document.getElementById('publicModalBody');
  const modalClose = document.getElementById('publicModalClose');

  function initEvents() {
    mobileToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      mobileToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    navLinks.addEventListener('click', (e) => {
      if (e.target.matches('a.nav-link')) {
        navLinks.classList.remove('open');
        mobileToggle.setAttribute('aria-expanded', 'false');
      }
    });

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
      STATE.currentView = ['beranda', 'ensiklopedia', 'budidaya', 'multimedia', 'artikel', 'tentang'].includes(view)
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

  function renderSourceBanner() {
    if (STATE.source === 'gas-live' || STATE.source === 'cache') {
      dataSourceBar.hidden = false;
      dataSourceBar.className = 'data-source-bar';
      dataSourceBar.innerHTML = '🟢 Terhubung langsung ke Database Google Sheets GREENPEDIA.';
    } else {
      dataSourceBar.hidden = false;
      dataSourceBar.className = 'data-source-bar warning';
      dataSourceBar.innerHTML = 'ℹ️ Mode Pratinjau Konten Awal (Stroberi). Hubungkan URL Google Apps Script di <a href="admin.html"><strong>Dashboard Admin &rarr; Pengaturan API</strong></a> untuk sinkronisasi Google Sheets.';
    }
  }

  function render() {
    if (!STATE.data) return;
    switch (STATE.currentView) {
      case 'beranda': renderBeranda(); break;
      case 'ensiklopedia': renderEnsiklopedia(); break;
      case 'detail-tanaman': renderPlantDetail(STATE.selectedPlantId); break;
      case 'budidaya': renderBudidaya(); break;
      case 'multimedia': renderMultimedia(); break;
      case 'artikel': renderArtikel(); break;
      case 'tentang': renderTentang(); break;
      default: renderBeranda();
    }
  }

  // 1. BERANDA
  function renderBeranda() {
    const d = STATE.data;
    const plants = d.plants || [];
    const featured = plants.filter((p) => String(p.is_featured).toLowerCase() === 'true');
    const heroPlant = featured[0] || plants[0];
    const heroImg = heroPlant ? sanitizeUrl(heroPlant.image_url) : '';
    const categories = d.categories || [];
    const articles = d.articles || [];
    const totalMedia = (d.infographics || []).length + (d.videos || []).length + (d.gallery || []).length;

    appRoot.innerHTML = `
      <section class="hero">
        <div class="hero-card">
          <div>
            <span class="hero-badge">🌿 Platform Literasi Botani &amp; KKA SMA</span>
            <h1>Jelajahi Dunia Tanaman Secara Ilmiah &amp; Interaktif</h1>
            <p>${escapeHtml((d.settings && d.settings.about_purpose) || 'GREENPEDIA menyajikan ensiklopedia tanaman, klasifikasi biologi, panduan budidaya bertahap, galeri multimedia, serta jurnal pertumbuhan tanaman berbasis data aktual.')}</p>
            <div class="hero-cta-group">
              <a href="#ensiklopedia" class="btn btn-berry">🍓 Jelajahi Ensiklopedia</a>
              <a href="#budidaya" class="btn btn-white">🌱 Panduan Budidaya</a>
            </div>
          </div>
          <div class="hero-visual">
            ${heroImg ? `<img src="${heroImg}" alt="${escapeHtml(heroPlant.local_name)}">` : '<div style="display:grid;place-items:center;height:100%;font-size:3rem">🍓</div>'}
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">🪴</div>
            <div>
              <div class="stat-value">${plants.length}</div>
              <div class="stat-label">Tanaman Terdaftar</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📋</div>
            <div>
              <div class="stat-value">${(d.guides || []).length}</div>
              <div class="stat-label">Tahap Budidaya</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🎬</div>
            <div>
              <div class="stat-value">${totalMedia}</div>
              <div class="stat-label">Materi Multimedia</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📰</div>
            <div>
              <div class="stat-value">${articles.length}</div>
              <div class="stat-label">Artikel Edukasi</div>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-header">
          <div>
            <h2 class="section-title">Tanaman Unggulan</h2>
            <p class="section-subtitle">Pelajari klasifikasi, morfologi, syarat tumbuh, hingga teknologi budidayanya</p>
          </div>
          <a href="#ensiklopedia" class="btn btn-outline">Lihat Semua Tanaman &rarr;</a>
        </div>
        <div class="grid-3">
          ${(featured.length ? featured : plants.slice(0, 3)).map(renderPlantCard).join('')}
        </div>
      </section>

      <section class="section">
        <div class="section-header">
          <div>
            <h2 class="section-title">Kategori Tanaman</h2>
            <p class="section-subtitle">Telusuri koleksi ensiklopedia berdasarkan kelompok tanaman</p>
          </div>
        </div>
        <div class="grid-3">
          ${categories.map((cat) => `
            <div class="card" style="cursor:pointer" data-cat-jump="${escapeHtml(cat.id)}">
              <div class="card-body">
                <span class="badge">${escapeHtml(cat.icon || '🌿')} Kategori</span>
                <h3 class="card-title">${escapeHtml(cat.name)}</h3>
                <p class="card-text">${escapeHtml(cat.description)}</p>
                <span style="font-weight:700;color:var(--green-primary);font-size:0.9rem">Buka Kategori &rarr;</span>
              </div>
            </div>
          `).join('')}
        </div>
      </section>

      <section class="section">
        <div class="section-header">
          <div>
            <h2 class="section-title">Artikel &amp; Informasi Terbaru</h2>
            <p class="section-subtitle">Wawasan ilmiah, tips perawatan, dan inovasi pertanian modern</p>
          </div>
          <a href="#artikel" class="btn btn-outline">Semua Artikel &rarr;</a>
        </div>
        <div class="grid-2">
          ${articles.slice(0, 2).map(renderArticleCard).join('')}
        </div>
      </section>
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
        <div class="section-header">
          <div>
            <h1 class="section-title">Ensiklopedia Tanaman</h1>
            <p class="section-subtitle">Informasi ilmiah, taksonomi, morfologi, dan manfaat berbagai jenis tanaman</p>
          </div>
        </div>

        <div class="filter-bar">
          <input type="search" id="plantSearchInput" class="input-control search-input" placeholder="Cari nama lokal atau nama ilmiah tanaman..." value="${escapeHtml(STATE.plantSearch)}">
          <select id="plantCategorySelect" class="input-control" aria-label="Filter kategori">
            <option value="">Semua Kategori</option>
            ${categories.map((c) => `<option value="${escapeHtml(c.id)}" ${STATE.plantCategory === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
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
        <div class="section-header">
          <div>
            <h1 class="section-title">Panduan Budidaya Bertahap</h1>
            <p class="section-subtitle">Langkah praktis mulai dari persiapan alat, media tanam, perawatan, hingga pascapanen</p>
          </div>
        </div>

        <div class="filter-bar">
          <select id="guidePlantSelect" class="input-control">
            ${plants.map((p) => `<option value="${escapeHtml(p.id)}" ${STATE.guidePlantId === p.id ? 'selected' : ''}>${escapeHtml(p.local_name)} (${escapeHtml(p.scientific_name)})</option>`).join('')}
          </select>
          <select id="guidePhaseSelect" class="input-control">
            <option value="">Semua Fase (${allGuides.length} Tahap)</option>
            ${phases.map((ph) => `<option value="${escapeHtml(ph)}" ${STATE.guidePhase === ph ? 'selected' : ''}>Fase ${escapeHtml(ph)}</option>`).join('')}
          </select>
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
              <img src="${sanitizeUrl(inf.image_url)}" alt="${escapeHtml(inf.title)}" style="object-fit:contain">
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
          const embed = youtubeEmbedUrl(v.youtube_url);
          return `
            <article class="card">
              <div style="padding:14px 14px 0">
                ${embed ? `<div class="video-frame"><iframe src="${embed}" title="${escapeHtml(v.title)}" allowfullscreen loading="lazy"></iframe></div>`
                  : `<div class="info-panel">Tautan video: <a href="${sanitizeUrl(v.youtube_url)}" target="_blank" rel="noopener noreferrer">Buka Video</a></div>`}
              </div>
              <div class="card-body">
                <span class="badge badge-berry">${escapeHtml(v.category_tag || 'Video Grafis')} • ${escapeHtml(v.duration || '')}</span>
                <h3 class="card-title">${escapeHtml(v.title)}</h3>
                <p class="card-text">${escapeHtml(v.description)}</p>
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
        <div class="section-header">
          <div>
            <h1 class="section-title">Galeri Multimedia Pembelajaran</h1>
            <p class="section-subtitle">Infografis ilmiah, video grafis tutorial, dan dokumentasi foto tanaman</p>
          </div>
        </div>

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
        <div class="section-header">
          <div>
            <h1 class="section-title">Artikel &amp; Pengetahuan</h1>
            <p class="section-subtitle">Artikel edukasi, tips budidaya, fakta ilmiah, dan inovasi pertanian berbasis KKA</p>
          </div>
        </div>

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

  // 6. TENTANG APLIKASI
  function renderTentang() {
    const s = STATE.data.settings || {};
    const refs = STATE.data.references || [];
    appRoot.innerHTML = `
      <section class="section">
        <div class="section-header">
          <div>
            <h1 class="section-title">Tentang GREENPEDIA</h1>
            <p class="section-subtitle">${escapeHtml(s.site_subtitle || 'Ensiklopedia Digital Tanaman & Jurnal Pertumbuhan')}</p>
          </div>
        </div>

        <div class="grid-2">
          <div class="info-panel">
            <h3>🎯 Tujuan Pengembangan</h3>
            <p>${formatMultilineHtml(s.about_purpose || 'GREENPEDIA dikembangkan untuk mendukung pembelajaran biologi dan Koding & Kecerdasan Artifisial (KKA) jenjang SMA melalui platform ensiklopedia tanaman dinamis serta pencatatan jurnal pertumbuhan berbasis data nyata.')}</p>
          </div>
          <div class="info-panel">
            <h3>🏫 Profil Pengembang &amp; Arsitektur</h3>
            <p><strong>Institusi:</strong> ${escapeHtml(s.institution_name || 'Program KKA SMA Kemendikdasmen RI')}</p>
            <p><strong>Teknologi:</strong> Frontend HTML5/CSS3/JS (GitHub Pages), Backend Google Apps Script, Database Google Sheets (12 Sheet), Media Google Drive &amp; YouTube Embed.</p>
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
      renderSourceBanner();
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
