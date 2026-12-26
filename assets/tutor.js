// Tutorial bergerak Coach Planner: pemutar, kamera, kursor, dan tokoh. Tanpa suara, tanpa berkas video.
// Diturunkan dari pemutar tutorial Podia milik pemilik aplikasi ini. Setiap bingkai dihitung dari waktu t,
// jadi bisa dijeda dan digeser seperti video. Isinya ada di tutor-isi.js. Semua nama di dalamnya karangan.
if (!document.querySelector('link[data-tutor]')) await new Promise(res => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.tutor = ''; l.href = new URL('./tutor.css', import.meta.url); l.onload = l.onerror = res; document.head.append(l); });
const W = 960, TG = 640, e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const jepit = (v, a, b) => Math.max(a, Math.min(b, v)), halus = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, lentur = p => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2), rad = Math.PI / 180;
const tenang = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Tokoh: rangka dua ruas tiap lengan dan kaki, telapak selalu menapak ---------- */
const PEGANG = {
  megafon: '<path d="M2 -5L34 -17V17L2 5Z" fill="#fff" stroke="#14161b" stroke-width="2"/><rect x="-8" y="-6" width="12" height="12" rx="4" fill="var(--accent)"/>',
  jam: '<circle r="12" fill="var(--accent)" stroke="#14161b" stroke-width="2"/><circle r="7.500" fill="#fff"/><path d="M0 0V-6" stroke="#14161b" stroke-width="2"/>',
  papan: '<rect x="-4" y="-30" width="30" height="38" rx="4" fill="#8a5a34"/><rect x="-1" y="-25" width="24" height="30" rx="2" fill="#fff"/><path d="M3 -18H19M3 -11H19M3 -4H14" stroke="#b9c0cc" stroke-width="3"/>',
  hp: '<rect x="-3" y="-22" width="17" height="30" rx="4" fill="#14161b"/><rect x="-1" y="-19" width="13" height="23" rx="2" fill="#8fd3ff"/>',
  medali: '<path d="M-6 -20L2 0M10 -20L2 0" stroke="var(--brand)" stroke-width="5"/><circle cx="2" cy="6" r="11" fill="#ffd23f" stroke="#b98500" stroke-width="2"/>'
};
const POSE = {
  lari: f => { const p = [f, f + Math.PI].map(x => ({ a: 46 * Math.sin(x) + 10, b: 16 + 84 * Math.max(0, Math.cos(x - .25)) })); return { kaki: p, tangan: [{ a: -48 * Math.sin(f), b: 92 }, { a: 48 * Math.sin(f), b: 92 }], miring: 11, lompat: 7 * Math.abs(Math.sin(f)) }; },
  jalan: f => ({ kaki: [f, f + Math.PI].map(x => ({ a: 23 * Math.sin(x) + 3, b: 6 + 36 * Math.max(0, Math.cos(x - .2)) })), tangan: [{ a: -22 * Math.sin(f), b: 16 }, { a: 22 * Math.sin(f), b: 16 }], miring: 2, lompat: 0 }),
  diri: f => ({ kaki: [{ a: 4, b: 2 }, { a: -5, b: 2 }], tangan: [{ a: 7 + 2 * Math.sin(f / 4), b: 14 }, { a: -5, b: 12 }], miring: Math.sin(f / 4) * 1.2, lompat: 0 }),
  pegang: f => ({ kaki: [{ a: 5, b: 3 }, { a: -6, b: 3 }], tangan: [{ a: 26 + 3 * Math.sin(f / 3), b: 68 }, { a: 18, b: 74 }], miring: 1.500 + Math.sin(f / 4), lompat: 0 }),
  beri: f => ({ kaki: [{ a: 7, b: 3 }, { a: -8, b: 4 }], tangan: [{ a: 58 + 10 * Math.sin(f / 3), b: 24 }, { a: 10, b: 24 }], miring: 5 + 2 * Math.sin(f / 3), lompat: 0 }),
  lambai: f => ({ kaki: [{ a: 4, b: 2 }, { a: -5, b: 2 }], tangan: [{ a: 138, b: 26 + 26 * Math.sin(f) }, { a: -8, b: 12 }], miring: 0, lompat: 0 }),
  toa: f => ({ kaki: [{ a: 7, b: 3 }, { a: -8, b: 3 }], tangan: [{ a: 72 + 3 * Math.sin(f / 2), b: 52 }, { a: 12, b: 60 }], miring: 4 + 2 * Math.sin(f / 2), lompat: 0 }),
  sorak: f => { const j = Math.max(0, Math.sin(f * .8)); return { kaki: [{ a: 6 + 9 * j, b: 6 + 26 * (1 - j) }, { a: -9 - 7 * j, b: 6 + 22 * (1 - j) }], tangan: [{ a: 150 + 14 * Math.sin(f), b: 18 }, { a: 196 - 14 * Math.sin(f), b: -16 }], miring: 0, lompat: 22 * j }; }
};
const KULIT = ['#e0a878', '#c98a5b', '#f0c39b', '#a86f45'];
/* o: {x, y, s, pose, ke, mulai, sampai, lalu, balik, kaus, celana, panjang, kulit, rambut:'pendek|kuncir|jilbab', no, bawa, cepat, geser} */
export const orang = o => `<g class="tu-org" data-o="${e(JSON.stringify(o))}"><ellipse class="by" rx="25" ry="5" fill="#000" opacity=".2"/><g class="bd"><path class="tb"/><circle class="hb" r="6.500"/><path class="kb"/><path class="cb"/><path class="sb"/><path class="bdn"/><g class="nm">${o.no ? `<rect x="-14" y="-11" width="28" height="21" rx="3" fill="#fff"/><text y="6" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="16" fill="#14161b">${e(o.no)}</text>` : ''}</g><g class="kp"></g><path class="kd"/><path class="cd"/><path class="sd"/><g class="bw">${PEGANG[o.bawa] || ''}</g><path class="td"/><path class="ln"/><circle class="hd" r="6.500"/></g></g>`;
function kepala(o, k) {
  const r = o.warnaRambut || '#2b1d16', w = o.jilbab || '#5a4fcf', muka = `<circle r="17" fill="${k}"/><path d="M15 -2q7 4 1 7" fill="${k}"/><circle cx="8.500" cy="-2" r="2.200" fill="#14161b"/><path d="M5 7q5 4 9 0" stroke="#7b3d24" stroke-width="2.200" fill="none" stroke-linecap="round"/>`;
  if (o.rambut === 'jilbab') return `${muka}<path d="M12 -15C-4 -27 -25 -14 -22 8L-21 34Q-4 46 13 33L10 17C2 17 -4 10 -4 1C-4 -6 3 -11 12 -15Z" fill="${w}"/>`;
  if (o.rambut === 'kuncir') return `<path class="kc" d="M-14 -8Q-34 -6 -32 12Q-22 10 -12 0Z" fill="${r}"/>${muka}<path d="M15 -9C8 -9 2 -8 -3 -3L-8 5C-18 7 -21 -9 -13 -16C-4 -24 12 -21 15 -9Z" fill="${r}"/>`;
  return `${muka}<path d="M16 -9C9 -8 2 -10 -4 -5L-8 5C-19 6 -20 -10 -12 -17C-2 -24 14 -21 16 -9Z" fill="${r}"/>`;
}
function gerakOrang(g, t) {
  const o = g._o || (g._o = JSON.parse(g.dataset.o)), q = g._q || (g._q = Object.fromEntries(['by', 'bd', 'tb', 'hb', 'kb', 'cb', 'sb', 'bdn', 'nm', 'kp', 'kd', 'cd', 'sd', 'td', 'ln', 'hd', 'bw'].map(k => [k, g.querySelector('.' + k)])));
  const kulit = KULIT[o.kulit || 0], kaus = o.kaus || 'var(--brand)', cel = o.celana || '#23272f';
  if (!g._siap) {
    g._siap = 1; q.kp.innerHTML = kepala(o, kulit); const s = (p, w, c) => { p.setAttribute('fill', 'none'); p.setAttribute('stroke', c); p.setAttribute('stroke-width', w); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); };
    s(q.tb, 11, kulit); s(q.td, 11, kulit); s(q.ln, 14, kaus); s(q.kb, 14, o.panjang ? cel : kulit); s(q.kd, 14, o.panjang ? cel : kulit); s(q.cb, 18, cel); s(q.cd, 18, cel); s(q.sb, 11, o.sepatu || '#fff'); s(q.sd, 11, o.sepatu || '#fff'); s(q.bdn, 33, kaus); q.hb.setAttribute('fill', kulit); q.hd.setAttribute('fill', kulit); ['tb', 'kb', 'cb', 'sb', 'hb'].forEach(k => q[k].style.filter = 'brightness(.82)');
  }
  const m = o.mulai || 0, s = o.sampai == null ? m + 2 : o.sampai, p = o.ke == null ? 0 : jepit((t - m) / (s - m), 0, 1), jalan = o.ke != null && t >= m && t < s, nama = o.ke == null ? (o.lalu && t >= s ? o.lalu : o.pose || 'diri') : jalan ? o.pose || 'jalan' : t < m ? o.awal || 'diri' : o.lalu || 'diri';
  const laju = (o.cepat || 1) * ({ lari: 12.5, jalan: 7.5, sorak: 8, lambai: 9 }[nama] || 6), P = POSE[nama](t * laju + (o.geser || 0));
  const x = o.x + (o.ke == null ? 0 : (o.ke - o.x) * (o.rata ? p : p < .08 || p > .92 ? halusUjung(p) : p));
  const ujung = (x0, y0, L, a) => [x0 + L * Math.sin(a * rad), y0 + L * Math.cos(a * rad)], f = n => n.toFixed(1), M = (...d) => 'M' + d.map(v => f(v[0]) + ' ' + f(v[1])).join('L');
  const hip = [0, 0], kaki = P.kaki.map(k => { const l = ujung(0, 0, 43, k.a), a = ujung(l[0], l[1], 43, k.a - k.b), c = ujung(a[0], a[1], 13, k.a - k.b + 88); return [l, a, c]; });
  const bawah = Math.max(...kaki.map(k => Math.max(k[1][1], k[2][1]))), bahu = ujung(0, 0, -54, -P.miring), tng = P.tangan.map(a => { const b = [bahu[0], bahu[1] + 3], l = ujung(b[0], b[1], 28, a.a), h = ujung(l[0], l[1], 27, a.a + a.b); return [b, l, h]; });
  q.bd.setAttribute('transform', `translate(0 ${f(-bawah - 5 - (P.lompat || 0))})`); q.by.setAttribute('rx', f(25 - (P.lompat || 0) * .5));
  [['b', 1], ['d', 0]].forEach(([k, i]) => { const L = kaki[i], T = tng[i]; q['k' + k].setAttribute('d', M(hip, L[0], L[1])); q['c' + k].setAttribute('d', M(hip, o.panjang ? L[0] : [L[0][0] * .72, L[0][1] * .72])); q['s' + k].setAttribute('d', M(L[1], L[2])); q['t' + k].setAttribute('d', M(T[0], T[1], T[2])); q['h' + k].setAttribute('cx', f(T[2][0])); q['h' + k].setAttribute('cy', f(T[2][1])); });
  q.ln.setAttribute('d', M(tng[0][0], [tng[0][0][0] + (tng[0][1][0] - tng[0][0][0]) * .6, tng[0][0][1] + (tng[0][1][1] - tng[0][0][1]) * .6]));
  q.bdn.setAttribute('d', M([bahu[0] * .86, bahu[1] * .8], [0, -7])); const t2 = ujung(0, 0, -30, -P.miring);
  q.nm.setAttribute('transform', `translate(${f(t2[0] + 2)} ${f(t2[1])}) rotate(${f(P.miring)}) scale(${o.balik ? -1 : 1} 1)`); q.kp.setAttribute('transform', `translate(${f(bahu[0] * 1.42)} ${f(bahu[1] - 23)}) rotate(${f(P.miring * .4)})`);
  q.bw.setAttribute('transform', `translate(${f(tng[0][2][0])} ${f(tng[0][2][1])}) scale(${o.balik && o.bawa === 'bib' ? -1 : 1} 1)`);
  g.setAttribute('transform', `translate(${f(x)} ${o.y}) scale(${(o.balik ? -1 : 1) * (o.s || 1)} ${o.s || 1})`);
}
const halusUjung = p => p;

