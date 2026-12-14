/**
 * AktivaLog — backend Google Apps Script
 * Pasang di: Google Sheet "WRH - AktivaLog Database" > Extensions > Apps Script
 * Lalu jalankan fungsi setup() sekali, kemudian Deploy > New deployment > Web app
 *   Execute as: Me   |   Who has access: Anyone
 */

var TZ = 'Asia/Jakarta';
var SHEET_MASTER = 'Uraian';
var SHEET_LOG = 'Log';
var SHEET_STAFF = 'Karyawan';

var LOG_HEADERS = ['ID', 'Dibuat', 'Tanggal', 'Nama', 'Shift', 'Jenis', 'Kategori', 'Sub Kategori',
  'Deskripsi', 'Qty', 'Satuan Qty', 'Jml Dokumen', 'Satuan Dokumen', 'Mulai', 'Selesai',
  'Durasi (menit)', 'Status', 'Catatan', '_mulaiMs', '_selesaiMs', 'Master No'];
var STAFF_HEADERS = ['Nama', 'Jabatan', 'PIN', 'Aktif'];

/** Jalankan sekali dari editor Apps Script untuk membuat tab Log & Karyawan. */
function setup() {
  var ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone(TZ);
  var log = ss.getSheetByName(SHEET_LOG) || ss.insertSheet(SHEET_LOG);
  if (log.getLastRow() === 0) {
    log.getRange(1, 1, 1, LOG_HEADERS.length).setValues([LOG_HEADERS])
      .setFontWeight('bold').setBackground('#2A2A2E').setFontColor('#FFFFFF');
    log.setFrozenRows(1);
    // simpan tanggal/jam/ID sebagai teks agar tidak dikonversi otomatis oleh Sheets
    ['A:C', 'N:O', 'S:U'].forEach(function (a) { log.getRange(a).setNumberFormat('@'); });
    log.hideColumns(19, 3);
    log.setTabColor('#FF6B45');
  }
  var staff = ss.getSheetByName(SHEET_STAFF) || ss.insertSheet(SHEET_STAFF);
  if (staff.getLastRow() === 0) {
    staff.getRange(1, 1, 1, STAFF_HEADERS.length).setValues([STAFF_HEADERS])
      .setFontWeight('bold').setBackground('#2A2A2E').setFontColor('#FFFFFF');
    staff.getRange('C:C').setNumberFormat('@');
    var tim = [
      ['Khairul Munadi', 'Staff Gudang', '', 'Ya'],
      ['Muhammad Kardi', 'Staff Gudang', '', 'Ya'],
      ['M Zahrul Irfan', 'Staff Gudang', '', 'Ya'],
      ['Ramadhana', 'Staff Gudang', '', 'Ya'],
      ['Reza Mardiansayah Arip Pangestu', 'Staff Gudang', '', 'Ya'],
      ['Moh Khuzaimi', 'Staff Gudang', '', 'Ya'],
      ['Apri Firdaus', 'Staff Gudang', '', 'Ya'],
      ['Andi Swandana', 'Staff Gudang', '', 'Ya'],
      ['Yurdanis', 'Staff Gudang', '', 'Ya'],
      ['Khairul Liza Ramadhana', 'Staff Gudang', '', 'Ya']
    ];
    staff.getRange(2, 1, tim.length, 4).setValues(tim);
    staff.setFrozenRows(1);
    staff.setTabColor('#22C55E');
  }
}

/* ---------------- HTTP ---------------- */

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    switch (p.action) {
      case 'bootstrap': return json_({ ok: true, master: getMaster_(), staff: getStaff_() });
      case 'logs': return json_({ ok: true, logs: getLogs_(p) });
      default: return json_({ ok: true, app: 'AktivaLog', time: now_() });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.action === 'login') return json_(login_(body));
    checkAuth_(body.nama, body.pin);
    lock.waitLock(20000);
    switch (body.action) {
      case 'add': return json_({ ok: true, log: addLog_(body, 'Selesai') });
      case 'start': return json_({ ok: true, log: addLog_(body, 'Berjalan') });
      case 'finish': return json_({ ok: true, log: finishLog_(body) });
      case 'cancel': return json_({ ok: true, log: setStatus_(body, 'Batal') });
      default: throw new Error('Aksi tidak dikenal');
    }
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* ---------------- Master & staff ---------------- */

function getMaster_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_MASTER);
  var rows = sh.getRange(3, 1, Math.max(sh.getLastRow() - 2, 1), 9).getDisplayValues();
  return rows.filter(function (r) { return r[2]; }).map(function (r) {
    return {
      no: r[0], jenis: r[1].trim(), kategori: r[2].trim(), sub: r[3].trim(), deskripsi: r[4].trim(),
      satuanQty: clean_(r[6]), satuanDok: clean_(r[8])
    };
  });
}

function getStaff_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_STAFF);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 4).getDisplayValues()
    .filter(function (r) { return r[0] && !/^(tidak|no|n|false)$/i.test(r[3]); })
    .map(function (r) { return { nama: r[0].trim(), jabatan: r[1], pakaiPin: !!String(r[2]).trim() }; });
}

function staffRow_(nama) {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_STAFF);
  if (!sh || sh.getLastRow() < 2) return null;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 4).getDisplayValues();
  for (var i = 0; i < rows.length; i++) if (rows[i][0].trim() === String(nama).trim()) return rows[i];
  return null;
}

