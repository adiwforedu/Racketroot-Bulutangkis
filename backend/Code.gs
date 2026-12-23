/**
 * RACKETROOT – Backend Google Apps Script Web App
 * Arsitektur: REST-like JSON API (doGet & doPost) + Google Sheets DB + Google Drive Storage
 *
 * Keamanan:
 * - Autentikasi berbasis password hash (SHA-256 + salt) & Token HMAC-SHA256.
 * - Secret key (APP_SECRET) disimpan di PropertiesService (tidak di kode/GitHub).
 * - Otorisasi & RBAC (superadmin, editor, observer) dicek di setiap endpoint terproteksi.
 * - Pengguna publik hanya bisa membaca data berstatus 'Published'.
 * - LockService mencegah race condition saat operasi CRUD.
 */

var SPREADSHEET_ID_PROP = 'RACKETROOT_SPREADSHEET_ID';
var APP_SECRET_PROP = 'RACKETROOT_APP_SECRET';
var DRIVE_FOLDER_PROP = 'RACKETROOT_DRIVE_FOLDER_ID';
var BACKUP_FOLDER_PROP = 'RACKETROOT_BACKUP_FOLDER_ID';
var EDITOR_CODE_PROP = 'RACKETROOT_EDITOR_ACCESS_CODE';

/**
 * Definisi skema 12 Sheet wajib beserta kolom-kolomnya.
 */
var SHEETS_SCHEMA = {
  Plants: [
    'id', 'slug', 'local_name', 'scientific_name', 'category_id', 'short_description',
    'characteristics', 'history_origin', 'morphology_root', 'morphology_stem',
    'morphology_leaf', 'morphology_flower', 'morphology_fruit', 'morphology_seed',
    'varieties', 'habitat_requirements', 'benefits_contents', 'fun_facts',
    'life_cycle', 'planting_date_default', 'image_url', 'is_featured',
    'status', 'created_at', 'updated_at', 'created_by'
  ],
  Categories: [
    'id', 'name', 'slug', 'description', 'icon', 'color', 'status', 'created_at', 'updated_at'
  ],
  Classifications: [
    'id', 'plant_id', 'kingdom', 'division', 'class_name', 'order_name',
    'family', 'genus', 'species', 'taxonomy_notes', 'status', 'created_at', 'updated_at'
  ],
  Cultivation_Guides: [
    'id', 'plant_id', 'step_number', 'step_title', 'phase_group', 'description',
    'tools_materials', 'tips', 'image_url', 'status', 'created_at', 'updated_at'
  ],
  Articles: [
    'id', 'plant_id', 'title', 'slug', 'category_tag', 'summary', 'content',
    'cover_image', 'author', 'published_date', 'status', 'created_at', 'updated_at'
  ],
  Infographics: [
    'id', 'plant_id', 'title', 'topic', 'description', 'image_url',
    'source_credit', 'status', 'created_at', 'updated_at'
  ],
  Videos: [
    'id', 'plant_id', 'title', 'category_tag', 'description', 'youtube_url',
    'duration', 'status', 'created_at', 'updated_at'
  ],
  Gallery: [
    'id', 'plant_id', 'title', 'caption', 'image_url', 'photo_type',
    'taken_date', 'status', 'created_at', 'updated_at'
  ],
  Plant_Journals: [
    'id', 'plant_id', 'plant_name', 'plant_code', 'planting_date', 'observation_date',
    'plant_age_days', 'plant_condition', 'height_cm', 'leaf_count',
    'stem_leaf_condition', 'flower_fruit_condition', 'media_condition',
    'watering_status', 'fertilizing_status', 'care_actions', 'pest_disease',
    'issues_found', 'handling_actions', 'progress_notes', 'photo_url',
    'observer_name', 'created_at', 'updated_at',
    'weather_condition', 'temperature_c', 'media_moisture', 'growth_phase', 'weeding_status'
  ],
  Plant_Schedules: [
    'id', 'ekskul_id', 'ekskul_name', 'week_label', 'day_name', 'day_order',
    'schedule_date', 'plants_json', 'members_json', 'tasks',
    'notes', 'status', 'created_at', 'updated_at'
  ],
  Extracurriculars: [
    'id', 'name', 'slug', 'icon', 'description', 'is_active', 'sort_order', 'created_at', 'updated_at'
  ],
  Admin_Users: [
    'id', 'username', 'full_name', 'email', 'role', 'password_salt',
    'password_hash', 'is_active', 'last_login', 'created_at', 'updated_at'
  ],
  References: [
    'id', 'plant_id', 'title', 'authors', 'year', 'publisher_journal',
    'url_doi', 'ref_type', 'status', 'created_at', 'updated_at'
  ],
  Settings: [
    'id', 'setting_key', 'setting_value', 'description', 'updated_at'
  ]
};

var PUBLIC_READABLE_ENTITIES = [
  'Plants', 'Categories', 'Classifications', 'Cultivation_Guides',
  'Articles', 'Infographics', 'Videos', 'Gallery', 'References', 'Settings',
  'Plant_Journals', 'Plant_Schedules', 'Extracurriculars'
];

var ADMIN_CRUD_ENTITIES = [
  'Plants', 'Categories', 'Classifications', 'Cultivation_Guides',
  'Articles', 'Infographics', 'Videos', 'Gallery', 'Plant_Journals',
  'Plant_Schedules', 'Extracurriculars', 'References', 'Settings', 'Admin_Users'
];

// ============================================================================
// HTTP ENTRY POINTS (doGet & doPost)
// ============================================================================

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || 'health';

    if (action === 'health') {
      return jsonResponse({ ok: true, service: 'RACKETROOT API', version: '1.0.0', timestamp: nowIso() });
    }

    if (action === 'getPublicBootstrap') {
      return jsonResponse({ ok: true, data: getPublicBootstrapData() });
    }

    if (action === 'getPlantDetail') {
      var plantId = params.plantId || '';
      var slug = params.slug || '';
      return jsonResponse({ ok: true, data: getPublicPlantDetail(plantId, slug) });
    }

    if (action === 'getPublishedList') {
      var entity = params.entity || '';
      if (PUBLIC_READABLE_ENTITIES.indexOf(entity) === -1) {
        return jsonResponse({ ok: false, error: 'Entitas publik tidak valid.' });
      }
      return jsonResponse({ ok: true, data: getPublishedRows(entity) });
    }

    return jsonResponse({ ok: false, error: 'Aksi GET tidak dikenali.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Terjadi kesalahan server.' });
  }
}

/**
 * Menggunakan text/plain JSON body dari frontend agar bebas dari CORS preflight OPTIONS.
 */
