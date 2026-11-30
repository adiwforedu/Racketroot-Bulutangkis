/**
 * RACKETROOT - Klien API Terpusat & Utilitas Keamanan
 */
window.RacketrootAPI = (function () {
  const CFG = window.RACKETROOT_CONFIG || {};
  const TOKEN_KEY = 'racketroot_admin_token';
  const USER_KEY = 'racketroot_admin_user';
  const EDITOR_TOKEN_KEY = 'racketroot_editor_token';
  const CACHE_KEY = 'racketroot_public_cache';

  function getApiUrl() {
    return (localStorage.getItem('racketroot_api_url') || CFG.API_URL || '').trim();
  }

  function setApiUrl(url) {
    if (url && url.trim()) {
      localStorage.setItem('racketroot_api_url', url.trim());
    } else {
      localStorage.removeItem('racketroot_api_url');
    }
    sessionStorage.removeItem(CACHE_KEY);
  }

  function hasApiUrl() {
    return /^https:\/\/script\.google\.com\/macros\/s\/.+/.test(getApiUrl());
  }

  // Sanitasi anti-XSS untuk seluruh string yang dirender ke DOM
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    if (!url) return '';
    const trimmed = String(url).trim();
    if (/^(https?:\/\/|data:image\/|assets\/)/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  /**
   * Mengonversi URL berbagi Google Drive menjadi URL gambar langsung yang bisa dirender di <img>.
   */
  function normalizeImageUrl(url) {
    const clean = sanitizeUrl(url);
    if (!clean) return '';
    const driveFileMatch = clean.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
    if (driveFileMatch) {
      return 'https://lh3.googleusercontent.com/d/' + driveFileMatch[1];
    }
    const driveIdMatch = clean.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([A-Za-z0-9_-]+)/i);
    if (driveIdMatch) {
      return 'https://lh3.googleusercontent.com/d/' + driveIdMatch[1];
    }
    return clean;
  }

  function formatMultilineHtml(text) {
    return escapeHtml(text || '').replace(/\n/g, '<br>');
  }

  function youtubeEmbedUrl(url) {
    if (!url) return '';
    const match = String(url).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return match ? 'https://www.youtube.com/embed/' + match[1] : '';
  }

  /**
   * Mendukung YouTube, TikTok, Instagram, Google Drive, Vimeo, dan file video langsung (.mp4/.webm).
   */
  function resolveVideoEmbed(url) {
    const clean = sanitizeUrl(url);
    if (!clean) return { platform: 'unknown', type: 'none', embedUrl: '', originalUrl: '' };

    // 1. YouTube
    const yt = youtubeEmbedUrl(clean);
    if (yt) return { platform: 'YouTube', type: 'iframe', embedUrl: yt, originalUrl: clean, aspect: '16/9' };

    // 2. TikTok
    const tt = clean.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/i) || clean.match(/tiktok\.com\/.*\/video\/(\d+)/i);
    if (tt) {
      return {
        platform: 'TikTok',
        type: 'iframe',
        embedUrl: 'https://www.tiktok.com/embed/v2/' + tt[1],
        originalUrl: clean,
        aspect: '9/16'
      };
    }

    // 3. Instagram (Reels / Post / TV)
    const ig = clean.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (ig) {
      return {
        platform: 'Instagram',
        type: 'iframe',
        embedUrl: 'https://www.instagram.com/p/' + ig[1] + '/embed',
        originalUrl: clean,
        aspect: '4/5'
      };
    }

    // 4. Google Drive Video
    const gd = clean.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
    if (gd) {
      return {
        platform: 'Google Drive',
        type: 'iframe',
        embedUrl: 'https://drive.google.com/file/d/' + gd[1] + '/preview',
        originalUrl: clean,
        aspect: '16/9'
      };
    }

    // 5. Vimeo
    const vm = clean.match(/vimeo\.com\/(\d+)/i);
    if (vm) {
      return {
        platform: 'Vimeo',
        type: 'iframe',
        embedUrl: 'https://player.vimeo.com/video/' + vm[1],
        originalUrl: clean,
        aspect: '16/9'
      };
    }

    // 6. Direct HTML5 video
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(clean)) {
      return { platform: 'Video Langsung', type: 'video', embedUrl: clean, originalUrl: clean, aspect: '16/9' };
    }

    // 7. Platform lainnya (Facebook, Canva, dll.)
    return { platform: 'Video Eksternal', type: 'link', embedUrl: '', originalUrl: clean, aspect: '16/9' };
  }

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function getUser() {
    try {
      return JSON.parse(sessionStorage.getItem(USER_KEY) || 'null');
    } catch (e) {
      return null;
    }
  }

  function setSession(token, user) {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  }

  function getEditorToken() {
    return sessionStorage.getItem(EDITOR_TOKEN_KEY) || '';
  }

  function setEditorToken(token) {
    if (token) {
      sessionStorage.setItem(EDITOR_TOKEN_KEY, token);
    }
  }

  function clearEditorToken() {
    sessionStorage.removeItem(EDITOR_TOKEN_KEY);
  }

  function isEditorUnlocked() {
    return Boolean(getToken() || getEditorToken());
  }

  function getActiveWriteToken() {
    return getToken() || getEditorToken();
  }

  async function getRequest(params) {
    const base = getApiUrl();
    if (!base) throw new Error('URL API Google Apps Script belum dikonfigurasi.');
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(base + '?' + qs, { method: 'GET', redirect: 'follow' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' saat menghubungi server.');
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Permintaan gagal.');
    return json;
  }

  async function postRequest(payload) {
    const base = getApiUrl();
    if (!base) throw new Error('URL API Google Apps Script belum dikonfigurasi.');
    const res = await fetch(base, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' saat mengirim data ke server.');
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Operasi gagal.');
    return json;
  }

  async function getPublicBootstrap(forceRefresh) {
    if (!hasApiUrl()) {
      if (CFG.ENABLE_LOCAL_SEED_FALLBACK && window.RACKETROOT_SEED) {
        return { source: 'local-seed', data: window.RACKETROOT_SEED };
      }
      throw new Error('URL API Google Apps Script belum diatur.');
    }

    if (!forceRefresh) {
      try {
        const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
        if (cached && Date.now() - cached.ts < (CFG.PUBLIC_CACHE_TTL_MS || 120000)) {
          return { source: 'cache', data: cached.data };
        }
      } catch (e) {}
    }

    try {
      const resp = await getRequest({ action: 'getPublicBootstrap' });
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: resp.data }));
      return { source: 'gas-live', data: resp.data };
    } catch (err) {
      if (CFG.ENABLE_LOCAL_SEED_FALLBACK && window.RACKETROOT_SEED) {
        return { source: 'local-seed-fallback', error: err.message, data: window.RACKETROOT_SEED };
      }
      throw err;
    }
  }

  function invalidatePublicCache() {
    sessionStorage.removeItem(CACHE_KEY);
  }

  return {
    getApiUrl,
    setApiUrl,
    hasApiUrl,
    escapeHtml,
    sanitizeUrl,
    normalizeImageUrl,
    formatMultilineHtml,
    youtubeEmbedUrl,
    resolveVideoEmbed,
    getToken,
    getUser,
    setSession,
    clearSession,
    getEditorToken,
    setEditorToken,
    clearEditorToken,
    isEditorUnlocked,
    getActiveWriteToken,
    getRequest,
    postRequest,
    getPublicBootstrap,
    invalidatePublicCache
  };
})();