/* ---------- Garis waktu ---------- */
function pentas(kanvas, adegan) {
  kanvas.innerHTML = adegan.map(a => `<div class="tu-adegan"><div class="tu-kam">${a.h}<div class="tu-ombak"></div><svg class="tu-kursor" viewBox="0 0 40 44" aria-hidden="true"><path d="M5 3L33 21L20 24L14 37Z" fill="#fff" stroke="#14161b" stroke-width="3.500" stroke-linejoin="round"/></svg></div></div>`).join('') + '<div class="tu-konfeti"></div>';
  const skala = kanvas.getBoundingClientRect().width / W || 1, r0 = kanvas.getBoundingClientRect(); let mulai = 0;
  const daftar = [...kanvas.querySelectorAll('.tu-adegan')].map((el, i) => {
    const a = adegan[i], J = new Map(), F = [], klik = [], kam = [], kf = [], $ = s => typeof s === 'string' ? [...el.querySelectorAll(s)] : [].concat(s);
    const pusat = s => { const n = $(s)[0]; if (!n) throw new Error('Tutorial: ' + s + ' tidak ada'); const b = n.getBoundingClientRect(); return [(b.left - r0.left + b.width / 2) / skala, (b.top - r0.top + b.height / 2) / skala, b.width / skala]; };
    const jalur = (n, k, awal) => { let j = J.get(n); if (!j) J.set(n, j = {}); return j[k] || (j[k] = { awal, d: [] }); }, isi = (n, k, awal, t, d, v, z) => jalur(n, k, awal).d.push([t, d, v, z || halus]);
    const G = {
      masuk(s, t, o) { o = Object.assign({ d: .55, jeda: .09, dari: 'bawah' }, o); $(s).forEach((n, j) => { const u = t + j * o.jeda, z = { bawah: ['y', 46], atas: ['y', -46], kiri: ['x', -90], kanan: ['x', 90], kecil: ['s', .3] }[o.dari]; isi(n, 'o', 0, u, .25, 1); isi(n, z[0], z[1], u, o.d, z[0] === 's' ? 1 : 0, lentur); }); return G; },
      keluar(s, t, o) { o = o || {}; $(s).forEach((n, j) => { isi(n, 'o', 1, t + j * (o.jeda || 0), .3, 0); if (o.x || o.y) { if (o.x) isi(n, 'x', 0, t + j * (o.jeda || 0), .5, o.x); if (o.y) isi(n, 'y', 0, t + j * (o.jeda || 0), .5, o.y); } }); return G; },
      ke(s, t, v, d) { $(s).forEach(n => { for (const k in v) isi(n, k, k === 's' || k === 'o' ? 1 : 0, t, d || .7, v[k]); }); return G; },
      /* terbang dari tempat unsur lain ke tempatnya sendiri */
      dari(s, asal, t, o) { o = Object.assign({ d: .8, jeda: .08 }, o); $(s).forEach((n, j) => { const p = pusat(n), q = pusat(Array.isArray(asal) ? asal[j % asal.length] : asal), u = t + j * o.jeda; isi(n, 'o', 0, u, .15, 1); isi(n, 'x', q[0] - p[0], u, o.d, 0); isi(n, 'y', q[1] - p[1], u, o.d, 0); }); return G; },
      klik(s, t, o) { const p = pusat(s), dx = (o && o.x) || 0; klik.push([t, p[0] + dx, p[1]]); if (!(o && o.diam)) $(s).slice(0, 1).forEach(n => { isi(n, 's', 1, t, .1, .93); isi(n, 's', 1, t + .12, .25, 1, lentur); }); return G; },
      kelas(s, t, c, t2) { $(s).forEach(n => F.push(w => n.classList.toggle(c, w >= t && w < (t2 || 1e9)))); return G; },
      teks(s, t, v) { $(s).forEach(n => { const l = n._tx || (n._tx = [[-1, n.innerHTML]]); l.push([t, v]); l.sort((x, y) => x[0] - y[0]); if (l.length === 2) { let ini; F.push(w => { let z; for (const q of l) if (w >= q[0]) z = q[1]; if (z !== ini) n.innerHTML = ini = z; }); } }); return G; },
      ketik(s, t, v, d) { const n = $(s)[0]; d = d || v.length * .075; let ini; const l = n._kt || (n._kt = []); l.push([t, v, d]); if (l.length === 1) { const awal = n.innerHTML; F.push(w => { let z = awal; for (const [a1, v1, d1] of l) if (w >= a1) { const m = Math.floor(jepit((w - a1) / d1, 0, 1) * v1.length + .001); z = e(v1.slice(0, m)) + (w < a1 + d1 + .5 ? '<i class="tu-caret"></i>' : ''); } if (z !== ini) n.innerHTML = ini = z; }); } return G; },
      naik(s, t, v, d) { $(s).forEach(n => F.push(w => { const x = Math.round(jepit((w - t) / (d || 1), 0, 1) * v).toLocaleString('id-ID'); if (n.textContent !== x) n.textContent = x; })); return G; },
      lebar(s, t, a1, b1, d) { $(s).forEach(n => F.push(w => { n.style.width = a1 + (b1 - a1) * halus(jepit((w - t) / (d || 1), 0, 1)) + '%'; })); return G; },
      kamera(s, t, z, d) { const p = s ? pusat(s) : [W / 2, TG / 2]; kam.push([t, d || .9, s ? p[0] : W / 2, s ? p[1] : TG / 2, s ? z || 1.4 : 1]); return G; },
      konfeti(t) { kf.push(t); return G; }, tiap(f) { F.push(w => f(w, $)); return G; }
    };
    if (a.g) a.g(G); klik.sort((x, y) => x[0] - y[0]); kam.sort((x, y) => x[0] - y[0]);
    const z = { el, mulai, d: a.d, kam: el.querySelector('.tu-kam'), kur: el.querySelector('.tu-kursor'), omb: el.querySelector('.tu-ombak'), org: [...el.querySelectorAll('.tu-org')], J, F, klik, dkam: kam, kf }; mulai += a.d; return z;
  });
  const nilai = (j, t) => { let v = j.awal; if (!j.urut) j.urut = j.d.sort((a, b) => a[0] - b[0]); for (const [m, d, ke, z] of j.d) { if (t < m) break; v += (ke - v) * z(jepit((t - m) / d, 0, 1)); } return v; };
  const kt = kanvas.querySelector('.tu-konfeti'); kt.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="left:${(i * 61) % 100}%;background:${['var(--accent)', '#fff', '#8fd3ff', '#ff8a70'][i % 4]};border-radius:${i % 3 ? 3 : 50}px"></i>`).join(''); const kp = [...kt.children];
  function gambar(T) {
    let sorak = -1;
    daftar.forEach((a, i) => {
      const t = T - a.mulai, akhir = i === daftar.length - 1, tampak = t >= -.001 && (t < a.d || akhir); a.el.style.visibility = tampak ? 'visible' : 'hidden'; if (!tampak) return;
      const m = i ? halus(jepit(t / .45, 0, 1)) : 1, k = akhir ? 0 : halus(jepit((t - a.d + .3) / .3, 0, 1)); a.el.style.opacity = Math.min(m, 1 - k); a.el.style.transform = `translateX(${((1 - m) * 70 - k * 70).toFixed(1)}px)`;
      a.J.forEach((j, el) => { const g = q => j[q] ? nilai(j[q], t) : q === 's' ? 1 : 0; if (j.o) el.style.opacity = jepit(g('o'), 0, 1); el.style.transform = `translate(${g('x').toFixed(2)}px,${g('y').toFixed(2)}px) rotate(${g('r').toFixed(2)}deg) scale(${Math.max(0, g('s')).toFixed(3)})`; });
      a.F.forEach(f => f(t)); a.org.forEach(g => gerakOrang(g, t));
      let c = [W / 2, TG / 2, 1]; for (const [m1, d1, x, y, z] of a.dkam) { if (t < m1) break; const p = halus(jepit((t - m1) / d1, 0, 1)); c = [c[0] + (x - c[0]) * p, c[1] + (y - c[1]) * p, c[2] + (z - c[2]) * p]; }
      const tx = jepit(W / 2 - c[0] * c[2], W - W * c[2], 0), ty = jepit(TG / 2 - c[1] * c[2], TG - TG * c[2], 0); a.kam.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${c[2].toFixed(4)})`;
      if (a.klik.length) {
        let x = W * .8, y = TG + 60; for (const [q, kx, ky] of a.klik) { const m1 = q - .75; if (t < m1) break; const p = halus(jepit((t - m1) / .65, 0, 1)); x += (kx - x) * p; y += (ky - y) * p; }
        const l = a.klik.filter(q => t >= q[0]).pop(), u = l ? t - l[0] : 9, tekan = u < .22 ? 1 - .22 * Math.sin(u / .22 * Math.PI) : 1; a.kur.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${tekan.toFixed(3)})`;
        a.omb.style.opacity = u < .5 ? 1 - u / .5 : 0; if (l) a.omb.style.transform = `translate(${l[1]}px,${l[2]}px) scale(${(.3 + u * 2.4).toFixed(2)})`;
      } else { a.kur.style.opacity = 0; a.omb.style.opacity = 0; }
      a.kf.forEach(q => { if (t >= q && t < q + 3) sorak = t - q; });
    });
    kt.style.display = sorak < 0 ? 'none' : ''; if (sorak >= 0) kp.forEach((n, i) => { const u = Math.max(0, sorak - (i % 9) * .05); n.style.transform = `translate(${(Math.sin(i * 7 + u * 3) * 40).toFixed(1)}px,${(-30 + u * (250 + (i * 37) % 170)).toFixed(1)}px) rotate(${(u * (200 + i * 9)).toFixed(0)}deg)`; });
  }
  return { gambar, total: mulai, daftar };
}

/* ---------- Pemutar ---------- */
const IK = { main: 'M8 5v14l11-7z', jeda: 'M7 5h4v14H7zM13 5h4v14h-4z', ulang: 'M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z', penuh: 'M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z', lanjut: 'M6 5l9 7-9 7zM16 5h3v14h-3z' }, ik = n => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${IK[n]}"/></svg>`;
let nada = 0;
export function pemutar(wadah, kode, o) {
  o = o || {}; const v = ISI[kode], id = 'tu' + (++nada); let p, T = 0, main = false, laju = 1, lalu = 0, hidup = true, cap = -1, bangun = false;
  const adegan = v.adegan(), ket = []; let m = 0; adegan.forEach((a, i) => { (a.t || []).forEach(([w, s]) => ket.push([m + w, s, i])); m += a.d; });
  wadah.innerHTML = `<div class="tu" data-kode="${kode}"><div class="tu-panggung" role="img" aria-label="Animasi: ${e(v.judul)}"><div class="tu-kanvas"></div><button type="button" class="tu-besar" aria-label="Putar tutorial">${ik('main')}</button></div>
<p class="tu-ket" id="${id}"></p><div class="tu-kendali"><button type="button" class="tu-b" data-t="main" aria-label="Putar">${ik('main')}</button><button type="button" class="tu-b" data-t="ulang" aria-label="Ulangi dari awal">${ik('ulang')}</button><div class="tu-bilah">${adegan.map((a, i) => `<button type="button" data-i="${i}" style="flex:${a.d}" aria-label="Bagian ${i + 1}"><i></i></button>`).join('')}</div><button type="button" class="tu-b tu-laju" data-t="laju" aria-label="Kecepatan">1×</button><button type="button" class="tu-b" data-t="penuh" aria-label="Layar penuh">${ik('penuh')}</button>${o.lanjut ? `<button type="button" class="tu-b" data-t="lanjut" aria-label="Tutorial berikutnya">${ik('lanjut')}</button>` : ''}</div>
<details class="tu-langkah"><summary>Baca langkahnya</summary><ol>${ket.filter(k => k[2]).map(k => `<li>${k[1]}</li>`).join('')}</ol></details></div>`;
  const el = wadah.firstElementChild, $ = s => el.querySelector(s), pg = $('.tu-panggung'), kv = $('.tu-kanvas'), kt = $('.tu-ket'), bar = [...el.querySelectorAll('.tu-bilah i')], tb = $('[data-t=main]'), bs = $('.tu-besar');
  const ukur = () => { kv.style.transform = `scale(${pg.clientWidth / W})`; };
  const lukis = () => { p.gambar(T); p.daftar.forEach((a, i) => bar[i].style.width = jepit((T - a.mulai) / a.d, 0, 1) * 100 + '%'); let c = -1; ket.forEach((k, i) => { if (T >= k[0]) c = i; }); if (c !== cap) { cap = c; kt.innerHTML = c < 0 ? '' : ket[c][1]; kt.classList.remove('gerak'); void kt.offsetWidth; kt.classList.add('gerak'); } o.tiap && o.tiap(T); };
  const tombol = () => { tb.innerHTML = ik(main ? 'jeda' : 'main'); tb.setAttribute('aria-label', main ? 'Jeda' : 'Putar'); bs.hidden = main; bs.innerHTML = ik(T >= p.total ? 'ulang' : 'main'); };
  const jalan = w => { if (!main || !hidup) return; if (!el.isConnected) { hidup = false; return; } T = Math.min(p.total, T + Math.min(.1, (w - lalu) / 1000) * laju); lalu = w; lukis(); if (T >= p.total) { main = false; tombol(); tandai(kode); o.selesai && o.selesai(); return; } requestAnimationFrame(jalan); };
  const api = { el, main() { if (!bangun) return; if (T >= p.total) T = 0; if (main) return; main = true; lalu = performance.now(); tombol(); requestAnimationFrame(jalan); }, jeda() { main = false; if (bangun) tombol(); }, ke(t) { T = jepit(t, 0, p.total); lukis(); tombol(); }, get total() { return p.total; }, get waktu() { return T; }, get jalan() { return main; }, get daftar() { return p ? p.daftar : []; }, tutup() { hidup = main = false; ro.disconnect(); } };
  const siap = Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 1200))]).then(() => { ukur(); p = pentas(kv, adegan); bangun = true; T = o.poster || 0; lukis(); tombol(); if (o.otomatis && !tenang()) { T = 0; api.main(); } return api; }); api.siap = siap;
  const ro = new ResizeObserver(ukur); ro.observe(pg);
  const saklar = () => main ? api.jeda() : api.main(); pg.onclick = saklar;
  el.querySelector('.tu-kendali').onclick = ev => { const b = ev.target.closest('button'); if (!b || !bangun) return; const a = b.dataset.t; if (b.dataset.i != null) return api.ke(p.daftar[+b.dataset.i].mulai + .01); if (a === 'main') saklar(); if (a === 'ulang') { api.ke(0); api.main(); } if (a === 'laju') { laju = { 1: 1.5, 1.5: .7, .7: 1 }[laju]; b.textContent = String(laju).replace('.', ',') + '×'; } if (a === 'penuh') document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen && el.requestFullscreen().catch(() => { }); if (a === 'lanjut') o.lanjut(); };
  el.onkeydown = ev => { if (!bangun) return; if (ev.key === 'ArrowRight') api.ke(T + 3); else if (ev.key === 'ArrowLeft') api.ke(T - 3); else return; ev.preventDefault(); };
  return api;
}