function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = body.action || '';

    if (action === 'login') {
      return jsonResponse(handleLogin(body.username, body.password));
    }

    if (action === 'verifyAccessCode') {
      return jsonResponse(handleVerifyAccessCode(body.accessCode));
    }

    if (action === 'verifySession') {
      var sessionUser = requireAuth(body.token, ['superadmin', 'editor', 'observer']);
      return jsonResponse({ ok: true, user: sessionUser });
    }

    // Semua aksi di bawah ini wajib autentikasi token valid
    if (action === 'getAdminBootstrap') {
      var user = requireAuth(body.token, ['superadmin', 'editor', 'observer']);
      return jsonResponse({ ok: true, user: user, data: getAdminBootstrapData(user.role) });
    }

    if (action === 'listEntity') {
      var uList = requireAuth(body.token, ['superadmin', 'editor', 'observer']);
      var entityName = validateEntityName(body.entity);
      if (entityName === 'Admin_Users' && uList.role !== 'superadmin') {
        throw new Error('Akses ditolak: hanya superadmin yang dapat melihat daftar pengguna.');
      }
      var rows = readAllRows(entityName);
      if (entityName === 'Admin_Users') {
        rows = rows.map(sanitizeUserRow);
      }
      return jsonResponse({ ok: true, data: rows });
    }

    if (action === 'createEntity') {
      var cEntity = validateEntityName(body.entity);
      var uCreate = requireAuthOrEditor(body.token, ['superadmin', 'editor', 'observer'], cEntity, 'create');
      var created = createRow(cEntity, body.payload || {}, uCreate);
      return jsonResponse({ ok: true, data: created, message: 'Data berhasil ditambahkan.' });
    }

    if (action === 'updateEntity') {
      var upEntity = validateEntityName(body.entity);
      var uUpdate = requireAuthOrEditor(body.token, ['superadmin', 'editor', 'observer'], upEntity, 'update');
      var updated = updateRow(upEntity, body.id, body.payload || {}, uUpdate);
      return jsonResponse({ ok: true, data: updated, message: 'Data berhasil diperbarui.' });
    }

    if (action === 'deleteEntity') {
      var dEntity = validateEntityName(body.entity);
      requireAuthOrEditor(body.token, ['superadmin', 'editor', 'observer'], dEntity, 'delete');
      deleteRow(dEntity, body.id);
      return jsonResponse({ ok: true, message: 'Data berhasil dihapus.' });
    }

    if (action === 'uploadImage') {
      var uImg = requireAuthOrEditor(body.token, ['superadmin', 'editor', 'observer'], 'Plant_Journals', 'create');
      var uploaded = uploadBase64ImageToDrive(body.fileName, body.mimeType, body.base64Data, uImg.username);
      return jsonResponse({ ok: true, data: uploaded, message: 'Gambar berhasil diunggah ke Google Drive.' });
    }

    if (action === 'backupDatabase') {
      var uBak = requireAuth(body.token, ['superadmin']);
      var bakInfo = createSpreadsheetBackup(uBak.username);
      return jsonResponse({ ok: true, data: bakInfo, message: 'Backup database berhasil dibuat di Google Drive.' });
    }

    if (action === 'changePassword') {
      var uPwd = requireAuth(body.token, ['superadmin', 'editor', 'observer']);
      changeUserPassword(uPwd.userId, body.oldPassword, body.newPassword);
      return jsonResponse({ ok: true, message: 'Password berhasil diperbarui.' });
    }

    return jsonResponse({ ok: false, error: 'Aksi POST tidak dikenali.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Permintaan gagal diproses.' });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================================
// AUTENTIKASI & OTORISASI (RBAC)
// ============================================================================

function getAppSecret() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty(APP_SECRET_PROP);
  if (!secret) {
    secret = Utilities.getUuid() + '-' + Utilities.getUuid();
    props.setProperty(APP_SECRET_PROP, secret);
  }
  return secret;
}

function sha256Hex(text) {
  var rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return rawHash.map(function (b) {
    var v = (b < 0) ? b + 256 : b;
    return ('0' + v.toString(16)).slice(-2);
  }).join('');
}

function hmacSha256Hex(data, secret) {
  var sig = Utilities.computeHmacSha256Signature(data, secret);
  return sig.map(function (b) {
    var v = (b < 0) ? b + 256 : b;
    return ('0' + v.toString(16)).slice(-2);
  }).join('');
}

function signToken(payloadObj) {
  var jsonStr = JSON.stringify(payloadObj);
  var b64 = Utilities.base64EncodeWebSafe(jsonStr);
  var sig = hmacSha256Hex(b64, getAppSecret());
  return b64 + '.' + sig;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || token.indexOf('.') === -1) {
    throw new Error('Sesi tidak valid. Silakan login kembali.');
  }
  var parts = token.split('.');
  if (parts.length !== 2) {
    throw new Error('Format token tidak valid.');
  }
  var expectedSig = hmacSha256Hex(parts[0], getAppSecret());
  if (parts[1] !== expectedSig) {
    throw new Error('Tanda tangan sesi tidak valid.');
  }
  var payloadBytes = Utilities.base64DecodeWebSafe(parts[0]);
  var payload = JSON.parse(Utilities.newBlob(payloadBytes).getDataAsString());
  if (!payload.exp || Date.now() > payload.exp) {
    throw new Error('Sesi Anda telah kedaluwarsa. Silakan login kembali.');
  }
  return payload;
}

function getEditorAccessCode() {
  // Prioritaskan pengaturan di sheet Settings (key: editor_access_code) agar admin bisa mengubahnya dinamis
  try {
    var settingsRows = readAllRows('Settings');
    for (var i = 0; i < settingsRows.length; i++) {
      if (settingsRows[i].setting_key === 'editor_access_code' && String(settingsRows[i].setting_value || '').trim()) {
        return String(settingsRows[i].setting_value).trim();
      }
    }
  } catch (e) {}
  var props = PropertiesService.getScriptProperties();
  var code = props.getProperty(EDITOR_CODE_PROP);
  if (!code) {
    code = 'RACKETROOT2026';
    props.setProperty(EDITOR_CODE_PROP, code);
  }
  return code;
}

function handleVerifyAccessCode(inputCode) {
  if (!inputCode || !String(inputCode).trim()) {
    return { ok: false, error: 'Kode akses wajib diisi.' };
  }
  var expected = getEditorAccessCode();
  if (String(inputCode).trim() !== expected) {
    return { ok: false, error: 'Kode akses tidak valid. Silakan periksa kembali.' };
  }
  var ttlMs = 6 * 60 * 60 * 1000; // 6 jam
  var editorToken = signToken({
    scope: 'public_editor',
    userId: 'EDITOR-CODE',
    username: 'tim-editor',
    role: 'editor',
    exp: Date.now() + ttlMs
  });
  return {
    ok: true,
    token: editorToken,
    message: 'Mode Editor aktif! Anda dapat menambah, mengedit, dan menghapus jurnal serta jadwal.'
  };
}

function requireAuthOrEditor(token, allowedRoles, entityName, op) {
  var payload = verifyToken(token);
  if (payload && payload.scope === 'public_editor') {
    if (op === 'delete') {
      throw new Error('Penghapusan data memerlukan persetujuan Superadmin.');
    }
    if (entityName !== 'Plant_Journals' && entityName !== 'Plant_Schedules' && entityName !== 'Extracurriculars') {
      throw new Error('Kode akses editor hanya berlaku untuk Jurnal Pertumbuhan, Jadwal Piket, dan Master Ekskul.');
    }
    return {
      userId: 'EDITOR-CODE',
      username: 'tim-editor',
      fullName: 'Tim Editor Ekskul',
      role: 'editor'
    };
  }
  var user = requireAuth(token, allowedRoles);
  enforceWritePermission(user.role, entityName, op);
  return user;
}

