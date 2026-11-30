/**
 * GREENPEDIA - Klien API Terpusat & Utilitas Keamanan
 */
window.GreenpediaAPI = (function () {
  const CFG = window.GREENPEDIA_CONFIG || {};
  const TOKEN_KEY = 'greenpedia_admin_token';
  const USER_KEY = 'greenpedia_admin_user';
  const CACHE_KEY = 'greenpedia_public_cache';

  function getApiUrl() {
    return (localStorage.getItem('greenpedia_api_url') || CFG.API_URL || '').trim();
  }

  function setApiUrl(url) {
    if (url && url.trim()) {
      localStorage.setItem('greenpedia_api_url', url.trim());
    } else {
      localStorage.removeItem('greenpedia_api_url');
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
    if (/^(https?:\/\/|data:image\/)/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  function formatMultilineHtml(text) {
    return escapeHtml(text || '').replace(/\n/g, '<br>');
  }

  function youtubeEmbedUrl(url) {
    if (!url) return '';
    const match = String(url).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return match ? 'https://www.youtube.com/embed/' + match[1] : '';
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
      if (CFG.ENABLE_LOCAL_SEED_FALLBACK && window.GREENPEDIA_SEED) {
        return { source: 'local-seed', data: window.GREENPEDIA_SEED };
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
      if (CFG.ENABLE_LOCAL_SEED_FALLBACK && window.GREENPEDIA_SEED) {
        return { source: 'local-seed-fallback', error: err.message, data: window.GREENPEDIA_SEED };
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
    formatMultilineHtml,
    youtubeEmbedUrl,
    getToken,
    getUser,
    setSession,
    clearSession,
    getRequest,
    postRequest,
    getPublicBootstrap,
    invalidatePublicCache
  };
})();
