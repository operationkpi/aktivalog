/* AktivaLog — frontend (vanilla JS, tanpa build step) */
(function () {
  'use strict';
  const CFG = window.AKTIVALOG_CONFIG || {};
  const API = (CFG.API_URL || '').trim();
  const DEMO = !API;
  const LS = { user: 'aktivalog.user', demoLogs: 'aktivalog.demo.logs' };

  /* ---------- data demo (salinan tab "Uraian") ---------- */
  const DEMO_MASTER = [
    [1,'Operasi','BONGKAR BARANG','KANZLER','Proses Bongkar Barang dari Supplier','PCS/BOX/CTN/KARUNG',''],
    [2,'Operasi','BONGKAR BARANG','BELFOODS','Proses Bongkar Barang dari Supplier','PCS/BOX/CTN/KARUNG',''],
    [3,'Operasi','BONGKAR BARANG','JAPFA','Proses Bongkar Barang dari Supplier','PCS/BOX/CTN/KARUNG',''],
    [4,'Operasi','BONGKAR BARANG','MAWAS','Proses Bongkar Barang dari Supplier','PCS/BOX/CTN/KARUNG',''],
    [5,'Operasi','BONGKAR BARANG','MAWAS GF UHT','Proses Bongkar Barang dari Supplier','PCS/BOX/CTN/KARUNG',''],
    [6,'Operasi','BONGKAR BARANG','AYAM','Proses Bongkar Barang dari Supplier','PCS/BOX/CTN/KARUNG',''],
    [7,'Operasi','BONGKAR BARANG','LAINNYA','Proses Bongkar Barang dari Supplier','PCS/BOX/CTN/KARUNG',''],
    [8,'Operasi','PICKING BARANG','Barang Permintaan SO','Pengambilan barang Oleh PIC Gudang berdasarkan Brand','PCS/BOX/CTN/KARUNG',''],
    [9,'Operasi','PICKING BARANG','Barang Non- SO','Pengambilan barang berdasarkan Permintaan Barang','PCS/BOX/CTN/KARUNG',''],
    [10,'Operasi & Administrasi','PACKING BARANG','Packing Barang SO','Packing Barang sesuai SO yang dipegang','PCS/BOX/CTN/KARUNG','SO/DO/INV/UNIT'],
    [11,'Operasi & Administrasi','PACKING BARANG','Packing Barang Non-SO','Packing Barang pindah gudang ke cabang atau pesanan khusus','PCS/BOX/CTN/KARUNG','SO/DO/INV/UNIT'],
    [12,'Operasi & Administrasi','RECEIVING BARANG RETUR LOGISTIK','Good Stok','Receiving dengan INV dan Form','PCS/BOX/CTN/KARUNG','SO/DO/INV/UNIT'],
    [13,'Operasi & Administrasi','RECEIVING BARANG RETUR LOGISTIK','Bad Stock','Receiving dengan Form Retur','PCS/BOX/CTN/KARUNG','SO/DO/INV/UNIT'],
    [14,'Operasi & Administrasi','STOCK OPNAME','By Principal','Pengecekan Fisik Vs Sistem','PCS/BOX/CTN/KARUNG','SO/DO/INV/UNIT'],
    [15,'Operasi & Administrasi','STOCK OPNAME','By Storage','Pengecekan Fisik Vs Sistem','PCS/BOX/CTN/KARUNG','SO/DO/INV/UNIT'],
    [16,'Operasi & Administrasi','PERAPIHAN GUDANG','','Relayouting dan penataan kembali barang gudang','PCS/BOX/CTN/KARUNG','SO/DO/INV/UNIT'],
    [17,'Operasi','TREATMENT BAD STOCK','','Memisahkan isi dalam dari kemasan BS','PCS/BOX/CTN/KARUNG','SO/DO/INV/UNIT'],
    [18,'Kebersihan','GENERAL CLEANING','','Membersihkan area gudang','','SO/DO/INV/UNIT'],
    [19,'Administrasi','PROSES DO','','Input DO/Surat Jalan berdasarkan SO yang telah disiapkan','','SO/DO/INV/UNIT'],
    [20,'Administrasi','INPUT PENERIMAAN BARANG','','Input Penerimaan barang berdasarkan fisik yang diterima','','SO/DO/INV/UNIT'],
    [21,'Administrasi','KONSOLIDASI RETUR KE GUDANG','','Penginputan form yang akan diserahkan kepada finance','','SO/DO/INV/UNIT'],
    [22,'Administrasi','HAPUS DO','','Hapus DO sesuai pengajuan hapus INV yang sudah dihapus','','SO/DO/INV/UNIT'],
    [23,'Administrasi','INPUT PEMINDAHAN BARANG','','Pemindahan barang atas permintaan daerah','','SO/DO/INV/UNIT']
  ].map(r => ({ no: String(r[0]), jenis: r[1], kategori: r[2], sub: r[3], deskripsi: r[4], satuanQty: r[5], satuanDok: r[6] }));
  const DEMO_STAFF = ["Khairul Munadi", "Muhammad Kardi", "M Zahrul Irfan", "Ramadhana", "Reza Mardiansayah Arip Pangestu", "Moh Khuzaimi", "Apri Firdaus", "Andi Swandana", "Yurdanis", "Khairul Liza Ramadhana"].map(nama => ({ nama, jabatan: 'Staff Gudang', pakaiPin: false }));

  /* ---------- helpers ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const today = () => ymd(new Date());
  const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const fmtDur = m => { m = Number(m) || 0; return m >= 60 ? `${Math.floor(m / 60)}j ${m % 60}m` : `${m}m`; };
  const fmtTimer = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`; };
  const initials = n => String(n).split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const units = s => String(s || '').split('/').map(x => x.trim()).filter(Boolean);
  const autoShift = () => { const h = new Date().getHours(); return h >= 6 && h < 14 ? 'Pagi' : h >= 14 && h < 22 ? 'Siang' : 'Malam'; };
  const timeToMs = (dateStr, t) => new Date(`${dateStr}T${t}:00`).getTime();

  function toast(msg, type = 'ok') {
    const t = $('#toast'); t.className = `toast ${type}`; t.textContent = msg;
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- icons ---------- */
  const P = {
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    hand: '<path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.5 14a1.6 1.6 0 0 1 2.6-1.8L7 13.5"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12l2 2 4-4"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    recycle: '<path d="M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7L7.5 9M11 19h8.2a1.8 1.8 0 0 0 1.6-2.7L19 13M14 16l-3 3 3 3M8.3 6.6l1.9-3.3a1.8 1.8 0 0 1 3.1 0L17.5 10M13.4 10h4.1V5.9"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    keyb: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>',
    swap: '<path d="M17 3l4 4-4 4M21 7H7M7 21l-4-4 4-4M3 17h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    chart: '<path d="M3 3v18h18M8 17V11M13 17V7M18 17v-4"/>',
    home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'
  };
  const ic = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.box}</svg>`;
  function catIcon(k) {
    k = k.toUpperCase();
    if (k.includes('BONGKAR')) return 'truck';
    if (k.includes('PICKING')) return 'hand';
    if (k.includes('PACKING')) return 'box';
    if (k.includes('RETUR LOG') || k.includes('RECEIVING')) return 'undo';
    if (k.includes('OPNAME')) return 'clip';
    if (k.includes('PERAPIHAN')) return 'grid';
    if (k.includes('TREATMENT')) return 'recycle';
    if (k.includes('CLEANING')) return 'spark';
    if (k.includes('HAPUS')) return 'trash';
    if (k.includes('KONSOLIDASI')) return 'layers';
    if (k.includes('PEMINDAHAN')) return 'swap';
    if (k.includes('PENERIMAAN')) return 'keyb';
    if (k.includes('DO')) return 'file';
    return 'box';
  }

  /* ---------- API ---------- */
  const demoLogs = () => JSON.parse(localStorage.getItem(LS.demoLogs) || '[]');
  const saveDemo = l => localStorage.setItem(LS.demoLogs, JSON.stringify(l));
  const api = {
    async get(params) {
      if (DEMO) return demoGet(params);
      const r = await fetch(`${API}?${new URLSearchParams(params)}`);
      const j = await r.json(); if (!j.ok) throw new Error(j.error); return j;
    },
    async post(action, data) {
      const body = { action, nama: state.user?.nama, pin: state.user?.pin, ...data };
      if (DEMO) return demoPost(body);
      const r = await fetch(API, { method: 'POST', body: JSON.stringify(body) }); // text/plain → tanpa preflight CORS
      const j = await r.json(); if (!j.ok) throw new Error(j.error); return j;
    }
  };
  function demoGet(p) {
    if (p.action === 'bootstrap') return { ok: true, master: DEMO_MASTER, staff: DEMO_STAFF };
    const from = p.from || p.date, to = p.to || p.date;
    return { ok: true, logs: demoLogs().filter(o => o.tanggal >= from && o.tanggal <= to && (!p.nama || o.nama === p.nama) && o.status !== 'Batal') };
  }
  function demoPost(b) {
    const logs = demoLogs();
    if (b.action === 'login') return { ok: true };
    if (b.action === 'add' || b.action === 'start') {
      const m = Number(b.mulaiMs) || Date.now(), s = b.action === 'add' ? (Number(b.selesaiMs) || Date.now()) : 0;
      const o = { id: Math.random().toString(16).slice(2, 10), tanggal: ymd(new Date(m)), nama: b.nama, shift: b.shift, jenis: b.jenis, kategori: b.kategori, sub: b.sub, deskripsi: b.deskripsi,
        qty: b.qty, satuanQty: b.satuanQty, dok: b.dok, satuanDok: b.satuanDok, mulai: hm(new Date(m)), selesai: s ? hm(new Date(s)) : '',
        durasi: s ? Math.round((s - m) / 60000) : '', status: s ? 'Selesai' : 'Berjalan', catatan: b.catatan, mulaiMs: m, selesaiMs: s, no: b.no };
      logs.push(o); saveDemo(logs); return { ok: true, log: o };
    }
    const o = logs.find(x => x.id === b.id); if (!o) throw new Error('Data tidak ditemukan');
    if (b.action === 'finish') {
      const s = Number(b.selesaiMs) || Date.now();
      Object.assign(o, { qty: b.qty !== '' ? b.qty : o.qty, satuanQty: b.satuanQty || o.satuanQty, dok: b.dok !== '' ? b.dok : o.dok, satuanDok: b.satuanDok || o.satuanDok,
        catatan: b.catatan || o.catatan, selesai: hm(new Date(s)), selesaiMs: s, durasi: Math.max(0, Math.round((s - o.mulaiMs) / 60000)), status: 'Selesai' });
    }
    if (b.action === 'cancel') o.status = 'Batal';
    saveDemo(logs); return { ok: true, log: o };
  }

  /* ---------- state ---------- */
  const state = {
    master: [], staff: [], groups: [],
    user: JSON.parse(localStorage.getItem(LS.user) || 'null'),
    view: 'catat', jenis: 'Semua', q: '',
    myLogs: [], histDate: today(), histScope: 'saya', histLogs: [],
    dashRange: 'hari', dashLogs: []
  };

  function buildGroups(master) {
    const map = new Map();
    master.forEach(m => {
      if (!map.has(m.kategori)) map.set(m.kategori, { kategori: m.kategori, jenis: m.jenis, deskripsi: m.deskripsi, items: [] });
      map.get(m.kategori).items.push(m);
    });
    return [...map.values()];
  }
  const jenisList = () => ['Semua', ...new Set(state.master.flatMap(m => m.jenis.split('&').map(s => s.trim())))];

  /* ---------- boot ---------- */
  async function boot() {
    $('#app').innerHTML = `<div class="loading"><div class="spin"></div><span>Memuat AktivaLog…</span></div>`;
    try {
      const j = await api.get({ action: 'bootstrap' });
      state.master = j.master; state.staff = j.staff; state.groups = buildGroups(j.master);
    } catch (e) {
      $('#app').innerHTML = `<div class="loading"><span>Gagal memuat data: ${esc(e.message)}</span><button class="btn btn-primary" onclick="location.reload()">Coba lagi</button></div>`;
      return;
    }
    state.user ? showMain() : renderLogin();
  }

  /* ---------- login ---------- */
  function renderLogin() {
    let shift = autoShift();
    $('#app').innerHTML = `
      <div class="login"><div class="card">
        <div class="logo"><img src="assets/icon.svg" alt=""><div class="name">Aktiva<span>Log</span></div><p>${esc(CFG.TAGLINE || '')}</p></div>
        ${DEMO ? '<div class="banner">Mode demo — data hanya tersimpan di browser ini.</div>' : ''}
        <div class="field"><label>Nama</label>
          <select class="input" id="lg-nama"><option value="">Pilih nama…</option>
          ${state.staff.map(s => `<option value="${esc(s.nama)}" data-pin="${s.pakaiPin ? 1 : 0}">${esc(s.nama)}${s.jabatan ? ' · ' + esc(s.jabatan) : ''}</option>`).join('')}
          </select></div>
        <div class="field hidden" id="lg-pin-wrap"><label>PIN</label><input class="input" id="lg-pin" type="password" inputmode="numeric" maxlength="6" placeholder="••••"></div>
        <div class="field"><label>Shift</label><div class="chips" id="lg-shift">
          ${['Pagi', 'Siang', 'Malam'].map(s => `<button class="chip ${s === shift ? 'on' : ''}" data-v="${s}">${s}</button>`).join('')}</div></div>
        <button class="btn btn-primary btn-block" id="lg-go">Masuk</button>
        ${state.staff.length ? '' : '<p class="sub" style="margin-top:14px;text-align:center">Belum ada nama di tab <b>Karyawan</b>.</p>'}
      </div></div>`;
    $('#lg-nama').onchange = e => $('#lg-pin-wrap').classList.toggle('hidden', e.target.selectedOptions[0]?.dataset.pin !== '1');
    $$('#lg-shift .chip').forEach(b => b.onclick = () => { shift = b.dataset.v; $$('#lg-shift .chip').forEach(x => x.classList.toggle('on', x === b)); });
    $('#lg-go').onclick = async () => {
      const nama = $('#lg-nama').value, pin = $('#lg-pin').value;
      if (!nama) return toast('Pilih nama dulu', 'err');
      const btn = $('#lg-go'); btn.disabled = true; btn.innerHTML = '<div class="spin"></div>';
      try {
        state.user = { nama, pin, shift };
        await api.post('login', {});
        localStorage.setItem(LS.user, JSON.stringify(state.user));
        showMain();
      } catch (e) { state.user = null; toast(e.message, 'err'); btn.disabled = false; btn.textContent = 'Masuk'; }
    };
  }

  /* ---------- main shell ---------- */
  async function showMain() { renderShell(); await refresh(); }
  async function refresh() {
    try {
      if (state.view === 'catat') { state.myLogs = (await api.get({ action: 'logs', date: today(), nama: state.user.nama })).logs; }
      if (state.view === 'riwayat') { state.histLogs = (await api.get({ action: 'logs', date: state.histDate, nama: state.histScope === 'saya' ? state.user.nama : '' })).logs; }
      if (state.view === 'dashboard') {
        const days = { hari: 0, minggu: 6, bulan: 29 }[state.dashRange];
        state.dashLogs = (await api.get({ action: 'logs', from: addDays(today(), -days), to: today() })).logs;
      }
    } catch (e) { toast('Gagal memuat: ' + e.message, 'err'); }
    renderView();
  }

  function renderShell() {
    const u = state.user;
    $('#app').innerHTML = `
      <div class="shell">
        <div class="topbar">
          <div class="brand"><img src="assets/icon.svg" alt=""><span>Aktiva<span class="log">Log</span></span></div>
          <button class="who" id="who"><span>${esc(u.nama)} · ${esc(u.shift)}</span><span class="avatar">${esc(initials(u.nama))}</span></button>
        </div>
        ${DEMO ? '<div class="banner">Mode demo — sambungkan ke Google Sheet dengan mengisi <b>API_URL</b> di config.js.</div>' : ''}
        <div id="view"><div class="loading"><div class="spin"></div></div></div>
      </div>
      <nav class="nav">
        ${[['catat', 'home', 'Catat'], ['riwayat', 'list', 'Riwayat'], ['dashboard', 'chart', 'Dashboard']].map(([v, i, l]) =>
          `<button data-v="${v}" class="${state.view === v ? 'on' : ''}" title="${l}" aria-label="${l}">${ic(i, 22)}<small>${l}</small></button>`).join('')}
      </nav>`;
    $$('.nav button').forEach(b => b.onclick = () => { state.view = b.dataset.v; $$('.nav button').forEach(x => x.classList.toggle('on', x === b)); $('#view').innerHTML = '<div class="loading"><div class="spin"></div></div>'; refresh(); });
    $('#who').onclick = openProfile;
  }

  function renderView() {
    const v = $('#view'); if (!v) return;
    if (state.view === 'catat') v.innerHTML = viewCatat();
    if (state.view === 'riwayat') v.innerHTML = viewRiwayat();
    if (state.view === 'dashboard') v.innerHTML = viewDashboard();
    bindView();
  }

  /* ---------- view: catat ---------- */
  function itemCard(o, opts = {}) {
    const running = o.status === 'Berjalan';
    const meta = [];
    if (o.qty !== '' && o.qty != null) meta.push(`${o.qty} ${o.satuanQty || ''}`);
    if (o.dok !== '' && o.dok != null) meta.push(`${o.dok} ${o.satuanDok || 'dok'}`);
    if (!running) meta.push(`${o.mulai}–${o.selesai}`);
    if (opts.showName) meta.push(o.nama);
    if (o.catatan) meta.push('📝 ' + o.catatan);
    return `<div class="item ${running ? 'running' : ''}">
      <span class="dot"></span>
      <div class="right">${running ? `<div class="timer" data-start="${o.mulaiMs}">${fmtTimer(Date.now() - o.mulaiMs)}</div>` : `<span class="badge ok">${fmtDur(o.durasi)}</span>`}</div>
      <div class="t">${esc(o.kategori)}</div>
      <div class="s">${esc(o.sub || o.jenis)}${opts.showDate ? ' · ' + esc(o.tanggal) : ''}${running ? ' · mulai ' + esc(o.mulai) : ''}</div>
      ${meta.length ? `<div class="meta">${meta.map(m => `<span>${esc(m)}</span>`).join('')}</div>` : ''}
      ${running && opts.actions ? `<div class="actions"><button class="btn btn-primary btn-sm" data-finish="${esc(o.id)}">Selesai</button><button class="btn btn-ghost btn-sm" data-cancel="${esc(o.id)}">Batalkan</button></div>` : ''}
    </div>`;
  }

  function viewCatat() {
    const mine = state.myLogs;
    const running = mine.filter(o => o.status === 'Berjalan');
    const done = mine.filter(o => o.status === 'Selesai');
    const mins = done.reduce((a, o) => a + (Number(o.durasi) || 0), 0);
    const q = state.q.toLowerCase();
    const groups = state.groups.filter(g => (state.jenis === 'Semua' || g.jenis.includes(state.jenis)) &&
      (!q || [g.kategori, g.deskripsi, ...g.items.map(i => i.sub)].join(' ').toLowerCase().includes(q)));
    return `
      <div class="stats">
        <div class="stat accent"><b>${done.length}</b><small>Selesai hari ini</small></div>
        <div class="stat"><b>${fmtDur(mins)}</b><small>Total durasi</small></div>
        <div class="stat"><b>${running.length}</b><small>Sedang berjalan</small></div>
      </div>
      <div class="home">
        <div class="card a-pick">
          <h2>Catat aktivitas</h2><p class="sub">Pilih pekerjaan yang sedang / sudah kamu kerjakan.</p>
          <div class="search"><input class="input" id="q" placeholder="Cari aktivitas, brand, supplier…" value="${esc(state.q)}">${ic('search', 18)}</div>
          <div class="chips scroll" style="margin-bottom:14px">${jenisList().map(j => `<button class="chip ${state.jenis === j ? 'on' : ''}" data-jenis="${esc(j)}">${esc(j)}</button>`).join('')}</div>
          <div class="cats">${groups.map(g => `
            <button class="cat" data-kat="${esc(g.kategori)}">
              <span class="ico">${ic(catIcon(g.kategori))}</span>
              <b>${esc(g.kategori)}</b>
              <small>${g.items.length > 1 || g.items[0].sub ? g.items.length + ' pilihan' : esc(g.jenis)}</small>
            </button>`).join('') || '<div class="empty" style="grid-column:1/-1">Tidak ada aktivitas yang cocok.</div>'}</div>
        </div>
        <div class="a-run">
          <div class="section-title"><h3>Sedang berjalan</h3><span>${running.length} aktivitas</span></div>
          <div class="list">${running.map(o => itemCard(o, { actions: true })).join('') || '<div class="empty">Tidak ada aktivitas berjalan.<br>Pilih aktivitas lalu tekan <b>Mulai</b>.</div>'}</div>
        </div>
        <div class="a-done">
          <div class="section-title"><h3>Selesai hari ini</h3><span>${done.length}</span></div>
          <div class="list">${done.slice().reverse().map(o => itemCard(o)).join('') || '<div class="empty">Belum ada.</div>'}</div>
        </div>
      </div>`;
  }

  /* ---------- view: riwayat ---------- */
  function viewRiwayat() {
    const l = state.histLogs.slice().sort((a, b) => b.mulaiMs - a.mulaiMs);
    return `<div class="card">
      <h2>Riwayat aktivitas</h2><p class="sub">${l.length} catatan pada ${esc(state.histDate)}</p>
      <div class="row" style="margin-bottom:14px;align-items:center">
        <input type="date" class="input" id="h-date" value="${esc(state.histDate)}" max="${today()}">
        <div class="seg" style="margin:0">${[['saya', 'Saya'], ['tim', 'Semua tim']].map(([v, t]) => `<button data-scope="${v}" class="${state.histScope === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      </div>
      <div class="list">${l.map(o => itemCard(o, { showName: state.histScope === 'tim', actions: o.nama === state.user.nama })).join('') || '<div class="empty">Tidak ada catatan.</div>'}</div>
    </div>`;
  }

  /* ---------- view: dashboard ---------- */
  function viewDashboard() {
    const L = state.dashLogs;
    const done = L.filter(o => o.status === 'Selesai');
    const running = L.filter(o => o.status === 'Berjalan');
    const mins = done.reduce((a, o) => a + (Number(o.durasi) || 0), 0);
    const qty = done.reduce((a, o) => a + (Number(o.qty) || 0), 0);
    const people = new Set(L.map(o => o.nama));
    const byCat = {}; done.forEach(o => { const c = byCat[o.kategori] ||= { n: 0, m: 0, q: 0 }; c.n++; c.m += Number(o.durasi) || 0; c.q += Number(o.qty) || 0; });
    const cats = Object.entries(byCat).sort((a, b) => b[1].m - a[1].m);
    const maxM = Math.max(1, ...cats.map(c => c[1].m));
    const byP = {}; done.forEach(o => { const p = byP[o.nama] ||= { n: 0, m: 0, q: 0, d: 0 }; p.n++; p.m += Number(o.durasi) || 0; p.q += Number(o.qty) || 0; p.d += Number(o.dok) || 0; });
    const ppl = Object.entries(byP).sort((a, b) => b[1].m - a[1].m);
    return `
      <div class="chips" style="margin-bottom:14px">${[['hari', 'Hari ini'], ['minggu', '7 hari'], ['bulan', '30 hari']].map(([v, t]) => `<button class="chip ${state.dashRange === v ? 'on' : ''}" data-range="${v}">${t}</button>`).join('')}</div>
      <div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">
        <div class="stat accent"><b>${done.length}</b><small>Aktivitas selesai</small></div>
        <div class="stat"><b>${fmtDur(mins)}</b><small>Total jam kerja tercatat</small></div>
        <div class="stat"><b>${qty.toLocaleString('id-ID')}</b><small>Total qty barang</small></div>
        <div class="stat"><b>${people.size}</b><small>Anggota aktif</small></div>
      </div>
      <div class="grid-2">
        <div class="card"><h2>Waktu per kategori</h2><p class="sub">Berdasarkan durasi aktivitas selesai</p>
          <div class="bars">${cats.map(([k, c]) => `<div class="bar"><div class="lbl"><span>${esc(k)}</span><span>${c.n}× · ${fmtDur(c.m)}${c.q ? ' · ' + c.q.toLocaleString('id-ID') + ' qty' : ''}</span></div><div class="track"><div class="fill" style="width:${c.m / maxM * 100}%"></div></div></div>`).join('') || '<div class="empty">Belum ada data.</div>'}</div>
        </div>
        <div>
          <div class="card" style="margin-bottom:16px"><h2>Per anggota tim</h2><p class="sub">Urut berdasarkan total durasi</p>
            ${ppl.length ? `<table class="tbl"><thead><tr><th>Nama</th><th class="n">Aktv</th><th class="n">Durasi</th><th class="n">Qty</th><th class="n">Dok</th></tr></thead><tbody>
            ${ppl.map(([n, p]) => `<tr><td>${esc(n)}</td><td class="n">${p.n}</td><td class="n">${fmtDur(p.m)}</td><td class="n">${p.q.toLocaleString('id-ID')}</td><td class="n">${p.d}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Belum ada data.</div>'}
          </div>
          <div class="section-title"><h3>Sedang berjalan (tim)</h3><span>${running.length}</span></div>
          <div class="list">${running.map(o => itemCard(o, { showName: true })).join('') || '<div class="empty">Tidak ada.</div>'}</div>
        </div>
      </div>`;
  }

  function bindView() {
    const v = $('#view');
    const q = $('#q', v);
    if (q) q.oninput = e => { state.q = e.target.value; const pos = e.target.selectionStart; renderView(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); };
    $$('[data-jenis]', v).forEach(b => b.onclick = () => { state.jenis = b.dataset.jenis; renderView(); });
    $$('[data-kat]', v).forEach(b => b.onclick = () => openForm(state.groups.find(g => g.kategori === b.dataset.kat)));
    $$('[data-finish]', v).forEach(b => b.onclick = () => openFinish(allLogs().find(o => o.id === b.dataset.finish)));
    $$('[data-cancel]', v).forEach(b => b.onclick = async () => {
      if (!confirmInline(b)) return;
      try { await api.post('cancel', { id: b.dataset.cancel }); toast('Aktivitas dibatalkan'); refresh(); } catch (e) { toast(e.message, 'err'); }
    });
    const hd = $('#h-date', v); if (hd) hd.onchange = e => { state.histDate = e.target.value || today(); refresh(); };
    $$('[data-scope]', v).forEach(b => b.onclick = () => { state.histScope = b.dataset.scope; refresh(); });
    $$('[data-range]', v).forEach(b => b.onclick = () => { state.dashRange = b.dataset.range; refresh(); });
  }
  const allLogs = () => [...state.myLogs, ...state.histLogs, ...state.dashLogs];
  function confirmInline(btn) { // klik dua kali untuk konfirmasi (tanpa dialog browser)
    if (btn.dataset.armed) return true;
    btn.dataset.armed = 1; btn.textContent = 'Yakin? Tekan lagi';
    setTimeout(() => { delete btn.dataset.armed; btn.textContent = 'Batalkan'; }, 3000);
    return false;
  }

  /* ---------- sheets (modal) ---------- */
  function openSheet(html, bind) {
    const o = document.createElement('div'); o.className = 'overlay';
    o.innerHTML = `<div class="sheet"><div class="grab"></div>${html}</div>`;
    o.onclick = e => { if (e.target === o) o.remove(); };
    document.body.appendChild(o); bind(o, () => o.remove());
  }

  function unitField(id, label, unitStr, hint, val = '', unitVal = '') {
    const us = units(unitStr); if (!us.length) return '';
    unitVal = unitVal || us[0];
    return `<div class="field" data-unitfield="${id}"><label>${label}${hint ? ` <span style="opacity:.7">· ${hint}</span>` : ''}</label>
      <div class="qty-row"><input class="input" id="${id}" type="number" inputmode="numeric" min="0" placeholder="0" value="${esc(val)}">
      <div class="stepper"><button type="button" data-step="-1">−</button><button type="button" data-step="1">+</button></div></div>
      <div class="chips" style="margin-top:8px">${us.map(u => `<button type="button" class="chip ${u === unitVal ? 'on' : ''}" data-unit="${esc(u)}">${esc(u)}</button>`).join('')}</div></div>`;
  }
  function bindUnitFields(o) {
    $$('[data-unitfield]', o).forEach(f => {
      const inp = $('input', f);
      $$('[data-step]', f).forEach(b => b.onclick = () => { inp.value = Math.max(0, (Number(inp.value) || 0) + Number(b.dataset.step)); });
      $$('[data-unit]', f).forEach(b => b.onclick = () => $$('[data-unit]', f).forEach(x => x.classList.toggle('on', x === b)));
    });
  }
  const readUnit = (o, id) => { const f = $(`[data-unitfield="${id}"]`, o); if (!f) return {}; return { v: $('input', f).value, u: $('[data-unit].on', f)?.dataset.unit || '' }; };

  function openForm(g) {
    const hasSub = g.items.length > 1 || !!g.items[0].sub;
    let item = hasSub ? null : g.items[0];
    let mode = 'timer';
    const now = new Date(), before = new Date(Date.now() - 30 * 60000);
    const body = () => {
      const it = item || g.items[0];
      return `
        <span class="tag">${esc(g.jenis)}</span>
        <h2 style="margin-top:8px">${esc(g.kategori)}</h2>
        <p class="desc">${esc((item || g.items[0]).deskripsi)}</p>
        ${hasSub ? `<div class="field"><label>Sub kategori</label><div class="chips">${g.items.map(i => `<button class="chip ${item === i ? 'on' : ''}" data-sub="${esc(i.no)}">${esc(i.sub || '—')}</button>`).join('')}</div></div>` : ''}
        <div class="seg">${[['timer', '▶ Mulai sekarang'], ['done', '✓ Sudah selesai']].map(([v, t]) => `<button data-mode="${v}" class="${mode === v ? 'on' : ''}">${t}</button>`).join('')}</div>
        ${mode === 'done' ? `<div class="row"><div class="field"><label>Jam mulai</label><input class="input" type="time" id="f-mulai" value="${hm(before)}"></div>
          <div class="field"><label>Jam selesai</label><input class="input" type="time" id="f-selesai" value="${hm(now)}"></div></div>` : ''}
        ${unitField('f-qty', 'Qty barang', it.satuanQty, mode === 'timer' ? 'boleh diisi saat selesai' : '')}
        ${unitField('f-dok', 'Jumlah dokumen', it.satuanDok, mode === 'timer' ? 'boleh diisi saat selesai' : '')}
        <div class="field"><label>Catatan (opsional)</label><textarea class="input" id="f-cat" placeholder="mis. No. SO, nama supplier, kendala…"></textarea></div>
        <div class="foot"><button class="btn btn-dark" data-close>Batal</button><button class="btn btn-primary" id="f-go">${mode === 'timer' ? 'Mulai aktivitas' : 'Simpan'}</button></div>`;
    };
    openSheet('<div id="fbody"></div>', (o, close) => {
      const draw = () => {
        const keep = { cat: $('#f-cat', o)?.value || '' };
        $('#fbody', o).innerHTML = body(); $('#f-cat', o).value = keep.cat; bindUnitFields(o);
        $$('[data-sub]', o).forEach(b => b.onclick = () => { item = g.items.find(i => i.no === b.dataset.sub); draw(); });
        $$('[data-mode]', o).forEach(b => b.onclick = () => { mode = b.dataset.mode; draw(); });
        $('[data-close]', o).onclick = close;
        $('#f-go', o).onclick = async () => {
          if (!item) return toast('Pilih sub kategori dulu', 'err');
          const q = readUnit(o, 'f-qty'), d = readUnit(o, 'f-dok');
          const data = { no: item.no, jenis: item.jenis, kategori: item.kategori, sub: item.sub, deskripsi: item.deskripsi, shift: state.user.shift,
            qty: q.v ?? '', satuanQty: q.v ? q.u : '', dok: d.v ?? '', satuanDok: d.v ? d.u : '', catatan: $('#f-cat', o).value.trim() };
          if (mode === 'done') {
            data.mulaiMs = timeToMs(today(), $('#f-mulai', o).value); data.selesaiMs = timeToMs(today(), $('#f-selesai', o).value);
            if (data.selesaiMs < data.mulaiMs) return toast('Jam selesai harus setelah jam mulai', 'err');
            if (units(item.satuanQty).length && !q.v) return toast('Isi qty barang', 'err');
          } else data.mulaiMs = Date.now();
          const btn = $('#f-go', o); btn.disabled = true; btn.innerHTML = '<div class="spin"></div>';
          try { await api.post(mode === 'timer' ? 'start' : 'add', data); close(); toast(mode === 'timer' ? 'Aktivitas dimulai' : 'Aktivitas tersimpan'); state.view = 'catat'; refresh(); }
          catch (e) { toast(e.message, 'err'); btn.disabled = false; btn.textContent = 'Coba lagi'; }
        };
      };
      draw();
    });
  }

  function openFinish(o0) {
    if (!o0) return;
    const m = state.master.find(x => x.no === String(o0.no)) || {};
    const defSel = hm(new Date());
    openSheet(`
      <span class="tag">Berjalan sejak ${esc(o0.mulai)}</span>
      <h2 style="margin-top:8px">${esc(o0.kategori)}</h2><p class="desc">${esc(o0.sub || o0.deskripsi)}</p>
      <div class="field"><label>Jam selesai</label><input class="input" type="time" id="x-sel" value="${defSel}"></div>
      ${unitField('x-qty', 'Qty barang', m.satuanQty || o0.satuanQty, '', o0.qty, o0.satuanQty)}
      ${unitField('x-dok', 'Jumlah dokumen', m.satuanDok || o0.satuanDok, '', o0.dok, o0.satuanDok)}
      <div class="field"><label>Catatan</label><textarea class="input" id="x-cat">${esc(o0.catatan || '')}</textarea></div>
      <div class="foot"><button class="btn btn-dark" data-close>Batal</button><button class="btn btn-primary" id="x-go">Selesaikan</button></div>`,
    (o, close) => {
      bindUnitFields(o); $('[data-close]', o).onclick = close;
      $('#x-go', o).onclick = async () => {
        const q = readUnit(o, 'x-qty'), d = readUnit(o, 'x-dok');
        const t = $('#x-sel', o).value;
        let selMs = t === defSel ? Date.now() : timeToMs(o0.tanggal, t);
        if (selMs < o0.mulaiMs - 3600000) selMs += 86400000; // lewat tengah malam (shift malam)
        selMs = Math.max(selMs, o0.mulaiMs);
        if (units(m.satuanQty).length && !q.v) return toast('Isi qty barang', 'err');
        const btn = $('#x-go', o); btn.disabled = true; btn.innerHTML = '<div class="spin"></div>';
        try {
          await api.post('finish', { id: o0.id, selesaiMs: selMs, qty: q.v ?? '', satuanQty: q.v ? q.u : '', dok: d.v ?? '', satuanDok: d.v ? d.u : '', catatan: $('#x-cat', o).value.trim() });
          close(); toast('Aktivitas selesai'); refresh();
        } catch (e) { toast(e.message, 'err'); btn.disabled = false; btn.textContent = 'Coba lagi'; }
      };
    });
  }

  function openProfile() {
    const u = state.user;
    openSheet(`
      <div style="display:flex;gap:12px;align-items:center;margin-bottom:18px"><span class="who" style="padding:0;background:none"><span class="avatar" style="width:46px;height:46px;font-size:16px">${esc(initials(u.nama))}</span></span>
      <div><h2>${esc(u.nama)}</h2><p class="desc" style="margin:0">${esc(state.staff.find(s => s.nama === u.nama)?.jabatan || '')}</p></div></div>
      <div class="field"><label>Shift</label><div class="chips">${['Pagi', 'Siang', 'Malam'].map(s => `<button class="chip ${s === u.shift ? 'on' : ''}" data-shift="${s}">${s}</button>`).join('')}</div></div>
      <div class="foot"><button class="btn btn-outline" id="p-out">${ic('out', 18)} Keluar</button><button class="btn btn-primary" data-close>Tutup</button></div>`,
    (o, close) => {
      $$('[data-shift]', o).forEach(b => b.onclick = () => { u.shift = b.dataset.shift; localStorage.setItem(LS.user, JSON.stringify(u)); close(); renderShell(); renderView(); });
      $('[data-close]', o).onclick = close;
      $('#p-out', o).onclick = () => { localStorage.removeItem(LS.user); state.user = null; close(); renderLogin(); };
    });
  }

  /* live timers */
  setInterval(() => $$('.timer[data-start]').forEach(t => { t.textContent = fmtTimer(Date.now() - Number(t.dataset.start)); }), 1000);
  /* refresh otomatis tiap 60 detik saat tab aktif */
  setInterval(() => { if (state.user && !document.hidden && !$('.overlay')) refresh(); }, 60000);

  boot();
})();
