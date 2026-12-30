/**
 * KENDALI Sync — sinkron dua arah spreadsheet ⇄ KENDALI (V3.4.66)
 *
 * Sheet yang disinkronkan:
 *   - PROGRESS MINGGUAN  (bobot M1–M78)  ⇄  laporan progress mingguan KENDALI
 *   - SPK VENDOR         (kolom input)   ⇄  SPK vendor/subkon KENDALI
 *   - TERMIN CLIENT      (termin & uang masuk) ⇄ termin pemasukan KENDALI
 *   - PETA KENDALI       pasangan proyek spreadsheet ⇄ KENDALI (pakai ID)
 *
 * Cara kerja:
 *   - Setiap edit di kolom input menandai barisnya (tandaiEdit, trigger onEdit).
 *   - Setiap 10 menit (sinkron): baris yang ditandai dikirim ke KENDALI, lalu
 *     perubahan dari KENDALI ditulis ke sheet. Kolom rumus tidak disentuh.
 *
 * Pasang: menu KENDALI Sync → Pasang / ganti kunci → Aktifkan sinkron otomatis.
 */
var KS = {
  BASE: 'https://kendali-natara-v2.natarakonstruksi.workers.dev',
  PROG: 'PROGRESS MINGGUAN', DATA: 'DATA PROYEK', SPK: 'SPK VENDOR', TERM: 'TERMIN CLIENT', PETA: 'PETA KENDALI',
  BUAT: '➕ Buat di KENDALI',
  ROW0: 5, PROG_LAST: 65, WEEKS: 78, PROG_COL0: 3,            // C = M1
  SPK_ID_COL: 88,                                              // CJ = ID KENDALI
  // kolom nominal termin 1–17 (Nilai cair), centang Dibayar = +1, tanggal = +2
  TERM_COLS: ['J','N','R','V','Z','AD','AH','AK','AN','AQ','AT','AW','AZ','BC','BF','BI','BL']
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('KENDALI Sync')
    .addItem('Sinkron sekarang', 'sinkron')
    .addSeparator()
    .addItem('Pasang / ganti kunci', 'pasangKunci')
    .addItem('Aktifkan sinkron otomatis', 'aktifkan')
    .addItem('Matikan sinkron otomatis', 'matikan')
    .addSeparator()
    .addItem('Kirim semua SPK VENDOR ke KENDALI (pertama kali)', 'kirimSemuaSpk')
    .addItem('Kirim semua PROGRESS MINGGUAN ke KENDALI', 'kirimSemuaProgress')
    .addItem('Kirim semua TERMIN CLIENT ke KENDALI', 'kirimSemuaTermin')
    .addItem('Lihat log sinkron', 'lihatLog')
    .addToUi();
}

/* ------------------------------ pemasangan ------------------------------ */
function pasangKunci() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Kunci sinkron KENDALI', 'Tempel kunci dari KENDALI → Backup Data → Sinkron dengan Google Spreadsheet (diawali nks_):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var k = String(r.getResponseText() || '').trim();
  if (!/^nks_[0-9a-f]{64}$/.test(k)) { ui.alert('Kunci tidak valid. Pastikan disalin utuh, diawali nks_.'); return; }
  PropertiesService.getScriptProperties().setProperty('KUNCI_SINKRON', k);
  var t = api_('GET', '/api/sync/projects');
  ui.alert('Kunci tersimpan. Terhubung ke KENDALI: ' + t.projects.length + ' proyek. Lanjutkan dengan "Aktifkan sinkron otomatis".');
}

function aktifkan() {
  matikan_(true);
  ScriptApp.newTrigger('tandaiEdit').forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
  ScriptApp.newTrigger('sinkron').timeBased().everyMinutes(10).create();
  siapkanKolomId_(); siapkanTermin_();
  sinkron();
  SpreadsheetApp.getUi().alert('Sinkron otomatis aktif (setiap 10 menit). Edit di PROGRESS MINGGUAN, SPK VENDOR & TERMIN CLIENT akan dikirim ke KENDALI, dan perubahan di KENDALI ditulis ke sheet.\n\nSPK VENDOR yang sudah ada belum dikirim. Pastikan termin yang sudah lunas sudah dicentang, lalu jalankan "Kirim semua SPK VENDOR ke KENDALI (pertama kali)".');
}
// Pasang ulang jadwal tanpa dialog (bisa dijalankan dari editor Apps Script).
function pasangUlangJadwal() {
  matikan_(true);
  ScriptApp.newTrigger('tandaiEdit').forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
  ScriptApp.newTrigger('sinkron').timeBased().everyMinutes(10).create();
  siapkanKolomId_(); siapkanTermin_(); sinkron();
}
function matikan() { matikan_(false); SpreadsheetApp.getUi().alert('Sinkron otomatis dimatikan.'); }
function matikan_(diam) {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['tandaiEdit', 'sinkron'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
}
function siapkanKolomId_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(KS.SPK);
  if (sh.getMaxColumns() < KS.SPK_ID_COL) sh.insertColumnsAfter(sh.getMaxColumns(), KS.SPK_ID_COL - sh.getMaxColumns());
  sh.getRange(4, KS.SPK_ID_COL).setValue('ID KENDALI').setNote('Diisi otomatis oleh sinkron KENDALI. Jangan diubah.');
  sh.hideColumns(KS.SPK_ID_COL);
}

