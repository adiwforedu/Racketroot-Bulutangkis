/**
 * RACKETROOT - Modul Ekspor PDF (Cetak Dokumen) & CSV
 * Mendukung: Ensiklopedia Tanaman, Panduan Budidaya, dan Galeri Multimedia.
 * Prinsip Safe Addition: terisolasi dari CSS/JS utama aplikasi.
 */
window.RacketrootExport = (function () {
  const API = window.RacketrootAPI;
  const { escapeHtml, sanitizeUrl, formatMultilineHtml } = API;
  const normalizeImg = API.normalizeImageUrl || sanitizeUrl;

  function resolveAbsUrl(url) {
    const clean = normalizeImg(url);
    if (!clean) return '';
    try {
      return new URL(clean, window.location.href).href;
    } catch (e) {
      return clean;
    }
  }

  function extractYouTubeThumb(url) {
    if (!url) return '';
    const match = String(url).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return match ? `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg` : '';
  }

  // ===========================================================================
  // 1. MESIN EKSPOR CSV (UTF-8 BOM + RFC-4180 Quoting untuk Microsoft Excel)
  // ===========================================================================
  function downloadCsv(filename, headers, rows) {
    if (!rows || !rows.length) {
      alert('Tidak ada data yang tersedia untuk diekspor ke CSV.');
      return;
    }
    const csvLines = [headers.join(',')];
    rows.forEach((rowObj) => {
      const line = headers.map((h) => {
        const raw = rowObj[h] !== undefined && rowObj[h] !== null ? String(rowObj[h]) : '';
        return `"${raw.replace(/"/g, '""')}"`;
      });
      csvLines.push(line.join(','));
    });

    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ===========================================================================
  // 2. MESIN CETAK PDF TERISOLASI (HIDDEN IFRAME + WAIT FOR IMAGES)
  // ===========================================================================
  function waitForDocumentImages(doc, timeoutMs = 5000) {
    const imgs = Array.from(doc.querySelectorAll('img'));
    if (!imgs.length) return Promise.resolve();

    const loaders = imgs.map((img) => new Promise((resolve) => {
      if (img.complete) {
        resolve();
        return;
      }
      const done = () => {
        img.removeEventListener('load', done);
        img.removeEventListener('error', done);
        resolve();
      };
      img.addEventListener('load', done);
      img.addEventListener('error', done);
    }));

    const timeout = new Promise((resolve) => setTimeout(resolve, timeoutMs));
    return Promise.race([Promise.all(loaders), timeout]);
  }

  function buildPdfTitle(menuName, plantName) {
    const appName = 'Racketroot';
    const menu = String(menuName || 'Dokumen').trim();
    const plant = String(plantName || 'Semua Tanaman').trim();
    return `${appName} - ${menu} - ${plant}`;
  }

  function printHtmlDocument({ docTitle, pdfFileName, subtitle, metaLine, orientation, bodyHtml }) {
    const isLandscape = orientation === 'landscape';
    const printDate = new Date().toLocaleDateString('id-ID', { dateStyle: 'long' });
    const finalPdfTitle = pdfFileName || `${docTitle} - Racketroot`;

    const htmlDoc = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(finalPdfTitle)}</title>
  <style>
    @page {
      size: A4 ${isLandscape ? 'landscape' : 'portrait'};
      margin: 14mm 15mm 16mm 15mm;
      @bottom-left {
        content: "RACKETROOT • Ensiklopedia Digital Tanaman";
        font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif;
        font-size: 8pt;
        color: #64746b;
      }
      @bottom-right {
        content: "Halaman " counter(page) " dari " counter(pages);
        font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif;
        font-size: 8pt;
        color: #64746b;
      }
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      font-family: 'Plus Jakarta Sans', 'Segoe UI', Roboto, Arial, sans-serif;
      color: #1d2d25;
      background: #ffffff;
      font-size: 10.2pt;
      line-height: 1.55;
    }
    .doc-header {
      border-bottom: 2.5px solid #1b4332;
      padding-bottom: 10px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 12px;
    }
    .doc-brand {
      font-size: 9pt;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: #2d6a4f;
      text-transform: uppercase;
      margin-bottom: 3px;
    }
    .doc-title {
      margin: 0;
      font-size: 19pt;
      font-weight: 800;
      color: #1b4332;
      line-height: 1.2;
    }
    .doc-subtitle {
      margin: 3px 0 0;
      font-size: 9.5pt;
      color: #52665c;
    }
    .doc-meta {
      text-align: right;
      font-size: 8.5pt;
      color: #52665c;
      white-space: nowrap;
    }
    .doc-footer-note {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px solid #d5e0d9;
      font-size: 8pt;
      color: #64746b;
      display: flex;
      justify-content: space-between;
    }

    /* Typography Hierarchy */
    h2.section-heading {
      margin: 0 0 10px;
      font-size: 14pt;
      font-weight: 800;
      color: #1b4332;
      border-left: 4px solid #2d6a4f;
      padding-left: 9px;
      break-after: avoid;
      page-break-after: avoid;
    }
    h3.sub-heading {
      margin: 12px 0 6px;
      font-size: 12pt;
      font-weight: 700;
      color: #1b4332;
      break-after: avoid;
      page-break-after: avoid;
    }
    p {
      margin: 0 0 8px;
    }

    /* Ensiklopedia Plant Block */
    .plant-doc-block + .plant-doc-block {
      page-break-before: always;
      break-before: page;
    }
    .plant-hero-box {
      display: grid;
      grid-template-columns: 200px 1fr;
      gap: 16px;
      padding: 12px;
      border: 1px solid #d5e0d9;
      border-radius: 10px;
      background: #f9fbf9;
      margin-bottom: 14px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .plant-hero-img-wrap {
      width: 200px;
      height: 160px;
      background: #fff;
      border: 1px solid #e4ece7;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 4px;
    }
    .plant-hero-img-wrap img {
      max-width: 100%;
      max-height: 100%;
      width: auto;
      height: auto;
      object-fit: contain;
      display: block;
    }
    .badge-pill {
      display: inline-block;
      padding: 2px 9px;
      border-radius: 999px;
      background: #eaf4ed;
      color: #1b4332;
      font-size: 8pt;
      font-weight: 700;
      margin-bottom: 4px;
    }
    .plant-name-title {
      margin: 2px 0 2px;
      font-size: 16pt;
      font-weight: 800;
      color: #1b4332;
    }
    .plant-sci-name {
      font-style: italic;
      font-size: 10.5pt;
      color: #52665c;
      margin-bottom: 8px;
    }

    .info-section-box {
      border: 1px solid #dce6e0;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 10px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .two-col-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 10px;
    }
    .morph-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }
    .morph-box {
      background: #f4f7f5;
      border: 1px solid #e0e9e3;
      border-radius: 6px;
      padding: 7px 9px;
      font-size: 9.5pt;
    }
    .morph-box strong {
      display: block;
      color: #2d6a4f;
      margin-bottom: 2px;
    }

    table.tax-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.5pt;
    }
    table.tax-table th, table.tax-table td {
      padding: 5px 8px;
      border-bottom: 1px solid #e4ece7;
      text-align: left;
    }
    table.tax-table th {
      width: 34%;
      background: #eaf4ed;
      color: #1b4332;
      font-weight: 700;
    }

    /* Panduan Budidaya Steps */
    .guide-step-box {
      border: 1px solid #dce6e0;
      border-left: 4px solid #2d6a4f;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 10px;
      display: grid;
      grid-template-columns: 38px 1fr;
      gap: 12px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .guide-step-num {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: #2d6a4f;
      color: #fff;
      font-weight: 800;
      font-size: 11pt;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .guide-step-img {
      margin-top: 8px;
      max-width: 240px;
      max-height: 150px;
      object-fit: contain;
      border: 1px solid #e4ece7;
      border-radius: 6px;
      display: block;
    }
    .guide-tip-box {
      margin-top: 6px;
      padding: 6px 9px;
      background: #ffe8eb;
      color: #7a1c24;
      border-radius: 6px;
      font-size: 9pt;
    }

    /* Galeri Multimedia Catalog (2 Columns Landscape) */
    .media-section-title {
      margin: 14px 0 8px;
      font-size: 13pt;
      font-weight: 800;
      color: #1b4332;
      border-bottom: 1.5px solid #d5e0d9;
      padding-bottom: 4px;
      break-after: avoid;
      page-break-after: avoid;
    }
    .media-catalog-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin-bottom: 12px;
    }
    .media-catalog-card {
      border: 1px solid #dce6e0;
      border-radius: 8px;
      padding: 10px;
      background: #fff;
      break-inside: avoid;
      page-break-inside: avoid;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .media-img-box {
      width: 100%;
      height: 170px;
      background: #f9fbf9;
      border: 1px solid #e4ece7;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 4px;
    }
    .media-img-box img {
      max-width: 100%;
      max-height: 100%;
      width: auto;
      height: auto;
      object-fit: contain;
      display: block;
    }
    .media-caption {
      font-size: 8.5pt;
      color: #52665c;
      margin: 0;
    }
    .media-video-url {
      font-size: 8.5pt;
      color: #2d6a4f;
      word-break: break-all;
      text-decoration: underline;
    }

    /* Galeri Foto Grid (3 Kolom, 50% Gambar Penuh Atas + 50% Teks Bawah) */
    .photo-gallery-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-bottom: 12px;
    }
    .photo-gallery-card {
      border: 1px solid #dce6e0;
      border-radius: 10px;
      background: #fff;
      overflow: hidden;
      break-inside: avoid;
      page-break-inside: avoid;
      display: flex;
      flex-direction: column;
    }
    .photo-gallery-media {
      width: 100%;
      aspect-ratio: 4 / 3;
      background: #f4f7f5;
      overflow: hidden;
    }
    .photo-gallery-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .photo-gallery-body {
      padding: 10px 12px 12px;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
  </style>
</head>
<body>
  <header class="doc-header">
    <div>
      <div class="doc-brand">🌱 RACKETROOT • Ensiklopedia Digital Tanaman</div>
      <h1 class="doc-title">${escapeHtml(docTitle)}</h1>
      ${subtitle ? `<p class="doc-subtitle">${escapeHtml(subtitle)}</p>` : ''}
    </div>
    <div class="doc-meta">
      <div><strong>Tanggal Cetak:</strong> ${escapeHtml(printDate)}</div>
      ${metaLine ? `<div>${escapeHtml(metaLine)}</div>` : ''}
    </div>
  </header>

  <main>${bodyHtml}</main>
</body>
</html>`;

    const existingFrame = document.getElementById('racketrootPrintFrame');
    if (existingFrame) existingFrame.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'racketrootPrintFrame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow.document;
    frameDoc.open();
    frameDoc.write(htmlDoc);
    frameDoc.close();

    waitForDocumentImages(frameDoc, 5000).then(() => {
      setTimeout(() => {
        const prevTitle = document.title;
        document.title = finalPdfTitle;
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } finally {
          setTimeout(() => {
            document.title = prevTitle;
            if (iframe.parentNode) iframe.remove();
          }, 1500);
        }
      }, 150);
    });
  }

  // ===========================================================================
  // A. ENSIKLOPEDIA TANAMAN (CSV & PDF PORTRAIT)
  // ===========================================================================
  function exportEncyclopediaCsv(plants, dataObj) {
    const categories = (dataObj && dataObj.categories) || [];
    const classifications = (dataObj && dataObj.classifications) || [];
    const references = (dataObj && dataObj.references) || [];

    const headers = [
      'id', 'slug', 'local_name', 'scientific_name', 'category_name',
      'kingdom', 'division', 'class_name', 'order_name', 'family', 'genus', 'species', 'taxonomy_notes',
      'short_description', 'characteristics', 'history_origin', 'life_cycle',
      'morphology_root', 'morphology_stem', 'morphology_leaf', 'morphology_flower', 'morphology_fruit', 'morphology_seed',
      'varieties', 'habitat_requirements', 'benefits_contents', 'fun_facts',
      'planting_date_default', 'image_url', 'is_featured', 'references_list'
    ];

    const rows = (plants || []).map((p) => {
      const cat = categories.find((c) => c.id === p.category_id);
      const cls = classifications.find((c) => c.plant_id === p.id) || {};
      const refs = references.filter((r) => r.plant_id === p.id)
        .map((r) => `${r.authors || ''} (${r.year || ''}). ${r.title || ''}. ${r.publisher_journal || ''} ${r.url_doi || ''}`.trim())
        .join(' | ');

      return {
        id: p.id || '',
        slug: p.slug || '',
        local_name: p.local_name || '',
        scientific_name: p.scientific_name || '',
        category_name: (cat && cat.name) || '',
        kingdom: cls.kingdom || '',
        division: cls.division || '',
        class_name: cls.class_name || '',
        order_name: cls.order_name || '',
        family: cls.family || '',
        genus: cls.genus || '',
        species: cls.species || '',
        taxonomy_notes: cls.taxonomy_notes || '',
        short_description: p.short_description || '',
        characteristics: p.characteristics || '',
        history_origin: p.history_origin || '',
        life_cycle: p.life_cycle || '',
        morphology_root: p.morphology_root || '',
        morphology_stem: p.morphology_stem || '',
        morphology_leaf: p.morphology_leaf || '',
        morphology_flower: p.morphology_flower || '',
        morphology_fruit: p.morphology_fruit || '',
        morphology_seed: p.morphology_seed || '',
        varieties: p.varieties || '',
        habitat_requirements: p.habitat_requirements || '',
        benefits_contents: p.benefits_contents || '',
        fun_facts: p.fun_facts || '',
        planting_date_default: p.planting_date_default || '',
        image_url: resolveAbsUrl(p.image_url),
        is_featured: p.is_featured || '',
        references_list: refs
      };
    });

    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`ensiklopedia-tanaman-racketroot-${stamp}.csv`, headers, rows);
  }

  function printEncyclopediaPdf(plants, dataObj, filterInfo, plantNameForFile) {
    const list = plants || [];
    if (!list.length) {
      alert('Tidak ada data tanaman untuk dicetak.');
      return;
    }
    const resolvedPlantName = plantNameForFile || (list.length === 1 ? list[0].local_name : 'Semua Tanaman');

    const categories = (dataObj && dataObj.categories) || [];
    const classifications = (dataObj && dataObj.classifications) || [];
    const references = (dataObj && dataObj.references) || [];

    const bodyHtml = list.map((p) => {
      const cat = categories.find((c) => c.id === p.category_id);
      const cls = classifications.find((c) => c.plant_id === p.id);
      const refs = references.filter((r) => r.plant_id === p.id);
      const imgUrl = resolveAbsUrl(p.image_url);

      return `
        <article class="plant-doc-block">
          <div class="plant-hero-box">
            <div class="plant-hero-img-wrap">
              ${imgUrl ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(p.local_name)}">` : '<span style="color:#64746b;font-size:8.5pt">Tidak ada gambar</span>'}
            </div>
            <div>
              <span class="badge-pill">${escapeHtml((cat && cat.name) || 'Tanaman')}</span>
              <h2 class="plant-name-title">${escapeHtml(p.local_name)}</h2>
              <div class="plant-sci-name">${escapeHtml(p.scientific_name)}</div>
              ${p.short_description ? `<p>${formatMultilineHtml(p.short_description)}</p>` : ''}
              ${p.characteristics ? `<p style="font-size:9.4pt;color:#52665c">${formatMultilineHtml(p.characteristics)}</p>` : ''}
            </div>
          </div>

          <div class="two-col-grid">
            <div class="info-section-box" style="margin-bottom:0">
              <h3 class="sub-heading" style="margin-top:0">🧬 Klasifikasi Biologi</h3>
              ${cls ? `
                <table class="tax-table">
                  <tr><th>Kingdom</th><td>${escapeHtml(cls.kingdom)}</td></tr>
                  <tr><th>Divisi</th><td>${escapeHtml(cls.division)}</td></tr>
                  <tr><th>Kelas</th><td>${escapeHtml(cls.class_name)}</td></tr>
                  <tr><th>Ordo</th><td>${escapeHtml(cls.order_name)}</td></tr>
                  <tr><th>Famili</th><td>${escapeHtml(cls.family)}</td></tr>
                  <tr><th>Genus</th><td><em>${escapeHtml(cls.genus)}</em></td></tr>
                  <tr><th>Spesies</th><td><em>${escapeHtml(cls.species)}</em></td></tr>
                </table>
                ${cls.taxonomy_notes ? `<p style="font-size:8.5pt;color:#52665c;margin-top:6px">${escapeHtml(cls.taxonomy_notes)}</p>` : ''}
              ` : '<p>Data klasifikasi belum tersedia.</p>'}
            </div>

            <div class="info-section-box" style="margin-bottom:0">
              <h3 class="sub-heading" style="margin-top:0">🌍 Sejarah, Asal &amp; Siklus Hidup</h3>
              ${p.history_origin ? `<p>${formatMultilineHtml(p.history_origin)}</p>` : '<p>-</p>'}
              ${p.life_cycle ? `<p style="margin-top:6px"><strong>Siklus Hidup:</strong><br>${formatMultilineHtml(p.life_cycle)}</p>` : ''}
            </div>
          </div>

          <div class="info-section-box">
            <h3 class="sub-heading" style="margin-top:0">🔬 Morfologi Tanaman</h3>
            <div class="morph-grid">
              <div class="morph-box"><strong>Akar</strong>${formatMultilineHtml(p.morphology_root || '-')}</div>
              <div class="morph-box"><strong>Batang</strong>${formatMultilineHtml(p.morphology_stem || '-')}</div>
              <div class="morph-box"><strong>Daun</strong>${formatMultilineHtml(p.morphology_leaf || '-')}</div>
              <div class="morph-box"><strong>Bunga</strong>${formatMultilineHtml(p.morphology_flower || '-')}</div>
              <div class="morph-box"><strong>Buah</strong>${formatMultilineHtml(p.morphology_fruit || '-')}</div>
              <div class="morph-box"><strong>Biji</strong>${formatMultilineHtml(p.morphology_seed || '-')}</div>
            </div>
          </div>

          <div class="two-col-grid">
            <div class="info-section-box" style="margin-bottom:0">
              <h3 class="sub-heading" style="margin-top:0">🌱 Jenis &amp; Varietas</h3>
              <p>${formatMultilineHtml(p.varieties || '-')}</p>
            </div>
            <div class="info-section-box" style="margin-bottom:0">
              <h3 class="sub-heading" style="margin-top:0">☀️ Habitat &amp; Syarat Tumbuh</h3>
              <p>${formatMultilineHtml(p.habitat_requirements || '-')}</p>
            </div>
          </div>

          <div class="two-col-grid">
            <div class="info-section-box" style="margin-bottom:0">
              <h3 class="sub-heading" style="margin-top:0">💊 Kandungan &amp; Manfaat</h3>
              <p>${formatMultilineHtml(p.benefits_contents || '-')}</p>
            </div>
            <div class="info-section-box" style="margin-bottom:0">
              <h3 class="sub-heading" style="margin-top:0">✨ Fakta Menarik &amp; Inovasi</h3>
              <p>${formatMultilineHtml(p.fun_facts || '-')}</p>
            </div>
          </div>

          <div class="info-section-box">
            <h3 class="sub-heading" style="margin-top:0">📚 Referensi &amp; Sumber Ilmiah</h3>
            ${refs.length ? `
              <ul style="margin:0;padding-left:18px;font-size:9.2pt">
                ${refs.map((r) => `
                  <li style="margin-bottom:4px">
                    <strong>${escapeHtml(r.authors)}</strong> (${escapeHtml(r.year)}). <em>${escapeHtml(r.title)}</em>. ${escapeHtml(r.publisher_journal)}.
                    ${sanitizeUrl(r.url_doi) ? `(${escapeHtml(r.url_doi)})` : ''}
                  </li>
                `).join('')}
              </ul>
            ` : '<p>Belum ada referensi ilmiah yang ditautkan.</p>'}
          </div>
        </article>
      `;
    }).join('');

    printHtmlDocument({
      docTitle: 'ENSIKLOPEDIA TANAMAN',
      pdfFileName: buildPdfTitle('Ensiklopedia Tanaman', resolvedPlantName),
      subtitle: 'Profil Botani, Klasifikasi Ilmiah, Morfologi, Habitat, dan Manfaat Tanaman',
      metaLine: `${filterInfo ? filterInfo + ' • ' : ''}Total: ${list.length} Tanaman`,
      orientation: 'portrait',
      bodyHtml
    });
  }

  // ===========================================================================
  // B. PANDUAN BUDIDAYA (CSV & PDF PORTRAIT)
  // ===========================================================================
  function exportGuidesCsv(guides, plants) {
    const plantMap = new Map((plants || []).map((p) => [p.id, p]));
    const headers = [
      'id', 'plant_id', 'plant_name', 'scientific_name',
      'step_number', 'phase_group', 'step_title', 'description',
      'tools_materials', 'tips', 'image_url', 'status'
    ];

    const rows = (guides || []).map((g) => {
      const p = plantMap.get(g.plant_id) || {};
      return {
        id: g.id || '',
        plant_id: g.plant_id || '',
        plant_name: p.local_name || '',
        scientific_name: p.scientific_name || '',
        step_number: g.step_number || '',
        phase_group: g.phase_group || '',
        step_title: g.step_title || '',
        description: g.description || '',
        tools_materials: g.tools_materials || '',
        tips: g.tips || '',
        image_url: resolveAbsUrl(g.image_url),
        status: g.status || 'Published'
      };
    });

    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`panduan-budidaya-racketroot-${stamp}.csv`, headers, rows);
  }

  function printGuidesPdf(guides, plants, filterInfo, plantNameForFile) {
    const list = (guides || []).slice().sort((a, b) => Number(a.step_number) - Number(b.step_number));
    if (!list.length) {
      alert('Tidak ada data panduan budidaya untuk dicetak.');
      return;
    }

    const plantMap = new Map((plants || []).map((p) => [p.id, p]));
    const firstGuidePlant = list[0] ? plantMap.get(list[0].plant_id) : null;
    const resolvedPlantName = plantNameForFile || (firstGuidePlant ? firstGuidePlant.local_name : 'Semua Tanaman');
    const bodyHtml = list.map((g) => {
      const p = plantMap.get(g.plant_id);
      const stepImg = resolveAbsUrl(g.image_url);
      return `
        <article class="guide-step-box">
          <div class="guide-step-num">${escapeHtml(g.step_number)}</div>
          <div>
            <span class="badge-pill">${escapeHtml(g.phase_group || 'Tahap')}${p ? ' • ' + escapeHtml(p.local_name) : ''}</span>
            <h3 class="sub-heading" style="margin-top:2px">${escapeHtml(g.step_title)}</h3>
            <p>${formatMultilineHtml(g.description)}</p>
            ${g.tools_materials ? `<p style="font-size:9.4pt"><strong>Alat &amp; Bahan:</strong> ${escapeHtml(g.tools_materials)}</p>` : ''}
            ${g.tips ? `<div class="guide-tip-box">💡 <strong>Tips Praktis:</strong> ${escapeHtml(g.tips)}</div>` : ''}
            ${stepImg ? `<img src="${escapeHtml(stepImg)}" alt="${escapeHtml(g.step_title)}" class="guide-step-img">` : ''}
          </div>
        </article>
      `;
    }).join('');

    printHtmlDocument({
      docTitle: 'PANDUAN BUDIDAYA TANAMAN',
      pdfFileName: buildPdfTitle('Panduan Budidaya', resolvedPlantName),
      subtitle: 'Langkah Praktis Persiapan, Penanaman, Perawatan, hingga Pascapanen',
      metaLine: `${filterInfo ? filterInfo + ' • ' : ''}Total: ${list.length} Tahapan`,
      orientation: 'portrait',
      bodyHtml
    });
  }

  // ===========================================================================
  // C. GALERI MULTIMEDIA (PDF LANDSCAPE CATALOG)
  // ===========================================================================
  function printMultimediaPdf({ infographics, videos, gallery, filterPlantName, menuLabel }) {
    const infList = infographics || [];
    const vidList = videos || [];
    const galList = gallery || [];
    const total = infList.length + vidList.length + galList.length;

    if (!total) {
      alert('Tidak ada item multimedia untuk dicetak.');
      return;
    }

    const resolvedMenu = menuLabel || 'Galeri Multimedia';
    const resolvedPlantName = filterPlantName || 'Semua Tanaman';

    let bodyHtml = '';

    if (infList.length) {
      bodyHtml += `
        <h2 class="media-section-title">📊 Infografis Ilmiah (${infList.length})</h2>
        <div class="media-catalog-grid">
          ${infList.map((inf) => {
        const imgUrl = resolveAbsUrl(inf.image_url);
        return `
              <article class="media-catalog-card">
                <div class="media-img-box">
                  ${imgUrl ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(inf.title)}">` : '<span style="color:#64746b;font-size:8.5pt">Gambar tidak tersedia</span>'}
                </div>
                <div>
                  <span class="badge-pill">${escapeHtml(inf.topic || 'Infografis')}</span>
                  <h3 class="sub-heading" style="margin:2px 0 4px">${escapeHtml(inf.title)}</h3>
                  <p style="font-size:9.2pt;margin-bottom:4px">${escapeHtml(inf.description || '')}</p>
                  <p class="media-caption">Sumber: ${escapeHtml(inf.source_credit || '-')}</p>
                </div>
              </article>
            `;
      }).join('')}
        </div>
      `;
    }

    if (vidList.length) {
      bodyHtml += `
        <h2 class="media-section-title">🎬 Video Edukasi (${vidList.length})</h2>
        <div class="media-catalog-grid">
          ${vidList.map((v) => {
        const media = API.resolveVideoEmbed(v.youtube_url);
        const thumbUrl = extractYouTubeThumb(v.youtube_url);
        return `
              <article class="media-catalog-card">
                <div class="media-img-box">
                  ${thumbUrl
            ? `<img src="${escapeHtml(thumbUrl)}" alt="Thumbnail ${escapeHtml(v.title)}">`
            : `<div style="text-align:center;padding:12px;color:#1b4332">
                        <div style="font-size:22pt">🎬</div>
                        <div style="font-weight:700;font-size:10pt">${escapeHtml(media.platform)}</div>
                        <div style="font-size:8pt;color:#64746b">Tautan Video Eksternal</div>
                      </div>`
          }
                </div>
                <div>
                  <span class="badge-pill">${escapeHtml(media.platform)} • ${escapeHtml(v.category_tag || 'Video Edukasi')}${v.duration ? ' (' + escapeHtml(v.duration) + ')' : ''}</span>
                  <h3 class="sub-heading" style="margin:2px 0 4px">${escapeHtml(v.title)}</h3>
                  <p style="font-size:9.2pt;margin-bottom:4px">${escapeHtml(v.description || '')}</p>
                  ${media.originalUrl ? `<p class="media-caption">Tautan Video: <a href="${escapeHtml(media.originalUrl)}" class="media-video-url">${escapeHtml(media.originalUrl)}</a></p>` : ''}
                </div>
              </article>
            `;
      }).join('')}
        </div>
      `;
    }

    if (galList.length) {
      bodyHtml += `
        <h2 class="media-section-title">📸 Galeri Foto Tanaman (${galList.length})</h2>
        <div class="photo-gallery-grid">
          ${galList.map((g) => {
        const imgUrl = resolveAbsUrl(g.image_url);
        return `
              <article class="photo-gallery-card">
                <div class="photo-gallery-media">
                  ${imgUrl ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(g.title)}">` : '<span style="color:#64746b;font-size:8.5pt;display:flex;align-items:center;justify-content:center;height:100%">Foto tidak tersedia</span>'}
                </div>
                <div class="photo-gallery-body">
                  <span class="badge-pill" style="width:fit-content">${escapeHtml(g.photo_type || 'Foto')}${g.taken_date ? ' • ' + escapeHtml(g.taken_date) : ''}</span>
                  <h3 class="sub-heading" style="margin:2px 0 3px;font-size:10.5pt">${escapeHtml(g.title)}</h3>
                  <p class="media-caption">${escapeHtml(g.caption || '')}</p>
                </div>
              </article>
            `;
      }).join('')}
        </div>
      `;
    }

    printHtmlDocument({
      docTitle: `RACKETROOT – ${resolvedMenu}`,
      pdfFileName: buildPdfTitle(resolvedMenu, resolvedPlantName),
      subtitle: `${resolvedMenu} • Pembelajaran & Dokumentasi Tanaman`,
      metaLine: `${filterPlantName ? 'Tanaman: ' + filterPlantName + ' • ' : ''}Total: ${total} Item`,
      orientation: 'landscape',
      bodyHtml
    });
  }

  return {
    exportEncyclopediaCsv,
    printEncyclopediaPdf,
    exportGuidesCsv,
    printGuidesPdf,
    printMultimediaPdf
  };
})();