function requireAuth(token, allowedRoles) {
  var payload = verifyToken(token);
  var users = readAllRows('Admin_Users');
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (users[i].id === payload.userId) {
      found = users[i];
      break;
    }
  }
  if (!found || String(found.is_active).toLowerCase() !== 'true') {
    throw new Error('Akun tidak aktif atau tidak ditemukan.');
  }
  if (allowedRoles && allowedRoles.indexOf(found.role) === -1) {
    throw new Error('Anda tidak memiliki izin untuk melakukan tindakan ini.');
  }
  return {
    userId: found.id,
    username: found.username,
    fullName: found.full_name,
    role: found.role
  };
}

function enforceWritePermission(role, entityName, op) {
  if (role === 'superadmin') return true;
  if (entityName === 'Admin_Users' || entityName === 'Settings') {
    throw new Error('Hanya superadmin yang dapat mengelola ' + entityName + '.');
  }
  if (role === 'observer') {
    if (entityName !== 'Plant_Journals') {
      throw new Error('Peran observer hanya dapat mengelola Jurnal Pertumbuhan Tanaman.');
    }
    if (op === 'delete') {
      throw new Error('Peran observer tidak diizinkan menghapus entri jurnal.');
    }
  }
  return true;
}

function handleLogin(username, password) {
  if (!username || !password) {
    return { ok: false, error: 'Username dan password wajib diisi.' };
  }
  var cleanUser = String(username).trim().toLowerCase();
  var users = readAllRows('Admin_Users');
  var user = null;
  for (var i = 0; i < users.length; i++) {
    if (String(users[i].username).trim().toLowerCase() === cleanUser) {
      user = users[i];
      break;
    }
  }
  if (!user || String(user.is_active).toLowerCase() !== 'true') {
    return { ok: false, error: 'Username atau password salah.' };
  }
  var computedHash = sha256Hex(user.password_salt + ':' + String(password));
  if (computedHash !== user.password_hash) {
    return { ok: false, error: 'Username atau password salah.' };
  }

  // Update last_login
  updateRowInternal('Admin_Users', user.id, { last_login: nowIso() });

  var ttlMs = 12 * 60 * 60 * 1000; // 12 jam
  var token = signToken({
    userId: user.id,
    username: user.username,
    role: user.role,
    exp: Date.now() + ttlMs
  });

  return {
    ok: true,
    token: token,
    user: {
      userId: user.id,
      username: user.username,
      fullName: user.full_name,
      email: user.email,
      role: user.role
    }
  };
}

function changeUserPassword(userId, oldPassword, newPassword) {
  if (!oldPassword || !newPassword || String(newPassword).length < 8) {
    throw new Error('Password baru minimal 8 karakter.');
  }
  var users = readAllRows('Admin_Users');
  var user = null;
  for (var i = 0; i < users.length; i++) {
    if (users[i].id === userId) {
      user = users[i];
      break;
    }
  }
  if (!user) throw new Error('Pengguna tidak ditemukan.');
  var oldHash = sha256Hex(user.password_salt + ':' + String(oldPassword));
  if (oldHash !== user.password_hash) {
    throw new Error('Password lama tidak sesuai.');
  }
  var newSalt = Utilities.getUuid().slice(0, 12);
  var newHash = sha256Hex(newSalt + ':' + String(newPassword));
  updateRowInternal('Admin_Users', userId, {
    password_salt: newSalt,
    password_hash: newHash,
    updated_at: nowIso()
  });
}

function sanitizeUserRow(row) {
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    is_active: row.is_active,
    last_login: row.last_login,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

// ============================================================================
// DATA ACCESS & CRUD ENGINE
// ============================================================================

function getSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty(SPREADSHEET_ID_PROP);
  if (ssId) {
    return SpreadsheetApp.openById(ssId);
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    props.setProperty(SPREADSHEET_ID_PROP, active.getId());
    return active;
  }
  throw new Error('Spreadsheet belum terhubung. Jalankan fungsi setupRacketrootDatabase() terlebih dahulu.');
}

function validateEntityName(entity) {
  if (ADMIN_CRUD_ENTITIES.indexOf(entity) === -1) {
    throw new Error('Nama entitas/sheet tidak valid: ' + entity);
  }
  return entity;
}

function readAllRows(sheetName) {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var rowArr = values[r];
    if (!rowArr[0] && rowArr.join('') === '') continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var val = rowArr[c];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy-MM-dd');
      }
      obj[headers[c]] = val;
    }
    rows.push(obj);
  }
  return rows;
}

function getPublishedRows(sheetName) {
  var rows = readAllRows(sheetName);
  if (sheetName === 'Settings' || sheetName === 'Plant_Journals') return rows;
  return rows.filter(function (item) {
    return String(item.status || '').toLowerCase() === 'published';
  });
}

function getPublicBootstrapData() {
  var plants = getPublishedRows('Plants');
  var categories = getPublishedRows('Categories');
  var classifications = getPublishedRows('Classifications');
  var guides = getPublishedRows('Cultivation_Guides');
  var articles = getPublishedRows('Articles');
  var infographics = getPublishedRows('Infographics');
  var videos = getPublishedRows('Videos');
  var gallery = getPublishedRows('Gallery');
  var journals = readAllRows('Plant_Journals');
  var schedules = getPublishedRows('Plant_Schedules');
  var extracurriculars = readAllRows('Extracurriculars');
  var references = getPublishedRows('References');
  var settingsRows = readAllRows('Settings');

  var settingsMap = {};
  settingsRows.forEach(function (s) {
    if (s.setting_key === 'editor_access_code') return; // Jangan bocorkan kode akses ke publik
    settingsMap[s.setting_key] = s.setting_value;
  });

  return {
    plants: plants,
    categories: categories,
    classifications: classifications,
    guides: guides,
    articles: articles,
    infographics: infographics,
    videos: videos,
    gallery: gallery,
    journals: journals,
    schedules: schedules,
    extracurriculars: extracurriculars,
    references: references,
    settings: settingsMap
  };
}

function getPublicPlantDetail(plantId, slug) {
  var plants = getPublishedRows('Plants');
  var target = null;
  for (var i = 0; i < plants.length; i++) {
    if ((plantId && plants[i].id === plantId) || (slug && plants[i].slug === slug)) {
      target = plants[i];
      break;
    }
  }
  if (!target) throw new Error('Tanaman tidak ditemukan atau belum dipublikasikan.');

  var pid = target.id;
  return {
    plant: target,
    classification: getPublishedRows('Classifications').filter(function (x) { return x.plant_id === pid; })[0] || null,
    guides: getPublishedRows('Cultivation_Guides').filter(function (x) { return x.plant_id === pid; })
      .sort(function (a, b) { return Number(a.step_number) - Number(b.step_number); }),
    articles: getPublishedRows('Articles').filter(function (x) { return x.plant_id === pid; }),
    infographics: getPublishedRows('Infographics').filter(function (x) { return x.plant_id === pid; }),
    videos: getPublishedRows('Videos').filter(function (x) { return x.plant_id === pid; }),
    gallery: getPublishedRows('Gallery').filter(function (x) { return x.plant_id === pid; }),
    references: getPublishedRows('References').filter(function (x) { return x.plant_id === pid; })
  };
}