/* ------------------------------ tanda edit ------------------------------ */
function tandaiEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet(), name = sh.getName();
  var r0 = e.range.getRow(), r1 = e.range.getLastRow(), c0 = e.range.getColumn(), c1 = e.range.getLastColumn();
  if (r1 < KS.ROW0) return;
  var key;
  if (name === KS.PROG) { if (c1 < KS.PROG_COL0 || c0 > KS.PROG_COL0 + KS.WEEKS - 1) return; key = 'dirtyProg'; }
  else if (name === KS.SPK) { if (c0 > 87) return; key = 'dirtySpk'; }
  else if (name === KS.TERM) { if (c0 > 17) return; key = 'dirtyTerm'; }
  else if (name === KS.PETA || name === KS.DATA) { PropertiesService.getScriptProperties().setProperty('dirtyMeta', '1'); return; }
  else return;
  var p = PropertiesService.getScriptProperties(), d = json_(p.getProperty(key), {}), now = Date.now();
  for (var r = Math.max(r0, KS.ROW0); r <= r1; r++) d[r] = now;
  p.setProperty(key, JSON.stringify(d));
}
function kirimSemuaSpk() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Kirim semua SPK VENDOR ke KENDALI?', 'Setiap baris SPK akan dicocokkan/dibuat di KENDALI (menu Pembayaran → SPK Vendor & Subkon). Termin yang BELUM dicentang lunas akan tercatat sebagai Hutang. Lanjutkan?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var sh = SpreadsheetApp.getActive().getSheetByName(KS.SPK), last = sh.getLastRow(), a = sh.getRange(KS.ROW0, 1, Math.max(0, last - KS.ROW0 + 1), 1).getValues();
  var d = {}; a.forEach(function (x, i) { if (String(x[0]).trim()) d[KS.ROW0 + i] = Date.now(); });
  PropertiesService.getScriptProperties().setProperty('dirtySpk', JSON.stringify(d));
  sinkron();
  ui.alert('Selesai. Lihat hasilnya di "Lihat log sinkron".');
}
function kirimSemuaProgress() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Kirim semua PROGRESS MINGGUAN ke KENDALI?', 'Bobot mingguan semua proyek yang cocok di KENDALI akan dibuat/diperbarui sebagai laporan progress mingguan. Lanjutkan?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var d = {}; for (var r = KS.ROW0; r <= KS.PROG_LAST; r++) d[r] = Date.now();
  PropertiesService.getScriptProperties().setProperty('dirtyProg', JSON.stringify(d));
  sinkron();
  ui.alert('Selesai. Lihat hasilnya di "Lihat log sinkron".');
}

function kirimSemuaTermin() {
  var sh = siapkanTermin_(), last = sh.getLastRow(), d = {};
  if (last >= KS.ROW0) sh.getRange(KS.ROW0, 1, last - KS.ROW0 + 1, 1).getValues().forEach(function (x, i) { if (String(x[0]).trim()) d[KS.ROW0 + i] = Date.now(); });
  PropertiesService.getScriptProperties().setProperty('dirtyTerm', JSON.stringify(d));
  sinkron(); SpreadsheetApp.getUi().alert('Selesai. Lihat hasilnya di "Lihat log sinkron".');
}

