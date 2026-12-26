// Ekspor .xlsx (ExcelJS dari CDN, dimuat saat dibutuhkan). Lembar: Mulai, Program Tahunan, lalu lembar turunannya (linked.js).
import { PERIOD_COLORS, segStarts, monthSpans, periodSpans, weekDate, phaseColor, peakIdx, fmtLong, evShort } from './engine.js';
import { chartPNG } from './chart.js';
import { linkedSheets, colL, TAHUNAN, INPUT, kembali } from './linked.js';
import { grafikHidup } from './grafik-excel.js';

const EXCELJS = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
const JSZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
const loading = {};
function muat(src, nama) {
  if (window[nama]) return Promise.resolve(window[nama]);
  return loading[nama] ||= new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(window[nama]); s.onerror = () => { delete loading[nama]; s.remove(); rej(new Error('Gagal memuat pembuat Excel. Periksa koneksi internet.')); }; document.head.appendChild(s); });
}

const argb = hex => 'FF' + hex.replace('#', '').toUpperCase();
const SOFT = ['#d3f9d8', '#fff3bf', '#ffe8cc', '#d0ebff', '#e5dbff', '#c3fae8', '#ffdeeb', '#e9ecef'];
const MESO = ['#e7f5ff', '#f1f3f5'];
const BIO_FILL = ['#1f7a4d', '#55811f', '#b45309', '#0369a1', '#6d4fc4', '#be3455'];