function sampul(g, k, pemicu) {
  g.innerHTML = `<div class="tu-kanvas" aria-hidden="true"></div><span class="m">${ik('main')}</span>`; const kv = g.firstElementChild, ukur = () => kv.style.transform = `scale(${g.clientWidth / W})`; ukur(); new ResizeObserver(ukur).observe(g);
  const a = ISI[k].adegan()[0], p = pentas(kv, [a]), P = 2.4; let t = P, m = 0, nyala = false; p.gambar(P); if (tenang()) return;
  const f = w => { if (!nyala) return; t += Math.min(.1, (w - m) / 1000); m = w; if (t > a.d + .4) t = 0; p.gambar(t); requestAnimationFrame(f); }, on = () => { if (nyala) return; nyala = true; m = performance.now(); requestAnimationFrame(f); }, off = () => { nyala = false; t = P; p.gambar(P); };
  pemicu.addEventListener('mouseenter', on); pemicu.addEventListener('mouseleave', off); pemicu.addEventListener('focus', on); pemicu.addEventListener('blur', off);
}

// ---------- tanda sudah ditonton ----------
const KL = 'cp.tutor', lihat = () => { try { return JSON.parse(localStorage.getItem(KL)) || {}; } catch { return {}; } };
const tandai = k => { try { localStorage.setItem(KL, JSON.stringify({ ...lihat(), [k]: 1 })); } catch { } };