/* --------------------------------- inti --------------------------------- */
function sinkron() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return;
  var t0 = Date.now(), st = { pushed: 0, pulled: 0, errors: [] };
  try {
    var ss = SpreadsheetApp.getActive(), p = PropertiesService.getScriptProperties();
    if (!p.getProperty('KUNCI_SINKRON')) return;
    // Hemat kuota: bila tidak ada edit di sheet dan tidak ada perubahan di KENDALI, berhenti di sini (± 1 detik).
    var dirtyAny = p.getProperty('dirtyMeta') === '1' || ['dirtyProg', 'dirtySpk', 'dirtyTerm'].some(function (k) { return Object.keys(json_(p.getProperty(k), {})).length > 0; });
    var ping = api_('GET', '/api/sync/ping?since=' + encodeURIComponent(p.getProperty('lastLatest') || ''));
    if (!dirtyAny && !ping.changed) { st.idle = true; return; }
    p.deleteProperty('dirtyMeta');
    var proj = api_('GET', '/api/sync/projects').projects;
    var ctx = petaProyek_(ss, proj, st);
    sinkronProgress_(ss, p, ctx, st);
    sinkronSpk_(ss, p, ctx, st);
    sinkronTermin_(ss, p, ctx, st);
    p.setProperty('lastLatest', ping.latest || '');
  } catch (e) { st.errors.push(String(e.message || e)); }
  finally {
    lock.releaseLock();
    if (!st.idle) log_(st);
    // laporan ke KENDALI: setiap putaran yang bekerja, dan detak tiap ±20 menit saat diam (agar status "Aktif").
    var pp = PropertiesService.getScriptProperties(), lastRep = Number(pp.getProperty('lastReport') || 0);
    if (!st.idle || Date.now() - lastRep > 20 * 60000) {
      try { api_('POST', '/api/sync/laporan', { ok: !st.errors.length, pushed: st.pushed, pulled: st.pulled, errors: st.errors, seconds: Math.round((Date.now() - t0) / 1000) }); pp.setProperty('lastReport', String(Date.now())); } catch (e) {}
    }
  }
}

// Peta baris DATA PROYEK ⇄ proyek KENDALI. Urutan: pilihan manual (PETA KENDALI kolom C) → ID tersimpan (kolom E) → nama sama.
// Pilihan "➕ Buat di KENDALI" membuat proyek baru di KENDALI dari data baris DATA PROYEK.
function petaProyek_(ss, proj, st) {
  var byName = {}, byPid = {}; proj.forEach(function (x) { byPid[x.id] = x; var n = norm_(x.name); if (n && !byName[n]) byName[n] = x; });
  var dp = ss.getSheetByName(KS.DATA).getRange(KS.ROW0, 1, KS.PROG_LAST - KS.ROW0 + 1, 33).getValues();
  var tz = ss.getSpreadsheetTimeZone(), rows = {}, byId = {}, byLabelName = {}, n = KS.PROG_LAST - KS.ROW0 + 1;
  var peta = ss.getSheetByName(KS.PETA), pv = peta ? peta.getRange(4, 3, n, 3).getValues() : null, petaChg = false;
  dp.forEach(function (v, i) {
    var name = String(v[1] || '').trim(); if (!name) return;
    var row = KS.ROW0 + i, man = pv ? String(pv[i][0] || '').trim() : '', sid = pv ? String(pv[i][2] || '').trim() : '', hit = null;
    if (man === KS.BUAT) {
      try {
        var cr = api_('POST', '/api/sync/projects', { name: name, contractNo: String(v[2] || ''), startDate: tgl_(v[4], tz), client: String(v[5] || ''), location: String(v[6] || ''), contractValue: Number(v[30]) || 0, budget: Number(v[31]) || 0, endDate: tgl_(v[32], tz) });
        hit = { id: cr.id, name: name }; byPid[cr.id] = hit; pv[i][0] = ''; petaChg = true; st.pushed++;
      } catch (e) { st.errors.push('Buat proyek "' + name + '": ' + e.message); }
    }
    if (!hit && man) hit = byName[norm_(man)] || null;
    if (!hit && sid) hit = byPid[sid] || null;
    if (!hit) hit = byName[norm_(name)] || null;
    if (pv) { var want = hit ? hit.id : ''; if (pv[i][2] !== want) { pv[i][2] = want; petaChg = true; } }
    var start = v[4] instanceof Date ? Utilities.formatDate(v[4], tz, 'yyyy-MM-dd') : '';
    var info = { row: row, name: name, label: String(v[0]).trim() + ' - ' + name, start: start, projectId: hit ? hit.id : '' };
    rows[row] = info; byLabelName[norm_(name)] = info;
    if (hit && !byId[hit.id]) byId[hit.id] = info;
  });
  if (peta) {
    if (petaChg) { peta.getRange(4, 3, n, 1).setValues(pv.map(function (r) { return [r[0]]; })); peta.getRange(4, 5, n, 1).setValues(pv.map(function (r) { return [r[2]]; })); }
    var names = [KS.BUAT].concat(Object.keys(byPid).map(function (k) { return String(byPid[k].name || '').trim(); }).filter(String).sort(function (a, b) { return a.localeCompare(b); }));
    var belum = Object.keys(byPid).filter(function (k) { return !byId[k]; }).map(function (k) { return String(byPid[k].name || k); }).sort();
    var maxR = peta.getMaxRows(); if (maxR < names.length + 3) { peta.insertRowsAfter(maxR, names.length + 3 - maxR); maxR = peta.getMaxRows(); }
    var cur = peta.getRange(4, 8, maxR - 3, 1).getValues().map(function (r) { return String(r[0]); }).filter(String);
    if (cur.join('|') !== names.join('|')) { peta.getRange(4, 8, maxR - 3, 1).clearContent(); peta.getRange(4, 8, names.length, 1).setValues(names.map(function (x) { return [x]; })); }
    var curB = peta.getRange(4, 10, maxR - 3, 1).getValues().map(function (r) { return String(r[0]); }).filter(String);
    if (curB.join('|') !== belum.join('|')) { peta.getRange(4, 10, maxR - 3, 1).clearContent(); if (belum.length) peta.getRange(4, 10, belum.length, 1).setValues(belum.map(function (x) { return [x]; })); }
  }
  Object.keys(byName).forEach(function (k) { var x = byName[k]; if (!byLabelName[k]) byLabelName[k] = byId[x.id] || { row: 0, name: x.name, label: '', start: '', projectId: x.id }; });
  return { rows: rows, byId: byId, byLabelName: byLabelName, tz: tz };
}