function getAdminBootstrapData(role) {
  var res = {
    Plants: readAllRows('Plants'),
    Categories: readAllRows('Categories'),
    Classifications: readAllRows('Classifications'),
    Cultivation_Guides: readAllRows('Cultivation_Guides'),
    Articles: readAllRows('Articles'),
    Infographics: readAllRows('Infographics'),
    Videos: readAllRows('Videos'),
    Gallery: readAllRows('Gallery'),
    Plant_Journals: readAllRows('Plant_Journals'),
    Plant_Schedules: readAllRows('Plant_Schedules'),
    Extracurriculars: readAllRows('Extracurriculars'),
    References: readAllRows('References'),
    Settings: readAllRows('Settings')
  };
  if (role === 'superadmin') {
    res.Admin_Users = readAllRows('Admin_Users').map(sanitizeUserRow);
  }
  return res;
}

function createRow(sheetName, payload, user) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) throw new Error('Sheet ' + sheetName + ' tidak ditemukan.');

    var schema = SHEETS_SCHEMA[sheetName];
    var sheetHeaders = ensureSheetSchemaColumns(sheet, schema);
    var now = nowIso();
    var record = {};

    // Khusus Admin_Users: hash password baru
    if (sheetName === 'Admin_Users') {
      if (!payload.username || !payload.password || String(payload.password).length < 8) {
        throw new Error('Username dan password minimal 8 karakter wajib diisi.');
      }
      var existingUsers = readAllRows('Admin_Users');
      var uname = String(payload.username).trim().toLowerCase();
      for (var u = 0; u < existingUsers.length; u++) {
        if (String(existingUsers[u].username).trim().toLowerCase() === uname) {
          throw new Error('Username sudah digunakan.');
        }
      }
      var salt = Utilities.getUuid().slice(0, 12);
      payload.password_salt = salt;
      payload.password_hash = sha256Hex(salt + ':' + String(payload.password));
      payload.is_active = payload.is_active !== undefined ? String(payload.is_active) : 'true';
    }

    // Khusus Plant_Journals: hitung umur tanaman otomatis jika planting_date & observation_date tersedia
    if (sheetName === 'Plant_Journals') {
      validateJournalPayload(payload);
      if (payload.planting_date && payload.observation_date) {
        payload.plant_age_days = calcDaysBetween(payload.planting_date, payload.observation_date);
      }
      if (!payload.observer_name && user) {
        payload.observer_name = user.fullName || user.username;
      }
    }

    if (sheetName === 'Plants') {
      if (!payload.local_name || !payload.scientific_name) {
        throw new Error('Nama lokal dan nama ilmiah tanaman wajib diisi.');
      }
      if (!payload.slug) {
        payload.slug = slugify(payload.local_name);
      }
    }

    var newId = generatePrefixId(sheetName);
    schema.forEach(function (col) {
      if (col === 'id') record[col] = newId;
      else if (col === 'created_at' || col === 'updated_at') record[col] = now;
      else if (col === 'created_by') record[col] = user ? user.username : 'system';
      else record[col] = payload[col] !== undefined && payload[col] !== null ? sanitizeCellValue(payload[col]) : '';
    });

    var rowValues = sheetHeaders.map(function (col) {
      return record.hasOwnProperty(col) ? record[col] : '';
    });
    sheet.appendRow(rowValues);

    if (sheetName === 'Admin_Users') return sanitizeUserRow(record);
    return record;
  } finally {
    lock.releaseLock();
  }
}

function updateRow(sheetName, id, payload, user) {
  if (!id) throw new Error('ID data wajib disertakan untuk pembaruan.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (sheetName === 'Plant_Journals') {
      validateJournalPayload(payload);
      if (payload.planting_date && payload.observation_date) {
        payload.plant_age_days = calcDaysBetween(payload.planting_date, payload.observation_date);
      }
    }
    if (sheetName === 'Admin_Users' && payload.password && String(payload.password).length >= 8) {
      var salt = Utilities.getUuid().slice(0, 12);
      payload.password_salt = salt;
      payload.password_hash = sha256Hex(salt + ':' + String(payload.password));
    }
    payload.updated_at = nowIso();
    var updated = updateRowInternal(sheetName, id, payload);
    if (sheetName === 'Admin_Users') return sanitizeUserRow(updated);
    return updated;
  } finally {
    lock.releaseLock();
  }
}

function ensureSheetSchemaColumns(sheet, schema) {
  if (!sheet || !schema || !schema.length) return schema || [];
  var lastCol = sheet.getLastColumn();
  if (sheet.getLastRow() === 0 || lastCol === 0) {
    sheet.getRange(1, 1, 1, schema.length).setValues([schema]);
    sheet.getRange(1, 1, 1, schema.length).setFontWeight('bold').setBackground('#e8f5e9');
    sheet.setFrozenRows(1);
    return schema.slice();
  }
  var existingHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var missing = [];
  for (var i = 0; i < schema.length; i++) {
    if (existingHeaders.indexOf(schema[i]) === -1) {
      missing.push(schema[i]);
    }
  }
  if (missing.length > 0) {
    sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]);
    sheet.getRange(1, lastCol + 1, 1, missing.length).setFontWeight('bold').setBackground('#e8f5e9');
    existingHeaders = existingHeaders.concat(missing);
  }
  return existingHeaders;
}

function updateRowInternal(sheetName, id, patchObj) {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('Sheet ' + sheetName + ' tidak ditemukan.');

  if (SHEETS_SCHEMA[sheetName]) {
    ensureSheetSchemaColumns(sheet, SHEETS_SCHEMA[sheetName]);
  }

  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2) throw new Error('Data tidak ditemukan.');

  var range = sheet.getRange(1, 1, lastRow, lastCol);
  var values = range.getValues();
  var headers = values[0];
  var idCol = headers.indexOf('id');
  if (idCol === -1) throw new Error('Kolom id tidak ditemukan pada ' + sheetName);

  var targetRowIndex = -1;
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][idCol]) === String(id)) {
      targetRowIndex = r + 1;
      break;
    }
  }
  if (targetRowIndex === -1) throw new Error('Data dengan ID ' + id + ' tidak ditemukan.');

  var updatedObj = {};
  var newRowValues = [];
  for (var c = 0; c < headers.length; c++) {
    var colName = headers[c];
    var val = values[targetRowIndex - 1][c];
    if (colName !== 'id' && colName !== 'created_at' && patchObj.hasOwnProperty(colName)) {
      val = patchObj[colName] !== undefined && patchObj[colName] !== null ? sanitizeCellValue(patchObj[colName]) : '';
    }
    updatedObj[colName] = val;
    newRowValues.push(val);
  }
  sheet.getRange(targetRowIndex, 1, 1, lastCol).setValues([newRowValues]);
  return updatedObj;
}

function deleteRow(sheetName, id) {
  if (!id) throw new Error('ID data wajib disertakan untuk penghapusan.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) throw new Error('Sheet ' + sheetName + ' tidak ditemukan.');
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) throw new Error('Data tidak ditemukan.');
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.deleteRow(i + 2);
        return true;
      }
    }
    throw new Error('Data dengan ID ' + id + ' tidak ditemukan.');
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// GOOGLE DRIVE UPLOAD & BACKUP
// ============================================================================

