// "Minggu ini" + bagikan ke atlet (tautan baca-saja, gambar). Data tautan ada di alamatnya sendiri, tidak disimpan di server.
import * as E from './engine.js';
import { DAYS } from './templates.js';
import { tombolGerak } from './gerak/cocok.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BLN = E.BULAN.map(b => b.slice(0, 3));
const tgl = d => `${d.getUTCDate()} ${BLN[d.getUTCMonth()]}`;
export const rentang = d => `${tgl(d)} – ${tgl(E.addDays(d, 6))} ${E.addDays(d, 6).getUTCFullYear()}`;
const CNS_LABEL = { HIGH: 'Berat', SEDANG: 'Sedang', LOW: 'Ringan', REST: 'Istirahat' };

// Ringkasan satu minggu: dipakai tab Minggu ini, tautan atlet, dan gambar
export function weekData(plan, w) {
  const ph = plan.phases[E.segAt(plan.phases, w)], start = E.weekDate(plan, w), menu = plan.menus?.[ph.key] || [];
  const evs = plan.events.filter(e => e.week === w), main = plan.events.find(e => e.main);
  return {
    id: plan.id || '', title: plan.title, athlete: plan.athlete || '', coach: plan.coach || '', start: E.fmtISO(start), w: w + 1, W: plan.weeks,
    phase: ph.label, key: ph.key, meso: plan.meso[E.segAt(plan.meso, w)].label, vol: plan.vol[w], int: plan.int[w],
    test: plan.tests.includes(w) ? 1 : 0, camp: plan.camps.includes(w) ? 1 : 0,
    main: main && main.week >= w ? [main.name, main.week - w] : null,
    events: evs.filter(e => !Number.isInteger(e.day)).map(e => e.name),
    days: DAYS.map((day, i) => {
      const m = plan.micro.find(x => x.day === day) || {}, ev = evs.filter(e => e.day === i).map(e => (e.main ? '★ ' : '') + e.name + (e.place ? ` (${e.place})` : ''));
      const ses = ev.length ? [] : menu.filter(s => s.day === day), rest = m.cns === 'REST' && !ses.length && !ev.length;
      return {
        cns: ev.length || rest ? (rest ? 'REST' : '') : ph.key === 'TR' ? 'LOW' : m.cns === 'REST' ? 'LOW' : m.cns || '',
        tgt: ev.length || rest || !m.rel ? 0 : Math.round(plan.int[w] * m.rel), ev,
        fokus: ses.length || ev.length ? '' : rest ? 'Istirahat / pemulihan' : ph.key === 'TR' ? 'Aktivitas ringan bebas atau istirahat' : m.fokus || '',
        ses: ses.map(s => [s.title, s.items.map(it => [it.fase, it.latihan, it.dosis, +it.int || 0, it.rest, it.cue])]),
      };
    }),
  };
}

export function weekHTML(d, { editable = false } = {}) {
  const start = E.parseDate(d.start), today = E.fmtISO(E.todayUTC());
  const inWeek = DAYS.some((_, i) => E.fmtISO(E.addDays(start, i)) === today);
  return `<div class="wk-stats"><div><small>Fase</small><b style="color:${E.phaseText(d.key)}">${esc(d.phase)}</b></div><div><small>Mesosiklus</small><b>${esc(d.meso)}</b></div><div><small>Volume</small><b>${+d.vol}%</b></div><div><small>Intensitas</small><b>${+d.int}%</b></div></div>
    ${d.main || d.test || d.camp || d.events.length ? `<div class="wk-info">${d.main ? `<span class="badge">★ ${esc(d.main[0])} ${+d.main[1] ? `· ${+d.main[1]} minggu lagi` : '· minggu ini'}</span>` : ''}${d.test ? '<span class="badge">Minggu tes</span>' : ''}${d.camp ? '<span class="badge">Training camp</span>' : ''}${d.events.map(e => `<span class="badge">● ${esc(e)} minggu ini</span>`).join('')}</div>` : ''}
    <div class="wk-days">${d.days.map((x, i) => {
      const dt = E.addDays(start, i), now = E.fmtISO(dt) === today;
      const judul = x.ev.length ? x.ev.join(' / ') : x.ses.length ? x.ses.map(s => s[0]).join(' + ') : x.fokus;
      const head = `<span class="wk-date"><b>${DAYS[i]}</b><small>${tgl(dt)}</small></span><span class="wk-title">${now ? '<em>Hari ini</em>' : ''}${esc(judul)}</span>${CNS_LABEL[x.cns] ? `<span class="cns cns-${x.cns.toLowerCase()}">${CNS_LABEL[x.cns]}</span>` : ''}`;
      if (!x.ses.length) return `<div class="wk-day ${now ? 'now' : ''} ${x.ev.length ? 'race' : ''}"><div class="wk-head">${head}</div></div>`;
      return `<details class="wk-day ${now ? 'now' : ''}" ${now || (!inWeek && i === d.days.findIndex(q => q.ses.length)) ? 'open' : ''}><summary class="wk-head">${head}</summary>
        <button type="button" class="btn btn-primary wk-mulai no-print" data-latih="${i}"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>Mulai latihan</span></button>
        ${x.tgt ? `<p class="tip">Target beban hari ini ${+x.tgt}%. Angka “usaha” di tiap latihan adalah persen dari kemampuan maksimal.</p>` : ''}
        ${x.ses.map(s => `${x.ses.length > 1 ? `<h4>${esc(s[0])}</h4>` : ''}<ol>${s[1].map(it => `<li><small>${esc(it[0])}</small><b>${esc(it[1])}</b><span>${[it[2], +it[3] ? `usaha ${+it[3]}%` : '', it[4] && it[4] !== '—' ? 'istirahat ' + it[4] : ''].filter(Boolean).map(esc).join(' · ')}</span>${it[5] ? `<i>${esc(it[5])}</i>` : ''}${tombolGerak(it[1])}</li>`).join('')}</ol>`).join('')}</details>`;
    }).join('')}</div>`;
}