export async function exportXlsx(plan, { watermark }) {
  const ExcelJS = await muat(EXCELJS, 'ExcelJS');
  const wb = new ExcelJS.Workbook(); wb.creator = plan.coach || 'Coach Planner'; wb.title = plan.title; wb.created = new Date();
  const awal = wb.addWorksheet('Mulai', { properties: { tabColor: { argb: 'FFF59F00' } }, views: [{ showGridLines: false }] });
  const ws = wb.addWorksheet(TAHUNAN, {
    properties: { tabColor: { argb: 'FF0F766E' } },
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: plan.weeks > 60 ? 2 : 1, fitToHeight: 1, horizontalCentered: true, margins: { left: .3, right: .3, top: .35, bottom: .45, header: .2, footer: .2 } },
  });
  const W = plan.weeks, C0 = 3, last = C0 + W - 1; // kolom minggu mulai C
  ws.getColumn(1).width = 24; ws.getColumn(2).width = 14;
  for (let c = C0; c <= last; c++) ws.getColumn(c).width = 5.2;
  const thin = { style: 'thin', color: { argb: 'FFB8C2CC' } };
  const border = { top: thin, left: thin, bottom: thin, right: thin };
  const cell = (r, c) => ws.getCell(r, c);
  const fill = (cl, hex) => { cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(hex) } }; };
  const put = (r, c1, c2, v, o = {}) => {
    if (c2 > c1) ws.mergeCells(r, c1, r, c2);
    const cl = cell(r, c1); cl.value = v;
    cl.alignment = { horizontal: o.h || 'center', vertical: 'middle', wrapText: true, textRotation: o.rot || 0 };
    cl.font = { name: 'Calibri', size: o.size || 9, bold: !!o.bold, color: { argb: argb(o.color || '#1f2937') } };
    if (o.fill) fill(cl, o.fill);
    for (let c = c1; c <= c2; c++) cell(r, c).border = border;
    return cl;
  };
  const label = (r, a, b) => { // label kolom A (dan B)
    if (b === undefined) { put(r, 1, 2, a, { h: 'left', bold: true, fill: '#f1f5f9' }); }
    else { put(r, 1, 1, a, { h: 'left', bold: true, fill: '#f1f5f9' }); put(r, 2, 2, b, { h: 'left', fill: '#f8fafc' }); }
  };

  // ---- Judul (identitas lengkap ada di lembar Mulai) ----
  let r = 1;
  put(r, 1, last, 'PROGRAM LATIHAN TAHUNAN', { size: 15, bold: true, color: '#ffffff', fill: '#0f766e' }); ws.getRow(r).height = 26; r++;
  put(r, 1, last, [plan.title, plan.sportName, plan.athlete && 'Atlet/tim: ' + plan.athlete, plan.coach && 'Pelatih: ' + plan.coach, plan.target && 'Target: ' + plan.target].filter(Boolean).join('   |   '), { size: 10, bold: true, fill: '#e6f4f2' }); ws.getRow(r).height = 20; r++;
  kembali(ws, r); { const c = cell(r, C0); c.value = 'Angka biru boleh diubah. Total, beban, grafik, dan lembar lain ikut menghitung ulang.'; c.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF475569' } }; } r++;

  // ---- Kalender ----
  const top = r, R = {};
  label(r, 'Bulan'); monthSpans(plan).forEach((m, i) => put(r, C0 + m.start, C0 + m.start + m.len - 1, m.len > 2 ? `${m.name} ${m.year}` : m.len > 1 ? m.name : m.name.slice(0, 3), { bold: true, fill: i % 2 ? '#dbeafe' : '#bfdbfe' })); r++;
  R.tgl = r; label(r, 'Tanggal (Senin)'); for (let w = 0; w < W; w++) { const c = put(r, C0 + w, C0 + w, weekDate(plan, w)); c.numFmt = 'd'; } r++;
  R.wno = r; label(r, 'Minggu ke'); for (let w = 0; w < W; w++) put(r, C0 + w, C0 + w, w + 1, { bold: true, fill: '#e2e8f0' }); r++;
  const freezeRow = R.wno, L0 = colL(C0), LN = colL(last);
  ws.addConditionalFormatting({ ref: `${L0}${R.tgl}:${LN}${R.wno}`, rules: [{ type: 'expression', priority: 1, formulae: [`AND(TODAY()>=${L0}$${R.tgl},TODAY()<${L0}$${R.tgl}+7)`], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF59F00' } }, font: { bold: true, color: { argb: 'FF1A1200' } } } }] });

  // ---- Periode, fase, meso ----
  label(r, 'Periode latihan'); { let s = 0; periodSpans(plan).forEach(p => { put(r, C0 + s, C0 + s + p.len - 1, p.len > 1 ? p.name : '', { bold: true, color: '#ffffff', fill: PERIOD_COLORS[p.name] || '#475569' }); s += p.len; }); } ws.getRow(r).height = 20; r++;
  R.phase = r; label(r, 'Fase latihan'); { const st = segStarts(plan.phases); plan.phases.forEach((p, i) => put(r, C0 + st[i], C0 + st[i] + p.len - 1, p.label.toUpperCase(), { bold: true, color: '#ffffff', fill: phaseColor(p) })); } ws.getRow(r).height = 30; r++;
  R.meso = r; label(r, 'Mesosiklus'); { const st = segStarts(plan.meso); plan.meso.forEach((m, i) => put(r, C0 + st[i], C0 + st[i] + m.len - 1, m.label, { fill: MESO[i % 2] })); } r++;
  R.test = r; label(r, 'Tes'); for (let w = 0; w < W; w++) { const on = plan.tests.includes(w); put(r, C0 + w, C0 + w, on ? 'T' : null, on ? { bold: true, fill: '#ffd8a8' } : {}); } r++;
  R.camp = r; label(r, 'Training camp'); for (let w = 0; w < W; w++) { const on = plan.camps.includes(w); put(r, C0 + w, C0 + w, on ? 'TC' : null, on ? { bold: true, fill: '#d0bfff' } : {}); } r++;

  // ---- Pertandingan ----
  R.ev = r; label(r, 'Pertandingan'); let panjang = 0;
  for (let w = 0; w < W; w++) {
    const ev = plan.events.filter(e => e.week === w);
    const txt = ev.map(e => (e.main ? '★ ' : '') + e.name + (e.place ? ` (${e.place})` : '') + ' · ' + evShort(plan, e)).join(' / '); panjang = Math.max(panjang, txt.length);
    put(r, C0 + w, C0 + w, txt || null, ev.length ? { rot: 90, bold: true, fill: ev.some(e => e.main) ? '#c92a2a' : '#ffd43b', color: ev.some(e => e.main) ? '#ffffff' : '#1f2937' } : {});
  }
  ws.getRow(r).height = Math.min(220, Math.max(60, panjang * 5.4 + 12)); r++;
  label(r, 'Target jangka menengah'); { const st = segStarts(plan.targets); plan.targets.forEach((g, i) => put(r, C0 + st[i], C0 + st[i] + g.len - 1, g.label, { fill: SOFT[i % SOFT.length] })); } ws.getRow(r).height = 28; r++;

  // ---- Biomotor ----
  plan.bio.forEach((b, bi) => {
    label(r, b.name); const st = segStarts(b.segs);
    b.segs.forEach((g, i) => put(r, C0 + st[i], C0 + st[i] + g.len - 1, g.label || null, { fill: i % 2 ? SOFT[(bi + 1) % SOFT.length] : BIO_FILL[bi % BIO_FILL.length], bold: i % 2 === 0, color: i % 2 ? '#1f2937' : '#ffffff' }));
    ws.getRow(r).height = 28; r++;
  });
  r++;

  // ---- Beban latihan ----
  const nr = (name, sub, arr, o = {}, batas) => {
    label(r, name, sub);
    for (let w = 0; w < W; w++) { const c = put(r, C0 + w, C0 + w, arr(w), batas ? { ...o, color: INPUT.teks } : o); if (batas) c.dataValidation = { type: 'whole', operator: 'between', formulae: batas, showErrorMessage: true, errorTitle: 'Angka di luar batas', error: `Isi angka ${batas[0]} sampai ${batas[1]}.` }; }
    r++; return r - 1;
  };
  const sumRow = (row, a, b, vals) => { label(row, '', 'Total'); for (let w = 0; w < W; w++) { const L = colL(C0 + w); put(row, C0 + w, C0 + w, { formula: `SUM(${L}${a}:${L}${b})`, result: vals(w) }, { bold: true, fill: '#cfe8fb' }); } };
  const add = a => a.reduce((x, y) => x + y, 0);
  R.vol = nr('Volume (%)', '', w => plan.vol[w], { fill: '#dbeafe' }, [0, 100]);
  R.int = nr('Intensitas (%)', '', w => plan.int[w], { fill: '#ffe3e3' }, [0, 100]);
  R.peak = r; label(r, 'Indeks puncak (1–5)', ''); { const pk = Array.from({ length: W }, (_, w) => peakIdx(plan, w)); for (let w = 0; w < W; w++) put(r, C0 + w, C0 + w, pk[w]); } r++;
  put(r, 1, 2, 'Intensitas tiap kategori (1–5)', { h: 'left', bold: true, color: '#ffffff', fill: '#334155' }); r++;
  const iStart = r;
  plan.cats.forEach((c, k) => nr('', c, w => plan.ci[w][k], {}, [0, 5]));
  R.iTot = r; sumRow(r, iStart, r - 1, w => add(plan.ci[w])); r++;
  put(r, 1, 2, 'Frekuensi tiap kategori (sesi)', { h: 'left', bold: true, color: '#ffffff', fill: '#334155' }); r++;
  const fStart = r;
  plan.cats.forEach((c, k) => nr('', c, w => plan.freq[w][k], {}, [0, 21]));
  R.fTot = r; sumRow(r, fStart, r - 1, w => add(plan.freq[w])); r++;
  R.load = r; label(r, 'Beban latihan', 'Int × Frek');
  for (let w = 0; w < W; w++) { const L = colL(C0 + w); put(r, C0 + w, C0 + w, { formula: `${L}${R.iTot}*${L}${R.fTot}`, result: add(plan.ci[w]) * add(plan.freq[w]) }, { bold: true, fill: '#ffec99' }); }
  r += 2;

  // ---- Grafik: gambar sebagai cadangan, lalu diganti grafik Excel asli yang ikut berubah ----
  put(r, 1, 2, 'Grafik volume & intensitas', { h: 'left', bold: true, fill: '#f1f5f9' });
  const gr = { baris: r, tinggi: 15 };
  try {
    const png = await chartPNG(plan, { colW: 41, height: 300, scale: 1.5, padR: 0 });
    ws.addImage(wb.addImage({ base64: png.dataUrl, extension: 'png' }), { tl: { col: 1.58, row: r }, br: { col: last, row: r + gr.tinggi }, editAs: 'twoCell' });
  } catch (e) { console.warn('grafik', e); }
  r += gr.tinggi + 1;

  if (watermark) { put(r, 1, last, 'Dibuat dengan Coach Planner, versi Gratis. Upgrade ke Pro untuk ekspor tanpa tanda ini.', { size: 10, bold: true, color: '#0f766e', fill: '#e6f4f2' }); r++; }
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: freezeRow, showGridLines: false, zoomScale: 90 }];
  ws.pageSetup.printTitlesRow = `${top}:${freezeRow}`; ws.pageSetup.printArea = `A1:${LN}${r}`; if (W > 60) ws.pageSetup.printTitlesColumn = 'A:B';

  linkedSheets(wb, awal, plan, R, C0, { fill, border, argb, watermark });
  wb.eachSheet(s => { s.headerFooter.oddFooter = `&L&8${(watermark ? 'Coach Planner (versi Gratis)' : plan.title).replace(/&/g, '&&')}&C&8&A&R&8Halaman &P dari &N`; });
  wb.calcProperties = { fullCalcOnLoad: true };

  let buf = await wb.xlsx.writeBuffer();
  try { buf = await grafikHidup(await muat(JSZIP, 'JSZip'), buf, { sheet: TAHUNAN, W, L0, LN, R, lomba: plan.events.find(e => e.main) }); } catch (e) { console.warn('Grafik memakai gambar.', e); }
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = ((plan.title || '').replace(/[^\p{L}\p{N}\- ]+/gu, '').trim().replace(/\s+/g, '-') || 'periodisasi') + '.xlsx';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  return blob;
}