/* ---------------------------- PROGRESS MINGGUAN ---------------------------- */
function sinkronProgress_(ss, p, ctx, st) {
  var sh = ss.getSheetByName(KS.PROG), n = KS.PROG_LAST - KS.ROW0 + 1;
  var rng = sh.getRange(KS.ROW0, KS.PROG_COL0, n, KS.WEEKS), vals = rng.getValues();
  var ver = json_(p.getProperty('progVer'), {}), dirty = json_(p.getProperty('dirtyProg'), {});
  p.setProperty('dirtyProg', '{}');
  var changedRows = {};
  // 1) kirim baris yang diedit
  Object.keys(dirty).forEach(function (rs) {
    var r = Number(rs), info = ctx.rows[r]; if (!info || !info.projectId || !info.start) { if (info && info.name) st.errors.push('Progress baris ' + r + ' (' + info.name + '): ' + (!info.projectId ? 'proyek tidak ditemukan di KENDALI (atur di sheet PETA KENDALI)' : 'Tanggal Mulai kosong')); return; }
    var inc = vals[r - KS.ROW0].map(function (x) { return x === '' || x === null ? null : Math.round(Number(x) * 1e6) / 1e4; });
    try {
      var res = api_('POST', '/api/sync/progress', { projectId: info.projectId, start: info.start, inc: inc, baseVersion: ver[info.projectId] || '' });
      ver[info.projectId] = res.version; st.pushed++;
      if (gabungProgress_(vals[r - KS.ROW0], res.records, info.start)) changedRows[r] = 1;
    } catch (e) { st.errors.push('Progress ' + info.name + ': ' + e.message); p.setProperty('dirtyProg', JSON.stringify(dirtyRetry_(p, 'dirtyProg', r))); }
  });
  // 2) tarik perubahan dari KENDALI (gabung: hanya minggu yang punya laporan di KENDALI yang disesuaikan)
  var since = p.getProperty('sinceProg') || '';
  var res = api_('GET', '/api/sync/progress' + (since ? '?since=' + encodeURIComponent(since) : ''));
  res.projects.forEach(function (pr) {
    var info = ctx.byId[pr.projectId]; if (!info || !info.start || dirty[info.row]) return;
    if (gabungProgress_(vals[info.row - KS.ROW0], pr.records, info.start)) { changedRows[info.row] = 1; st.pulled++; }
    ver[pr.projectId] = pr.version;
  });
  Object.keys(changedRows).forEach(function (rs) { var r = Number(rs); sh.getRange(r, KS.PROG_COL0, 1, KS.WEEKS).setValues([vals[r - KS.ROW0]]); });
  p.setProperty('sinceProg', res.now); p.setProperty('progVer', JSON.stringify(ver));
}
// Ubah bobot minggu yang punya laporan KENDALI agar kumulatifnya sama; minggu lain dibiarkan.
function gabungProgress_(row, records, start) {
  if (!records || !records.length) return false;
  var cumByWeek = {};
  records.forEach(function (x) { var w = minggu_(start, x.date); if (w) cumByWeek[w] = x.progress; }); // urut tanggal → yang terakhir menang
  var changed = false, run = 0;
  for (var k = 1; k <= KS.WEEKS; k++) {
    var cell = row[k - 1], cur = cell === '' || cell === null ? 0 : Number(cell) * 100;
    if (cumByWeek[k] !== undefined) {
      var want = Math.round((cumByWeek[k] - run) * 100) / 100;
      if (Math.abs(want - cur) >= 0.005) { row[k - 1] = Math.abs(want) < 0.005 ? '' : Math.round(want * 100) / 10000; changed = true; cur = want; }
    }
    run += cur;
  }
  return changed;
}
function minggu_(start, date) {
  var a = Date.parse(start + 'T00:00:00Z'), b = Date.parse(String(date).slice(0, 10) + 'T00:00:00Z');
  if (isNaN(a) || isNaN(b)) return 0;
  return Math.min(KS.WEEKS, Math.max(1, Math.floor((b - a) / 864e5 / 7) + 1));
}