// ---------- tautan ----------
const KEYS = ['title', 'athlete', 'coach', 'start', 'w', 'W', 'phase', 'key', 'meso', 'vol', 'int', 'test', 'camp', 'main', 'events'];
const b64 = u8 => { let s = ''; u8.forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const pipe = async (u8, T, mode) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new T(mode))).arrayBuffer());
export async function encodeWeek(d, brand) {
  const raw = new TextEncoder().encode(JSON.stringify([1, KEYS.map(k => d[k]), d.days.map(x => [x.cns, x.tgt, x.ev, x.fokus, x.ses]), brand ? 1 : 0, d.id || '']));
  try { return 'z' + b64(await pipe(raw, CompressionStream, 'deflate-raw')); } catch { return 'j' + b64(raw); }
}
export async function decodeWeek(s) {
  let u = unb64(s.slice(1)); if (s[0] === 'z') u = await pipe(u, DecompressionStream, 'deflate-raw');
  const [v, a, days, brand, id] = JSON.parse(new TextDecoder().decode(u)); if (v !== 1 || days.length !== 7) throw new Error('format');
  const d = Object.fromEntries(KEYS.map((k, i) => [k, a[i]]));
  if (!/^\d{4}-\d\d-\d\d$/.test(d.start)) throw new Error('format');
  d.days = days.map(([cns, tgt, ev, fokus, ses]) => ({ cns, tgt, ev, fokus, ses })); d.brand = !!brand; d.id = /^[\w-]{1,60}$/.test(id || '') ? id : ''; return d;
}

// ---------- gambar (PNG) untuk WhatsApp ----------
export async function weekImage(d, brand) {
  try { await document.fonts.ready; } catch { }
  const W = 1080, P = 48, F = "Inter,'Segoe UI',Arial,sans-serif", start = E.parseDate(d.start);
  const paint = (g, H) => {
    const font = (sz, wt = 500) => { g.font = `${wt} ${sz}px ${F}`; };
    const wrap = (t, x, y, max, lh) => { let line = ''; for (const word of String(t).split(' ')) { const n = line ? line + ' ' + word : word; if (g.measureText(n).width > max && line) { g.fillText(line, x, y); y += lh; line = word; } else line = n; } g.fillText(line, x, y); return y + lh; };
    if (H) { g.fillStyle = '#f6f8f8'; g.fillRect(0, 0, W, H); }
    g.fillStyle = '#0f766e'; g.fillRect(0, 0, W, 250); g.fillStyle = '#fff';
    font(30, 600); g.fillText(`Minggu ${d.w} dari ${d.W} · ${rentang(start)}`, P, 66);
    font(44, 800); let t = d.title; while (g.measureText(t).width > W - 2 * P && t.length > 4) t = t.slice(0, -2).trimEnd() + '…'; g.fillText(t, P, 126);
    font(28, 600); g.fillText(`${d.phase} · ${d.meso} · volume ${d.vol}% · intensitas ${d.int}%`, P, 176);
    if (d.main) g.fillText(`★ ${d.main[0]} ${d.main[1] ? `${d.main[1]} minggu lagi` : 'minggu ini'}`, P, 220);
    let y = 300;
    d.days.forEach((x, i) => {
      g.fillStyle = '#0f766e'; font(28, 800); g.fillText(DAYS[i], P, y); g.fillStyle = '#5b6678'; font(24); g.fillText(tgl(E.addDays(start, i)), P, y + 32);
      g.fillStyle = x.ev.length ? '#c2410c' : '#0f172a'; font(30, 700);
      let yy = wrap(x.ev.length ? x.ev.join(' / ') : x.ses.length ? x.ses.map(s => s[0]).join(' + ') : x.fokus, 230, y, W - 230 - P, 38);
      g.fillStyle = '#334155'; font(25);
      x.ses.forEach(s => s[1].forEach(it => { yy = wrap(`• ${it[1]}${it[2] ? ' — ' + it[2] : ''}`, 230, yy, W - 230 - P, 33); }));
      y = Math.max(yy, y + 50) + 8; g.fillStyle = '#d7dee6'; g.fillRect(P, y - 14, W - 2 * P, 2); y += 34;
    });
    g.fillStyle = '#5b6678'; font(24, 600); g.fillText([d.coach && 'Pelatih: ' + d.coach, brand && 'Dibuat dengan Coach Planner'].filter(Boolean).join(' · '), P, y); return y + 40;
  };
  const cv = document.createElement('canvas'); cv.width = W; cv.height = 10; const H = Math.ceil(paint(cv.getContext('2d'), 0));
  cv.height = H; paint(cv.getContext('2d'), H);
  return new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('Gambar gagal dibuat')), 'image/png'));
}
