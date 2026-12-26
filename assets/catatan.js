// Catatan pelaksanaan (rencana vs kenyataan) + hasil tes.
import * as E from './engine.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const has = v => v !== '' && v !== undefined && v !== null;
export const logged = plan => Array.from({ length: plan.weeks }, (_, w) => w).filter(w => { const l = plan.log?.[w]; return l && ['sesi', 'hadir', 'vol', 'rpe', 'menit', 'note'].some(k => has(l[k])); });

export const logFields = (plan, w) => { const l = plan.log?.[w] || {}; const f = (k, lab, max, ph) => `<label class="f"><span>${lab}</span><input class="in" type="number" inputmode="numeric" min="${k === 'rpe' ? 1 : 0}" max="${max}" data-p="log.${w}.${k}" data-kind="opt" placeholder="${ph}" value="${esc(l[k] ?? '')}"></label>`;
  return `<div class="log-row">${f('sesi', `Sesi terlaksana (rencana ${E.sum(plan.freq[w])})`, 21, 'mis. ' + E.sum(plan.freq[w]))}${f('hadir', 'Kehadiran (%)', 100, 'mis. 90')}${f('vol', `Volume tercapai (rencana ${plan.vol[w]}%)`, 100, '%')}${f('rpe', 'Rasa berat RPE (1–10)', 10, 'mis. 7')}${f('menit', 'Lama latihan seminggu (menit)', 3000, 'mis. 540')}</div><label class="f"><span>Catatan pelatih</span><textarea class="in" rows="2" data-p="log.${w}.note" placeholder="Cuaca, cedera, hal penting">${esc(l.note || '')}</textarea></label>`; };

