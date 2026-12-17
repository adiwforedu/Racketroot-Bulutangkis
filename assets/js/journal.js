/**
 * RACKETROOT - Modul Jurnal Harian Pertumbuhan Tanaman
 * Mendukung tampilan Publik (Baca Saja), Mode Editor (via Kode Akses / Admin),
 * tampilan foto proporsional di rekap jurnal, serta opsi ekspor/cetak dengan atau tanpa foto.
 */
window.RacketrootJournal = (function () {
  const API = window.RacketrootAPI;
  const { escapeHtml, sanitizeUrl } = API;
  const normalizeImg = API.normalizeImageUrl || sanitizeUrl;

  let JSTATE = {
    filterPlant: '',
    filterCode: '',
    activeTab: 'riwayat', // riwayat | grafik | timeline | galeri
    includePhotosInExport: true,
    paperSize: 'A4', // A4 | A3 | A5 | Letter | Legal
    orientation: 'landscape' // landscape | portrait
  };

  function calcAgeDays(plantingDate, obsDate) {
    if (!plantingDate || !obsDate) return '';
    const d1 = new Date(plantingDate);
    const d2 = new Date(obsDate);
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return '';
    const diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
    return diff >= 0 ? diff : 0;
  }

  function isValidMetric(val) {
    if (val === null || val === undefined) return false;
    const str = String(val).trim();
    if (!str) return false;
    return !isNaN(Number(str));
  }

  function getCodeHistory(journals, plantCode, excludeId) {
    const target = String(plantCode || '').trim().toLowerCase();
    if (!target) return [];
    return (journals || [])
      .filter((j) => {
        if (excludeId && j.id === excludeId) return false;
        return String(j.plant_code || '').trim().toLowerCase() === target;
      })
      .slice()
      .sort((a, b) => String(a.observation_date || '').localeCompare(String(b.observation_date || '')));
  }

  function getLatestMetricsForCode(journals, plantCode, excludeId) {
    const history = getCodeHistory(journals, plantCode, excludeId);
    let latestHeight = null;
    let latestLeaf = null;
    let latestRecord = history.length ? history[history.length - 1] : null;
    for (let i = history.length - 1; i >= 0; i--) {
      const rec = history[i];
      if (!latestHeight && isValidMetric(rec.height_cm)) {
        latestHeight = { value: Number(rec.height_cm), date: rec.observation_date };
      }
      if (!latestLeaf && isValidMetric(rec.leaf_count)) {
        latestLeaf = { value: Number(rec.leaf_count), date: rec.observation_date };
      }
      if (latestHeight && latestLeaf) break;
    }
    return { history, latestRecord, latestHeight, latestLeaf };
  }

  function buildGrowthSvgChart(records, metricKey, title, unit, strokeColor) {
    const valid = records
      .filter((r) => r.observation_date && isValidMetric(r[metricKey]))
      .sort((a, b) => String(a.observation_date).localeCompare(String(b.observation_date)));

    if (valid.length === 0) {
      return `<div class="chart-box"><p style="margin:0;color:var(--text-muted)">Belum ada data aktual untuk grafik ${escapeHtml(title)}. Parameter yang tidak dicatat pada tanggal tertentu tidak ditampilkan agar grafik tetap akurat.</p></div>`;
    }

    const width = 680;
    const height = 250;
    const padL = 48;
    const padR = 24;
    const padT = 28;
    const padB = 42;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;

    const values = valid.map((r) => Number(r[metricKey]));
    const minVal = Math.min(0, ...values);
    const maxVal = Math.max(...values, minVal + 1);

    const points = valid.map((r, idx) => {
      const x = valid.length === 1 ? padL + innerW / 2 : padL + (idx / (valid.length - 1)) * innerW;
      const y = padT + innerH - ((Number(r[metricKey]) - minVal) / (maxVal - minVal)) * innerH;
      return { x, y, val: Number(r[metricKey]), date: r.observation_date, code: r.plant_code || '' };
    });

    const polyStr = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    return `
      <div class="chart-box">
        <div style="font-weight:700;color:var(--green-dark);margin-bottom:8px">${escapeHtml(title)} (${escapeHtml(unit)}) — ${valid.length} Titik Data Aktual</div>
        <svg viewBox="0 0 ${width} ${height}" style="width:100%;max-width:${width}px;height:auto;display:block">
          <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + innerH}" stroke="#cbd5cf" stroke-width="1.5"/>
          <line x1="${padL}" y1="${padT + innerH}" x2="${padL + innerW}" y2="${padT + innerH}" stroke="#cbd5cf" stroke-width="1.5"/>
          <text x="${padL - 8}" y="${padT + 8}" text-anchor="end" font-size="11" fill="#52665c">${maxVal.toFixed(1)}</text>
          <text x="${padL - 8}" y="${padT + innerH}" text-anchor="end" font-size="11" fill="#52665c">${minVal.toFixed(1)}</text>
          ${points.length > 1 ? `<polyline fill="none" stroke="${strokeColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${polyStr}"/>` : ''}
          ${points.map((p) => `
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${strokeColor}" stroke="#fff" stroke-width="2">
              <title>${escapeHtml(p.date)} (${escapeHtml(p.code)}): ${p.val} ${escapeHtml(unit)}</title>
            </circle>
            <text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1b4332">${p.val}</text>
            <text x="${p.x.toFixed(1)}" y="${padT + innerH + 18}" text-anchor="middle" font-size="10" fill="#52665c">${escapeHtml(String(p.date).slice(5))}</text>
          `).join('')}
        </svg>
      </div>
    `;
  }

  function exportToCsv(records, includePhotos) {
    if (!records.length) {
      alert('Tidak ada data jurnal untuk diekspor.');
      return;
    }
    const headers = [
      'id', 'observation_date', 'plant_name', 'plant_code', 'planting_date',
      'plant_age_days', 'weather_condition', 'temperature_c', 'media_moisture', 'media_condition',
      'growth_phase', 'plant_condition', 'height_cm', 'leaf_count',
      'stem_leaf_condition', 'flower_fruit_condition',
      'watering_status', 'weeding_status', 'fertilizing_status', 'care_actions',
      'pest_disease', 'issues_found', 'handling_actions', 'progress_notes', 'observer_name'
    ];
    if (includePhotos) {
      headers.push('photo_url');
    }
    const csvRows = [headers.join(',')];
    records.forEach((r) => {
      const row = headers.map((h) => {
        const val = h === 'photo_url' ? normalizeImg(r[h] || '') : (r[h] || '');
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      csvRows.push(row.join(','));
    });
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const suffix = includePhotos ? 'dengan-foto' : 'teks-saja';
    a.download = `jurnal-pertumbuhan-racketroot-${suffix}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const JOURNAL_TAB_TITLES = {
    riwayat: 'RACKETROOT – Rekap Jurnal',
    grafik: 'RACKETROOT – Grafik Pertumbuhan',
    timeline: 'RACKETROOT – Timeline Perkembangan',
    galeri: 'RACKETROOT – Galeri Foto'
  };

  const ALLOWED_PAPER_SIZES = ['A4', 'A3', 'A5', 'Letter', 'Legal'];

  function buildJournalPdfFilename(plantFilterName, codeFilter, activeTab, records) {
    const tabNameMap = {
      riwayat: 'Rekap Jurnal',
      grafik: 'Grafik Pertumbuhan',
      timeline: 'Timeline Perkembangan',
      galeri: 'Galeri Foto'
    };
    const menuLabel = tabNameMap[activeTab] || 'Jurnal Pertumbuhan';
    const plantLabel = String(plantFilterName || 'Semua Tanaman').trim();
    const codePart = codeFilter ? ` (${String(codeFilter).trim()})` : '';
    const dates = (records || [])
      .map((r) => String(r.observation_date || '').trim())
      .filter(Boolean)
      .sort();
    let periodPart = '';
    if (dates.length === 1) {
      periodPart = ` - ${dates[0]}`;
    } else if (dates.length >= 2) {
      periodPart = dates[0] === dates[dates.length - 1]
        ? ` - ${dates[0]}`
        : ` - ${dates[0]} sd ${dates[dates.length - 1]}`;
    }
    return `Racketroot - ${menuLabel} - ${plantLabel}${codePart}${periodPart}`;
  }

  function applyDynamicJournalPageRule(paperSize, orientation) {
    const validPaper = ALLOWED_PAPER_SIZES.includes(paperSize) ? paperSize : 'A4';
    const validOrient = orientation === 'portrait' ? 'portrait' : 'landscape';
    const marginVal = validPaper === 'A5' ? '10mm 11mm 14mm 11mm' : '12mm 14mm 16mm 14mm';

    let styleEl = document.getElementById('journalDynamicPageStyle');
    if (!styleEl && document.head) {
      styleEl = document.createElement('style');
      styleEl.id = 'journalDynamicPageStyle';
      document.head.appendChild(styleEl);
    }
    if (styleEl) {
      styleEl.textContent = `@page {
  size: ${validPaper} ${validOrient};
  margin: ${marginVal};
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
}`;
    }
    return { validPaper, validOrient };
  }

  function printJournal(includePhotos, plantFilterName, activeTab, codeFilter, records) {
    if (!includePhotos) {
      document.body.classList.add('print-no-photos');
    } else {
      document.body.classList.remove('print-no-photos');
    }
    const { validOrient } = applyDynamicJournalPageRule(JSTATE.paperSize, JSTATE.orientation);
    if (validOrient === 'portrait') {
      document.body.classList.add('print-portrait');
    } else {
      document.body.classList.remove('print-portrait');
    }

    const prevTitle = document.title;
    document.title = buildJournalPdfFilename(plantFilterName, codeFilter, activeTab, records);

    const cleanup = () => {
      document.title = prevTitle;
      document.body.classList.remove('print-no-photos');
      document.body.classList.remove('print-portrait');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  }

  function render(container, dataObj, callbacks) {
    const cb = callbacks || {};
    const isPublicMode = Boolean(cb.isPublicMode);

    const allJournals = (dataObj.Plant_Journals || dataObj.journals || []).slice()
      .sort((a, b) => String(b.observation_date || '').localeCompare(String(a.observation_date || '')));
    const plants = dataObj.Plants || dataObj.plants || [];

    const plantNames = [...new Set(allJournals.map((j) => String(j.plant_name || '').trim()).filter(Boolean))];
    const scopedForCodes = JSTATE.filterPlant
      ? allJournals.filter((j) => String(j.plant_name || '').trim() === JSTATE.filterPlant)
      : allJournals;
    const plantCodes = [...new Set(scopedForCodes.map((j) => String(j.plant_code || '').trim()).filter(Boolean))];
    if (JSTATE.filterCode && !plantCodes.includes(JSTATE.filterCode)) {
      JSTATE.filterCode = '';
    }

    const filtered = allJournals.filter((j) => {
      const mPlant = !JSTATE.filterPlant || String(j.plant_name || '').trim() === JSTATE.filterPlant;
      const mCode = !JSTATE.filterCode || String(j.plant_code || '').trim() === JSTATE.filterCode;
      return mPlant && mCode;
    });

    // Ringkasan & Perbandingan Perkembangan Aktual WAJIB per Kode/ID Tanaman (tidak pernah mencampur antar kode)
    const uniqueFilteredCodes = [...new Set(filtered.map((j) => String(j.plant_code || '').trim()).filter(Boolean))];
    const activeSummaryCode = JSTATE.filterCode || (uniqueFilteredCodes.length === 1 ? uniqueFilteredCodes[0] : '');

    let comparisonHtml = '';
    if (!filtered.length) {
      comparisonHtml = '<p style="margin:0;color:var(--text-muted)">Belum ada data pengamatan untuk filter yang dipilih.</p>';
    } else if (!activeSummaryCode) {
      comparisonHtml = '<p style="margin:0;color:var(--text-muted)">Pilih <strong>Kode/ID Tanaman</strong> pada filter di atas untuk menampilkan Ringkasan &amp; Perbandingan Perkembangan Aktual secara akurat per individu tanaman.</p>';
    } else {
      const codeRecords = allJournals
        .filter((j) => String(j.plant_code || '').trim().toLowerCase() === activeSummaryCode.toLowerCase())
        .filter((j) => !JSTATE.filterPlant || String(j.plant_name || '').trim() === JSTATE.filterPlant)
        .slice()
        .sort((a, b) => {
          const dCmp = String(a.observation_date || '').localeCompare(String(b.observation_date || ''));
          if (dCmp !== 0) return dCmp;
          return String(a.created_at || a.id || '').localeCompare(String(b.created_at || b.id || ''));
        });

      const firstRec = codeRecords[0] || null;
      const lastRec = codeRecords[codeRecords.length - 1] || null;
      const heightRecs = codeRecords.filter((r) => isValidMetric(r.height_cm));
      const leafRecs = codeRecords.filter((r) => isValidMetric(r.leaf_count));

      if (codeRecords.length === 1 && lastRec) {
        const hTxt = isValidMetric(lastRec.height_cm) ? `${Number(lastRec.height_cm)} cm` : 'tidak dicatat';
        const lTxt = isValidMetric(lastRec.leaf_count) ? `${Number(lastRec.leaf_count)} helai` : 'tidak dicatat';
        comparisonHtml = `<p style="margin:0;color:var(--text-muted)">Data pembanding untuk <strong>${escapeHtml(lastRec.plant_name || '')} (${escapeHtml(activeSummaryCode)})</strong> belum tersedia karena baru terdapat 1 catatan pengamatan (${escapeHtml(lastRec.observation_date)} — Kondisi: <strong>${escapeHtml(lastRec.plant_condition || '-')}</strong>, Tinggi: <strong>${hTxt}</strong>, Daun: <strong>${lTxt}</strong>).</p>`;
      } else if (firstRec && lastRec && codeRecords.length >= 2) {
        const dd = calcAgeDays(firstRec.observation_date, lastRec.observation_date);

        let heightStatVal = '-';
        let heightStatSub = 'Belum ada 2 data tinggi';
        if (heightRecs.length >= 2) {
          const prevH = Number(heightRecs[heightRecs.length - 2].height_cm);
          const currH = Number(heightRecs[heightRecs.length - 1].height_cm);
          const diffH = Number((currH - prevH).toFixed(1));
          const signH = diffH >= 0 ? '+' : '';
          heightStatVal = `${signH}${diffH} cm`;
          heightStatSub = diffH < 0
            ? `Penurunan Tinggi (${prevH} &rarr; ${currH} cm)`
            : `Perubahan Tinggi (${prevH} &rarr; ${currH} cm)`;
        } else if (heightRecs.length === 1) {
          heightStatVal = `${Number(heightRecs[0].height_cm)} cm`;
          heightStatSub = `1 data tercatat (${escapeHtml(heightRecs[0].observation_date)})`;
        }

        let leafStatVal = '-';
        let leafStatSub = 'Belum ada 2 data daun';
        if (leafRecs.length >= 2) {
          const prevL = Number(leafRecs[leafRecs.length - 2].leaf_count);
          const currL = Number(leafRecs[leafRecs.length - 1].leaf_count);
          const diffL = currL - prevL;
          const signL = diffL >= 0 ? '+' : '';
          leafStatVal = `${signL}${diffL} helai`;
          leafStatSub = diffL < 0
            ? `Penurunan Daun (${prevL} &rarr; ${currL} helai)`
            : `Perubahan Daun (${prevL} &rarr; ${currL} helai)`;
        } else if (leafRecs.length === 1) {
          leafStatVal = `${Number(leafRecs[0].leaf_count)} helai`;
          leafStatSub = `1 data tercatat (${escapeHtml(leafRecs[0].observation_date)})`;
        }

        comparisonHtml = `
          <div class="journal-stats-grid">
            <div class="journal-stat-card"><div class="journal-stat-icon">📅</div><div><div class="journal-stat-value">${dd} Hari</div><div class="journal-stat-label">${escapeHtml(firstRec.observation_date)} &rarr; ${escapeHtml(lastRec.observation_date)} (${escapeHtml(activeSummaryCode)})</div></div></div>
            <div class="journal-stat-card"><div class="journal-stat-icon">📏</div><div><div class="journal-stat-value">${heightStatVal}</div><div class="journal-stat-label">${heightStatSub}</div></div></div>
            <div class="journal-stat-card"><div class="journal-stat-icon">🍃</div><div><div class="journal-stat-value">${leafStatVal}</div><div class="journal-stat-label">${leafStatSub}</div></div></div>
            <div class="journal-stat-card"><div class="journal-stat-icon">💚</div><div><div class="journal-stat-value">${escapeHtml(lastRec.plant_condition || '-')}</div><div class="journal-stat-label">Kondisi Terakhir (${escapeHtml(lastRec.observation_date)})</div></div></div>
          </div>
        `;
      }
    }

    let tabBody = '';
    if (JSTATE.activeTab === 'riwayat') {
      tabBody = filtered.length ? `
        <div class="table-wrap">
          <table class="data-table journal-rekap-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th class="journal-photo-col">Dokumentasi</th>
                <th>Tanaman &amp; Kode</th>
                <th>Umur &amp; Kondisi</th>
                <th>Tinggi / Daun</th>
                <th>Perawatan &amp; Catatan</th>
                <th class="no-print">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((r) => {
        const photoSrc = normalizeImg(r.photo_url);
        return `
                  <tr>
                    <td style="white-space:nowrap">
                      <strong>${escapeHtml(r.observation_date)}</strong>
                      ${r.observer_name ? `<br><small style="color:var(--text-muted)">✍️ ${escapeHtml(r.observer_name)}</small>` : ''}
                    </td>
                    <td class="journal-photo-cell">
                      ${photoSrc ? `
                        <button type="button" class="journal-thumb-btn" data-zoom-photo="${escapeHtml(photoSrc)}" data-zoom-title="${escapeHtml(r.plant_name + ' (' + (r.plant_code || '-') + ') • ' + r.observation_date)}" title="Klik untuk perbesar foto">
                          <img src="${photoSrc}" alt="Foto ${escapeHtml(r.plant_name)}" class="journal-rekap-thumb" loading="lazy">
                        </button>
                      ` : `<div class="journal-rekap-no-photo" title="Tidak ada foto">📷<span>-</span></div>`}
                    </td>
                    <td>
                      <strong>${escapeHtml(r.plant_name)}</strong><br>
                      <small style="color:var(--text-muted)">Kode: ${escapeHtml(r.plant_code || '-')}</small>
                    </td>
                    <td>
                      <span class="badge">${escapeHtml(r.plant_condition || '-')}</span><br>
                      <small style="color:var(--text-muted)">${r.plant_age_days !== '' && r.plant_age_days !== undefined ? 'Umur ' + escapeHtml(r.plant_age_days) + ' hr' : '-'}</small>
                      ${r.growth_phase ? `<br><small style="color:var(--green-primary);font-weight:600">${escapeHtml(r.growth_phase)}</small>` : ''}
                    </td>
                    <td style="white-space:nowrap">
                      <strong>${isValidMetric(r.height_cm) ? escapeHtml(r.height_cm) + ' cm' : '-'}</strong><br>
                      <small>${isValidMetric(r.leaf_count) ? escapeHtml(r.leaf_count) + ' helai daun' : 'Daun: -'}</small>
                      ${r.stem_leaf_condition ? `<br><small style="color:var(--text-muted);white-space:normal">${escapeHtml(r.stem_leaf_condition)}</small>` : ''}
                    </td>
                    <td class="journal-notes-cell">
                      ${(r.weather_condition || r.temperature_c !== '' && r.temperature_c !== undefined || r.media_moisture) ? `<small><strong>Lingkungan:</strong> ${[r.weather_condition, (r.temperature_c !== '' && r.temperature_c !== undefined ? r.temperature_c + '°C' : ''), r.media_moisture].filter(Boolean).map(escapeHtml).join(' • ')}</small><br>` : ''}
                      <small><strong>Siram:</strong> ${escapeHtml(r.watering_status || '-')} | <strong>Pupuk:</strong> ${escapeHtml(r.fertilizing_status || '-')}${r.weeding_status ? ` | <strong>Siang:</strong> ${escapeHtml(r.weeding_status)}` : ''}</small>
                      ${r.care_actions ? `<br><small><strong>Rawat:</strong> ${escapeHtml(r.care_actions)}</small>` : ''}
                      ${r.pest_disease ? `<br><small style="color:var(--berry-red)"><strong>⚠️ Hama:</strong> ${escapeHtml(r.pest_disease)}</small>` : ''}
                      ${r.issues_found ? `<br><small style="color:#9a3412"><strong>Gejala:</strong> ${escapeHtml(r.issues_found)}</small>` : ''}
                      ${r.progress_notes ? `<br><small style="color:var(--text-muted)">${escapeHtml(r.progress_notes)}</small>` : ''}
                    </td>
                    <td class="no-print">
                      <div class="action-btns">
                        ${cb.onViewDetail ? `<button type="button" class="btn-sm" data-jdetail="${escapeHtml(r.id)}">Detail</button>` : ''}
                        <button class="btn-sm edit" data-jedit="${escapeHtml(r.id)}">Edit</button>
                        <button class="btn-sm del" data-jdel="${escapeHtml(r.id)}">Hapus</button>
                      </div>
                    </td>
                  </tr>
                `;
      }).join('')}
            </tbody>
          </table>
        </div>
      ` : '<p style="color:var(--text-muted)">Belum ada catatan jurnal pengamatan.</p>';
    } else if (JSTATE.activeTab === 'grafik') {
      tabBody = `
        <div style="display:grid;gap:18px">
          ${buildGrowthSvgChart(filtered, 'height_cm', 'Grafik Pertumbuhan Tinggi Tanaman', 'cm', '#2d6a4f')}
          ${buildGrowthSvgChart(filtered, 'leaf_count', 'Grafik Perkembangan Jumlah Daun', 'helai', '#e63946')}
        </div>
      `;
    } else if (JSTATE.activeTab === 'timeline') {
      tabBody = filtered.length ? `
        <div class="timeline-list">
          ${filtered.map((r) => {
        const photoSrc = normalizeImg(r.photo_url);
        return `
              <div class="timeline-item">
                <div class="timeline-item-inner">
                  ${photoSrc ? `
                    <button type="button" class="journal-thumb-btn journal-photo-print" data-zoom-photo="${escapeHtml(photoSrc)}" data-zoom-title="${escapeHtml(r.plant_name + ' • ' + r.observation_date)}">
                      <img src="${photoSrc}" alt="${escapeHtml(r.plant_name)}" class="journal-timeline-thumb" loading="lazy">
                    </button>
                  ` : ''}
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
                      <strong>📅 ${escapeHtml(r.observation_date)} — ${escapeHtml(r.plant_name)} (${escapeHtml(r.plant_code || '-')})</strong>
                      <span class="badge">${escapeHtml(r.plant_condition)} • Umur ${escapeHtml(r.plant_age_days || '-')} hari</span>
                    </div>
                    <p style="margin:8px 0 4px;font-size:0.9rem">Tinggi: <strong>${isValidMetric(r.height_cm) ? escapeHtml(r.height_cm) + ' cm' : '-'}</strong> | Daun: <strong>${isValidMetric(r.leaf_count) ? escapeHtml(r.leaf_count) + ' helai' : '-'}</strong>${r.growth_phase ? ` | Fase: <strong>${escapeHtml(r.growth_phase)}</strong>` : ''} | Media: ${escapeHtml(r.media_condition || '-')}</p>
                    ${(r.weather_condition || r.temperature_c !== '' && r.temperature_c !== undefined || r.media_moisture) ? `<p style="margin:3px 0;font-size:0.86rem;color:var(--text-muted)">🌤️ Lingkungan: ${[r.weather_condition, (r.temperature_c !== '' && r.temperature_c !== undefined ? r.temperature_c + '°C' : ''), r.media_moisture].filter(Boolean).map(escapeHtml).join(' • ')}</p>` : ''}
                    ${r.pest_disease ? `<p style="margin:4px 0;font-size:0.88rem;color:var(--berry-red)">⚠️ Gangguan: ${escapeHtml(r.pest_disease)} — Penanganan: ${escapeHtml(r.handling_actions || '-')}</p>` : ''}
                    <p style="margin:4px 0 0;font-size:0.9rem;color:var(--text-muted)">${escapeHtml(r.progress_notes || '')}</p>
                  </div>
                </div>
              </div>
            `;
      }).join('')}
        </div>
      ` : '<p style="color:var(--text-muted)">Belum ada data timeline.</p>';
    } else {
      const withPhotos = filtered.filter((r) => normalizeImg(r.photo_url));
      tabBody = withPhotos.length ? `
        <div class="grid-3 journal-photo-grid">
          ${withPhotos.map((r) => {
        const photoSrc = normalizeImg(r.photo_url);
        return `
              <article class="card">
                <div class="card-media" style="cursor:zoom-in" data-zoom-photo="${escapeHtml(photoSrc)}" data-zoom-title="${escapeHtml(r.plant_name + ' (' + (r.plant_code || '-') + ') • ' + r.observation_date)}">
                  <img src="${photoSrc}" alt="${escapeHtml(r.plant_name)}" loading="lazy">
                </div>
                <div class="card-body">
                  <span class="badge">${escapeHtml(r.observation_date)}</span>
                  <h4 class="card-title" style="font-size:1rem">${escapeHtml(r.plant_name)} (${escapeHtml(r.plant_code || '-')})</h4>
                  <p class="card-text">${escapeHtml(r.progress_notes || r.plant_condition || '')}</p>
                </div>
              </article>
            `;
      }).join('')}
        </div>
      ` : '<p style="color:var(--text-muted)">Belum ada dokumentasi foto perkembangan yang tersimpan.</p>';
    }

    const activePrintTitle = JOURNAL_TAB_TITLES[JSTATE.activeTab] || 'RACKETROOT – Rekap Jurnal';

    container.innerHTML = `
      <div class="print-only-header">
        <h2>🌱 ${escapeHtml(activePrintTitle)}</h2>
        <p>Dicetak pada: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })} • Tanaman: ${escapeHtml(JSTATE.filterPlant || 'Semua')} • Kode: ${escapeHtml(JSTATE.filterCode || 'Semua')} • Total Catatan: ${filtered.length}</p>
      </div>

      <div class="info-panel no-print journal-toolbar">
        <div class="journal-filters">
          <select id="jFilterPlant" class="input-control">
            <option value="">Semua Tanaman (${plantNames.length})</option>
            ${plantNames.map((n) => `<option value="${escapeHtml(n)}" ${JSTATE.filterPlant === n ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}
          </select>
          <select id="jFilterCode" class="input-control">
            <option value="">Semua Kode Tanaman (${plantCodes.length})</option>
            ${plantCodes.map((c) => `<option value="${escapeHtml(c)}" ${JSTATE.filterCode === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>

        <div class="journal-export-actions">
          <label class="journal-export-check" title="Atur apakah foto dokumentasi ikut diunduh/dicetak">
            <input type="checkbox" id="jIncludePhotosCheck" ${JSTATE.includePhotosInExport ? 'checked' : ''}>
            <span>Sertakan Foto/Gambar</span>
          </label>
          <select id="jPrintPaperSize" class="input-control journal-print-select" aria-label="Ukuran kertas PDF" title="Ukuran kertas cetak PDF">
            ${ALLOWED_PAPER_SIZES.map((sz) => `<option value="${sz}" ${JSTATE.paperSize === sz ? 'selected' : ''}>${sz}</option>`).join('')}
          </select>
          <select id="jPrintOrientation" class="input-control journal-print-select" aria-label="Orientasi kertas PDF" title="Orientasi cetak PDF">
            <option value="landscape" ${JSTATE.orientation === 'landscape' ? 'selected' : ''}>Landscape</option>
            <option value="portrait" ${JSTATE.orientation === 'portrait' ? 'selected' : ''}>Portrait</option>
          </select>
          <button type="button" id="jExportCsvBtn" class="btn btn-outline" style="padding:8px 14px;min-height:38px">📥 Download CSV</button>
          <button type="button" id="jPrintPdfBtn" class="btn btn-outline" style="padding:8px 14px;min-height:38px">🖨️ Cetak / PDF</button>
          <button type="button" id="jAddBtn" class="btn btn-berry" style="padding:8px 16px;min-height:38px">+ Tambah Jurnal</button>
        </div>
      </div>

      <div class="info-panel">
        <h3 style="margin-top:0;color:var(--green-dark)">📈 Ringkasan &amp; Perbandingan Perkembangan Aktual</h3>
        ${comparisonHtml}
      </div>

      <div class="tabs no-print">
        <button class="tab-btn ${JSTATE.activeTab === 'riwayat' ? 'active' : ''}" data-jtab="riwayat">📋 Rekap Jurnal (${filtered.length})</button>
        <button class="tab-btn ${JSTATE.activeTab === 'grafik' ? 'active' : ''}" data-jtab="grafik">📊 Grafik Pertumbuhan</button>
        <button class="tab-btn ${JSTATE.activeTab === 'timeline' ? 'active' : ''}" data-jtab="timeline">🕒 Timeline Perkembangan</button>
        <button class="tab-btn ${JSTATE.activeTab === 'galeri' ? 'active' : ''}" data-jtab="galeri">📸 Galeri Foto</button>
      </div>

      <div class="info-panel">
        ${tabBody}
      </div>
    `;

    document.getElementById('jFilterPlant').addEventListener('change', (e) => {
      JSTATE.filterPlant = e.target.value;
      render(container, dataObj, cb);
    });
    document.getElementById('jFilterCode').addEventListener('change', (e) => {
      JSTATE.filterCode = e.target.value;
      render(container, dataObj, cb);
    });

    const incCheck = document.getElementById('jIncludePhotosCheck');
    if (incCheck) {
      incCheck.addEventListener('change', (e) => {
        JSTATE.includePhotosInExport = e.target.checked;
      });
    }

    const paperSel = document.getElementById('jPrintPaperSize');
    if (paperSel) {
      paperSel.addEventListener('change', (e) => { JSTATE.paperSize = e.target.value; });
    }
    const orientSel = document.getElementById('jPrintOrientation');
    if (orientSel) {
      orientSel.addEventListener('change', (e) => { JSTATE.orientation = e.target.value; });
    }

    document.getElementById('jExportCsvBtn').addEventListener('click', () => exportToCsv(filtered, JSTATE.includePhotosInExport));
    document.getElementById('jPrintPdfBtn').addEventListener('click', () => {
      const selectedPlant = JSTATE.filterPlant || (filtered.length === 1 ? filtered[0].plant_name : 'Semua Tanaman');
      printJournal(JSTATE.includePhotosInExport, selectedPlant, JSTATE.activeTab, JSTATE.filterCode, filtered);
    });

    const addBtn = document.getElementById('jAddBtn');
    if (addBtn && cb.openCreateJournal) {
      addBtn.addEventListener('click', () => cb.openCreateJournal(plants));
    }
    const unlockBtn = document.getElementById('jUnlockBtn');
    if (unlockBtn && cb.onUnlockRequest) {
      unlockBtn.addEventListener('click', cb.onUnlockRequest);
    }
    const lockBtn = document.getElementById('jLockBtn');
    if (lockBtn && cb.onLockRequest) {
      lockBtn.addEventListener('click', cb.onLockRequest);
    }

    container.querySelectorAll('[data-jtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        JSTATE.activeTab = btn.dataset.jtab;
        render(container, dataObj, cb);
      });
    });

    container.querySelectorAll('[data-zoom-photo]').forEach((el) => {
      el.addEventListener('click', () => {
        if (cb.onOpenPhoto) {
          cb.onOpenPhoto(el.dataset.zoomPhoto, el.dataset.zoomTitle || 'Dokumentasi Foto');
        }
      });
    });

    container.querySelectorAll('[data-jdetail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = allJournals.find((x) => x.id === btn.dataset.jdetail);
        if (rec && cb.onViewDetail) cb.onViewDetail(rec);
      });
    });
    container.querySelectorAll('[data-jedit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = allJournals.find((x) => x.id === btn.dataset.jedit);
        if (rec && cb.openEditJournal) cb.openEditJournal(rec, plants);
      });
    });
    container.querySelectorAll('[data-jdel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (cb.deleteJournal) cb.deleteJournal(btn.dataset.jdel);
      });
    });
  }

  return { render, calcAgeDays, isValidMetric, getCodeHistory, getLatestMetricsForCode };
})();