function getOrCreateFolder(propKey, folderName) {
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty(propKey);
  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (e) {
      // Folder mungkin terhapus, buat ulang
    }
  }
  var iter = DriveApp.getFoldersByName(folderName);
  var folder = iter.hasNext() ? iter.next() : DriveApp.createFolder(folderName);
  props.setProperty(propKey, folder.getId());
  return folder;
}

function uploadBase64ImageToDrive(fileName, mimeType, base64Data, username) {
  if (!base64Data) throw new Error('Data gambar kosong.');
  var allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowedTypes.indexOf(mimeType) === -1) {
    throw new Error('Format gambar tidak didukung. Gunakan JPG, PNG, WebP, atau GIF.');
  }
  var cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '');
  var decoded = Utilities.base64Decode(cleanBase64);
  if (decoded.length > 3.5 * 1024 * 1024) {
    throw new Error('Ukuran gambar melebihi batas 3 MB.');
  }
  var safeName = (fileName || 'racketroot-img').replace(/[^a-zA-Z0-9._-]/g, '_');
  var blob = Utilities.newBlob(decoded, mimeType, Date.now() + '_' + (username || 'admin') + '_' + safeName);
  var folder = getOrCreateFolder(DRIVE_FOLDER_PROP, 'RACKETROOT_Media');
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var fileId = file.getId();
  return {
    fileId: fileId,
    url: 'https://lh3.googleusercontent.com/d/' + fileId,
    driveViewUrl: file.getUrl()
  };
}

function createSpreadsheetBackup(username) {
  var ss = getSpreadsheet();
  var folder = getOrCreateFolder(BACKUP_FOLDER_PROP, 'RACKETROOT_Backups');
  var stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd_HHmmss');
  var copyFile = DriveApp.getFileById(ss.getId()).makeCopy('RACKETROOT_Backup_' + stamp + '_by_' + username, folder);
  return {
    backupId: copyFile.getId(),
    backupName: copyFile.getName(),
    backupUrl: copyFile.getUrl(),
    createdAt: nowIso()
  };
}

// ============================================================================
// VALIDASI & HELPER
// ============================================================================

function validateJournalPayload(p) {
  if (!p.observation_date) throw new Error('Tanggal pengamatan wajib diisi.');
  if (!p.plant_name) throw new Error('Nama tanaman wajib diisi.');
  if (p.height_cm !== undefined && p.height_cm !== '' && Number(p.height_cm) < 0) {
    throw new Error('Tinggi tanaman tidak boleh negatif.');
  }
  if (p.leaf_count !== undefined && p.leaf_count !== '' && Number(p.leaf_count) < 0) {
    throw new Error('Jumlah daun tidak boleh negatif.');
  }
}

function sanitizeCellValue(val) {
  if (typeof val !== 'string') return val;
  var trimmed = val.trim();
  // Cegah formula injection di Google Sheets (=, +, -, @ di awal sel jika bukan angka negatif)
  if (/^[=+@]/.test(trimmed)) {
    return "'" + trimmed;
  }
  return trimmed;
}

function generatePrefixId(sheetName) {
  var prefixMap = {
    Plants: 'PLT', Categories: 'CAT', Classifications: 'CLS',
    Cultivation_Guides: 'GDE', Articles: 'ART', Infographics: 'INF',
    Videos: 'VID', Gallery: 'GAL', Plant_Journals: 'JRN', Plant_Schedules: 'SCH',
    Extracurriculars: 'EKS', Admin_Users: 'USR', References: 'REF', Settings: 'SET'
  };
  var p = prefixMap[sheetName] || 'DAT';
  return p + '-' + Utilities.getUuid().slice(0, 8).toUpperCase();
}

function slugify(str) {
  return String(str || '').toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function calcDaysBetween(startDateStr, endDateStr) {
  var d1 = new Date(startDateStr);
  var d2 = new Date(endDateStr);
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return '';
  var diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff : 0;
}

function nowIso() {
  return new Date().toISOString();
}

// ============================================================================
// SETUP DATABASE AWAL & SEED DATA STROBERI (JALANKAN SEKALI DI EDITOR GAS)
// ============================================================================

function setupRacketrootDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    ss = SpreadsheetApp.create('RACKETROOT_Database');
  }
  PropertiesService.getScriptProperties().setProperty(SPREADSHEET_ID_PROP, ss.getId());
  getAppSecret();
  getOrCreateFolder(DRIVE_FOLDER_PROP, 'RACKETROOT_Media');
  getOrCreateFolder(BACKUP_FOLDER_PROP, 'RACKETROOT_Backups');

  Object.keys(SHEETS_SCHEMA).forEach(function (sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    var headers = SHEETS_SCHEMA[sheetName];
    ensureSheetSchemaColumns(sheet, headers);
  });

  // Hapus sheet default 'Sheet1' jika kosong dan tidak dipakai
  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }

  seedInitialAdminUser();
  seedStrawberryData();
  seedInitialExtracurriculars();
  seedInitialScheduleData();
  Logger.log('Setup RACKETROOT selesai. Spreadsheet ID: ' + ss.getId());
}

function seedInitialAdminUser() {
  var existing = readAllRows('Admin_Users');
  if (existing.length > 0) return;

  var salt = Utilities.getUuid().slice(0, 12);
  var defaultPass = 'Racketroot@2026!';
  var hash = sha256Hex(salt + ':' + defaultPass);
  var now = nowIso();

  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName('Admin_Users');
  sheet.appendRow([
    'USR-ADMIN001', 'admin', 'Administrator Racketroot', 'admin@racketroot.sch.id',
    'superadmin', salt, hash, 'true', '', now, now
  ]);
  Logger.log('Akun admin awal dibuat -> username: admin | password sementara: ' + defaultPass + ' (SEGERA GANTI SETELAH LOGIN!)');
}