function checkAuth_(nama, pin) {
  var r = staffRow_(nama);
  if (!r) throw new Error('Nama tidak terdaftar di tab Karyawan');
  if (String(r[2]).trim() && String(r[2]).trim() !== String(pin || '').trim()) throw new Error('PIN salah');
}

function login_(b) {
  checkAuth_(b.nama, b.pin);
  return { ok: true, nama: b.nama };
}

/* ---------------- Log ---------------- */

function logSheet_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_LOG);
  if (!sh) { setup(); sh = SpreadsheetApp.getActive().getSheetByName(SHEET_LOG); }
  return sh;
}

function addLog_(b, status) {
  var sh = logSheet_();
  var mulaiMs = Number(b.mulaiMs) || Date.now();
  var selesaiMs = status === 'Selesai' ? (Number(b.selesaiMs) || Date.now()) : '';
  var id = Utilities.getUuid().slice(0, 8);
  var row = [
    id, now_(), fmt_(mulaiMs, 'yyyy-MM-dd'), b.nama, b.shift || '', b.jenis || '', b.kategori || '',
    b.sub || '', b.deskripsi || '', num_(b.qty), b.satuanQty || '', num_(b.dok), b.satuanDok || '',
    fmt_(mulaiMs, 'HH:mm'), selesaiMs ? fmt_(selesaiMs, 'HH:mm') : '',
    selesaiMs ? Math.max(0, Math.round((selesaiMs - mulaiMs) / 60000)) : '',
    status, b.catatan || '', String(mulaiMs), selesaiMs ? String(selesaiMs) : '', b.no || ''
  ];
  sh.appendRow(row);
  return rowToObj_(row);
}

function findRow_(id) {
  var sh = logSheet_();
  var last = sh.getLastRow();
  if (last < 2) throw new Error('Data tidak ditemukan');
  var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
  for (var i = ids.length - 1; i >= 0; i--) if (ids[i][0] === id) return i + 2;
  throw new Error('Data tidak ditemukan');
}

function finishLog_(b) {
  var sh = logSheet_();
  var r = findRow_(b.id);
  var row = sh.getRange(r, 1, 1, LOG_HEADERS.length).getDisplayValues()[0];
  if (row[3] !== b.nama) throw new Error('Hanya pemilik aktivitas yang bisa menyelesaikan');
  var selesaiMs = Number(b.selesaiMs) || Date.now();
  var mulaiMs = Number(row[18]) || selesaiMs;
  if (b.qty !== undefined && b.qty !== '') row[9] = num_(b.qty);
  if (b.satuanQty) row[10] = b.satuanQty;
  if (b.dok !== undefined && b.dok !== '') row[11] = num_(b.dok);
  if (b.satuanDok) row[12] = b.satuanDok;
  if (b.catatan) row[17] = b.catatan;
  row[14] = fmt_(selesaiMs, 'HH:mm');
  row[15] = Math.max(0, Math.round((selesaiMs - mulaiMs) / 60000));
  row[16] = 'Selesai';
  row[19] = String(selesaiMs);
  sh.getRange(r, 1, 1, row.length).setValues([row]);
  return rowToObj_(row);
}

function setStatus_(b, status) {
  var sh = logSheet_();
  var r = findRow_(b.id);
  var row = sh.getRange(r, 1, 1, LOG_HEADERS.length).getDisplayValues()[0];
  if (row[3] !== b.nama) throw new Error('Hanya pemilik aktivitas yang bisa mengubah');
  sh.getRange(r, 17).setValue(status);
  row[16] = status;
  return rowToObj_(row);
}

function getLogs_(p) {
  var sh = logSheet_();
  var last = sh.getLastRow();
  if (last < 2) return [];
  var start = Math.max(2, last - 3000); // batas baca agar tetap cepat
  var rows = sh.getRange(start, 1, last - start + 1, LOG_HEADERS.length).getDisplayValues();
  var from = p.from || p.date || fmt_(Date.now(), 'yyyy-MM-dd');
  var to = p.to || p.date || from;
  return rows.map(rowToObj_).filter(function (o) {
    return o.tanggal >= from && o.tanggal <= to && (!p.nama || o.nama === p.nama) && o.status !== 'Batal';
  });
}

function rowToObj_(r) {
  return {
    id: r[0], dibuat: r[1], tanggal: r[2], nama: r[3], shift: r[4], jenis: r[5], kategori: r[6], sub: r[7],
    deskripsi: r[8], qty: r[9], satuanQty: r[10], dok: r[11], satuanDok: r[12], mulai: r[13], selesai: r[14],
    durasi: r[15], status: r[16], catatan: r[17], mulaiMs: Number(r[18]) || 0, selesaiMs: Number(r[19]) || 0, no: r[20]
  };
}

/* ---------------- helpers ---------------- */

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fmt_(ms, f) { return Utilities.formatDate(new Date(Number(ms)), TZ, f); }
function now_() { return fmt_(Date.now(), 'yyyy-MM-dd HH:mm:ss'); }
function num_(v) { return v === '' || v === null || v === undefined || isNaN(Number(v)) ? '' : Number(v); }
function clean_(v) { v = String(v || '').trim(); return v === '-' ? '' : v; }
