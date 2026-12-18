/**
 * Logbook Perbaikan Mesin - server (Apps Script) untuk halaman web di GitHub Pages.
 * Sheet: MTN - LAPORAN HARIAN 2026, tab "Logbook Perbaikan Mesin".
 * Pasang: script.google.com > New project (standalone, tidak mengganggu script lain di sheet),
 * tempel file ini, isi Script property OAUTH_CLIENT_ID, jalankan testSetup,
 * lalu Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * Setiap permintaan wajib membawa login Google. Email harus ada di tab "Users" kolom A
 * pada sheet MTN (pemilik script selalu boleh).
 */

const SHEET_ID = '1UEWis89FAy6ppc2LTI-oRpYvvwaWq3FSS0ciDtEkQyI';
const TAB = 'Logbook Perbaikan Mesin';
const FIRST = 15;            // baris data pertama
const MAXROW = 3000;
// Kolom input (1-based): B Tanggal, C Mesin, F Jenis, G Keluhan, H Penyebab, I Tindakan,
// J Sparepart, K Teknisi, L Biaya, M Status, N Tgl Selesai, O Paraf. A, D, E berisi rumus.
const JENIS = ['Perbaikan', 'Service'];
const STATUS = ['Selesai', 'Proses', 'Menunggu Sparepart'];
const UNDO_SEC = 3600;

function ss_() { return SpreadsheetApp.openById(SHEET_ID); }
function sh_() {
  const sh = ss_().getSheetByName(TAB);
  if (!sh) throw new Error('Tab "' + TAB + '" tidak ditemukan.');
  return sh;
}

function doGet() {
  return HtmlService.createHtmlOutput('<p style="font:16px sans-serif;padding:20px">Server Logbook Perbaikan Mesin aktif. Buka halaman web Logbook Mesin.</p>')
    .setTitle('Logbook Perbaikan Mesin');
}

// Daftar mesin = kolom bantu R:T di tab logbook (diambil otomatis dari Data Master).
function machines_(sh) {
  const n = Math.max(sh.getLastRow() - FIRST + 1, 1);
  return sh.getRange(FIRST, 18, n, 3).getDisplayValues()
    .filter(r => String(r[0]).trim())
    .map(r => ({ id: String(r[0]).trim(), cabang: String(r[1]).trim(), posisi: String(r[2]).trim() }));
}
function lastDataRow_(sh) {
  const n = Math.max(Math.min(sh.getLastRow(), MAXROW) - FIRST + 1, 1);
  const v = sh.getRange(FIRST, 2, n, 2).getValues();
  let last = FIRST - 1;
  v.forEach((r, i) => { if (r[0] !== '' || String(r[1]).trim()) last = FIRST + i; });
  return last;
}

function getData() {
  const sh = sh_();
  const last = lastDataRow_(sh);
  const rows = last >= FIRST ? sh.getRange(FIRST, 1, last - FIRST + 1, 15).getDisplayValues() : [];
  return {
    machines: machines_(sh),
    rows: rows.map((r, i) => [FIRST + i].concat(r)).filter(r => String(r[3]).trim()),
    jenis: JENIS, status: STATUS
  };
}

function txt_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 300); }
function date_(s, label, required) {
  s = String(s || '');
  if (!s) { if (required) throw new Error(label + ' wajib diisi.'); return ''; }
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new Error(label + ' tidak valid.');
  return new Date(+m[1], +m[2] - 1, +m[3]);
}
function money_(v) {
  if (v === '' || v == null) return '';
  const n = Number(v);
  if (!isFinite(n) || n < 0 || n > 1e12) throw new Error('Biaya tidak valid.');
  return Math.round(n);
}
function oneOf_(v, list, label) {
  v = txt_(v, 40);
  if (list.indexOf(v) < 0) throw new Error(label + ' harus salah satu dari: ' + list.join(', ') + '.');
  return v;
}

