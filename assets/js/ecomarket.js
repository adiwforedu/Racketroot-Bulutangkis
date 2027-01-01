/**
 * RACKETROOT – Modul Frontend Publik EcoMarket
 * Menangani: Katalog Produk, Detail, Keranjang, Checkout (Delivery & School Pickup),
 * Lacak Pesanan, dan Pencatatan Produksi Murid.
 */
window.EcoMarketPublic = (function () {
  const CART_KEY = 'racketroot_em_cart';
  let catalogProducts = [];
  let storeSettings = {};
  let activeTab = 'catalog';
  let searchQuery = '';
  let selectedCategory = 'Semua';

  function formatRp(num) {
    return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
  }

  function getCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }

  function addToCart(productId) {
    const prod = catalogProducts.find((p) => p.ProductID === productId);
    if (!prod || Number(prod.Stock) <= 0) return;
    const cart = getCart();
    const existing = cart.find((c) => c.ProductID === productId);
    if (existing) {
      if (existing.Quantity < Number(prod.Stock)) existing.Quantity += 1;
    } else {
      cart.push({
        ProductID: prod.ProductID,
        ProductName: prod.ProductName,
        Price: Number(prod.Price),
        Unit: prod.Unit || 'pcs',
        Quantity: 1
      });
    }
    saveCart(cart);
    render();
  }

  function updateCartQty(productId, delta) {
    let cart = getCart();
    cart = cart
      .map((c) => (c.ProductID === productId ? { ...c, Quantity: c.Quantity + delta } : c))
      .filter((c) => c.Quantity > 0);
    saveCart(cart);
    render();
  }

  const CATALOG_CACHE_KEY = 'racketroot_em_catalog_cache';
  const CATALOG_CACHE_TTL_MS = 60000;

  async function loadCatalog() {
    try {
      const apiUrl = (window.RACKETROOT_CONFIG && window.RACKETROOT_CONFIG.API_URL) || '';
      if (!apiUrl) {
        catalogProducts = [];
        return;
      }
      const res = await fetch(apiUrl + '?action=em_getCatalog');
      const json = await res.json();
      if (json.ok && json.data) {
        catalogProducts = json.data.products || [];
        storeSettings = json.data.settings || {};
        try {
          sessionStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: json.data }));
        } catch (e) {}
      }
    } catch (e) {
      console.warn('EcoMarket catalog load failed:', e);
    }
  }

  let siteSettings = {};

  function getSetting(emKey, fallbackKey, defVal) {
    if (siteSettings && siteSettings[emKey] !== undefined && String(siteSettings[emKey]).trim() !== '') {
      return siteSettings[emKey];
    }
    if (fallbackKey && storeSettings && storeSettings[fallbackKey] !== undefined && String(storeSettings[fallbackKey]).trim() !== '') {
      return storeSettings[fallbackKey];
    }
    return defVal;
  }

  async function init(rootEl, publicSettings) {
    window._emRootEl = rootEl;
    if (publicSettings && typeof publicSettings === 'object') {
      siteSettings = publicSettings;
    }
    let cached = null;
    try {
      cached = JSON.parse(sessionStorage.getItem(CATALOG_CACHE_KEY) || 'null');
    } catch (e) {}

    if (cached && cached.data) {
      catalogProducts = cached.data.products || [];
      storeSettings = cached.data.settings || {};
      render();
      if (Date.now() - (cached.ts || 0) < CATALOG_CACHE_TTL_MS) return;
      loadCatalog().then(() => {
        if (activeTab === 'catalog') render();
      });
      return;
    }

    rootEl.innerHTML = '<div class="info-panel">Memuat EcoMarket...</div>';
    await loadCatalog();
    render();
  }

  function render() {
    const root = window._emRootEl;
    if (!root) return;
    const cart = getCart();
    const cartCount = cart.reduce((s, c) => s + c.Quantity, 0);
    const heroTitle = getSetting('em_store_name', 'store_name', 'EcoMarket – Marketplace Kewirausahaan Sekolah');
    const heroSub = getSetting('em_hero_subtitle', '', 'Produk pupuk organik hasil produksi murid, hasil pertanian, olahan, dan karya kewirausahaan SMAN 2 Ciamis.');

    root.innerHTML = `
      <section class="em-hero">
        <div>
          <h2>🛒 ${heroTitle}</h2>
          <p>${heroSub}</p>
        </div>
        <button class="btn btn-berry" id="emOpenCartBtn">🛍️ Keranjang (${cartCount})</button>
      </section>

      <div class="em-tabs">
        <button class="em-tab-btn ${activeTab === 'catalog' ? 'active' : ''}" data-emtab="catalog">🪴 Katalog Produk</button>
        <button class="em-tab-btn ${activeTab === 'cart' ? 'active' : ''}" data-emtab="cart">🛍️ Keranjang & Checkout (${cartCount})</button>
        <button class="em-tab-btn ${activeTab === 'track' ? 'active' : ''}" data-emtab="track">📦 Lacak Pesanan</button>
        <button class="em-tab-btn ${activeTab === 'production' ? 'active' : ''}" data-emtab="production">🌱 Catat Produksi Murid</button>
      </div>

      <div id="emTabContent"></div>
    `;

    root.querySelectorAll('.em-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.emtab;
        render();
      });
    });

    const cartBtn = document.getElementById('emOpenCartBtn');
    if (cartBtn) {
      cartBtn.addEventListener('click', () => {
        activeTab = 'cart';
        render();
      });
    }

    const contentEl = document.getElementById('emTabContent');
    if (activeTab === 'catalog') renderCatalog(contentEl);
    else if (activeTab === 'cart') renderCartAndCheckout(contentEl);
    else if (activeTab === 'track') renderTrackOrder(contentEl);
    else if (activeTab === 'production') renderProductionForm(contentEl);
  }

  function renderCatalog(container) {
    const categories = ['Semua', ...new Set(catalogProducts.map((p) => p.Category).filter(Boolean))];
    const filtered = catalogProducts.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.Category === selectedCategory;
      const matchQ = !searchQuery || (p.ProductName + ' ' + p.Description).toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchQ;
    });

    container.innerHTML = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px">
        <input type="search" id="emSearchInput" class="input-control" style="max-width:280px" placeholder="Cari produk..." value="${searchQuery}">
        <select id="emCategorySelect" class="input-control" style="max-width:220px">
          ${categories.map((c) => `<option value="${c}" ${c === selectedCategory ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      ${filtered.length === 0
        ? '<div class="info-panel">Belum ada produk tersedia. Admin dapat menambahkan produk melalui Dashboard Admin.</div>'
        : `<div class="em-product-grid">
            ${filtered.map((p) => `
              <article class="em-product-card">
                <img class="em-product-img" src="${p.ImageURL || 'assets/img/brand-logo.jpg'}" alt="${p.ProductName}">
                <div class="em-product-body">
                  <span class="em-badge-cat">${p.Category || 'Umum'}</span>
                  <h3 style="margin:4px 0;font-size:1.02rem;color:var(--green-dark)">${p.ProductName}</h3>
                  <div class="em-price">${formatRp(p.Price)} <small style="font-weight:500;color:var(--text-muted)">/ ${p.Unit || 'pcs'}</small></div>
                  <div class="em-stock-info">Stok: ${Number(p.Stock) > 0 ? p.Stock + ' tersedia' : '<span style="color:var(--berry-red)">Habis</span>'} • Produsen: ${p.Producer || 'Murid'}</div>
                  <div class="em-card-actions">
                    <button class="btn btn-outline em-detail-btn" data-id="${p.ProductID}" style="flex:1;padding:7px 10px;font-size:0.84rem">Detail</button>
                    <button class="btn btn-berry em-add-btn" data-id="${p.ProductID}" ${Number(p.Stock) <= 0 ? 'disabled' : ''} style="flex:1;padding:7px 10px;font-size:0.84rem">+ Keranjang</button>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>`
      }
    `;

    document.getElementById('emSearchInput').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderCatalog(container);
    });
    document.getElementById('emCategorySelect').addEventListener('change', (e) => {
      selectedCategory = e.target.value;
      renderCatalog(container);
    });
    container.querySelectorAll('.em-add-btn').forEach((b) => {
      b.addEventListener('click', () => addToCart(b.dataset.id));
    });
    container.querySelectorAll('.em-detail-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const prod = catalogProducts.find((x) => x.ProductID === b.dataset.id);
        if (!prod) return;
        const modal = document.getElementById('publicModal');
        const titleEl = document.getElementById('publicModalTitle');
        const bodyEl = document.getElementById('publicModalBody');
        if (!modal || !titleEl || !bodyEl) return;

        titleEl.textContent = prod.ProductName;
        bodyEl.innerHTML = `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;align-items:start">
            <img src="${prod.ImageURL || 'assets/img/brand-logo.jpg'}" alt="${prod.ProductName}"
              style="width:100%;max-height:260px;object-fit:cover;border-radius:14px;border:1px solid var(--border-color);background:var(--green-light)">
            <div style="display:flex;flex-direction:column;gap:8px">
              <span class="em-badge-cat">${prod.Category || 'Umum'}</span>
              <div style="font-size:1.35rem;font-weight:800;color:var(--green-primary)">
                ${formatRp(prod.Price)} <small style="font-size:0.85rem;font-weight:500;color:var(--text-muted)">/ ${prod.Unit || 'pcs'}</small>
              </div>
              <div style="font-size:0.9rem;color:var(--text-muted)">
                <strong>Stok:</strong> ${Number(prod.Stock) > 0 ? prod.Stock + ' tersedia' : '<span style="color:var(--berry-red)">Habis</span>'}<br>
                <strong>Produsen:</strong> ${prod.Producer || 'Murid SMAN 2 Ciamis'}<br>
                <strong>ID Produk:</strong> <code>${prod.ProductID}</code>
              </div>
              <p style="margin:6px 0 12px;line-height:1.55;font-size:0.94rem;color:var(--green-dark)">
                ${prod.Description || 'Produk kewirausahaan sekolah hasil karya murid SMAN 2 Ciamis.'}
              </p>
              <button type="button" id="emModalAddCartBtn" class="btn btn-berry" ${Number(prod.Stock) <= 0 ? 'disabled' : ''}>
                ${Number(prod.Stock) > 0 ? '🛒 Tambah ke Keranjang' : 'Stok Habis'}
              </button>
            </div>
          </div>
        `;
        modal.classList.add('open');
        const addBtn = document.getElementById('emModalAddCartBtn');
        if (addBtn) {
          addBtn.addEventListener('click', () => {
            addToCart(prod.ProductID);
            modal.classList.remove('open');
          });
        }
      });
    });
  }

  function renderCartAndCheckout(container) {
    const cart = getCart();
    if (!cart.length) {
      container.innerHTML = '<div class="info-panel">Keranjang belanja masih kosong. Silakan pilih produk di Katalog.</div>';
      return;
    }
    const subtotal = cart.reduce((s, c) => s + c.Price * c.Quantity, 0);
    const shipCost = Number(getSetting('em_default_shipping_cost', 'default_shipping_cost', 5000));
    const payMethods = String(getSetting('em_payment_methods', 'payment_methods', 'Transfer Bank,QRIS,Tunai di Sekolah')).split(',');
    const bankInfo = getSetting('em_bank_info', 'bank_info', 'Hubungi Koperasi Sekolah');
    const pickupLocs = getSetting('em_pickup_locations', 'pickup_locations', 'Koperasi Sekolah');
    const waContact = getSetting('em_whatsapp_contact', '', '');

    container.innerHTML = `
      <div class="info-panel" style="margin-bottom:16px">
        <h3 style="margin-top:0">Daftar Belanja</h3>
        ${cart.map((c) => `
          <div class="em-cart-item">
            <div>
              <strong>${c.ProductName}</strong><br>
              <small>${formatRp(c.Price)} / ${c.Unit}</small>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <button class="btn btn-outline em-qty-dec" data-id="${c.ProductID}" style="padding:4px 10px">-</button>
              <strong>${c.Quantity}</strong>
              <button class="btn btn-outline em-qty-inc" data-id="${c.ProductID}" style="padding:4px 10px">+</button>
            </div>
          </div>
        `).join('')}
        <div style="margin-top:12px;text-align:right;font-size:1.05rem">
          Subtotal: <strong>${formatRp(subtotal)}</strong>
        </div>
      </div>

      <form id="emCheckoutForm" class="info-panel em-form">
        <h3 style="margin-top:0">Informasi Pembeli & Pengiriman</h3>
        <div style="display:grid;gap:12px">
          <div>
            <label>Nama Lengkap *</label>
            <input type="text" id="emCustName" class="input-control" required>
          </div>
          <div>
            <label>Nomor WhatsApp / Telepon *</label>
            <input type="text" id="emCustPhone" class="input-control" required>
          </div>
          <div>
            <label>Metode Pemenuhan *</label>
            <select id="emFulfillment" class="input-control">
              <option value="SCHOOL_PICKUP">Ambil di Sekolah (Gratis Ongkir)</option>
              <option value="DELIVERY">Pengiriman / Delivery (+${formatRp(shipCost)})</option>
            </select>
          </div>
          <div id="emAddressWrap" hidden>
            <label>Alamat Pengiriman *</label>
            <textarea id="emAddress" class="input-control" rows="2"></textarea>
          </div>
          <div>
            <label>Metode Pembayaran *</label>
            <select id="emPaymentMethod" class="input-control">
              ${payMethods.map((m) => `<option value="${m.trim()}">${m.trim()}</option>`).join('')}
            </select>
            <small style="color:var(--text-muted)">Info Rekening: ${bankInfo}${waContact ? ` • WA Pengelola: ${waContact}` : ''}</small>
          </div>
          <div style="font-size:0.84rem;color:var(--text-muted)">
            <strong>Lokasi Ambil di Sekolah:</strong> ${pickupLocs}
          </div>
          <div>
            <label>Catatan Pesanan</label>
            <input type="text" id="emNotes" class="input-control" placeholder="Opsional">
          </div>
          <button type="submit" class="btn btn-berry">Konfirmasi Pesanan</button>
        </div>
      </form>
      <div id="emCheckoutResult" style="margin-top:14px"></div>
    `;

    container.querySelectorAll('.em-qty-dec').forEach((b) => b.addEventListener('click', () => updateCartQty(b.dataset.id, -1)));
    container.querySelectorAll('.em-qty-inc').forEach((b) => b.addEventListener('click', () => updateCartQty(b.dataset.id, 1)));

    const fulSelect = document.getElementById('emFulfillment');
    const addrWrap = document.getElementById('emAddressWrap');
    fulSelect.addEventListener('change', () => {
      addrWrap.hidden = fulSelect.value !== 'DELIVERY';
    });

    document.getElementById('emCheckoutForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const resEl = document.getElementById('emCheckoutResult');
      resEl.innerHTML = '<div class="info-panel">Memproses pesanan...</div>';
      try {
        const res = await window.RacketrootAPI.postRequest({
          action: 'em_createOrder',
          payload: {
            CustomerName: document.getElementById('emCustName').value.trim(),
            CustomerPhone: document.getElementById('emCustPhone').value.trim(),
            FulfillmentMethod: fulSelect.value,
            ShippingAddress: document.getElementById('emAddress').value.trim(),
            PaymentMethod: document.getElementById('emPaymentMethod').value,
            Notes: document.getElementById('emNotes').value.trim(),
            items: cart
          }
        });
        if (!res.ok) throw new Error(res.error || 'Gagal membuat pesanan.');
        saveCart([]);
        const ord = res.data;
        resEl.innerHTML = `
          <div class="info-panel" style="border-color:var(--green-primary);background:var(--green-light)">
            <h3 style="margin-top:0;color:var(--green-dark)">✅ Pesanan Berhasil Dibuat!</h3>
            <p><strong>Nomor Pesanan:</strong> ${ord.OrderID}</p>
            <p><strong>Total Pembayaran:</strong> ${formatRp(ord.Total)}</p>
            ${ord.PickupCode ? `<p><strong>Kode Pengambilan Unik:</strong> <code>${ord.PickupCode}</code></p>` : ''}
            <p>Simpan Nomor Pesanan Anda untuk melacak status di tab <strong>Lacak Pesanan</strong>.</p>
          </div>
        `;
      } catch (err) {
        resEl.innerHTML = `<div class="info-panel" style="color:var(--berry-red)">❌ ${err.message}</div>`;
      }
    });
  }

  function renderTrackOrder(container) {
    container.innerHTML = `
      <form id="emTrackForm" class="info-panel" style="margin-bottom:16px">
        <h3 style="margin-top:0">Lacak Status Pesanan</h3>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <input type="text" id="emTrackOrderId" class="input-control" style="max-width:240px" placeholder="Masukkan OrderID (mis. EMO-...)" required>
          <input type="text" id="emTrackPhone" class="input-control" style="max-width:220px" placeholder="Nomor Telepon (opsional)">
          <button type="submit" class="btn btn-berry">Cek Pesanan</button>
        </div>
      </form>
      <div id="emTrackResult"></div>
    `;

    document.getElementById('emTrackForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const oid = document.getElementById('emTrackOrderId').value.trim();
      const phone = document.getElementById('emTrackPhone').value.trim();
      const out = document.getElementById('emTrackResult');
      out.innerHTML = '<div class="info-panel">Mencari pesanan...</div>';
      try {
        const apiUrl = (window.RACKETROOT_CONFIG && window.RACKETROOT_CONFIG.API_URL) || '';
        const res = await fetch(`${apiUrl}?action=em_getOrderStatus&orderId=${encodeURIComponent(oid)}&phone=${encodeURIComponent(phone)}`);
        const json = await res.json();
        if (!json.ok) throw new Error(json.error || 'Pesanan tidak ditemukan.');
        const o = json.data;
        out.innerHTML = `
          <div class="info-panel">
            <h4 style="margin-top:0">Pesanan ${o.OrderID} (${o.OrderDate})</h4>
            <p><strong>Pembeli:</strong> ${o.CustomerName} | <strong>Total:</strong> ${formatRp(o.Total)}</p>
            <p><strong>Status Pembayaran:</strong> ${o.PaymentStatus} | <strong>Status Pesanan:</strong> ${o.OrderStatus}</p>
            ${o.PickupCode ? `<p><strong>Kode Pengambilan:</strong> <code>${o.PickupCode}</code></p>` : ''}
          </div>
        `;
      } catch (err) {
        out.innerHTML = `<div class="info-panel" style="color:var(--berry-red)">❌ ${err.message}</div>`;
      }
    });
  }

  function renderProductionForm(container) {
    const isUnlocked = Boolean(window.RacketrootAPI && window.RacketrootAPI.getActiveWriteToken());
    const hasAdminToken = Boolean(window.RacketrootAPI && window.RacketrootAPI.getToken());

    if (!isUnlocked) {
      container.innerHTML = `
        <div class="info-panel em-form">
          <h3 style="margin-top:0">🔐 Buka Akses Pencatatan Produksi Murid</h3>
          <p style="font-size:0.9rem;color:var(--text-muted);margin-bottom:14px">
            Masukkan <strong>Kode Akses Editor</strong> untuk mencatat hasil produksi murid tanpa perlu login Admin.
            Stok produk baru akan bertambah setelah divalidasi oleh pengelola di Dashboard Admin.
          </p>
          <form id="emUnlockProdForm" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
            <div style="flex:1;min-width:220px">
              <label for="emProdAccessCode">Kode Akses Editor</label>
              <input type="password" id="emProdAccessCode" class="input-control" placeholder="Masukkan kode akses editor" required autocomplete="off">
            </div>
            <button type="submit" id="emUnlockProdBtn" class="btn btn-berry">Buka Akses</button>
          </form>
          <div id="emUnlockProdMsg" style="margin-top:10px;font-size:0.88rem"></div>
        </div>
      `;

      document.getElementById('emUnlockProdForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = document.getElementById('emProdAccessCode').value.trim();
        const btn = document.getElementById('emUnlockProdBtn');
        const msg = document.getElementById('emUnlockProdMsg');
        btn.disabled = true;
        btn.textContent = 'Memeriksa...';
        msg.innerHTML = '';
        try {
          const res = await window.RacketrootAPI.postRequest({
            action: 'verifyAccessCode',
            accessCode: code
          });
          if (!res.ok || !res.token) throw new Error(res.error || 'Kode akses tidak valid.');
          window.RacketrootAPI.setEditorToken(res.token);
          renderProductionForm(container);
        } catch (err) {
          msg.innerHTML = `<span style="color:var(--berry-red);font-weight:600">❌ ${err.message}</span>`;
          btn.disabled = false;
          btn.textContent = 'Buka Akses';
        }
      });
      return;
    }

    container.innerHTML = `
      <form id="emProdForm" class="info-panel em-form">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
          <h3 style="margin:0">🌱 Pencatatan Hasil Produksi Murid</h3>
          <div style="display:flex;align-items:center;gap:8px">
            <span class="em-badge-cat">✅ ${hasAdminToken ? 'Sesi Admin Aktif' : 'Akses Editor Aktif'}</span>
            ${!hasAdminToken ? '<button type="button" id="emLockProdBtn" class="btn btn-outline" style="padding:4px 10px;min-height:auto;font-size:0.8rem">Kunci</button>' : ''}
          </div>
        </div>
        <p style="font-size:0.88rem;color:var(--text-muted);margin-top:0">
          Catat hasil produksi Anda di bawah ini. Jumlah <strong>Layak Jual</strong> otomatis dihitung dari <em>Jumlah Produksi − Rusak</em> dan akan masuk ke stok setelah divalidasi pengelola.
        </p>
        ${catalogProducts.length === 0
          ? '<div style="padding:12px;border-radius:10px;background:var(--berry-soft);color:var(--berry-red);font-size:0.9rem">Belum ada produk aktif. Minta admin menambahkan produk di Dashboard Admin terlebih dahulu.</div>'
          : `<div style="display:grid;gap:12px">
              <div>
                <label>Pilih Produk *</label>
                <select id="emProdProductId" class="input-control" required>
                  ${catalogProducts.map((p) => `<option value="${p.ProductID}">${p.ProductName} (${p.Unit || 'pcs'})</option>`).join('')}
                </select>
              </div>
              <div>
                <label>Kelompok / Penanggung Jawab *</label>
                <input type="text" id="emProdGroup" class="input-control" required placeholder="Misal: Kelompok Tani XI-A">
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px">
                <div>
                  <label>Jumlah Produksi *</label>
                  <input type="number" id="emProdQty" class="input-control" min="1" required placeholder="Contoh: 20">
                </div>
                <div>
                  <label>Rusak / Tidak Layak</label>
                  <input type="number" id="emProdRej" class="input-control" min="0" value="0">
                </div>
                <div>
                  <label>Layak Jual *</label>
                  <input type="number" id="emProdAcc" class="input-control" min="0" required placeholder="Otomatis terhitung">
                </div>
              </div>
              <div>
                <label>Catatan Proses Produksi</label>
                <textarea id="emProdNotes" class="input-control" rows="2" placeholder="Opsional: bahan, metode, tanggal panen/olah, dll."></textarea>
              </div>
              <button type="submit" id="emProdSubmitBtn" class="btn btn-berry">Simpan Catatan Produksi</button>
            </div>`
        }
      </form>
      <div id="emProdResult" style="margin-top:12px"></div>
    `;

    const lockBtn = document.getElementById('emLockProdBtn');
    if (lockBtn) {
      lockBtn.addEventListener('click', () => {
        window.RacketrootAPI.clearEditorToken();
        renderProductionForm(container);
      });
    }

    const qtyInput = document.getElementById('emProdQty');
    const rejInput = document.getElementById('emProdRej');
    const accInput = document.getElementById('emProdAcc');
    function syncAccepted() {
      if (!qtyInput || !rejInput || !accInput) return;
      const total = Number(qtyInput.value || 0);
      const rej = Math.max(0, Number(rejInput.value || 0));
      if (qtyInput.value !== '') {
        accInput.value = Math.max(0, total - rej);
      }
    }
    if (qtyInput) qtyInput.addEventListener('input', syncAccepted);
    if (rejInput) rejInput.addEventListener('input', syncAccepted);

    const form = document.getElementById('emProdForm');
    if (!form || !qtyInput) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const out = document.getElementById('emProdResult');
      const token = window.RacketrootAPI.getActiveWriteToken();
      if (!token) {
        renderProductionForm(container);
        return;
      }

      const qty = Number(qtyInput.value || 0);
      const rej = Number(rejInput.value || 0);
      const acc = Number(accInput.value || 0);
      if (acc + rej > qty) {
        out.innerHTML = '<div class="info-panel" style="color:var(--berry-red)">❌ Jumlah Layak Jual + Rusak tidak boleh melebihi Jumlah Produksi.</div>';
        return;
      }

      const submitBtn = document.getElementById('emProdSubmitBtn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';
      try {
        const res = await window.RacketrootAPI.postRequest({
          action: 'em_recordProduction',
          token: token,
          payload: {
            ProductID: document.getElementById('emProdProductId').value,
            GroupName: document.getElementById('emProdGroup').value.trim(),
            QuantityProduced: qty,
            QuantityAccepted: acc,
            QuantityRejected: rej,
            Notes: document.getElementById('emProdNotes').value.trim()
          }
        });
        if (!res.ok) throw new Error(res.error || 'Gagal mencatat produksi.');
        out.innerHTML = `<div class="info-panel" style="border-color:var(--green-primary);background:var(--green-light);color:var(--green-dark)">✅ Catatan produksi <strong>#${res.data && res.data.ProductionID ? res.data.ProductionID : ''}</strong> berhasil disimpan (${acc} layak jual) dan menunggu validasi pengelola.</div>`;
        e.target.reset();
        rejInput.value = '0';
      } catch (err) {
        out.innerHTML = `<div class="info-panel" style="color:var(--berry-red)">❌ ${err.message}</div>`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Simpan Catatan Produksi';
      }
    });
  }

  return { init };
})();