// ---------- dialog dari tombol "Lihat caranya" ----------
let kini = null;
export function buka(k) {
  if (!ISI[k]) return; let d = document.getElementById('tutor');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'tutor'; d.setAttribute('aria-labelledby', 'tutor-j'); document.body.append(d);
    d.addEventListener('close', () => { kini?.tutup(); kini = null; d.innerHTML = ''; });
    d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('.tu-tutup')) d.close(); });
  }
  kini?.tutup(); tandai(k);
  d.innerHTML = `<div class="tu-kepala"><h2 id="tutor-j">${ISI[k].judul}</h2><button type="button" class="btn btn-icon btn-ghost tu-tutup" aria-label="Tutup">✕</button></div><div class="tu-isi"></div><div class="tu-kaki"><a class="btn btn-ghost btn-sm" href="#/tutorial">Semua tutorial</a><button type="button" class="btn btn-sm btn-primary tu-tutup">Mengerti</button></div>`;
  if (!d.open) d.showModal(); kini = pemutar(d.querySelector('.tu-isi'), k, { otomatis: true, poster: 2.4 }); return kini;
}

// ---------- halaman semua tutorial ----------
export function halaman(app, kode, o) {
  const K = Object.keys(ISI); let k = ISI[kode] ? kode : K[0], p = null;
  app.innerHTML = `<div class="page"><div class="wrap"><div class="page-head"><div><span class="eyebrow">Tutorial</span><h1>Cara memakai Coach Planner</h1></div><a class="btn btn-primary" href="${o.mulai}">Buat rencana</a></div>
    <div class="tu-hal"><section class="card" aria-labelledby="tu-jd"><h2 id="tu-jd" tabindex="-1"></h2><p class="muted" id="tu-kt"></p><div id="tu-main"></div></section>
    <nav aria-label="Daftar tutorial"><ol class="tu-daftar">${K.map((x, i) => `<li><button type="button" data-k="${x}"><span class="tu-sampul"></span><span><b>${i + 1}. ${ISI[x].judul}</b><small>${ISI[x].ket}</small></span></button></li>`).join('')}</ol></nav></div></div></div>`;
  const pilih = (x, main) => {
    k = x; p?.tutup(); app.querySelector('#tu-jd').textContent = ISI[k].judul; app.querySelector('#tu-kt').textContent = ISI[k].ket;
    app.querySelectorAll('[data-k]').forEach(b => { b.toggleAttribute('aria-current', b.dataset.k === k); b.classList.toggle('sudah', !!lihat()[b.dataset.k]); });
    const lanjut = K[K.indexOf(k) + 1]; p = pemutar(app.querySelector('#tu-main'), k, { otomatis: main, poster: 2.4, lanjut: lanjut && (() => pilih(lanjut, true)), selesai: () => app.querySelector(`[data-k=${k}]`)?.classList.add('sudah') });
    if (main) { history.replaceState(null, '', '#/tutorial/' + k); if (innerWidth <= 900) app.querySelector('#tu-jd').scrollIntoView({ block: 'start' }); }
  };
  app.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => pilih(b.dataset.k, true); sampul(b.querySelector('.tu-sampul'), b.dataset.k, b); });
  pilih(k, !!ISI[kode]); return () => p?.tutup();
}

import { ISI } from './tutor-isi.js';