// "11,52" / "1:02.30" → angka; selain itu null
export const angka = v => { const s = String(v ?? '').trim().replace(',', '.'); const m = s.match(/^(\d+):(\d+(?:\.\d+)?)$/); if (m) return +m[1] * 60 + +m[2]; return /^-?\d+(\.\d+)?$/.test(s) ? +s : null; };
const cepat = u => /^(detik|dtk|s|sec|mnt|menit|min)$/i.test(String(u || '').trim());
export function testSummary(plan) {
  const g = new Map();
  (plan.results || []).filter(r => r.name && angka(r.value) !== null).sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1).forEach(r => { const k = [r.athlete || '', r.name, r.unit || ''].map(x => x.trim().toLowerCase()).join('|'); if (!g.has(k)) g.set(k, []); g.get(k).push(r); });
  return [...g.values()].map(a => { const f = a[0], l = a[a.length - 1], d = +(angka(l.value) - angka(f.value)).toFixed(2); return { athlete: f.athlete, name: f.name, unit: f.unit || '', first: f.value, last: l.value, n: a.length, diff: d, baik: d === 0 ? null : cepat(f.unit) ? d < 0 : d > 0 }; });
}
export function summaryHTML(plan) {
  const ws = logged(plan), avg = (k) => { const a = ws.map(w => plan.log[w][k]).filter(has).map(Number); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
  const sw = ws.filter(w => has(plan.log[w].sesi)), done = sw.reduce((s, w) => s + +plan.log[w].sesi, 0), pl = sw.reduce((s, w) => s + E.sum(plan.freq[w]), 0);
  const n = x => x === null ? '—' : String(Math.round(x * 10) / 10).replace('.', ',');
  const T = testSummary(plan);
  return `<div class="wk-stats"><div><small>Minggu tercatat</small><b>${ws.length}</b></div><div><small>Sesi terlaksana</small><b>${pl ? `${done}/${pl} (${Math.round(done / pl * 100)}%)` : '—'}</b></div><div><small>Rata-rata kehadiran</small><b>${avg('hadir') === null ? '—' : n(avg('hadir')) + '%'}</b></div><div><small>Rata-rata RPE</small><b>${n(avg('rpe'))}</b></div></div>
    ${ws.length ? chart(plan, ws) : '<p class="tip" style="padding:0 16px 14px;margin:0">Isi catatan minggu pertama, lalu grafik rencana dan kenyataan muncul di sini.</p>'}
    ${T.length ? `<div style="overflow-x:auto"><table class="prog"><thead><tr><th>Atlet</th><th>Tes</th><th>Awal</th><th>Terbaru</th><th>Perubahan</th></tr></thead><tbody>${T.map(t => `<tr><td>${esc(t.athlete || '—')}</td><td>${esc(t.name)}</td><td>${esc(t.first)} ${esc(t.unit)}</td><td>${esc(t.last)} ${esc(t.unit)}</td><td>${t.n < 2 ? 'Baru 1 tes' : `<b style="color:${t.baik === null ? 'inherit' : t.baik ? '#2b7a3b' : '#c92a2a'}">${t.diff > 0 ? '+' : ''}${String(t.diff).replace('.', ',')} ${t.baik === null ? '(tetap)' : t.baik ? '(membaik)' : '(menurun)'}</b>`}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
}
function chart(plan, ws) {
  const cw = 30, W = plan.weeks, w = 44 + W * cw + 10, h = 220, y = v => 14 + 160 - v / 100 * 160, x = i => 44 + i * cw + cw / 2;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-size="11" fill="#334155" role="img" aria-label="Rencana dan kenyataan per minggu">`;
  for (let v = 0; v <= 100; v += 25) s += `<line x1="44" x2="${w - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#e2e8f0"/><text x="38" y="${y(v) + 4}" text-anchor="end">${v}%</text>`;
  for (let i = 0; i < W; i++) if (i % 2 === 0) s += `<text x="${x(i)}" y="190" text-anchor="middle">${i + 1}</text>`;
  ws.forEach(i => { const l = plan.log[i]; if (has(l.vol)) s += `<rect x="${x(i) - 11}" y="${y(l.vol)}" width="10" height="${174 - y(l.vol)}" fill="#2563eb" opacity=".45"><title>Minggu ${i + 1}: volume ${l.vol}%</title></rect>`; if (has(l.rpe)) s += `<rect x="${x(i) + 1}" y="${y(l.rpe * 10)}" width="10" height="${174 - y(l.rpe * 10)}" fill="#e03131" opacity=".45"><title>Minggu ${i + 1}: RPE ${l.rpe}</title></rect>`; });
  [[plan.vol, '#2563eb'], [plan.int, '#e03131']].forEach(([a, c]) => s += `<polyline fill="none" stroke="${c}" stroke-width="2" points="${a.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>`);
  return `<div style="overflow-x:auto;padding:0 8px" id="lc">${s}</svg></div><p class="tip" style="padding:0 16px 12px;margin:0">Garis = rencana, batang = kenyataan. <b style="color:#2563eb">Biru</b> volume, <b style="color:#e03131">merah</b> intensitas (RPE × 10).</p>`;
}
export function catatanHTML(plan, w, weekOpts) {
  return `<div class="panel"><div class="panel-head"><h2>Rencana dan kenyataan</h2></div><div id="cat-sum">${summaryHTML(plan)}</div></div>
    <div class="panel"><div class="panel-head"><h2>Catat minggu</h2><label class="tip"><select class="in" id="selw" aria-label="Pilih minggu" style="min-height:40px;width:auto;max-width:100%">${weekOpts}</select></label></div><div style="padding:14px 16px">${logFields(plan, w)}</div></div>
    <div class="panel"><div class="panel-head"><h2>Hasil tes</h2><button class="btn btn-ghost btn-sm" id="addr">+ Tambah hasil tes</button></div>
    <datalist id="dl-tes">${[...new Set([...plan.norms.map(n => n.name), ...plan.results.map(r => r.name)])].filter(Boolean).map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    ${plan.results.length ? `<div class="res-list">${plan.results.map((r, i) => { const f = (k, lab, a = '') => `<label class="f"><span>${lab}</span><input class="in" data-p="results.${i}.${k}" value="${esc(r[k] || '')}" ${a}></label>`; return `<div class="res">${f('date', 'Tanggal', 'type="date"')}${f('athlete', 'Atlet')}${f('name', 'Jenis tes', 'list="dl-tes"')}${f('value', 'Hasil', 'inputmode="text" placeholder="mis. 11,52"')}${f('unit', 'Satuan', 'placeholder="detik, m, kg"')}<button class="btn btn-ghost btn-icon" data-delr="${i}" aria-label="Hapus hasil tes">×</button></div>`; }).join('')}</div>` : '<p class="tip" style="padding:14px 16px;margin:0">Belum ada hasil tes. Tambahkan tes awal, lalu bandingkan dengan tes berikutnya.</p>'}</div>`;
}