/* -------------------------------- SPK VENDOR -------------------------------- */
function sinkronSpk_(ss, p, ctx, st) {
  var sh = ss.getSheetByName(KS.SPK); if (sh.getMaxColumns() < KS.SPK_ID_COL) siapkanKolomId_();
  var last = Math.max(sh.getLastRow(), KS.ROW0), n = last - KS.ROW0 + 1;
  var rng = sh.getRange(KS.ROW0, 1, n, KS.SPK_ID_COL), vals = rng.getValues(), fE = sh.getRange(KS.ROW0, 5, n, 1).getFormulas();
  var dirty = json_(p.getProperty('dirtySpk'), {}); p.setProperty('dirtySpk', '{}');
  var C = function (a1) { return col_(a1) - 1; }, ID = KS.SPK_ID_COL - 1, tz = ctx.tz;
  var touched = {};   // baris yang berubah (untuk ditulis kembali)
  // 1) kirim baris yang diedit (maks 150 per putaran)
  var batch = [];
  Object.keys(dirty).map(Number).sort(function (a, b) { return a - b; }).forEach(function (r) {
    var v = vals[r - KS.ROW0]; if (!v || !String(v[0]).trim()) return;
    var nm = String(v[0]).replace(/^\s*\d+\s*-\s*/, ''), info = ctx.byLabelName[norm_(nm)];
    if (!info || !info.projectId) { st.errors.push('SPK baris ' + r + ': proyek "' + v[0] + '" tidak ditemukan di KENDALI (atur di sheet PETA KENDALI)'); return; }
    var link = hyperlink_(fE[r - KS.ROW0][0], v[4]);
    var terms = KS.TERM_COLS.map(function (c) { var x = v[C(c)]; return x === '' ? 0 : Number(x) || 0; });
    var paid = []; KS.TERM_COLS.forEach(function (c, i) { if (v[C(c) + 1] === true) paid.push({ no: i + 1, date: tgl_(v[C(c) + 2], tz) }); });
    batch.push({ sheetRow: r, kendaliId: String(v[ID] || ''), projectId: info.projectId, number: link.text, url: link.url, date: tgl_(v[5], tz), vendor: String(v[2] || ''), description: String(v[3] || ''),
      contractValue: Number(v[6]) || 0, retentionPct: Math.round((Number(v[7]) || 0) * 1e6) / 1e4, terms: terms, paid: paid, retentionPaid: v[C('CE')] === true, notes: String(v[C('CI')] || '') });
  });
  while (batch.length) {
    var part = batch.splice(0, 150);
    var res = api_('POST', '/api/sync/spk', { rows: part });
    res.results.forEach(function (x) {
      if (x.ok) { if (String(vals[x.sheetRow - KS.ROW0][ID]) !== x.kendaliId) { vals[x.sheetRow - KS.ROW0][ID] = x.kendaliId; sh.getRange(x.sheetRow, KS.SPK_ID_COL).setValue(x.kendaliId); } st.pushed++; }
      else { st.errors.push('SPK baris ' + x.sheetRow + ': ' + x.message); if (x.gone) { vals[x.sheetRow - KS.ROW0][ID] = ''; sh.getRange(x.sheetRow, KS.SPK_ID_COL).setValue(''); } }
    });
  }
  // 2) tarik SPK yang berubah di KENDALI
  var since = p.getProperty('sinceSpk') || '';
  var pull = api_('GET', '/api/sync/spk' + (since ? '?since=' + encodeURIComponent(since) : ''));
  var rowById = {}; vals.forEach(function (v, i) { if (v[ID]) rowById[String(v[ID])] = KS.ROW0 + i; });
  pull.rows.forEach(function (s) {
    var r = rowById[s.id];
    if (!r) {
      if (s.source === 'SPREADSHEET') return;                 // berasal dari sheet tapi barisnya sudah dihapus → jangan dimunculkan lagi
      var info = ctx.byId[s.projectId]; if (!info) return;
      var nv = norm_(s.vendor).replace(/^(cv|pt)/, '').slice(0, 4);
      for (var j = 0; j < vals.length; j++) { var w = vals[j]; if (w[ID] || !String(w[0]).trim()) continue;
        var wn = norm_(String(w[0]).replace(/^\s*\d+\s*-\s*/, '')); if (wn !== norm_(info.name)) continue;
        if (Math.abs((Number(w[6]) || 0) - s.contractValue) > 1000) continue;
        var wv = norm_(w[2]).replace(/^(cv|pt)/, '').slice(0, 4); if (nv && wv && nv !== wv) continue;
        r = KS.ROW0 + j; break; }
      if (!r) for (var i = 0; i < vals.length; i++) if (!String(vals[i][0]).trim() && !vals[i][ID]) { r = KS.ROW0 + i; break; }
      if (!r) { st.errors.push('SPK ' + s.number + ': tidak ada baris kosong di SPK VENDOR'); return; }
      rowById[s.id] = r;
    }
    if (dirty[r]) return;                                     // baris ini baru diedit di sheet → sheet menang
    if (tulisSpk_(vals[r - KS.ROW0], fE[r - KS.ROW0], s, ctx)) { touched[r] = 1; st.pulled++; }
  });
  // tulis hanya sel input yang berubah (kolom rumus tidak disentuh)
  Object.keys(touched).forEach(function (rs) {
    var r = Number(rs), v = vals[r - KS.ROW0];
    Object.keys(v._chg || {}).forEach(function (cs) { var c = Number(cs);
      if (c === 4) { var f = fE[r - KS.ROW0][0]; if (f) sh.getRange(r, 5).setFormula(f); else sh.getRange(r, 5).setValue(v[4]); return; }
      sh.getRange(r, c + 1).setValue(v[c]); });
    (v._dates || []).forEach(function (d) { sh.getRange(r, d.c).setValue(d.v); });
  });
  p.setProperty('sinceSpk', pull.now);
}
// Salin data KENDALI ke baris sheet (array). Kembalikan true bila ada yang berubah.
function tulisSpk_(v, fE, s, ctx) {
  var C = function (a1) { return col_(a1) - 1; }, ch = false, ID = KS.SPK_ID_COL - 1;
  v._chg = v._chg || {};
  var set = function (i, x, tol) {
    var a = v[i], same = String(a) === String(x) || (x === false && (a === '' || a === null));
    if (!same && tol !== undefined && a !== '' && x !== '' && !isNaN(Number(a)) && !isNaN(Number(x))) same = Math.abs(Number(a) - Number(x)) < tol;
    if (!same) { v[i] = x; v._chg[i] = 1; ch = true; } };
  var info = ctx.byId[s.projectId]; if (info) set(0, info.label);
  set(2, s.vendor); set(3, s.description);
  var cur = hyperlink_(fE[0], v[4]);
  if (s.url) { if (cur.url !== s.url || cur.text !== s.number) { fE[0] = '=HYPERLINK("' + s.url.replace(/"/g, '') + '","' + String(s.number).replace(/"/g, "'") + '")'; v._chg[4] = 1; ch = true; } }
  else if (cur.url || cur.text !== s.number) { fE[0] = ''; v[4] = s.number; v._chg[4] = 1; ch = true; }
  if (s.date && tgl_(v[5], ctx.tz) !== s.date) { v[5] = new Date(s.date + 'T12:00:00'); v._chg[5] = 1; ch = true; }
  set(6, s.contractValue, 0.5); set(7, s.retentionPct / 100, 5e-6);
  var paidNo = {}; s.paid.forEach(function (x) { paidNo[x.no] = x; });
  KS.TERM_COLS.forEach(function (c, i) {
    var t = s.terms[i]; set(C(c), t && t.amount ? t.amount : '', 0.5);
    var pd = paidNo[i + 1]; set(C(c) + 1, Boolean(pd));
    if (pd && pd.from === 'KENDALI' && pd.date && !v[C(c) + 2]) { v._dates = v._dates || []; v._dates.push({ c: col_(c) + 2, v: new Date(pd.date + 'T00:00:00') }); ch = true; }
  });
  set(C('CE'), Boolean(s.retentionPaid));
  if (s.notes !== undefined && s.source === 'SPREADSHEET') set(C('CI'), s.notes);
  set(ID, s.id);
  return ch;
}