function seedStrawberryData() {
  var existingPlants = readAllRows('Plants');
  if (existingPlants.length > 0) return;

  var ss = getSpreadsheet();
  var now = nowIso();
  var plantId = 'PLT-STROBERI01';
  var catId = 'CAT-BUAH01';

  ss.getSheetByName('Categories').appendRow([
    catId, 'Buah-buahan', 'buah-buahan',
    'Tanaman hortikultura penghasil buah segar kaya vitamin dan antioksidan.',
    '🍓', '#e63946', 'Published', now, now
  ]);
  ss.getSheetByName('Categories').appendRow([
    'CAT-SAYUR01', 'Sayuran Daun & Buah', 'sayuran',
    'Tanaman pangan penghasil daun, batang, atau buah untuk konsumsi sehari-hari.',
    '🥬', '#2d6a4f', 'Published', now, now
  ]);
  ss.getSheetByName('Categories').appendRow([
    'CAT-OBAT01', 'Tanaman Obat (TOGA)', 'tanaman-obat',
    'Tanaman berkhasiat obat tradisional dan fitofarmaka.',
    '🌿', '#40916c', 'Published', now, now
  ]);

  ss.getSheetByName('Plants').appendRow([
    plantId,
    'stroberi',
    'Stroberi',
    'Fragaria × ananassa',
    catId,
    'Tanaman herba menahun penghasil buah semu berwarna merah cerah dengan rasa manis-asam menyegarkan serta kaya vitamin C dan antosianin.',
    'Stroberi kebun modern (Fragaria × ananassa) merupakan hibrida antarspesies dari Fragaria virginiana dan Fragaria chiloensis. Tanaman ini tumbuh merumpun rendah (15–30 cm), membentuk stolon (geragih) untuk perbanyakan vegetatif, dan menghasilkan buah agregat semu (accessory fruit) di mana biji sejati (achenes) menempel di permukaan luar reseptakel yang membesar.',
    'Stroberi modern pertama kali dibudidayakan pada abad ke-18 di Brittany, Prancis (sekitar tahun 1750-an) melalui persilangan alami antara Fragaria virginiana dari Amerika Utara dan Fragaria chiloensis dari Chili yang dibawa oleh Amédée-François Frézier. Di Indonesia, stroberi mulai berkembang pesat di dataran tinggi seperti Lembang, Ciwidey (Jawa Barat), Batu (Jawa Timur), dan Bedugul (Bali).',
    'Sistem perakaran serabut dangkal (kedalaman efektif 15–30 cm), tumbuh menyebar horizontal sehingga sensitif terhadap kekeringan maupun genangan air.',
    'Batang pendek berbentuk roset (crown) yang tertutup pelepah daun; menghasilkan batang merambat horizontal bernama stolon (geragih) untuk membentuk anakan baru.',
    'Daun majemuk beranak daun tiga (trifoliate), tepi bergerigi (serrate), permukaan atas hijau tua dengan trikoma halus, dan tangkai daun berbulu.',
    'Bunga majemuk hermafrodit (sempurna) berwarna putih dengan 5 kelopak (sepal), 5 mahkota (petal), banyak benang sari, dan banyak putik pada reseptakel cembung.',
    'Buah semu (pseudocarp / accessory fruit) terbentuk dari pembesaran dasar bunga (reseptakel) yang berdaging merah cerah saat matang; sedangkan buah sejatinya adalah biji kecil (achene) di permukaan luar.',
    'Biji sejati berupa achene berukuran sangat kecil (sekitar 1 mm), berwarna kuning kecokelatan hingga cokelat tua, menempel pada lekukan permukaan reseptakel buah.',
    '1. Earliglow (manis kuat, tahan penyakit akar)\n2. Festival / Strawberry Festival (buah padat, produktif di dataran tinggi tropis)\n3. Mencir / Rosalinda (adaptif di Indonesia, aroma khas)\n4. California / Oso Grande (ukuran buah besar, cocok pasar segar)\n5. Albion (varietas day-neutral, berbuah sepanjang tahun)',
    'Ketinggian optimal 1.000–1.500 mdpl (beberapa varietas adaptif di 700–1.000 mdpl), suhu udara 17–22°C, kelembapan 80–90%, curah hujan 600–700 mm/tahun, pH tanah 5,5–6,5, tanah gembur kaya bahan organik, dan penyinaran matahari 8–10 jam/hari.',
    'Kaya Vitamin C (~58,8 mg/100g), Mangan, Folat (B9), Kalium, serat pangan, serta senyawa bioaktif polifenol (antosianin pelargonidin-3-glukosida, asam ellagat, kuersetin). Bermanfaat menjaga imunitas, kesehatan jantung, antioksidan penangkal radikal bebas, dan menjaga kestabilan gula darah.',
    '• Secara botani, stroberi bukanlah "berry" sejati, melainkan buah agregat semu—sedangkan pisang dan tomat justru termasuk berry sejati!\n• Satu buah stroberi rata-rata memiliki sekitar 200 biji (achene) di permukaan kulitnya.\n• Di Jepang dan Belanda, budidaya stroberi sudah menggunakan sensor IoT kelembapan, fertigasi tetes presisi, serta AI computer vision untuk mendeteksi kematangan buah.',
    '1. Fase Bibit/Anakan (0–3 minggu): pembentukan perakaran aktif.\n2. Fase Vegetatif (3–8 minggu): pertumbuhan daun trifoliate dan crown.\n3. Fase Generatif/Pembungaan (8–12 minggu): inisiasi bunga dipicu panjang hari & suhu sejuk.\n4. Fase Pembuahan & Pematangan (12–16 minggu): penyerbukan hingga buah merah siap panen.',
    '2026-10-01',
    'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=1000&q=80',
    'true',
    'Published',
    now, now, 'system'
  ]);

  ss.getSheetByName('Classifications').appendRow([
    'CLS-STROBERI01', plantId, 'Plantae', 'Tracheophyta (Magnoliophyta)', 'Magnoliopsida',
    'Rosales', 'Rosaceae', 'Fragaria', 'Fragaria × ananassa (Duchesne ex Weston) Duchesne ex Rozier',
    'Menggunakan sistem klasifikasi APG IV (Angiosperm Phylogeny Group IV). Tanda × menandakan spesies hibrida antara F. virginiana dan F. chiloensis.',
    'Published', now, now
  ]);

  // 12 Tahap Panduan Budidaya Stroberi
  var steps = [
    ['Persiapan Alat dan Bahan', 'Persiapan', 'Siapkan polybag/pot berdiameter 25–30 cm atau bedengan mulsa plastik perak-hitam, sekop taman, gembor/sprayer, gunting pangkas steril, dan alat ukur pH tanah.', 'Polybag 25-30 cm, sekop, gembor, gunting pangkas, pH meter', 'Sterilkan gunting pangkas dengan alkohol 70% sebelum digunakan agar tidak menularkan patogen.', ''],
    ['Pemilihan Bibit Unggul', 'Persiapan', 'Pilih bibit hasil perbanyakan vegetatif (stolon) dari indukan sehat berumur 6–12 bulan. Pastikan bibit memiliki minimal 3–5 helai daun hijau segar, crown kokoh, dan akar putih lebat.', 'Bibit stolon sehat bersertifikat/indukan unggul', 'Hindari bibit yang daunnya berbercak cokelat atau layu karena berisiko membawa jamur Verticillium.', ''],
    ['Persiapan Media Tanam', 'Persiapan', 'Campurkan tanah gembur (topsoil), kompos/pupuk kandang matang, dan sekam bakar dengan perbandingan 2:1:1. Pastikan drainase baik dan pH berada pada rentang 5,5–6,5.', 'Topsoil, kompos matang, sekam bakar (2:1:1), kapur dolomit bila pH < 5,5', 'Media yang terlalu padat menyebabkan akar serabut membusuk.', ''],
    ['Proses Penanaman', 'Penanaman', 'Buat lubang tanam di tengah media. Tanam bibit dengan posisi crown (pangkal batang) tepat sejajar permukaan tanah—tidak terlalu dalam agar tidak busuk, dan tidak terlalu dangkal agar akar tidak kering.', 'Media tanam siap pakai, bibit stolon', 'Waktu tanam terbaik adalah pagi hari (06.30–08.30) atau sore hari (16.00–17.30) untuk mengurangi stres transpirasi.', ''],
    ['Penyiraman dan Pemupukan', 'Perawatan', 'Siram secara teratur 1–2 kali sehari pada fase awal tanpa menggenangi media. Berikan pupuk NPK seimbang (16-16-16) dosis rendah setiap 14 hari pada fase vegetatif, lalu beralih ke pupuk tinggi Kalium & Fosfor saat berbunga.', 'Air bersih, NPK 16-16-16, pupuk organik cair (POC)', 'Hindari menyiram langsung ke mahkota bunga saat mekar agar serbuk sari tidak rontok.', ''],
    ['Intensitas Cahaya dan Kebutuhan Air', 'Perawatan', 'Stroberi membutuhkan sinar matahari penuh 8–10 jam/hari untuk fotosintesis optimal dan pembentukan gula buah. Kebutuhan air harian sekitar 250–400 ml per tanaman dewasa tergantung suhu lingkungan.', 'Lux meter (opsional), irigasi tetes/gembor', 'Gunakan paranet 25–30% jika suhu siang di atas 28°C untuk mencegah daun terbakar.', ''],
    ['Perawatan Rutin', 'Perawatan', 'Lakukan penyiangan gulma setiap minggu, pemangkasan daun tua/kering, serta pemotongan stolon (sulur) berlebih agar energi tanaman terfokus pada pembesaran buah.', 'Gunting pangkas bersih, sarung tangan', 'Sisakan 4–6 daun produktif yang sehat per rumpun untuk sirkulasi udara yang baik.', ''],
    ['Identifikasi Hama dan Penyakit', 'Perlindungan', 'Amati gejala hama utama seperti tungau laba-laba (Tetranychus urticae), kutu daun (aphids), dan thrips. Penyakit yang sering muncul meliputi kapang kelabu (Botrytis cinerea), bercak daun (Mycosphaerella fragariae), dan busuk akar.', 'Kaca pembesar (lup), perangkap likat kuning', 'Periksa bagian bawah daun secara rutin karena tungau dan kutu daun sering bersembunyi di sana.', ''],
    ['Penanganan Masalah Tanaman', 'Perlindungan', 'Pangkas dan musnahkan bagian tanaman yang terinfeksi berat. Gunakan pestisida nabati (ekstrak mimba/bawang putih) atau agen hayati Trichoderma sp. untuk menekan jamur patogen tanah.', 'Ekstrak mimba, Trichoderma sp., fungisida hayati', 'Terapkan Pengendalian Hama Terpadu (PHT) sebelum mempertimbangkan pestisida kimia.', ''],
    ['Proses Pembungaan dan Pembuahan', 'Generatif', 'Bunga muncul pada minggu ke-8 hingga ke-10. Penyerbukan dibantu oleh angin dan serangga (lebah). Setelah penyerbukan berhasil, kelopak gugur dan reseptakel mulai membengkak menjadi buah hijau.', 'Kuas halus (jika penyerbukan manual di greenhouse)', 'Suhu malam yang sejuk (14–18°C) sangat memacu inisiasi kuncup bunga baru.', ''],
    ['Indikator Kematangan dan Cara Panen', 'Panen', 'Buah siap panen setelah berumur 25–35 hari sejak bunga mekar, ditandai dengan >80% permukaan buah berwarna merah merata, tekstur kenyal, dan aroma harum. Petik beserta tangkainya menggunakan gunting.', 'Gunting panen, keranjang berventilasi', 'Panen pada pagi hari saat suhu masih sejuk agar kesegaran buah bertahan lebih lama.', ''],
    ['Penanganan Pascapanen', 'Pascapanen', 'Sortir buah berdasarkan ukuran dan keutuhan, hindari mencuci buah jika belum akan langsung dikonsumsi karena kelembapan memicu jamur Botrytis. Simpan pada suhu dingin 2–4°C dengan kelembapan 90%.', 'Wadah berlubang (clamshell), pendingin 2-4°C', 'Buah stroberi segar dapat bertahan 5–7 hari dalam penyimpanan dingin yang bersih.', '']
  ];

  steps.forEach(function (st, idx) {
    ss.getSheetByName('Cultivation_Guides').appendRow([
      'GDE-STR' + ('0' + (idx + 1)).slice(-2),
      plantId,
      idx + 1,
      st[0], st[1], st[2], st[3], st[4], st[5],
      'Published', now, now
    ]);
  });

  // Artikel Awal
  ss.getSheetByName('Articles').appendRow([
    'ART-STR01', plantId,
    'Mengapa Stroberi Bukan Berry Sejati Secara Botani?',
    'mengapa-stroberi-bukan-berry-sejati',
    'Fakta Ilmiah',
    'Mengupas perbedaan antara buah berry sejati dan buah agregat semu pada tanaman stroberi berdasarkan struktur bunga.',
    'Dalam kehidupan sehari-hari, kita menyebut stroberi sebagai buah berry. Namun dalam ilmu botani, buah berry sejati (true berry) berkembang dari satu bakal buah (ovarium) tunggal dengan banyak biji di dalam daging buahnya—contohnya tomat, anggur, dan pisang.\n\nSebaliknya, bunga stroberi memiliki banyak putik terpisah pada satu dasar bunga (reseptakel). Bagian merah manis yang kita makan sebenarnya adalah reseptakel yang membesar, sedangkan buah sejatinya adalah titik-titik kecil keras bernama achene yang menempel di permukaan luar. Oleh karena itu, secara ilmiah stroberi diklasifikasikan sebagai buah agregat semu (aggregate accessory fruit).',
    'https://images.unsplash.com/photo-1518635017498-87f514b751ba?auto=format&fit=crop&w=900&q=80',
    'Tim Edukasi Botani Racketroot',
    '2026-10-15',
    'Published', now, now
  ]);

  ss.getSheetByName('Articles').appendRow([
    'ART-STR02', plantId,
    'Penerapan Smart Farming & IoT pada Budidaya Stroberi Modern',
    'smart-farming-iot-budidaya-stroberi',
    'Inovasi Pertanian',
    'Bagaimana sensor kelembapan, fertigasi tetes otomatis, dan kecerdasan artifisial meningkatkan produktivitas stroberi.',
    'Budidaya stroberi sangat sensitif terhadap fluktuasi suhu dan kelembapan media tanam. Di era Pertanian 4.0, petani modern dan laboratorium sekolah memanfaatkan mikrokontroler serta sensor kelembapan tanah (soil moisture sensor) untuk mengatur irigasi tetes secara otomatis.\n\nSelain itu, teknologi Kecerdasan Artifisial (AI) berbasis computer vision kini digunakan untuk mendeteksi tingkat kematangan buah stroberi dan gejala awal serangan penyakit bercak daun secara real-time melalui kamera.',
    'https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=900&q=80',
    'Tim KKA SMA Racketroot',
    '2026-11-02',
    'Published', now, now
  ]);

  // Infografis Awal
  ss.getSheetByName('Infographics').appendRow([
    'INF-STR01', plantId,
    'Anatomi & Morfologi Tanaman Stroberi',
    'Morfologi Tumbuhan',
    'Diagram bagian-bagian utama tanaman stroberi mulai dari akar serabut, crown, stolon, daun trifoliate, bunga sempurna, hingga buah semu (achene).',
    'assets/img/infografis-stroberi.svg',
    'Ilustrasi Edukasi RACKETROOT',
    'Published', now, now
  ]);

  // Video Awal
  ss.getSheetByName('Videos').appendRow([
    'VID-STR01', plantId,
    'Panduan Lengkap Menanam Stroberi di Polybag dari Bibit hingga Panen',
    'Tutorial Budidaya',
    'Video edukasi langkah demi langkah menyiapkan media tanam, menanam bibit stolon stroberi, perawatan, hingga panen buah pertama.',
    'https://www.youtube.com/watch?v=B0V2q7rR9X0',
    '08:45',
    'Published', now, now
  ]);

  // Galeri Awal
  ss.getSheetByName('Gallery').appendRow([
    'GAL-STR01', plantId,
    'Buah Stroberi Matang Optimal',
    'Buah Fragaria × ananassa dengan warna merah merata dan achene terlihat jelas di permukaan reseptakel.',
    'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=900&q=80',
    'Foto Tanaman', '2026-10-20', 'Published', now, now
  ]);

  // Referensi Ilmiah
  ss.getSheetByName('References').appendRow([
    'REF-STR01', plantId,
    'Strawberry: Botany, Production and Uses',
    'Hancock, J. F.',
    '2020',
    'CABI Publishing',
    'https://www.cabi.org',
    'Buku Ilmiah', 'Published', now, now
  ]);
  ss.getSheetByName('References').appendRow([
    'REF-STR02', plantId,
    'USDA FoodData Central: Strawberries, raw (Nutritional Profile)',
    'U.S. Department of Agriculture (USDA)',
    '2024',
    'Agricultural Research Service',
    'https://fdc.nal.usda.gov',
    'Database Nutrisi', 'Published', now, now
  ]);
  ss.getSheetByName('References').appendRow([
    'REF-STR03', plantId,
    'Budidaya Tanaman Stroberi di Dataran Tinggi Tropis Indonesia',
    'Balai Penelitian Tanaman Jeruk dan Buah Subtropika (Balitjestro)',
    '2021',
    'Kementerian Pertanian RI',
    'https://pertanian.go.id',
    'Pedoman Teknis', 'Published', now, now
  ]);

  // Settings
  var defaultSettings = [
    ['SET-01', 'site_title', 'RACKETROOT', 'Judul utama aplikasi'],
    ['SET-02', 'site_subtitle', 'Ensiklopedia Digital Tanaman & Jurnal Pertumbuhan', 'Subjudul aplikasi'],
    ['SET-03', 'institution_name', 'Program Pendidikan Koding & Kecerdasan Artifisial (KKA) Jenjang SMA', 'Nama institusi pengembang'],
    ['SET-04', 'about_purpose', 'RACKETROOT dikembangkan sebagai media pembelajaran interaktif berbasis web untuk menjembatani literasi sains biologi/botani dengan teknologi informasi dan kecerdasan artifisial bagi peserta didik SMA.', 'Tujuan pengembangan aplikasi'],
    ['SET-05', 'editor_access_code', 'RACKETROOT2026', 'Kode akses untuk mengaktifkan mode tambah/edit/hapus Jurnal & Jadwal di halaman publik']
  ];
  defaultSettings.forEach(function (s) {
    ss.getSheetByName('Settings').appendRow([s[0], s[1], s[2], s[3], now]);
  });
}