function addLog(d, email) {
  d = d || {};
  const sh = sh_();
  const mesin = txt_(d.mesin, 200);
  if (!machines_(sh).some(m => m.id === mesin)) throw new Error('Mesin tidak ada di Data Master.');
  const tgl = date_(d.tgl, 'Tanggal', true);
  const jenis = oneOf_(d.jenis, JENIS, 'Jenis');
  const status = oneOf_(d.status, STATUS, 'Status');
  const keluhan = txt_(d.keluhan);
  if (!keluhan) throw new Error('Keluhan / kerusakan wajib diisi.');
  const selesai = date_(d.selesai, 'Tanggal selesai', false);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const row = lastDataRow_(sh) + 1;
    if (row > MAXROW) throw new Error('Logbook penuh, hubungi admin.');
    if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 100);
    sh.getRange(row, 2, 1, 2).setValues([[tgl, mesin]]);
    sh.getRange(row, 6, 1, 10).setValues([[jenis, keluhan, txt_(d.penyebab), txt_(d.tindakan), txt_(d.sparepart),
      txt_(d.teknisi, 100), money_(d.biaya), status, selesai, '']]);
    sh.getRange(row, 3).setNote('Diinput lewat web oleh ' + email + ', ' +
      Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm'));
    SpreadsheetApp.flush();
    const token = Utilities.getUuid();
    CacheService.getScriptCache().put('undo:' + row, email + '|' + token, UNDO_SEC);
    return { row: row, token: token };
  } finally { lock.releaseLock(); }
}

// Ubah status, tanggal selesai, tindakan, sparepart, biaya pada satu baris yang sudah ada.
function updateLog(row, d, email) {
  row = Number(row); d = d || {};
  const sh = sh_();
  if (!(row >= FIRST && row <= lastDataRow_(sh))) throw new Error('Baris tidak valid.');
  if (!String(sh.getRange(row, 3).getValue()).trim()) throw new Error('Baris kosong.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const status = oneOf_(d.status, STATUS, 'Status');
    sh.getRange(row, 13, 1, 2).setValues([[status, date_(d.selesai, 'Tanggal selesai', false)]]);
    if (d.tindakan != null) sh.getRange(row, 9).setValue(txt_(d.tindakan));
    if (d.sparepart != null) sh.getRange(row, 10).setValue(txt_(d.sparepart));
    if (d.biaya != null) sh.getRange(row, 12).setValue(money_(d.biaya));
    const c = sh.getRange(row, 3);
    c.setNote((c.getNote() ? c.getNote() + '\n' : '') + 'Diubah lewat web oleh ' + email + ', ' +
      Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') + ' (status ' + status + ')');
    SpreadsheetApp.flush();
    return true;
  } finally { lock.releaseLock(); }
}

// Hapus catatan yang baru disimpan oleh orang yang sama (maks 1 jam).
function deleteLog(row, token, email) {
  row = Number(row);
  const cache = CacheService.getScriptCache(), key = 'undo:' + row;
  if (cache.get(key) !== email + '|' + String(token || '')) throw new Error('Catatan ini tidak bisa dihapus dari web (lewat 1 jam atau bukan input Anda).');
  const sh = sh_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    sh.getRange(row, 2, 1, 2).clearContent();
    sh.getRange(row, 6, 1, 10).clearContent();
    sh.getRange(row, 3).clearNote();
    cache.remove(key);
    SpreadsheetApp.flush();
    return true;
  } finally { lock.releaseLock(); }
}

// =====================================================================
// JSON API (sama seperti StokPas): token login Google dicek ke Google, email harus ada di tab Users.
// =====================================================================
const API_FNS = {
  getData: (a, em) => getData(),
  addLog: (a, em) => addLog(a[0], em),
  updateLog: (a, em) => updateLog(a[0], a[1], em),
  deleteLog: (a, em) => deleteLog(a[0], a[1], em)
};

