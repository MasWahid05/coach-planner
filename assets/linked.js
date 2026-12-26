// Lembar Excel selain Program Tahunan: Mulai, Bulanan, Mingguan, Rekap, Harian, Catatan, Hasil Tes, Laporan Atlet.
// Semua angka turunan memakai rumus ke lembar Program Tahunan.
import { semua, beban, status } from './kondisi.js';
import { segStarts, segAt, monthRows, weekDate, nowWeek, clamp, phaseColor, peakIdx, evLong, evShort, fmtLong, addDays, saranBulan, METHODS, PHASES, PHASE_ORDER } from './engine.js';
import { testSummary, angka } from './catatan.js';

export function colL(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
export const TAHUNAN = 'Program Tahunan', INPUT = { isi: '#fff9c4', teks: '#1d4ed8' }, TGL = '[$-421]d mmm yyyy';
const BULANAN = 'Program Bulanan', MINGGUAN = 'Program Mingguan', REKAP = 'Rekap Minggu';
const tautan = (c, sheet, teks) => { c.value = { text: teks, hyperlink: `#'${sheet}'!A1`, tooltip: 'Buka ' + sheet }; c.font = { name: 'Calibri', size: 10, bold: true, underline: true, color: { argb: 'FF0B62B8' } }; };
export const kembali = (ws, r = 3) => tautan(ws.getCell(r, 1), 'Mulai', '← Kembali ke Mulai');

export function linkedSheets(wb, awal, plan, R, C0, { fill, border, argb, watermark }) {
  const W = plan.weeks, A = `'${TAHUNAN}'!`, MW = `'${MINGGUAN}'!`, RK = `'${REKAP}'!`;
  const L = w => colL(C0 + w), firstL = colL(C0), lastL = colL(C0 + W - 1), now = nowWeek(plan), kini = clamp(now, 0, W - 1);
  const f = (formula, result) => (result === undefined ? { formula } : { formula, result });
  const sum = a => a.reduce((x, y) => x + y, 0), at = (segs, w) => segs[segAt(segs, w)];
  const style = (c, o = {}) => {
    c.border = border; c.alignment = { vertical: 'middle', horizontal: o.h || 'left', wrapText: true, indent: o.h === 'center' ? 0 : 1 };
    c.font = { name: 'Calibri', size: o.size || 10, bold: !!o.bold, italic: !!o.italic, color: { argb: argb(o.color || '#1f2937') } };
    if (o.fill) fill(c, o.fill); if (o.fmt) c.numFmt = o.fmt;
  };
  const isian = (c, o = {}) => style(c, { h: 'center', ...o, fill: INPUT.isi, color: INPUT.teks }); // sel yang boleh diisi
  const set = (ws, r, c1, c2, v, o) => { if (c2 > c1) ws.mergeCells(r, c1, r, c2); for (let c = c1; c <= c2; c++) ws.getCell(r, c).border = border; const c = ws.getCell(r, c1); c.value = v; style(c, o); return c; };
  const sheet = (name, warna, o = {}) => wb.addWorksheet(name, { properties: { tabColor: { argb: argb(warna) } }, views: [{ showGridLines: false }], pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: .4, right: .4, top: .45, bottom: .55, header: .2, footer: .25 }, ...o } });
  const lebar = (ws, a) => a.forEach((w, i) => ws.getColumn(i + 1).width = w);
  const title = (ws, t, sub, cols) => { set(ws, 1, 1, cols, t, { bold: true, size: 15, color: '#ffffff', fill: '#0f766e', h: 'center' }); ws.getRow(1).height = 28; set(ws, 2, 1, cols, sub, { fill: '#e6f4f2', h: 'center' }); ws.getRow(2).height = 24; if (ws !== awal) kembali(ws); };
  const header = (ws, r, labels, color = '#334155') => { labels.forEach((l, i) => { if (l === null) return; const c = ws.getCell(r, i + 1); c.value = l; style(c, { bold: true, color: '#ffffff', fill: color, h: 'center' }); }); ws.getRow(r).height = 32; };
  const section = (ws, r, t, c1, c2) => { set(ws, r, c1, c2, t, { bold: true, size: 11, color: '#ffffff', fill: '#334155' }); ws.getRow(r).height = 21; };
  const angkaSah = (c, a, b, tipe = 'whole') => { c.dataValidation = { type: tipe, operator: 'between', formulae: [a, b], allowBlank: true, showErrorMessage: true, errorTitle: 'Angka di luar batas', error: `Isi angka ${a} sampai ${b}.` }; };
  const pilihMinggu = (c, a, b) => { c.dataValidation = { type: 'list', allowBlank: false, formulae: [`${RK}$A$${RK0 + a}:$A$${RK0 + b}`], showErrorMessage: true, errorTitle: 'Nomor minggu', error: `Pilih minggu ${a + 1} sampai ${b + 1}.`, showInputMessage: true, promptTitle: 'Pilih minggu', prompt: 'Klik panah di kanan sel, lalu pilih nomor minggu.' }; };
  const tinggi = (teks, lebarKolom) => String(teks || '').split('\n').reduce((n, b) => n + Math.max(1, Math.ceil(b.length * 1.12 / lebarKolom)), 0);
  const pst = segStarts(plan.phases), rows = monthRows(plan), main = plan.events.find(e => e.main), G = plan.goals || {};
  const monthOf = w => rows.find(m => w >= m.start && w <= m.end);
  const RK0 = 5, RKn = RK0 + W - 1, RC = c => `${RK}$${c}$${RK0}:$${c}$${RKn}`; // tabel semua minggu di Rekap Minggu
  const CNSC = { HIGH: '#ffc9c9', SEDANG: '#ffec99', LOW: '#b2f2bb', REST: '#dee2e6' }, hariIni = (ref, bar) => ({ ref, rules: [{ type: 'expression', priority: 1, formulae: [`AND(TODAY()>=$B${bar},TODAY()<$B${bar}+7)`], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF59F00' } }, font: { bold: true, color: { argb: 'FF1A1200' } } } }] });
  const evTeks = w => plan.events.filter(e => e.week === w).map(e => (e.main ? '★ ' : '') + e.name + (e.place ? ` (${e.place})` : '') + ' · ' + evShort(plan, e)).join(' / ');

  const mb = sheet(BULANAN, '#2563eb'), mw = sheet(MINGGUAN, '#7c3aed', { fitToHeight: 1 }), rk = sheet(REKAP, '#7c3aed');

  // ===== REKAP MINGGU =====
  lebar(rk, [9, 14, 17, 22, 15, 14, 14, 10, 9, 10, 10, 7, 7, 38]);
  title(rk, 'REKAP SEMUA MINGGU', `${plan.title}. Semua kolom dihitung dari lembar ${TAHUNAN}. Baris jingga adalah minggu ini.`, 14);
  header(rk, 4, ['Minggu', 'Tanggal (Senin)', 'Bulan', 'Fase', 'Mesosiklus', 'Volume', 'Intensitas', 'Indeks puncak', 'Total sesi', 'Total intens.', 'Beban', 'Tes', 'TC', 'Pertandingan'], '#0f766e');
  for (let w = 0; w < W; w++) {
    const r = RK0 + w, l = L(w), rng = row => `${A}$${firstL}$${row}:${l}$${row}`, ph = at(plan.phases, w);
    const vals = [
      f(`${A}${l}${R.wno}`, w + 1), f(`${A}${l}${R.tgl}`, weekDate(plan, w)), monthOf(w).key,
      f(`LOOKUP(2,1/(${rng(R.phase)}<>""),${rng(R.phase)})`, ph.label.toUpperCase()), f(`LOOKUP(2,1/(${rng(R.meso)}<>""),${rng(R.meso)})`, at(plan.meso, w).label),
      f(`${A}${l}${R.vol}`, plan.vol[w]), f(`${A}${l}${R.int}`, plan.int[w]), f(`${A}${l}${R.peak}`, peakIdx(plan, w)),
      f(`${A}${l}${R.fTot}`, sum(plan.freq[w])), f(`${A}${l}${R.iTot}`, sum(plan.ci[w])), f(`${A}${l}${R.load}`, sum(plan.freq[w]) * sum(plan.ci[w])),
      f(`IF(${A}${l}${R.test}="","","Tes")`, plan.tests.includes(w) ? 'Tes' : ''), f(`IF(${A}${l}${R.camp}="","","TC")`, plan.camps.includes(w) ? 'TC' : ''), f(`${A}${l}${R.ev}&""`, evTeks(w)),
    ];
    vals.forEach((v, k) => { const c = rk.getCell(r, k + 1); c.value = v; style(c, { h: k === 13 ? 'left' : 'center', fmt: k === 1 ? TGL : k === 5 || k === 6 ? '0"%"' : undefined, fill: w % 2 ? '#f8fafc' : undefined }); });
    style(rk.getCell(r, 4), { bold: true, size: 9, h: 'center', color: '#ffffff', fill: phaseColor(ph) }); rk.getRow(r).height = Math.max(17, tinggi(evTeks(w), 38) * 13 + 4);
  }
  rk.addConditionalFormatting(hariIni(`A${RK0}:B${RKn}`, RK0));
  [['F', 'FF8DB4F5', 2], ['G', 'FFF4A3A3', 3]].forEach(([c, color, priority]) => rk.addConditionalFormatting({ ref: `${c}${RK0}:${c}${RKn}`, rules: [{ type: 'dataBar', priority, gradient: false, minLength: 0, maxLength: 100, cfvo: [{ type: 'num', value: 0 }, { type: 'num', value: 100 }], color: { argb: color } }] }));
  rk.autoFilter = `A4:N${RKn}`; rk.views = [{ state: 'frozen', xSplit: 2, ySplit: 4, showGridLines: false }]; rk.pageSetup.printTitlesRow = '4:4';

  // ===== PROGRAM MINGGUAN =====
  lebar(mw, [13, 13, 34, 32, 14, 16]);
  title(mw, 'PROGRAM MINGGUAN (SENIN–MINGGU)', `${plan.title}. Pilih nomor minggu di sel kuning, target tiap hari ikut berubah.`, 6);
  set(mw, 4, 1, 1, 'Minggu ke', { bold: true, fill: '#f1f5f9' }); { const c = mw.getCell('B4'); c.value = kini + 1; isian(c, { bold: true, size: 14 }); pilihMinggu(c, 0, W - 1); } mw.getRow(4).height = 26;
  { const c = mw.getCell('C4'); c.value = '← pilih minggu di sini'; c.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } }; c.alignment = { vertical: 'middle', indent: 1 }; }
  const dari = c => `INDEX(${RC(c)},$B$4)`;
  [[5, 1, 'Mulai', dari('B'), weekDate(plan, kini), TGL], [5, 3, 'Fase', dari('D'), at(plan.phases, kini).label.toUpperCase()], [5, 5, 'Volume', dari('F'), plan.vol[kini], '0"%"'], [6, 1, 'Meso', dari('E'), at(plan.meso, kini).label], [6, 3, 'Lomba', `IF(${dari('N')}="","-",${dari('N')})`, evTeks(kini) || '-'], [6, 5, 'Intensitas', dari('G'), plan.int[kini], '0"%"']]
    .forEach(([r, c, l, fm, res, fmt]) => { const a = mw.getCell(r, c), b = mw.getCell(r, c + 1); a.value = l; style(a, { bold: true, fill: '#f1f5f9', h: c === 3 ? 'right' : 'left' }); b.value = f(fm, res); style(b, { bold: true, fmt }); mw.getRow(r).height = 22; });
  header(mw, 8, ['Hari', 'Beban', 'Fokus sesi', 'Komponen biomotor', 'Intensitas relatif', 'Target intensitas hari'], '#0f766e');
  plan.micro.forEach((d, i) => {
    const r = 9 + i, isi = (c, v, o) => { mw.getCell(r, c).value = v; style(mw.getCell(r, c), o); };
    isi(1, d.day, { bold: true }); isi(2, d.cns, { bold: true, fill: CNSC[d.cns], h: 'center' }); isi(3, d.fokus, { color: INPUT.teks }); isi(4, d.komponen, { color: INPUT.teks });
    isi(5, d.rel, { h: 'center', fmt: '0%', color: INPUT.teks }); angkaSah(mw.getCell(r, 5), 0, 1.5, 'decimal'); mw.getCell(r, 5).dataValidation.error = 'Isi 0% sampai 150%.';
    mw.getCell(r, 2).dataValidation = { type: 'list', formulae: ['"HIGH,SEDANG,LOW,REST"'], showErrorMessage: true, errorTitle: 'Beban', error: 'Pilih HIGH, SEDANG, LOW, atau REST.' };
    isi(6, f(`IF(B${r}="REST","Istirahat",ROUND(E${r}*$F$6,0))`, d.cns === 'REST' ? 'Istirahat' : Math.round(d.rel * plan.int[kini])), { bold: true, h: 'center', fmt: '0"%"', fill: '#e6f4f2' }); mw.getRow(r).height = 30;
  });
  mw.addConditionalFormatting({ ref: 'B9:B15', rules: Object.entries(CNSC).map(([k, c], i) => ({ type: 'expression', priority: 10 + i, formulae: [`$B9="${k}"`], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: argb(c) } } } })) });
  { const m = METHODS[plan.method] || METHODS.linier; section(mw, 17, `POLA BEBAN: METODE ${m.name.toUpperCase()}`, 1, 6); set(mw, 18, 1, 6, m.ket, {}); mw.getRow(18).height = 20;
    if (!plan.method || plan.method === 'linier') [['Minggu 1', '±92%', 'Pengenalan, adaptasi awal'], ['Minggu 2', '±100%', 'Beban meningkat'], ['Minggu 3', '±108%', 'Puncak beban mesosiklus'], ['Minggu 4', '±78%', 'Pemulihan sebelum mesosiklus berikutnya']].forEach((x, i) => { set(mw, 19 + i, 1, 1, x[0], { bold: true }); set(mw, 19 + i, 2, 2, x[1], { h: 'center' }); set(mw, 19 + i, 3, 6, x[2], {}); }); }
  mw.views = [{ state: 'frozen', ySplit: 8, showGridLines: false }];

  // ===== PROGRAM BULANAN =====
  lebar(mb, [5, 17, 12, 8, 20, 10, 11, 9, 6, 25, 36, 36, 30]);
  title(mb, 'PROGRAM BULANAN (MESOSIKLUS)', `${plan.title}. Minggu, fase, volume, intensitas, beban, dan tes dihitung otomatis. Tulisan biru boleh diubah.`, 13);
  header(mb, 4, ['No', 'Bulan', 'Minggu', 'Jumlah minggu', 'Fase (awal bulan)', 'Volume rata-rata', 'Intensitas rata-rata', 'Beban total', 'Tes', 'Fokus utama', 'Fokus fisik dan biomotor', 'Fokus teknik dan taktik', 'Lomba dan agenda'], '#0f766e');
  rows.forEach((m, i) => {
    const r = 5 + i, B = `$B${r}`, pc = at(plan.phases, m.start), sr = saranBulan(plan, m), mt = `MATCH(${B},${RC('C')},0)`;
    const vals = [m.no, m.key,
      f(`INDEX(${RC('A')},${mt})&"–"&(INDEX(${RC('A')},${mt})+COUNTIF(${RC('C')},${B})-1)`, `${m.start + 1}–${m.end + 1}`),
      f(`COUNTIF(${RC('C')},${B})`, m.len), f(`INDEX(${RC('D')},${mt})`, pc.label.toUpperCase()),
      f(`ROUND(AVERAGEIF(${RC('C')},${B},${RC('F')}),0)`, m.vol), f(`ROUND(AVERAGEIF(${RC('C')},${B},${RC('G')}),0)`, m.int),
      f(`SUMIF(${RC('C')},${B},${RC('K')})`, m.load), f(`COUNTIFS(${RC('C')},${B},${RC('L')},"Tes")`, m.tests.length),
      m.note.focus || sr.focus, m.note.fisik || sr.fisik, m.note.teknik || sr.teknik,
      [...m.events.map(e => `${e.main ? '★' : '●'} ${e.name} · ${evShort(plan, e)}`), m.camps.length ? `Training camp minggu ${m.camps.join(', ')}` : '', m.note.agenda || ''].filter(Boolean).join('\n')];
    vals.forEach((v, k) => { const c = mb.getCell(r, k + 1); c.value = v; style(c, { h: k >= 9 ? 'left' : 'center', bold: k === 1, fmt: k === 5 || k === 6 ? '0"%"' : undefined, color: k >= 9 ? INPUT.teks : undefined }); });
    style(mb.getCell(r, 5), { bold: true, size: 9, h: 'center', color: '#ffffff', fill: phaseColor(pc) });
    mb.getRow(r).height = Math.max(34, Math.max(tinggi(vals[9], 25), tinggi(vals[10], 36), tinggi(vals[11], 36), tinggi(vals[12], 30)) * 13.5 + 6);
  });
  { const sr = 5 + rows.length, e = sr - 1; ['', 'RATA-RATA / TOTAL', '', f(`SUM(D5:D${e})`, W), '', f(`ROUND(AVERAGE(${RC('F')}),0)`, Math.round(sum(plan.vol) / W)), f(`ROUND(AVERAGE(${RC('G')}),0)`, Math.round(sum(plan.int) / W)), f(`SUM(H5:H${e})`, sum(rows.map(m => m.load))), f(`SUM(I5:I${e})`, sum(rows.map(m => m.tests.length)))]
    .forEach((v, k) => { const c = mb.getCell(sr, k + 1); c.value = v; style(c, { bold: true, fill: '#e6f4f2', h: 'center', fmt: k === 5 || k === 6 ? '0"%"' : undefined }); }); mb.getRow(sr).height = 22; }
  mb.views = [{ state: 'frozen', xSplit: 2, ySplit: 4, showGridLines: false }]; mb.pageSetup.printTitlesRow = '4:4';

  // ===== PROGRAM HARIAN: satu lembar per fase =====
  const daily = [];
  PHASE_ORDER.filter(k => plan.phases.some(p => p.key === k)).forEach(key => {
    const ws = Array.from({ length: W }, (_, w) => w).filter(w => at(plan.phases, w).key === key), w0 = ws.includes(now) ? now : ws[0];
    const range = plan.phases.map((p, i) => p.key === key ? `${pst[i] + 1}–${pst[i] + p.len}` : '').filter(Boolean).join(', ');
    // Skala tetap (bukan "pas satu halaman") supaya batas halaman bisa ditaruh di antara sesi
    const mh = sheet('Harian ' + PHASES[key].label, PHASES[key].color, { fitToPage: false, scale: 78, fitToWidth: undefined, fitToHeight: undefined }); daily.push(['Harian ' + PHASES[key].label, `Menu latihan minggu ${range}`]);
    lebar(mh, [14, 24, 36, 20, 12, 14, 36, 22]);
    title(mh, 'MENU HARIAN: ' + PHASES[key].label.toUpperCase(), `${plan.title}. Berlaku untuk minggu ${range}. Pilih minggunya di sel kuning.`, 8);
    set(mh, 4, 1, 1, 'Minggu ke', { bold: true, fill: '#f1f5f9' }); { const c = mh.getCell('B4'); c.value = w0 + 1; isian(c, { bold: true, size: 13 }); pilihMinggu(c, ws[0], ws[ws.length - 1]); }
    const dr = c => `INDEX(${RC(c)},$B$4)`;
    [[4, 3, 'Mulai', dr('B'), weekDate(plan, w0), TGL], [4, 5, 'Volume', dr('F'), plan.vol[w0], '0"%"'], [5, 1, 'Mesosiklus', dr('E'), at(plan.meso, w0).label], [5, 3, 'Fase', dr('D'), at(plan.phases, w0).label.toUpperCase()], [5, 5, 'Intensitas', dr('G'), plan.int[w0], '0"%"']]
      .forEach(([r, c, l, fm, res, fmt]) => { const a = mh.getCell(r, c), b = mh.getCell(r, c + 1); a.value = l; style(a, { bold: true, fill: '#f1f5f9', h: c > 1 ? 'right' : 'left' }); b.value = f(fm, res); style(b, { bold: true, fmt }); });
    mh.getRow(4).height = 24; mh.getRow(5).height = 22;
    const mr = c => `${MW}$${c}$9:$${c}$15`, MUAT = 650; let r = 7, pakai = 28 + 24 + 15 + 24 + 22 + 15;
    (plan.menus[key] || []).forEach((s, si) => {
      const th = s.items.map(it => Math.max(26, Math.max(tinggi(it.latihan, 36), tinggi(it.cue, 38), tinggi(it.dosis, 17), tinggi(it.fase, 24)) * 13.5 + 6)), blok = 26 + 32 + sum(th) + 12;
      if (si && pakai + blok > MUAT) { mh.getRow(r - 1).addPageBreak(); pakai = 0; } pakai += blok;
      const day = s.day.replace(/"/g, ''), d = plan.micro.find(x => x.day === s.day), tr = key === 'TR';
      set(mh, r, 1, 5, `${s.day.toUpperCase()}  |  ${s.title.toUpperCase()}`, { bold: true, size: 12, color: '#ffffff', fill: '#0f766e' }); set(mh, r, 6, 6, 'Target hari', { bold: true, color: '#ffffff', fill: '#0f766e', h: 'right' });
      const M = `MATCH("${day}",${mr('A')},0)`, cns = `INDEX(${mr('B')},${M})`;
      set(mh, r, 7, 8, f(`IFERROR(${tr ? `IF(${cns}="REST","REST","LOW")` : cns}&" · "&IF(${cns}="REST","istirahat",ROUND(INDEX(${mr('E')},${M})*$F$5,0)&"%"),"-")`, d ? `${tr && d.cns !== 'REST' ? 'LOW' : d.cns} · ${d.cns === 'REST' ? 'istirahat' : Math.round(d.rel * plan.int[w0]) + '%'}` : '-'), { bold: true, fill: '#e6f4f2' }); mh.getRow(r).height = 26; r++;
      header(mh, r, ['No', 'Bagian sesi', 'Latihan', 'Dosis', 'Usaha (% maks)', 'Istirahat', 'Petunjuk', 'Catatan pelatih']); r++;
      s.items.forEach((it, ii) => { [ii + 1, it.fase, it.latihan, it.dosis, (+it.int || 0) / 100, it.rest, it.cue, null].forEach((v, k) => { const c = mh.getCell(r, k + 1); c.value = v; style(c, { h: k === 0 || k === 4 ? 'center' : 'left', bold: k === 2, fmt: k === 4 ? '0%' : undefined, color: k && k < 7 ? INPUT.teks : undefined, fill: k === 7 ? INPUT.isi : undefined }); }); mh.getRow(r).height = th[ii]; r++; });
      mh.getRow(r).height = 12; r++;
    });
    mh.views = [{ state: 'frozen', ySplit: 5, showGridLines: false }];
  });

  // ===== CATATAN PELAKSANAAN: siap diisi untuk semua minggu =====
  const mc = sheet('Catatan Pelaksanaan', '#e8590c'); lebar(mc, [9, 14, 22, 10, 12, 12, 10, 12, 11, 11, 13, 11, 44]);
  title(mc, 'CATATAN PELAKSANAAN', `${plan.title}. Isi sel kuning setiap akhir minggu. Kolom rencana terisi sendiri.`, 13);
  header(mc, 4, ['Minggu', 'Tanggal (Senin)', 'Fase', 'Sesi rencana', 'Sesi terlaksana', 'Kehadiran (%)', 'Volume rencana', 'Volume tercapai (%)', 'Intensitas rencana', 'Rasa berat (RPE 1–10)', 'Lama latihan (menit)', 'Beban (RPE × menit)', 'Catatan pelatih'], '#0f766e');
  const num = x => x === undefined || x === null || x === '' ? null : +x, lap = semua(plan);
  for (let w = 0; w < W; w++) {
    const r = 5 + w, l = plan.log[w] || {}, q = RK0 + w, bb = beban(plan, w, lap), sendiri = +l.rpe && +l.menit;
    [f(`${RK}A${q}`, w + 1), f(`${RK}B${q}`, weekDate(plan, w)), f(`${RK}D${q}`, at(plan.phases, w).label.toUpperCase()), f(`${RK}I${q}`, sum(plan.freq[w])), num(l.sesi), num(l.hadir), f(`${RK}F${q}`, plan.vol[w]), num(l.vol), f(`${RK}G${q}`, plan.int[w]), num(l.rpe), num(l.menit), bb !== null && !sendiri ? bb : f(`IF(AND(N(J${r})>0,N(K${r})>0),J${r}*K${r},"")`, sendiri ? bb : ''), l.note || null]
      .forEach((v, k) => { const c = mc.getCell(r, k + 1), o = { h: k === 12 ? 'left' : 'center', fmt: k === 1 ? TGL : [5, 6, 7, 8].includes(k) ? '0"%"' : k === 11 ? '#,##0' : undefined }; c.value = v; [4, 5, 7, 9, 10, 12].includes(k) ? isian(c, o) : style(c, o); });
    angkaSah(mc.getCell(r, 5), 0, 21); angkaSah(mc.getCell(r, 6), 0, 100); angkaSah(mc.getCell(r, 8), 0, 100); angkaSah(mc.getCell(r, 10), 1, 10); angkaSah(mc.getCell(r, 11), 0, 3000);
    style(mc.getCell(r, 3), { size: 9, h: 'center', bold: true, color: '#ffffff', fill: phaseColor(at(plan.phases, w)) }); mc.getRow(r).height = Math.max(18, tinggi(l.note, 44) * 13.5 + 4);
  }
  { const r = 5 + W, e = r - 1, S = c => `${c}5:${c}${e}`, lw = Array.from({ length: W }, (_, w) => plan.log[w] || {}), ada = k => lw.map((l, w) => [num(l[k]), w]).filter(x => x[0] !== null), av = k => { const a = ada(k); return a.length ? sum(a.map(x => x[0])) / a.length : ''; };
    ['TOTAL / RATA-RATA', null, null, f(`SUMIF(${S('E')},">=0",${S('D')})`, sum(ada('sesi').map(x => sum(plan.freq[x[1]])))), f(`SUM(${S('E')})`, sum(ada('sesi').map(x => x[0]))), f(`IFERROR(AVERAGE(${S('F')}),"")`, av('hadir')), null, f(`IFERROR(AVERAGE(${S('H')}),"")`, av('vol')), null, f(`IFERROR(AVERAGE(${S('J')}),"")`, av('rpe')), f(`SUM(${S('K')})`, sum(ada('menit').map(x => x[0]))), f(`SUM(${S('L')})`), f(`IF(D${r}=0,"Belum ada minggu yang dicatat.","Sesi terlaksana "&ROUND(E${r}/D${r}*100,0)&"% dari rencana minggu yang dicatat.")`)]
      .forEach((v, k) => { const c = mc.getCell(r, k + 1); c.value = v; style(c, { bold: true, fill: '#e6f4f2', h: k === 0 || k === 12 ? 'left' : 'center', fmt: [5, 7].includes(k) ? '0"%"' : k === 9 ? '0.0' : k > 9 ? '#,##0' : undefined }); }); mc.mergeCells(r, 1, r, 3); mc.getRow(r).height = 24; }
  mc.addConditionalFormatting(hariIni(`A5:B${4 + W}`, 5)); mc.views = [{ state: 'frozen', xSplit: 2, ySplit: 4, showGridLines: false }]; mc.pageSetup.printTitlesRow = '4:4';

  // ===== HASIL TES =====
  const nilai = v => angka(v) !== null && !String(v).includes(':') ? angka(v) : v || null;
  const mt = sheet('Hasil Tes', '#e8590c'); lebar(mt, [6, 15, 26, 28, 14, 14, 44]); title(mt, 'HASIL TES', `${plan.title}. Tes dijadwalkan di minggu ${plan.tests.map(w => w + 1).join(', ') || '-'}. Isi sel kuning.`, 7);
  header(mt, 4, ['No', 'Tanggal', 'Atlet', 'Jenis tes', 'Hasil', 'Satuan', 'Catatan'], '#0f766e');
  { const awalTes = plan.norms.filter(n => n.name).map(n => [null, null, n.name, nilai(n.value), n.unit, n.value ? 'Tes awal' : 'Tes awal belum dilakukan']), T = testSummary(plan).filter(t => t.n > 1), tren = new Map(T.map(t => [[t.athlete || '', t.name].join('|').toLowerCase(), t]));
    const isi = plan.results.filter(x => x.name || x.value).map(x => { const t = tren.get([x.athlete || '', x.name].join('|').toLowerCase()); return [x.date ? new Date(x.date + 'T00:00:00Z') : null, x.athlete, x.name, nilai(x.value), x.unit, t && x.value === t.last ? `Dari tes pertama: ${t.diff > 0 ? '+' : ''}${String(t.diff).replace('.', ',')} ${t.unit} (${t.baik === null ? 'tetap' : t.baik ? 'membaik' : 'menurun'})` : null]; });
    const semuaTes = [...awalTes, ...isi], n = Math.max(20, semuaTes.length + 8);
    for (let i = 0; i < n; i++) { const r = 5 + i, v = semuaTes[i] || []; mt.getCell(r, 1).value = i + 1; style(mt.getCell(r, 1), { h: 'center' }); for (let k = 0; k < 6; k++) { const c = mt.getCell(r, k + 2); c.value = v[k] ?? null; isian(c, { h: k === 0 || k === 3 || k === 4 ? 'center' : 'left', fmt: k === 0 ? TGL : undefined }); } mt.getRow(r).height = 19; } }
  mt.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }]; mt.pageSetup.printTitlesRow = '4:4';

  // ===== LAPORAN ATLET (hanya bila ada) =====
  const lp = lap.slice(-300);
  if (lp.length) {
    const ml = sheet('Laporan Atlet', '#e8590c'); lebar(ml, [6, 15, 24, 18, 13, 13, 11, 12, 46]); title(ml, 'LAPORAN ATLET', `${plan.title}. ${lp.length} laporan terbaru yang masuk lewat WhatsApp.`, 9);
    header(ml, 4, ['No', 'Tanggal', 'Atlet', 'Jenis', 'Skor kondisi', 'Rasa berat', 'Menit', 'Beban', 'Status dan catatan'], '#0f766e');
    lp.forEach((x, i) => [i + 1, new Date(x.d + 'T00:00:00Z'), x.n, x.k === 'k' ? 'Kondisi' : 'Sesudah latihan', x.k === 'k' ? x.skor / 100 : null, x.rpe || null, x.min || null, x.beban || null, [x.k === 'k' ? status(x)[0] : '', x.note].filter(Boolean).join(' · ')].forEach((v, k) => { const c = ml.getCell(5 + i, k + 1); c.value = v; style(c, { h: k === 2 || k === 8 ? 'left' : 'center', fmt: k === 1 ? TGL : k === 4 ? '0%' : undefined, fill: k === 4 && x.k === 'k' ? CNSC[status(x)[1].toUpperCase()] : undefined }); }));
    ml.autoFilter = `A4:I${4 + lp.length}`; ml.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }]; ml.pageSetup.printTitlesRow = '4:4';
  }

  // ===== MULAI =====
  const ma = awal; Object.assign(ma.pageSetup, { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1, horizontalCentered: true, margins: { left: .45, right: .45, top: .5, bottom: .55, header: .2, footer: .25 } });
  lebar(ma, [25, 36, 3, 23, 30]); title(ma, plan.title.toUpperCase(), 'Program latihan yang disusun dengan Coach Planner', 5);
  section(ma, 4, 'DATA RENCANA', 1, 2); section(ma, 4, 'MINGGU INI', 4, 5);
  const akhir = addDays(weekDate(plan, W - 1), 6), T0 = `${A}$${firstL}$${R.tgl}`, mk = `INT((TODAY()-${T0})/7)+1`, dlm = `AND(TODAY()>=${T0},TODAY()<${T0}+${W * 7})`, ada = now >= 0 && now < W;
  const kiri = [['Cabang olahraga', plan.sportName], ['Atlet / tim', plan.athlete], ['Pelatih', plan.coach], ['Target prestasi', plan.target], ['Target jangka panjang', plan.longTarget], ['Periode', `${fmtLong(weekDate(plan, 0))} – ${fmtLong(akhir)}\n${W} minggu`], ['Lomba utama', main ? `${main.name}${main.place ? ', ' + main.place : ''}\n${evLong(plan, main)}` : '-'], ['Metode', `${(METHODS[plan.method] || METHODS.linier).name}, ${plan.sessions} sesi per minggu`]];
  const wk = (c, res) => f(`IF(${dlm},INDEX(${RC(c)},${mk}),"-")`, ada ? res : '-'), tglLomba = main ? addDays(weekDate(plan, main.week), main.day ?? 0) : null, dt = d => `DATE(${d.getUTCFullYear()},${d.getUTCMonth() + 1},${d.getUTCDate()})`, hr = new Date(), h0 = Date.UTC(hr.getFullYear(), hr.getMonth(), hr.getDate());
  const kanan = [['Tanggal hari ini', f('TODAY()', new Date(h0)), TGL], ['Minggu ke', f(`IF(${dlm},${mk},IF(TODAY()<${T0},"Belum dimulai","Sudah selesai"))`, ada ? now + 1 : now < 0 ? 'Belum dimulai' : 'Sudah selesai')], ['Fase', wk('D', at(plan.phases, kini).label.toUpperCase())], ['Mesosiklus', wk('E', at(plan.meso, kini).label)], ['Volume', wk('F', plan.vol[kini]), '0"%"'], ['Intensitas', wk('G', plan.int[kini]), '0"%"'], ['Total sesi', wk('I', sum(plan.freq[kini]))], ['Menuju lomba utama', tglLomba ? f(`IF(${dt(tglLomba)}>=TODAY(),${dt(tglLomba)}-TODAY(),"Sudah lewat")`, tglLomba >= h0 ? Math.round((tglLomba - h0) / 864e5) : 'Sudah lewat') : '-', '0" hari lagi"']];
  kiri.forEach(([l, v], i) => { const r = 5 + i; set(ma, r, 1, 1, l, { bold: true, fill: '#f1f5f9' }); set(ma, r, 2, 2, v || '-', {}); const [k, x, fmt] = kanan[i]; set(ma, r, 4, 4, k, { bold: true, fill: '#f1f5f9' }); set(ma, r, 5, 5, x, { bold: true, size: 12, fmt, fill: '#e6f4f2' }); ma.getRow(r).height = Math.max(21, tinggi(v, 34) * 13.5 + 7); });
  let r = 14; section(ma, r++, 'CARA MEMAKAI', 1, 5);
  ['Baca kotak “Minggu ini” untuk tahu fase dan beban minggu berjalan. Isinya berganti sendiri setiap hari.', 'Klik nama lembar di daftar bawah ini untuk membukanya. Klik “Kembali ke Mulai” untuk kembali.', 'Sel kuning untuk diisi atau dipilih. Tulisan biru boleh diubah. Tulisan hitam berisi rumus, jangan ditimpa.', `Ubah volume atau intensitas di lembar ${TAHUNAN}. Grafik dan lembar lain ikut menyesuaikan.`, 'Untuk mencetak, buka lembarnya lalu tekan Ctrl+P. Semua lembar sudah diatur untuk kertas A4.']
    .forEach((t, i) => { set(ma, r, 1, 5, `${i + 1}.  ${t}`, {}); ma.getRow(r).height = Math.max(20, tinggi(t, 108) * 13.5 + 7); r++; });
  r++; section(ma, r++, 'DAFTAR LEMBAR', 1, 5);
  [[TAHUNAN, 'Satu musim dalam satu tabel: fase, lomba, volume, intensitas, dan grafik'], [BULANAN, 'Fokus latihan tiap bulan'], [MINGGUAN, 'Pola Senin sampai Minggu dan target intensitas tiap hari'], [REKAP, 'Daftar semua minggu, bisa disaring'], ...daily, ['Catatan Pelaksanaan', 'Diisi tiap akhir minggu: rencana dan kenyataan'], ['Hasil Tes', 'Tempat mencatat hasil tes atlet'], ...(lp.length ? [['Laporan Atlet', 'Laporan kondisi dan rasa berat dari atlet']] : [])]
    .forEach(([n, k]) => { const c = ma.getCell(r, 1); set(ma, r, 2, 5, k, {}); style(c, {}); tautan(c, n, n); ma.getRow(r).height = 19; r++; });
  r++; section(ma, r++, 'TUJUAN LATIHAN', 1, 5);
  [['fisik', 'Persiapan fisik'], ['teknik', 'Persiapan teknik'], ['taktik', 'Persiapan taktik'], ['mental', 'Persiapan mental']].forEach(([k, l]) => { const v = (G[k] || []).join(', ') || '-'; set(ma, r, 1, 1, l, { bold: true, fill: '#f1f5f9' }); set(ma, r, 2, 5, v, {}); ma.getRow(r).height = Math.max(20, tinggi(v, 84) * 13.5 + 7); r++; });
  const nm = plan.norms.filter(n => n.name); if (nm.length) { const v = nm.map(n => `${n.name}: ${n.value ? `${n.value} ${n.unit || ''}`.trim() : 'belum dites'}`).join('   |   '); set(ma, r, 1, 1, 'Hasil tes awal', { bold: true, fill: '#f1f5f9' }); set(ma, r, 2, 5, v, {}); ma.getRow(r).height = Math.max(20, tinggi(v, 84) * 13.5 + 7); r++; }

  if (watermark) wb.eachSheet(ws => { if (ws.name === TAHUNAN) return; const c = ws.getCell(ws.rowCount + 2, 1); c.value = 'Dibuat dengan Coach Planner, versi Gratis'; c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F766E' } }; });
}