function seedInitialExtracurriculars() {
  var existing = readAllRows('Extracurriculars');
  if (existing.length > 0) return;

  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName('Extracurriculars');
  if (!sheet) return;
  var now = nowIso();

  sheet.appendRow([
    'EKS-BULUTANGKIS',
    'Bulutangkis',
    'bulutangkis',
    '🏸',
    'Ekstrakurikuler Bulutangkis SMAN 2 Ciamis',
    'true',
    1,
    now,
    now
  ]);
}

function seedInitialScheduleData() {
  var existing = readAllRows('Plant_Schedules');
  if (existing.length > 0) return;

  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName('Plant_Schedules');
  if (!sheet) return;
  var now = nowIso();

  var week1 = [
    {
      id: 'SCH-W1-01',
      week_label: 'Minggu Pertama',
      day_name: 'Senin',
      day_order: 1,
      members: [
        { name: 'Sri Mulyani', kelas: 'X-E7' },
        { name: 'Cantika Syahrani', kelas: 'XI-F6' },
        { name: 'Muhammad Al Arkan', kelas: 'X-E2' },
        { name: 'Muhammad Razky Fathian A', kelas: 'X-E3' }
      ],
      tasks: 'Penyiraman pagi/sore, cek kelembapan media tanam, bersihkan gulma ringan',
      notes: 'Pastikan drainase pot tidak tersumbat'
    },
    {
      id: 'SCH-W1-02',
      week_label: 'Minggu Pertama',
      day_name: 'Selasa',
      day_order: 2,
      members: [
        { name: 'Nabilah Ainun Mahya', kelas: 'XI-F8' },
        { name: 'Risqia Azkiani F', kelas: 'XI. F10' },
        { name: 'Muhammad Kaka Adriansyah', kelas: 'X-E2' },
        { name: 'Nauval Fatthan Ramdani', kelas: 'XI-F11' }
      ],
      tasks: 'Penyiraman rutin, pemeriksaan daun tua/kering, cek hama bawah daun',
      notes: 'Catat perubahan tinggi atau jumlah daun baru di Jurnal'
    },
    {
      id: 'SCH-W1-03',
      week_label: 'Minggu Pertama',
      day_name: 'Rabu',
      day_order: 3,
      members: [
        { name: 'Alis Nur Aprilianti', kelas: 'XI.F-6' },
        { name: 'Khansa Nurhalisa', kelas: 'XI-F8' },
        { name: 'Berliana Novianty Hidayat', kelas: 'X. E12' },
        { name: 'Ilza Mudia Azizah', kelas: 'X.E5' }
      ],
      tasks: 'Penyiraman, penggemburan ringan media permukaan, potong sulur/stolon berlebih',
      notes: 'Dokumentasikan foto perkembangan mingguan'
    },
    {
      id: 'SCH-W1-04',
      week_label: 'Minggu Pertama',
      day_name: 'Kamis',
      day_order: 4,
      members: [
        { name: 'Fitriany Rachma Salsabila', kelas: 'X.E 1' },
        { name: 'Irhab Labib Muktabar', kelas: 'X.E7' },
        { name: 'Halwa Aulia G', kelas: 'XI. F9' },
        { name: 'Hasya Almira G', kelas: 'XI. F10' }
      ],
      tasks: 'Penyiraman, pemupukan organik cair/NPK sesuai dosis, cek kondisi bunga/buah',
      notes: 'Hindari menyiram langsung ke mahkota bunga'
    },
    {
      id: 'SCH-W1-05',
      week_label: 'Minggu Pertama',
      day_name: 'Jumat',
      day_order: 5,
      members: [
        { name: 'Ghina Chairunnisa Muliyani', kelas: 'X.E10' },
        { name: 'Faris Luqmanul Hakim', kelas: 'XI-F3' },
        { name: 'Pieter Ranulian', kelas: 'X-E12' },
        { name: 'Nazwa Aurelia', kelas: 'X-E10' }
      ],
      tasks: 'Penyiraman, bersih-bersih area taman ekskul bulutangkis, rekap jurnal akhir pekan',
      notes: 'Pastikan peralatan kebun tersimpan rapi kembali'
    }
  ];

  var defaultPlants = JSON.stringify([{ name: 'Stroberi', code: 'STR' }]);
  week1.forEach(function (d) {
    sheet.appendRow([
      d.id, 'EKS-BULUTANGKIS', 'Bulutangkis', d.week_label, d.day_name, d.day_order,
      '', defaultPlants, JSON.stringify(d.members), d.tasks, d.notes, 'Published', now, now
    ]);
  });
}