/* ------------------------------- TERMIN CLIENT ------------------------------- */
var TM = { ID: 18, STATUS: { PLANNED: 'Belum ditagih', BILLED: 'Ditagih — menunggu uang masuk', PAID: 'Uang masuk', RETURNED: 'Dikembalikan Finance' } };
function siapkanTermin_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(KS.TERM);
  if (sh) return sh;
  sh = ss.insertSheet(KS.TERM);
  sh.getRange(1, 1).setValue('TERMIN PEMASUKAN CLIENT').setFontWeight('bold').setFontSize(13);
  sh.getRange(2, 1).setValue('Skema termin per proyek ⇄ KENDALI (Keuangan → Termin Pemasukan Client). Kolom putih = input; abu-abu = dari KENDALI. Uang masuk dicatat dengan mengisi Tgl uang masuk + Nominal masuk + Link bukti transfer.');
  var h = ['Proyek', 'Sumber', 'Termin ke', 'Nama termin', '% kontrak', 'Nominal bruto (Rp)', 'Syarat progres (%)', 'Retensi client (%)', 'Jatuh tempo', 'Netto ditagih (Rp)', 'Status', 'No. invoice', 'Tgl ditagih', 'Tgl uang masuk', 'Nominal masuk (Rp)', 'Link bukti transfer', 'Keterangan', 'ID KENDALI'];
  sh.getRange(4, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#dbe7f7').setWrap(true);
  sh.setFrozenRows(4); sh.setFrozenColumns(1);
  var n = 300;
  if (sh.getMaxRows() < n + 4) sh.insertRowsAfter(sh.getMaxRows(), n + 4 - sh.getMaxRows());
  var src = ss.getSheetByName('PETA LOKASI');
  if (src) sh.getRange(KS.ROW0, 1, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(src.getRange('J5:J70'), true).build());
  [2, 10, 11, 12, 13].forEach(function (c) { sh.getRange(KS.ROW0, c, n, 1).setBackground('#eeeeee'); });
  sh.getRange(KS.ROW0, 6, n, 1).setNumberFormat('#,##0'); sh.getRange(KS.ROW0, 10, n, 1).setNumberFormat('#,##0'); sh.getRange(KS.ROW0, 15, n, 1).setNumberFormat('#,##0');
  [9, 13, 14].forEach(function (c) { sh.getRange(KS.ROW0, c, n, 1).setNumberFormat('dd/mm/yyyy'); });
  sh.setColumnWidth(1, 210); sh.setColumnWidth(4, 180); sh.setColumnWidth(11, 190); sh.setColumnWidth(16, 220); sh.setColumnWidth(17, 220);
  sh.hideColumns(TM.ID);
  return sh;
}
function sinkronTermin_(ss, p, ctx, st) {
  var sh = ss.getSheetByName(KS.TERM); if (!sh) sh = siapkanTermin_();
  var last = Math.max(sh.getLastRow(), KS.ROW0), n = last - KS.ROW0 + 1, tz = ctx.tz, ID = TM.ID - 1;
  var vals = sh.getRange(KS.ROW0, 1, n, TM.ID).getValues();
  var dirty = json_(p.getProperty('dirtyTerm'), {}); p.setProperty('dirtyTerm', '{}');
  var touched = {}, batch = [];
  Object.keys(dirty).map(Number).sort(function (a, b) { return a - b; }).forEach(function (r) {
    var v = vals[r - KS.ROW0]; if (!v || !String(v[0]).trim()) return;
    var info = ctx.byLabelName[norm_(String(v[0]).replace(/^\s*\d+\s*-\s*/, ''))];
    if (!info || !info.projectId) { st.errors.push('Termin baris ' + r + ': proyek "' + v[0] + '" tidak ditemukan di KENDALI (atur di sheet PETA KENDALI)'); return; }
    batch.push({ sheetRow: r, kendaliId: String(v[ID] || ''), projectId: info.projectId, termNo: Number(v[2]) || 1, label: String(v[3] || ''), percent: Number(v[4]) || 0, grossAmount: Number(v[5]) || 0,
      progressRequired: Number(v[6]) || 0, retentionPct: Number(v[7]) || 0, dueDate: tgl_(v[8], tz), receivedAt: tgl_(v[13], tz), receivedAmount: Number(v[14]) || 0, proofUrl: String(v[15] || ''), notes: String(v[16] || '') });
  });
  while (batch.length) {
    var res = api_('POST', '/api/sync/terms', { rows: batch.splice(0, 150) });
    res.results.forEach(function (x) {
      var v = vals[x.sheetRow - KS.ROW0];
      if (x.ok) { st.pushed++; if (tulisTermin_(v, x.row, ctx, true)) touched[x.sheetRow] = 1; if (x.message) st.errors.push('Termin baris ' + x.sheetRow + ': ' + x.message); }
      else { st.errors.push('Termin baris ' + x.sheetRow + ': ' + x.message); if (x.gone) { v[ID] = ''; v._chg = v._chg || {}; v._chg[ID] = 1; touched[x.sheetRow] = 1; } }
    });
  }
  var since = p.getProperty('sinceTerm') || '';
  var pull = api_('GET', '/api/sync/terms' + (since ? '?since=' + encodeURIComponent(since) : ''));
  var rowById = {}; vals.forEach(function (v, i) { if (v[ID]) rowById[String(v[ID])] = KS.ROW0 + i; });
  pull.rows.sort(function (a, b) { return a.projectId.localeCompare(b.projectId) || a.termNo - b.termNo; }).forEach(function (t) {
    var r = rowById[t.id];
    if (!r) {
      if (!ctx.byId[t.projectId]) return;
      for (var i = 0; i < vals.length; i++) if (!String(vals[i][0]).trim() && !vals[i][ID]) { r = KS.ROW0 + i; break; }
      if (!r) { vals.push(new Array(TM.ID).fill('')); r = KS.ROW0 + vals.length - 1; }
      rowById[t.id] = r;
    }
    if (dirty[r]) return;
    if (tulisTermin_(vals[r - KS.ROW0], t, ctx, false)) { touched[r] = 1; st.pulled++; }
  });
  Object.keys(touched).forEach(function (rs) {
    var r = Number(rs), v = vals[r - KS.ROW0];
    Object.keys(v._chg || {}).forEach(function (cs) { var c = Number(cs); sh.getRange(r, c + 1).setValue(v[c]); });
  });
  p.setProperty('sinceTerm', pull.now);
}
// Salin termin KENDALI ke baris. afterPush=true: hanya kolom hasil KENDALI (dan nilai yang dinormalkan).
function tulisTermin_(v, t, ctx, afterPush) {
  var ch = false; v._chg = v._chg || {};
  var set = function (i, x, tol) { var a = v[i], same = String(a) === String(x);
    if (!same && x instanceof Date && a instanceof Date) same = a.getTime() === x.getTime();
    if (!same && tol !== undefined && a !== '' && x !== '' && !isNaN(Number(a)) && !isNaN(Number(x))) same = Math.abs(Number(a) - Number(x)) < tol;
    if (!same) { v[i] = x; v._chg[i] = 1; ch = true; } };
  var d = function (s) { return s ? new Date(s + 'T12:00:00') : ''; };
  var dSet = function (i, s) { if (tgl_(v[i], ctx.tz) !== (s || '')) { v[i] = d(s); v._chg[i] = 1; ch = true; } };
  if (!afterPush) { var info = ctx.byId[t.projectId]; if (info) set(0, info.label); set(2, t.termNo); set(3, t.label); set(6, t.progressRequired, 1e-6); set(7, t.retentionPct, 1e-6); dSet(8, t.dueDate); set(16, t.notes); }
  set(4, t.percent, 1e-4); set(5, t.grossAmount, 0.5);
  set(1, t.source === 'ADENDUM' ? 'Adendum' : 'Kontrak'); set(9, t.netAmount, 0.5); set(10, TM.STATUS[t.status] || t.status); set(11, t.invoiceNo); dSet(12, t.billedAt);
  if (t.status === 'PAID') { dSet(13, t.receivedAt); set(14, t.receivedAmount, 0.5); if (t.proofUrl) set(15, t.proofUrl); }
  set(TM.ID - 1, t.id);
  return ch;
}

