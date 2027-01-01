/**
 * RACKETROOT – Modul Admin EcoMarket
 * Menangani: Dashboard EcoMarket, Kasir/POS (WALK_IN), Manajemen Produk,
 * Manajemen Pesanan & Verifikasi Pembayaran, Validasi Produksi Murid, Stok, & Laporan.
 */
window.EcoMarketAdmin = (function () {
  const CACHE_KEY = 'racketroot_em_admin_cache';
  const CACHE_TTL_MS = 25000;
  let dashboardData = null;
  let lastFetchTs = 0;

  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    if (cached && cached.data) {
      dashboardData = cached.data;
      lastFetchTs = cached.ts || 0;
    }
  } catch (e) {}

  function formatRp(num) {
    return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
  }

  function saveCache(data) {
    dashboardData = data;
    lastFetchTs = Date.now();
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: lastFetchTs, data }));
    } catch (e) {}
  }

  async function fetchDashboard() {
    const token = window.RacketrootAPI.getToken();
    const res = await window.RacketrootAPI.postRequest({
      action: 'em_getAdminDashboard',
      token: token
    });
    if (!res.ok) throw new Error(res.error || 'Gagal memuat data EcoMarket.');
    saveCache(res.data);
    return dashboardData;
  }

  function drawActiveSection(sectionKey, containerEl) {
    if (sectionKey === 'EM_Dashboard') renderOverview(containerEl);
    else if (sectionKey === 'EM_POS') renderPOS(containerEl);
    else if (sectionKey === 'EM_Products') renderProducts(containerEl);
    else if (sectionKey === 'EM_Orders') renderOrders(containerEl);
    else if (sectionKey === 'EM_Production') renderProduction(containerEl);
    else if (sectionKey === 'EM_Reports') renderReports(containerEl);
  }

  async function renderSection(sectionKey, containerEl, forceRefresh) {
    const isFresh = dashboardData && (Date.now() - lastFetchTs < CACHE_TTL_MS);

    // Jika cache tersedia, tampilkan INSTAN tanpa menunggu loading
    if (dashboardData) {
      drawActiveSection(sectionKey, containerEl);
      if (!forceRefresh && isFresh) return;
      // Sinkronisasi diam-diam di latar belakang
      fetchDashboard().then(() => {
        // Jangan menimpa form jika user sedang mengetik di Produk/POS
        if (sectionKey !== 'EM_Products' && sectionKey !== 'EM_POS') {
          drawActiveSection(sectionKey, containerEl);
        }
      }).catch(() => {});
      return;
    }

    containerEl.innerHTML = '<div class="info-panel">Memuat modul EcoMarket...</div>';
    try {
      await fetchDashboard();
      drawActiveSection(sectionKey, containerEl);
    } catch (err) {
      containerEl.innerHTML = `<div class="info-panel" style="color:var(--berry-red)">❌ ${err.message}</div>`;
    }
  }

  function renderOverview(el) {
    const s = dashboardData.summary;
    el.innerHTML = `
      <div class="em-summary-grid">
        <div class="em-stat-card"><small>Total Produk</small><strong>${s.totalProducts}</strong></div>
        <div class="em-stat-card"><small>Produk Aktif</small><strong>${s.activeProducts}</strong></div>
        <div class="em-stat-card"><small>Stok Habis</small><strong style="color:var(--berry-red)">${s.outOfStock}</strong></div>
        <div class="em-stat-card"><small>Total Pesanan</small><strong>${s.totalOrders}</strong></div>
        <div class="em-stat-card"><small>Menunggu Bayar</small><strong>${s.pendingPayment}</strong></div>
        <div class="em-stat-card"><small>Pesanan Diproses</small><strong>${s.processingOrders}</strong></div>
        <div class="em-stat-card"><small>Pesanan Selesai</small><strong>${s.completedOrders}</strong></div>
        <div class="em-stat-card"><small>Total Penjualan</small><strong>${formatRp(s.totalSales)}</strong></div>
      </div>
      <div class="info-panel">
        <h3 style="margin-top:0">Aktivitas Produksi & Stok</h3>
        <p>Total catatan produksi murid: <strong>${s.totalProductionRecords}</strong></p>
      </div>
    `;
  }

  function renderPOS(el) {
    let posCart = [];

    function getActiveProducts() {
      return (dashboardData.products || []).filter((p) => p.Status === 'Active' && Number(p.Stock) > 0);
    }

    function drawPOS() {
      const products = getActiveProducts();
      const total = posCart.reduce((s, c) => s + c.Price * c.Quantity, 0);
      el.innerHTML = `
        <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:16px">
          <div class="info-panel">
            <h3 style="margin-top:0">🖥️ Kasir / POS (Transaksi Langsung)</h3>
            <div style="display:grid;gap:8px;max-height:420px;overflow:auto">
              ${products.length === 0 ? '<p style="color:var(--text-muted)">Tidak ada produk aktif dengan stok tersedia.</p>' : products.map((p) => {
                const inCart = posCart.find((c) => c.ProductID === p.ProductID);
                const reserved = inCart ? Number(inCart.Quantity) : 0;
                const remaining = Math.max(0, Number(p.Stock) - reserved);
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border:1px solid var(--border-color);border-radius:10px">
                    <div>
                      <strong>${p.ProductName}</strong><br>
                      <small>${formatRp(p.Price)} • Stok: <strong style="color:${remaining <= 0 ? 'var(--berry-red)' : 'var(--green-primary)'}">${remaining}</strong>${reserved > 0 ? ` (${reserved} di keranjang)` : ''}</small>
                    </div>
                    <button class="btn btn-outline em-pos-add" data-id="${p.ProductID}" ${remaining <= 0 ? 'disabled' : ''} style="padding:5px 12px">${remaining <= 0 ? 'Habis' : '+ Pilih'}</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          <div class="info-panel">
            <h3 style="margin-top:0">Keranjang Kasir</h3>
            ${posCart.length === 0 ? '<p style="color:var(--text-muted)">Belum ada item dipilih.</p>' : posCart.map((c) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border-color)">
                <span>${c.ProductName}</span>
                <div style="display:flex;align-items:center;gap:6px">
                  <button type="button" class="btn btn-outline em-pos-dec" data-id="${c.ProductID}" style="padding:2px 8px;min-height:auto;font-size:0.85rem">−</button>
                  <strong style="min-width:18px;text-align:center">${c.Quantity}</strong>
                  <button type="button" class="btn btn-outline em-pos-inc" data-id="${c.ProductID}" style="padding:2px 8px;min-height:auto;font-size:0.85rem">+</button>
                  <strong style="min-width:85px;text-align:right">${formatRp(c.Price * c.Quantity)}</strong>
                </div>
              </div>
            `).join('')}
            <div style="margin-top:12px;font-size:1.1rem">Total: <strong>${formatRp(total)}</strong></div>
            <div style="margin-top:12px;display:grid;gap:8px">
              <input type="text" id="posCustName" class="input-control" placeholder="Nama Pembeli (opsional)" value="Pembeli Langsung">
              <select id="posPayMethod" class="input-control">
                <option value="Tunai di Sekolah">Tunai di Sekolah</option>
                <option value="QRIS">QRIS</option>
              </select>
              <button id="posSubmitBtn" class="btn btn-berry" ${posCart.length === 0 ? 'disabled' : ''}>Simpan & Selesaikan Transaksi</button>
            </div>
            <div id="posReceipt" style="margin-top:12px"></div>
          </div>
        </div>
      `;

      el.querySelectorAll('.em-pos-add, .em-pos-inc').forEach((b) => {
        b.addEventListener('click', () => {
          const prod = getActiveProducts().find((p) => p.ProductID === b.dataset.id);
          if (!prod) return;
          const ex = posCart.find((c) => c.ProductID === prod.ProductID);
          if (ex) {
            if (ex.Quantity < Number(prod.Stock)) ex.Quantity++;
          } else {
            posCart.push({ ProductID: prod.ProductID, ProductName: prod.ProductName, Price: Number(prod.Price), Quantity: 1 });
          }
          drawPOS();
        });
      });

      el.querySelectorAll('.em-pos-dec').forEach((b) => {
        b.addEventListener('click', () => {
          posCart = posCart
            .map((c) => (c.ProductID === b.dataset.id ? { ...c, Quantity: c.Quantity - 1 } : c))
            .filter((c) => c.Quantity > 0);
          drawPOS();
        });
      });

      const subBtn = document.getElementById('posSubmitBtn');
      if (subBtn) {
        subBtn.addEventListener('click', async () => {
          subBtn.disabled = true;
          subBtn.textContent = 'Menyimpan transaksi...';
          try {
            const res = await window.RacketrootAPI.postRequest({
              action: 'em_createOrder',
              token: window.RacketrootAPI.getToken(),
              payload: {
                CustomerName: document.getElementById('posCustName').value.trim() || 'Pembeli Langsung',
                FulfillmentMethod: 'WALK_IN',
                PaymentMethod: document.getElementById('posPayMethod').value,
                items: posCart
              }
            });
            if (!res.ok) throw new Error(res.error);
            posCart = [];
            await fetchDashboard();
            drawPOS();
            document.getElementById('posReceipt').innerHTML = `<div style="padding:10px;background:var(--green-light);border-radius:10px">✅ Struk #${res.data.OrderID} tersimpan! Total: ${formatRp(res.data.Total)}</div>`;
          } catch (err) {
            alert(err.message);
            subBtn.disabled = false;
            subBtn.textContent = 'Simpan & Selesaikan Transaksi';
          }
        });
      }
    }
    drawPOS();
  }

  function renderProducts(el) {
    const products = dashboardData.products || [];
    let catRaw = 'Pupuk Organik,Hasil Pertanian,Produk Olahan,Produk Kerajinan,Produk Kewirausahaan Murid,Produk Lainnya';
    try {
      const admCache = JSON.parse(sessionStorage.getItem('racketroot_admin_bootstrap_cache') || 'null');
      const sRows = (admCache && admCache.data && admCache.data.Settings) || [];
      const found = sRows.find((r) => r.setting_key === 'em_categories');
      if (found && String(found.setting_value || '').trim()) catRaw = found.setting_value;
    } catch (e) {}
    const catList = catRaw.split(',').map((s) => s.trim()).filter(Boolean);

    el.innerHTML = `
      <div class="info-panel em-form" style="margin-bottom:16px">
        <h3 id="epFormTitle" style="margin-top:0">➕ Tambah Produk Baru</h3>
        <form id="emAddProdForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
          <input type="hidden" id="epId">
          <div><label>Nama Produk *</label><input type="text" id="epName" class="input-control" placeholder="Nama Produk *" required></div>
          <div><label>Kategori</label><select id="epCat" class="input-control">
            ${catList.map((c) => `<option value="${c}">${c}</option>`).join('')}
          </select></div>
          <div><label>Harga Jual (Rp) *</label><input type="number" id="epPrice" class="input-control" placeholder="Harga Jual (Rp) *" required></div>
          <div><label>Stok *</label><input type="number" id="epStock" class="input-control" placeholder="Stok *" required></div>
          <div><label>Satuan</label><input type="text" id="epUnit" class="input-control" placeholder="Satuan (kg/pcs/pack)" value="pack"></div>
          <div><label>Produsen</label><input type="text" id="epProducer" class="input-control" placeholder="Produsen (mis. XI-A)" value="Murid SMAN 2 Ciamis"></div>
          <div><label>Status</label><select id="epStatus" class="input-control"><option value="Active">Active</option><option value="Inactive">Inactive</option></select></div>
          <div><label>URL Foto / Upload Drive</label><input type="url" id="epImageUrl" class="input-control" placeholder="https://... atau upload di kanan"></div>
          <div><label>Upload Foto ke Drive</label><input type="file" id="epImageFile" class="input-control" accept="image/*"></div>
          <div style="grid-column:1 / -1"><label>Deskripsi</label><input type="text" id="epDesc" class="input-control" placeholder="Deskripsi singkat produk"></div>
          <div style="grid-column:1 / -1;display:flex;gap:8px">
            <button type="submit" id="epSubmitBtn" class="btn btn-berry">Simpan Produk</button>
            <button type="button" id="epCancelEditBtn" class="btn btn-outline" hidden>Batal Edit</button>
          </div>
        </form>
      </div>
      <div class="info-panel">
        <h3 style="margin-top:0">Daftar Produk (${products.length})</h3>
        <div style="overflow:auto">
          <table style="width:100%;border-collapse:collapse;font-size:0.9rem">
            <thead>
              <tr style="border-bottom:2px solid var(--border-color);text-align:left">
                <th style="padding:8px">ID</th><th>Foto</th><th>Nama</th><th>Kategori</th><th>Harga</th><th>Stok</th><th>Status</th><th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${products.map((p) => `
                <tr style="border-bottom:1px solid var(--border-color)">
                  <td style="padding:8px"><code>${p.ProductID}</code></td>
                  <td><img src="${p.ImageURL || 'assets/img/brand-logo.jpg'}" alt="" style="width:38px;height:38px;object-fit:cover;border-radius:6px"></td>
                  <td>${p.ProductName}</td>
                  <td>${p.Category}</td>
                  <td>${formatRp(p.Price)}</td>
                  <td>${p.Stock} ${p.Unit}</td>
                  <td>${p.Status}</td>
                  <td style="white-space:nowrap">
                    <button class="btn btn-outline em-edit-prod" data-id="${p.ProductID}" style="padding:4px 8px;font-size:0.78rem">Edit</button>
                    <button class="btn btn-berry em-del-prod" data-id="${p.ProductID}" style="padding:4px 8px;font-size:0.78rem">Hapus</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('epImageFile').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const subBtn = document.getElementById('epSubmitBtn');
      if (subBtn) { subBtn.disabled = true; subBtn.textContent = 'Mengunggah foto...'; }
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = String(reader.result).split(',')[1];
          const upRes = await window.RacketrootAPI.postRequest({
            action: 'uploadImage',
            token: window.RacketrootAPI.getToken(),
            fileName: file.name,
            mimeType: file.type,
            base64Data: base64
          });
          const urlInput = document.getElementById('epImageUrl');
          if (upRes.ok && upRes.data && upRes.data.url) {
            if (urlInput) urlInput.value = upRes.data.url;
          } else {
            alert(upRes.error || 'Gagal mengunggah gambar.');
          }
        } finally {
          if (subBtn) { subBtn.disabled = false; subBtn.textContent = document.getElementById('epId')?.value ? 'Update Produk' : 'Simpan Produk'; }
        }
      };
      reader.readAsDataURL(file);
    });

    el.querySelectorAll('.em-edit-prod').forEach((b) => {
      b.addEventListener('click', () => {
        const p = products.find((x) => x.ProductID === b.dataset.id);
        if (!p) return;
        document.getElementById('epId').value = p.ProductID;
        document.getElementById('epName').value = p.ProductName;
        document.getElementById('epCat').value = p.Category || 'Pupuk Organik';
        document.getElementById('epPrice').value = p.Price;
        document.getElementById('epStock').value = p.Stock;
        document.getElementById('epUnit').value = p.Unit || 'pack';
        document.getElementById('epProducer').value = p.Producer || '';
        document.getElementById('epStatus').value = p.Status || 'Active';
        document.getElementById('epImageUrl').value = p.ImageURL || '';
        document.getElementById('epDesc').value = p.Description || '';
        document.getElementById('epFormTitle').textContent = '✏️ Edit Produk: ' + p.ProductName;
        document.getElementById('epSubmitBtn').textContent = 'Update Produk';
        document.getElementById('epCancelEditBtn').hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.getElementById('epCancelEditBtn').addEventListener('click', () => renderProducts(el));

    el.querySelectorAll('.em-del-prod').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Hapus produk ' + b.dataset.id + '?')) return;
        const res = await window.RacketrootAPI.postRequest({
          action: 'em_deleteProduct',
          token: window.RacketrootAPI.getToken(),
          productId: b.dataset.id
        });
        if (res.ok) renderSection('EM_Products', el, true);
        else alert(res.error);
      });
    });

    document.getElementById('emAddProdForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const res = await window.RacketrootAPI.postRequest({
        action: 'em_saveProduct',
        token: window.RacketrootAPI.getToken(),
        payload: {
          ProductID: document.getElementById('epId').value || '',
          ProductName: document.getElementById('epName').value.trim(),
          Category: document.getElementById('epCat').value,
          Price: Number(document.getElementById('epPrice').value),
          Stock: Number(document.getElementById('epStock').value),
          Unit: document.getElementById('epUnit').value.trim(),
          Producer: document.getElementById('epProducer').value.trim(),
          Status: document.getElementById('epStatus').value,
          ImageURL: document.getElementById('epImageUrl').value.trim(),
          Description: document.getElementById('epDesc').value.trim()
        }
      });
      if (res.ok) renderSection('EM_Products', el, true);
      else alert(res.error);
    });
  }

  function renderOrders(el) {
    const orders = dashboardData.orders || [];
    el.innerHTML = `
      <div class="info-panel">
        <h3 style="margin-top:0">📦 Manajemen Pesanan & Pembayaran (${orders.length})</h3>
        <div style="overflow:auto">
          <table style="width:100%;border-collapse:collapse;font-size:0.88rem">
            <thead>
              <tr style="border-bottom:2px solid var(--border-color);text-align:left">
                <th style="padding:8px">OrderID</th><th>Tanggal</th><th>Pembeli</th><th>Metode</th><th>Total</th><th>Bayar</th><th>Status</th><th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${orders.map((o) => `
                <tr style="border-bottom:1px solid var(--border-color)">
                  <td style="padding:8px"><code>${o.OrderID}</code></td>
                  <td>${o.OrderDate}</td>
                  <td>${o.CustomerName}</td>
                  <td>${o.FulfillmentMethod}</td>
                  <td>${formatRp(o.Total)}</td>
                  <td>${o.PaymentStatus}</td>
                  <td>${o.OrderStatus}</td>
                  <td>
                    ${o.PaymentStatus !== 'PAID' ? `<button class="btn btn-outline em-verify-pay" data-id="${o.OrderID}" style="padding:4px 8px;font-size:0.78rem">Verifikasi Lunas</button>` : ''}
                    ${o.OrderStatus !== 'COMPLETED' ? `<button class="btn btn-berry em-complete-ord" data-id="${o.OrderID}" style="padding:4px 8px;font-size:0.78rem">Selesaikan</button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.em-verify-pay').forEach((b) => {
      b.addEventListener('click', async () => {
        await window.RacketrootAPI.postRequest({
          action: 'em_verifyPayment',
          token: window.RacketrootAPI.getToken(),
          orderId: b.dataset.id,
          paymentStatus: 'PAID'
        });
        renderSection('EM_Orders', el, true);
      });
    });

    el.querySelectorAll('.em-complete-ord').forEach((b) => {
      b.addEventListener('click', async () => {
        await window.RacketrootAPI.postRequest({
          action: 'em_updateOrderStatus',
          token: window.RacketrootAPI.getToken(),
          orderId: b.dataset.id,
          orderStatus: 'COMPLETED'
        });
        renderSection('EM_Orders', el, true);
      });
    });
  }

  function renderProduction(el) {
    const prods = dashboardData.production || [];
    const prodMap = {};
    (dashboardData.products || []).forEach((item) => {
      prodMap[item.ProductID] = item.ProductName + (item.Unit ? ` (${item.Unit})` : '');
    });

    el.innerHTML = `
      <div class="info-panel">
        <h3 style="margin-top:0">🌱 Validasi Produksi Murid (${prods.length})</h3>
        ${prods.length === 0
          ? '<p style="color:var(--text-muted)">Belum ada catatan produksi murid.</p>'
          : `<div style="overflow:auto">
              <table style="width:100%;border-collapse:collapse;font-size:0.88rem">
                <thead>
                  <tr style="border-bottom:2px solid var(--border-color);text-align:left">
                    <th style="padding:8px">ID</th><th>Tanggal</th><th>Kelompok</th><th>Produk</th><th>Produksi</th><th>Layak Jual</th><th>Rusak</th><th>Catatan</th><th>Status</th><th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${prods.map((p) => `
                    <tr style="border-bottom:1px solid var(--border-color)">
                      <td style="padding:8px"><code>${p.ProductionID}</code></td>
                      <td>${p.ProductionDate}</td>
                      <td>${p.GroupName}</td>
                      <td><strong>${prodMap[p.ProductID] || p.ProductID}</strong><br><small style="color:var(--text-muted)"><code>${p.ProductID}</code></small></td>
                      <td>${p.QuantityProduced}</td>
                      <td><strong style="color:var(--green-primary)">${p.QuantityAccepted}</strong></td>
                      <td>${p.QuantityRejected || 0}</td>
                      <td><small>${p.Notes || '-'}</small></td>
                      <td>${p.Status}</td>
                      <td style="white-space:nowrap">
                        ${p.Status !== 'APPROVED' ? `<button class="btn btn-berry em-app-prod" data-id="${p.ProductionID}" style="padding:4px 8px;font-size:0.78rem">Validasi & Tambah Stok</button>` : '✅ Tervalidasi'}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>`
        }
      </div>
    `;

    el.querySelectorAll('.em-app-prod').forEach((b) => {
      b.addEventListener('click', async () => {
        b.disabled = true;
        b.textContent = 'Memvalidasi...';
        try {
          const res = await window.RacketrootAPI.postRequest({
            action: 'em_approveProduction',
            token: window.RacketrootAPI.getToken(),
            productionId: b.dataset.id
          });
          if (res.ok) renderSection('EM_Production', el, true);
          else {
            alert(res.error);
            b.disabled = false;
            b.textContent = 'Validasi & Tambah Stok';
          }
        } catch (err) {
          alert(err.message);
          b.disabled = false;
          b.textContent = 'Validasi & Tambah Stok';
        }
      });
    });
  }

  function renderReports(el) {
    const orders = (dashboardData.orders || []).filter((o) => o.PaymentStatus === 'PAID');
    const total = orders.reduce((s, o) => s + Number(o.Total || 0), 0);
    el.innerHTML = `
      <div class="info-panel">
        <h3 style="margin-top:0">📈 Laporan Penjualan EcoMarket</h3>
        <p>Total Transaksi Lunas: <strong>${orders.length}</strong> | Total Omzet: <strong>${formatRp(total)}</strong></p>
      </div>
    `;
  }

  return { renderSection };
})();
