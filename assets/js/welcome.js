/**
 * RACKETROOT - Modul Popup Selamat Datang & Kutipan Inspiratif
 * - Muncul 1x per sesi kunjungan (sessionStorage), tidak muncul saat pindah menu.
 * - Kutipan acak tanpa pengulangan berturut-turut (localStorage).
 * - Konfigurasi penuh via Dashboard Admin (Settings).
 */
window.RacketrootWelcome = (function () {
  const LAST_SHOWN_AT_KEY = 'racketroot_welcome_last_shown_at';
  const LAST_QUOTE_KEY = 'racketroot_last_welcome_quote_id';
  const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 jam

  const DEFAULT_TITLE = 'Selamat Datang di RACKETROOT!';
  const DEFAULT_MESSAGE = 'Mari jelajahi ensiklopedia digital tanaman, panduan budidaya bertahap, galeri multimedia, jadwal piket ekskul, dan jurnal pertumbuhan tanaman.';

  const CATEGORIES = [
    'Ekologi & Lingkungan',
    'Filsafat Islam',
    'Nilai Islam',
    'Filsafat & Ilmu Pengetahuan'
  ];

  const QUOTE_TYPES = [
    'Asli',
    'Terjemahan',
    'Parafrasa Pemikiran'
  ];

  const DEFAULT_QUOTES = [
    {
      id: 'QT-EKO-01',
      text: 'Bumi menyediakan cukup untuk memenuhi kebutuhan setiap manusia, tetapi tidak cukup untuk memenuhi keserakahan setiap manusia.',
      source: 'Mahatma Gandhi',
      category: 'Ekologi & Lingkungan',
      quote_type: 'Terjemahan',
      active: true
    },
    {
      id: 'QT-EKO-02',
      text: 'Di alam, tidak ada sesuatu pun yang berdiri sendiri; merawat satu tanaman berarti ikut menjaga keseimbangan ekosistem di sekitarnya.',
      source: 'Prinsip Ekologi & Konservasi',
      category: 'Ekologi & Lingkungan',
      quote_type: 'Parafrasa Pemikiran',
      active: true
    },
    {
      id: 'QT-FIL-01',
      text: 'Setiap makhluk dan tumbuhan di alam memiliki keteraturan hikmah serta manfaat bagi keseimbangan hidup manusia apabila dipelajari dengan ilmu.',
      source: 'Ibnu Sina (Avicenna)',
      category: 'Filsafat Islam',
      quote_type: 'Parafrasa Pemikiran',
      active: true
    },
    {
      id: 'QT-FIL-02',
      text: 'Kebahagiaan dan kebajikan manusia bertumbuh selaras ketika akal, ilmu pengetahuan, dan kepedulian terhadap lingkungan kehidupan berjalan beriringan.',
      source: 'Al-Farabi',
      category: 'Filsafat Islam',
      quote_type: 'Parafrasa Pemikiran',
      active: true
    },
    {
      id: 'QT-FIL-03',
      text: 'Keberlanjutan peradaban manusia sangat bergantung pada kesuburan alam, tata kelola lingkungan, dan kerja keras merawat bumi.',
      source: 'Ibnu Khaldun (Muqaddimah)',
      category: 'Filsafat Islam',
      quote_type: 'Parafrasa Pemikiran',
      active: true
    },
    {
      id: 'QT-FIL-04',
      text: 'Merenungi keteraturan ciptaan Allah—termasuk tumbuhnya dedaunan dan buah—adalah jalan menumbuhkan rasa syukur dan tanggung jawab moral.',
      source: 'Al-Ghazali (Ihya Ulumuddin)',
      category: 'Filsafat Islam',
      quote_type: 'Parafrasa Pemikiran',
      active: true
    },
    {
      id: 'QT-ISL-01',
      text: 'Dan janganlah kamu membuat kerusakan di muka bumi, sesudah (Allah) memperbaikinya.',
      source: 'QS. Al-A\'raf: 56',
      category: 'Nilai Islam',
      quote_type: 'Terjemahan',
      active: true
    },
    {
      id: 'QT-ISL-02',
      text: 'Manusia diamanahi peran sebagai khalifah di bumi untuk menjaga, memakmurkan, dan merawat kelestarian seluruh ciptaan Allah secara seimbang.',
      source: 'Nilai Amanah Khalifah (QS. Al-Baqarah: 30 & Al-An\'am: 165)',
      category: 'Nilai Islam',
      quote_type: 'Parafrasa Pemikiran',
      active: true
    },
    {
      id: 'QT-SCI-01',
      text: 'Dalam setiap perjalanan bersama alam, seseorang menerima jauh lebih banyak daripada apa yang ia cari.',
      source: 'John Muir',
      category: 'Filsafat & Ilmu Pengetahuan',
      quote_type: 'Terjemahan',
      active: true
    },
    {
      id: 'QT-SCI-02',
      text: 'Pelajarilah alam, cintailah alam, tetaplah dekat dengan alam. Ia tidak akan pernah mengecewakanmu.',
      source: 'Frank Lloyd Wright',
      category: 'Filsafat & Ilmu Pengetahuan',
      quote_type: 'Terjemahan',
      active: true
    },
    {
      id: 'QT-SCI-03',
      text: 'Ilmu pengetahuan bukan sekadar mengumpulkan fakta, melainkan memahami keterhubungan kehidupan agar manusia mampu merawat bumi dengan bijaksana.',
      source: 'Perspektif Filsafat Sains & Ekologi',
      category: 'Filsafat & Ilmu Pengetahuan',
      quote_type: 'Parafrasa Pemikiran',
      active: true
    }
  ];

  function esc(str) {
    if (window.RacketrootAPI && window.RacketrootAPI.escapeHtml) {
      return window.RacketrootAPI.escapeHtml(str);
    }
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseQuotes(raw) {
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      return DEFAULT_QUOTES.map((q) => ({ ...q }));
    }
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (Array.isArray(parsed)) {
        return parsed.map((q, idx) => ({
          id: q.id || ('QT-' + (idx + 1)),
          text: String(q.text || '').trim(),
          source: String(q.source || '').trim(),
          category: String(q.category || CATEGORIES[0]).trim(),
          quote_type: String(q.quote_type || 'Terjemahan').trim(),
          active: q.active !== false && String(q.active).toLowerCase() !== 'false'
        })).filter((q) => q.text !== '');
      }
    } catch (e) {}
    return DEFAULT_QUOTES.map((q) => ({ ...q }));
  }

  function pickRandomQuote(quotes) {
    const activeQuotes = (quotes || []).filter((q) => q.active && q.text);
    if (!activeQuotes.length) return null;

    let lastId = '';
    try {
      lastId = localStorage.getItem(LAST_QUOTE_KEY) || '';
    } catch (e) {}

    let pool = activeQuotes;
    if (activeQuotes.length > 1 && lastId) {
      const filtered = activeQuotes.filter((q) => q.id !== lastId);
      if (filtered.length) pool = filtered;
    }

    const chosen = pool[Math.floor(Math.random() * pool.length)];
    try {
      localStorage.setItem(LAST_QUOTE_KEY, chosen.id);
    } catch (e) {}
    return chosen;
  }

  function recordWelcomeTimestamp() {
    try {
      localStorage.setItem(LAST_SHOWN_AT_KEY, String(Date.now()));
    } catch (e) {}
  }

  function renderBrandIconHtml(settings) {
    const s = settings || {};
    const siteTitle = String(s.site_title || 'RACKETROOT').trim();
    const rawIcon = String(s.brand_icon || '').trim() || 'assets/img/brand-logo.jpg';
    const normFn = window.RacketrootAPI && (window.RacketrootAPI.normalizeImageUrl || window.RacketrootAPI.sanitizeUrl);
    const imgUrl = normFn ? normFn(rawIcon) : (/^(https?:\/\/|data:image\/|assets\/)/i.test(rawIcon) ? rawIcon : '');
    if (imgUrl) {
      return `<div class="welcome-brand-logo" aria-hidden="true"><img src="${esc(imgUrl)}" alt="${esc(siteTitle)}"></div>`;
    }
    return `<div class="welcome-icon-badge" aria-hidden="true">${esc(rawIcon)}</div>`;
  }

  function maybeShowWelcomePopup(settings) {
    const s = settings || {};
    const enabled = String(s.welcome_popup_enabled !== undefined ? s.welcome_popup_enabled : 'true').toLowerCase() !== 'false';
    if (!enabled) return false;

    try {
      const lastShown = Number(localStorage.getItem(LAST_SHOWN_AT_KEY) || 0);
      if (lastShown > 0 && (Date.now() - lastShown) < COOLDOWN_MS) {
        return false;
      }
    } catch (e) {}

    if (document.getElementById('racketrootWelcomeModal')) {
      return false;
    }

    const title = String(s.welcome_popup_title || DEFAULT_TITLE).trim() || DEFAULT_TITLE;
    const message = String(s.welcome_popup_message || DEFAULT_MESSAGE).trim() || DEFAULT_MESSAGE;
    const quotes = parseQuotes(s.welcome_popup_quotes);
    const quote = pickRandomQuote(quotes);

    const modalEl = document.createElement('div');
    modalEl.id = 'racketrootWelcomeModal';
    modalEl.className = 'welcome-modal-backdrop';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-labelledby', 'welcomeModalTitle');

    const quoteHtml = quote ? `
      <div class="welcome-quote-box">
        <div class="welcome-quote-mark" aria-hidden="true">&ldquo;</div>
        <blockquote class="welcome-quote-text">${esc(quote.text)}</blockquote>
        ${quote.source ? `<div class="welcome-quote-source">&mdash; ${esc(quote.source)}</div>` : ''}
      </div>
    ` : '';

    const brandHtml = renderBrandIconHtml(s);

    modalEl.innerHTML = `
      <div class="welcome-modal-card">
        <button type="button" class="welcome-close-x" id="welcomeCloseXBtn" aria-label="Tutup popup">✕</button>
        ${brandHtml}
        <h2 class="welcome-title" id="welcomeModalTitle">${esc(title)}</h2>
        <p class="welcome-message">${esc(message)}</p>
        ${quoteHtml}
        <button type="button" class="welcome-cta-btn" id="welcomeStartBtn">Tutup &amp; Mulai Jelajah</button>
      </div>
    `;

    document.body.appendChild(modalEl);
    recordWelcomeTimestamp();

    const closePopup = () => {
      recordWelcomeTimestamp();
      modalEl.classList.add('closing');
      setTimeout(() => {
        if (modalEl.parentNode) modalEl.remove();
      }, 180);
      document.removeEventListener('keydown', onEsc);
    };

    const onEsc = (e) => {
      if (e.key === 'Escape') closePopup();
    };

    document.getElementById('welcomeStartBtn').addEventListener('click', closePopup);
    document.getElementById('welcomeCloseXBtn').addEventListener('click', closePopup);
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closePopup();
    });
    document.addEventListener('keydown', onEsc);

    return true;
  }

  return {
    LAST_SHOWN_AT_KEY,
    COOLDOWN_MS,
    DEFAULT_TITLE,
    DEFAULT_MESSAGE,
    DEFAULT_QUOTES,
    CATEGORIES,
    QUOTE_TYPES,
    parseQuotes,
    pickRandomQuote,
    maybeShowWelcomePopup
  };
})();