function doPost(e) {
  let body;
  try { body = JSON.parse(e && e.postData ? e.postData.contents : '{}'); }
  catch (err) { return json_({ ok: false, error: 'Bad request.' }); }
  let email;
  try { email = verifyToken_(String(body.token || '')); }
  catch (err) { return json_({ ok: false, auth: true, error: err.message }); }
  if (!isAllowed_(email)) return json_({ ok: false, auth: true, denied: true,
    error: email + ' belum diizinkan. Minta admin menambahkannya di tab Users.' });
  const fn = API_FNS[String(body.fn || '')];
  if (!fn) return json_({ ok: false, error: 'Unknown action.' });
  try { return json_({ ok: true, result: fn(Array.isArray(body.args) ? body.args : [], email), email: email }); }
  catch (err) { return json_({ ok: false, error: err && err.message ? err.message : String(err) }); }
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function verifyToken_(tok) {
  if (!tok || tok.length > 4096) throw new Error('Silakan login.');
  const clientId = PropertiesService.getScriptProperties().getProperty('OAUTH_CLIENT_ID');
  if (!clientId) throw new Error('Server belum disiapkan: script property OAUTH_CLIENT_ID belum diisi.');
  const key = 'tok:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, tok));
  const cache = CacheService.getScriptCache(), hit = cache.get(key);
  if (hit) return hit;
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(tok),
    { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Login sudah kedaluwarsa. Silakan login lagi.');
  const t = JSON.parse(res.getContentText()), now = Math.floor(Date.now() / 1000), exp = Number(t.exp) || 0;
  if (t.aud !== clientId) throw new Error('Login untuk aplikasi lain.');
  if (['accounts.google.com', 'https://accounts.google.com'].indexOf(t.iss) < 0) throw new Error('Login tidak valid.');
  if (String(t.email_verified) !== 'true' || !t.email) throw new Error('Email Google belum terverifikasi.');
  if (exp <= now + 30) throw new Error('Login sudah kedaluwarsa. Silakan login lagi.');
  const email = String(t.email).toLowerCase();
  cache.put(key, email, Math.min(exp - now - 30, 3000));
  return email;
}
// Tab Users di sheet MTN: A Email (judul di baris 1). Disimpan sementara 5 menit.
function isAllowed_(email) {
  email = String(email || '').toLowerCase();
  if (!email) return false;
  if (email === String(Session.getEffectiveUser().getEmail()).toLowerCase()) return true;
  const cache = CacheService.getScriptCache();
  let list = cache.get('users');
  if (list === null) {
    const sh = ss_().getSheetByName('Users');
    const n = sh ? sh.getLastRow() - 1 : 0;
    list = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0]).trim().toLowerCase()).filter(String).join('\n') : '';
    cache.put('users', list, 300);
  }
  return list.split('\n').indexOf(email) >= 0;
}

// Jalankan sekali dari editor Apps Script (pilih testSetup, klik Run, izinkan semua).
function testSetup() {
  const out = [];
  const cid = PropertiesService.getScriptProperties().getProperty('OAUTH_CLIENT_ID');
  out.push('OAUTH_CLIENT_ID: ' + (cid ? 'OK (' + cid.slice(0, 12) + '...)' : 'BELUM DIISI'));
  try {
    const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=test', { muteHttpExceptions: true });
    out.push('Cek login Google: OK (HTTP ' + r.getResponseCode() + ')');
  } catch (e) { out.push('Cek login Google: GAGAL ' + e.message); }
  try { const d = getData(); out.push('Baca logbook: OK (' + d.machines.length + ' mesin, ' + d.rows.length + ' catatan)'); }
  catch (e) { out.push('Baca logbook: GAGAL ' + e.message); }
  const sh = ss_().getSheetByName('Users');
  out.push('Tab Users: ' + (sh ? Math.max(sh.getLastRow() - 1, 0) + ' email' : 'TIDAK ADA (hanya pemilik yang bisa login)'));
  out.push('Pemilik: ' + Session.getEffectiveUser().getEmail());
  Logger.log(out.join('\n'));
  return out.join('\n');
}