/* --------------------------------- util --------------------------------- */
function api_(method, path, body) {
  var key = PropertiesService.getScriptProperties().getProperty('KUNCI_SINKRON');
  var opt = { method: method.toLowerCase(), muteHttpExceptions: true, headers: { authorization: 'Bearer ' + key } };
  if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch(KS.BASE + path, opt), code = r.getResponseCode(), j = json_(r.getContentText(), {});
  if (code === 401 || code === 403) throw new Error('Kunci sinkron ditolak KENDALI (HTTP ' + code + '). Buat kunci baru di KENDALI lalu menu Pasang / ganti kunci.');
  if (code >= 300 || j.ok === false) throw new Error((j.message || ('HTTP ' + code)) + ' [' + path + ']');
  return j;
}
function hyperlink_(formula, text) {
  var m = String(formula || '').match(/HYPERLINK\(\s*"([^"]*)"\s*[;,]\s*"([^"]*)"\s*\)/i);
  return m ? { url: m[1], text: m[2] } : { url: '', text: String(text || '') };
}
function tgl_(x, tz) { return x instanceof Date ? Utilities.formatDate(x, tz, 'yyyy-MM-dd') : ''; }
function col_(a1) { var n = 0; for (var i = 0; i < a1.length; i++) n = n * 26 + a1.charCodeAt(i) - 64; return n; }
function norm_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function json_(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function dirtyRetry_(p, key, r) { var d = json_(p.getProperty(key), {}); d[r] = Date.now(); return d; }
function log_(st) {
  if (!st.pushed && !st.pulled && !st.errors.length) return;
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('_LOG SINKRON');
  if (!sh) { sh = ss.insertSheet('_LOG SINKRON'); sh.appendRow(['Waktu', 'Dikirim ke KENDALI', 'Diperbarui dari KENDALI', 'Catatan']); sh.hideSheet(); }
  sh.insertRowAfter(1);
  sh.getRange(2, 1, 1, 4).setValues([[new Date(), st.pushed, st.pulled, st.errors.join('\n').slice(0, 4000)]]);
  if (sh.getMaxRows() > 600) sh.deleteRows(500, sh.getMaxRows() - 500);
}
function lihatLog() { var sh = SpreadsheetApp.getActive().getSheetByName('_LOG SINKRON'); if (!sh) { SpreadsheetApp.getUi().alert('Belum ada log.'); return; } sh.showSheet(); sh.activate(); }
