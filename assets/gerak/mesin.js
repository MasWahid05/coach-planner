// Mesin pose: dari angka gerakan menjadi posisi dan putaran tiap tulang. Tanpa gambar, jadi bisa diuji di luar browser.
// Satuan desimeter. x = kiri tokoh, y = atas, z = depan. Lantai di y = 0.
const D = Math.PI / 180, add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor = a => { const l = len(a) || 1; return mul(a, 1 / l); }, lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), orth = (v, u) => { const o = sub(v, mul(u, dot(v, u))); return len(o) > 1e-4 ? nor(o) : nor(cross(u, Math.abs(u[0]) < .9 ? [1, 0, 0] : [0, 0, 1])); };
// matriks = tiga kolom
const app = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]], mm = (A, B) => B.map(c => app(A, c)), tr = M => [0, 1, 2].map(i => M.map(c => c[i]));
const Rx = a => { a *= D; const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; }, Ry = a => { a *= D; const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; }, Rz = a => { a *= D; const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
const Rax = (u, a, v) => { a *= D; const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(u, v), s)), mul(u, dot(u, v) * (1 - c))); };
const bas = (u, h) => { h = orth(h, u); return [u, h, cross(u, h)]; };
const SISI = ['ki', 'ka'], lentur = (l, L) => { const d = L * .035; return l <= L - d ? l : L - d * Math.exp(-(l - L + d) / d); };
export const V = { add, sub, mul, dot, len, cross, nor, lerp, app, mm, tr, Rx, Ry, Rz };

export function rangka(data) {
  const J = {}, induk = {}; data.tulang.forEach(([n, k, ...p]) => { J[n] = p; induk[n] = k < 0 ? null : data.tulang[k][0]; });
  const pusat = mul(add(J.paha_ki, J.paha_ka), .5), R = { J, induk, nama: data.tulang.map(t => t[0]), pusat, rest: {} };
  SISI.forEach((s, i) => {
    const t = [i ? -data.telapak[0] : data.telapak[0], data.telapak[1], data.telapak[2]], u = nor(sub(J['hasta_' + s], J['lengan_' + s])), f = nor(sub(J['tangan_' + s], J['hasta_' + s])), h = nor(cross(u, f)), a = nor(sub(J['jari_' + s], J['tangan_' + s]));
    const p = nor(sub(J['betis_' + s], J['paha_' + s])), b = nor(sub(J['kaki_' + s], J['betis_' + s])), k = [-1, 0, 0];
    R.rest[s] = { L1: len(sub(J['hasta_' + s], J['lengan_' + s])), L2: len(sub(J['tangan_' + s], J['hasta_' + s])), P1: len(sub(J['betis_' + s], J['paha_' + s])), P2: len(sub(J['kaki_' + s], J['betis_' + s])), lengan: tr(bas(u, h)), hasta: tr(bas(f, h)), tangan: tr(bas(a, t)), a, t, paha: tr(bas(p, k)), betis: tr(bas(b, k)), tumit: sub(J['kaki_' + s], J['ujung_' + s]), };
  });
  return R;
}

const DASAR = { x: 0, y: 8.66, z: 0, p: 0, r: 0, w: 0, s: 0, sb: 0, st: 0, n: 0, nt: 0 };
// kaki tertumpu: x,z = letak bola kaki, y = tinggi bola kaki, f = tumit terangkat, o = kaki membuka, u = lutut membuka. Kaki bebas: h = paha ke depan, b = ke samping, k = lutut menekuk, f = pergelangan
const KAKI = { x: 1.15, y: 0, z: 1, f: 0, o: 8, u: 6 }, LENGAN = { h: 4, b: 9, k: 12, r: 0 };
export const kaki0 = KAKI;

const TITIK = [['ujung_', [0, -.4, .55]], ['kaki_', [0, -.8, -.45]], ['ujung_', [0, -.35, 0]]];
export const terendah = p => Math.min(...SISI.flatMap(s => TITIK.map(([n, v]) => p.T[n + s][1] + app(p.O[n + s], v)[1])));
// auto: tinggi badan dihitung supaya kaki terbawah tepat di lantai; lo = tinggi melayang
export function pose(R, q) { if (!q.auto) return pose1(R, q); const y = q.y ?? 8.66, p = pose1(R, q); return pose1(R, { ...q, y: y - terendah(p) + (q.lo || 0) }); }
function pose1(R, q) {
  const { J, rest, pusat } = R, g = { ...DASAR, ...q }, O = {}, T = {}, galat = [], siku = {};
  if (g.lurus) { const c = { ...KAKI, ...(g.kL || g.k || {}) }, Rb = mm(Ry(g.w), Rx(g.p)), F = mm(Ry(c.o), Rx(c.f)), r = rest.ki, An = add([c.x, c.y + J.ujung_ki[1], c.z], app(F, r.tumit)), Hp = add(An, app(Rb, mul([0, 1, 0], (r.P1 + r.P2) * .998))), P0 = add(Hp, app(Rb, sub(pusat, J.paha_ki))); g.y = P0[1]; g.z = P0[2]; }
  const set = (n, M, p) => { O[n] = M; T[n] = p; }, sambung = (n, ke, M) => set(n, M, add(T[ke], app(O[ke], sub(J[n], J[ke]))));
  const Rp = mm(Ry(g.w), mm(Rx(g.p), Rz(g.r))), P = [g.x, g.y, g.z];
  set('pinggul', Rp, add(P, app(Rp, sub(J.pinggul, pusat))));
  sambung('perut', 'pinggul', mm(Rp, mm(Rx(g.s * .5), mm(Ry(g.st * .45), Rz(g.sb * .5)))));
  sambung('dada', 'perut', mm(O.perut, mm(Rx(g.s * .5), mm(Ry(g.st * .55), Rz(g.sb * .5)))));
  sambung('leher', 'dada', mm(O.dada, mm(Rx(g.n * .45), Ry(g.nt * .4)))); sambung('kepala', 'leher', mm(O.leher, mm(Rx(g.n * .55), Ry(g.nt * .6))));
  SISI.forEach((s, i) => {
    const m = i ? -1 : 1, r = rest[s], cer = v => [v[0] * m, v[1], v[2]];
    // --- kaki
    const k = g[i ? 'kR' : 'kL'] || g.k || KAKI, H = add(T.pinggul, app(Rp, sub(J['paha_' + s], J.pinggul)));
    if (k.h !== undefined) {
      const A = mm(Rp, mm(Rx(-k.h), Rz((k.b || 0) * m))), M = mm(A, Ry((k.u || 0) * m)), u = app(M, [0, -1, 0]), h = app(M, [-1, 0, 0]), lut = k.k ?? 0, b = Rax(h, -lut, u);
      set('paha_' + s, mm(bas(u, h), r.paha), H); const Kn = add(H, mul(u, r.P1)); set('betis_' + s, mm(bas(b, h), r.betis), Kn);
      const An = add(Kn, mul(b, r.P2)), F = mm(M, mm(Rx(lut), Rx(k.f || 0))); set('kaki_' + s, F, An); sambung('ujung_' + s, 'kaki_' + s, mm(F, Rx(-(k.t || 0))));
    } else {
      const c = { ...KAKI, ...k }, F = mm(mm(Ry((k.w || 0) + c.o * m), Rx(c.f)), Rz((k.g || 0) * m)), bola = [c.x * m, c.y + J['ujung_' + s][1], c.z], An = add(bola, app(F, r.tumit));
      let d = sub(An, H), l = len(d); const mx = r.P1 + r.P2; if (l > mx * 1.002) galat.push(`kaki_${s} kurang ${(l - mx).toFixed(2)}`); l = Math.min(l, mx * 1.003); const l0 = l; l = lentur(l, mx); const sk = l0 / l, u0 = nor(d), dn = app(Rp, [0, -1, 0]);
      let dep = app(Rp, [0, 0, 1]); { const ax = cross(dn, u0), sn = len(ax); if (sn > 1e-4) dep = Rax(nor(ax), Math.atan2(sn, dot(dn, u0)) / D, dep); } dep = orth(Rax(u0, -c.u * m, dep), u0);
      const ca = (r.P1 ** 2 + l * l - r.P2 ** 2) / (2 * r.P1 * l), a = Math.acos(Math.max(-1, Math.min(1, ca))), Kn = add(H, mul(add(mul(u0, r.P1 * Math.cos(a)), mul(dep, r.P1 * Math.sin(a))), sk)), h = nor(cross(u0, dep)), A2 = add(H, mul(u0, l0));
      set('paha_' + s, mm(bas(nor(sub(Kn, H)), h), r.paha), H); set('betis_' + s, mm(bas(nor(sub(A2, Kn)), h), r.betis), Kn); set('kaki_' + s, F, A2);
      const rata = Math.max(0, 1 - c.y / .4) * Math.max(0, c.f); sambung('ujung_' + s, 'kaki_' + s, mm(F, Rx(-rata + (k.t || 0))));
    }
    // --- lengan
    const a = g[i ? 'aR' : 'aL'] || g.a || LENGAN, C = O.dada, kl = J['belikat_' + s], Bah = sub(J['lengan_' + s], kl); let naik = 0, B, up, fo, h, lk = 1;
    for (let ul = 0; ul < 2; ul++) {
      const Mk = mm(C, Rz(naik * m)); sambung('belikat_' + s, 'dada', Mk); B = add(T['belikat_' + s], app(Mk, Bah));
      if (a.t) {
        const tg = a.q === 'd' ? add(T.dada, app(C, sub(cer(a.t), J.dada))) : a.q === 'b' ? add(B, cer(a.t)) : cer(a.t); let d = sub(tg, B), l = len(d); const mx = r.L1 + r.L2;
        if (ul && l > mx * 1.004) galat.push(`tangan_${s} kurang ${(l - mx).toFixed(2)}`); l = Math.max(Math.min(l, mx * 1.003), .9); const l0 = l; l = lentur(l, mx); lk = l0 / l; const u0 = nor(d), e0 = a.eq === 'w' ? cer(a.e) : app(C, cer(a.e || [.45, -.5, -1])); siku[s] = [sub(nor(e0), mul(u0, dot(nor(e0), u0))), u0]; const po = orth(a.po || e0, u0), an = Math.acos(Math.max(-1, Math.min(1, (r.L1 ** 2 + l * l - r.L2 ** 2) / (2 * r.L1 * l))));
        const E = add(B, add(mul(u0, r.L1 * Math.cos(an)), mul(po, r.L1 * Math.sin(an)))); up = nor(sub(E, B)); fo = nor(sub(add(B, mul(u0, l)), E)); h = nor(cross(u0, mul(po, -1)));
      } else { const Q = a.q === 'w' ? Ry(g.w) : C, M = mm(Q, mm(Rx(-a.h), mm(Rz((a.b || 0) * m), Ry((a.r || 0) * m)))); up = app(M, [0, -1, 0]); h = app(M, [-1, 0, 0]); fo = Rax(h, a.k || 0, up); }
      const el = Math.acos(Math.max(-1, Math.min(1, dot(up, app(C, [0, -1, 0]))))) / D; naik = Math.max(0, el - 55) * .22 + (a.sh || 0);
    }
    const E = add(B, mul(up, r.L1 * lk)), W = add(E, mul(fo, r.L2 * lk)); set('lengan_' + s, mm(bas(up, h), r.lengan), B);
    const ax = a.ha ? nor(a.hq === 'w' ? cer(a.ha) : app(C, cer(a.ha))) : a.wf ? Rax(h, a.wf, fo) : fo, PR = (a.pr ?? 90) * D, tp = a.hp ? (a.hq === 'w' ? cer(a.hp) : app(C, cer(a.hp))) : add(mul(cross(h, fo), Math.cos(PR)), mul(h, m * Math.sin(PR))), Ht = mm(bas(ax, tp), r.tangan);
    // setengah puntiran telapak dibagi ke lengan bawah supaya pergelangan tidak terpuntir tajam
    const F0 = mm(bas(fo, h), r.hasta), tN = orth(app(F0, cer(R.t0 || (R.t0 = [rest.ki.t[0], rest.ki.t[1], rest.ki.t[2]]))), fo), tW = orth(tp, fo), pt = Math.atan2(dot(cross(tN, tW), fo), dot(tN, tW)) / D;
    set('hasta_' + s, F0.map(c => Rax(fo, Math.max(-85, Math.min(85, pt * .55)), c)), E); set('tangan_' + s, Ht, W);
    const cu = a.c ?? (a.t ? 16 : 30), across = nor(cross(ax, orth(tp, ax))); sambung('jari_' + s, 'tangan_' + s, Ht.map(c => Rax(across, cu, c)));
  });
  return { O, T, galat, siku };
}

// ---------- waktu ----------
const campur = (a, b, t) => { if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t; if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => campur(x, b[i], t)); if (a && b && typeof a === 'object' && typeof b === 'object') { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = k in a && k in b ? campur(a[k], b[k], t) : k in a ? a[k] : b[k]; return o; } return t < .5 ? a : b; };
const gabung = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] && typeof o[k] === 'object' ? gabung(o[k], b[k]) : b[k]; return o; };
// Tiap kerangka mewarisi kerangka sebelumnya; kL/kR dan aL/aR diisi dari k dan a.
export function rapikan(g, R) {
  let l = {}; const K = g.k.map(f => { l = gabung(l, f); return l; }).map(f => {
    const o = { ...DASAR, ...f }; for (const [u, L, Rr, d] of [['k', 'kL', 'kR', KAKI], ['a', 'aL', 'aR', LENGAN]]) for (const s of [L, Rr]) { const v = gabung(f[u] || {}, f[s] || {}); o[s] = u === 'k' ? (v.h !== undefined ? { b: 0, k: 0, f: 0, u: 0, ...v } : { ...d, ...v }) : v.t ? { ...v } : { ...d, ...v }; } delete o.k; delete o.a; return o; });
  let t = 0; const W = K.map((f, i) => { const m = t; t += g.k[i].d ?? .6; return m; }), S = { K, W, T: t, E: g.k.map(f => f.e || 'io'), g };
  S.C = kurva(S); if (R) siapkanGerak(S, R); return S;
}
// ---------- gerak luwes ----------
// Tiap angka (sudut, letak) punya lengkung sendiri yang tidak berhenti di posisi antara, hanya di titik balik. Urutan simpul: [jalur, nilai[], jenis]
const FASE = { fs: 1, ra: 360 }, KERAS = new Set(['x', 'y', 'z', 'lo', 'bw', 'bp']);
function lengkung(p, v, w, E, T, keras, padat) {
  const n = v.length, D = w.map((x, i) => ((w[i + 1] ?? T + w[0]) - x) || 1e-6), h = i => D[(i + n) % n], sl = i => { i = (i + n) % n; return (v[(i + 1) % n] - v[i]) / h(i); }, m0 = [], m1 = [];
  const m = v.map((_, i) => { const a = sl(i - 1), b = sl(i), ha = h(i - 1), hb = h(i); if (n < 3) return 0; if (a * b <= 0) return 0; if (padat) { const c = (a * hb + b * ha) / (ha + hb); return Math.sign(c) * Math.min(Math.abs(c), 3 * Math.abs(a), 3 * Math.abs(b)); } const w1 = 2 * hb + ha, w2 = hb + 2 * ha; return (w1 + w2) / (w1 / a + w2 / b); });
  for (let i = 0; i < n; i++) { const e = E[i], s = sl(i); m0[i] = m[i]; m1[i] = m[(i + 1) % n]; if (keras && !padat) { if (e === 'in') { m0[i] = 0; m1[i] = 2 * s; } else if (e === 'out') { m0[i] = 2 * s; m1[i] = 0; } else if (e === 'lin' && p[0] !== 'y') m0[i] = m1[i] = s; } }
  if (keras && !padat && 'xyzp'.includes(p[0])) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = m1[i], b = m0[j]; if (a * b > 0 && Math.abs(a - b) > 1e-6) { const M = Math.sign(a) * Math.min(Math.max(Math.abs(a), Math.abs(b)), 3 * Math.abs(sl(i)), 3 * Math.abs(sl(j))); m1[i] = m0[j] = M; } }
  return { p, v, w, D, m0, m1 };
}
function kurva(S) {
  const { K, W, T, E } = S, n = K.length, D = W.map((w, i) => (W[i + 1] ?? T) - w), padat = E.every(e => e === 'lin'), ada = new Set(), C = [];
  const daun = (o, p) => { for (const k in o) { if (['d', 'e', 'k', 'a'].includes(k) && !p.length) continue; const v = o[k]; if (typeof v === 'number') ada.add([...p, k].join('.')); else if (Array.isArray(v) || (v && typeof v === 'object')) daun(v, [...p, k]); else ada.add([...p, k].join('.')); } };
  const naikan = K.map((f, i) => { const a = K[(i - 1 + n) % n], b = K[(i + 1) % n]; return (f.kL.y ?? 0) > .3 && (f.kR.y ?? 0) > .3 && f.y > a.y && f.y > b.y && f.y > 7; }), Ey = E.map((e, i) => padat ? e : naikan[(i + 1) % n] ? 'out' : naikan[i] ? 'in' : e);
  K.forEach(f => daun(f, [])); const ambil = (o, p) => p.reduce((q, k) => q?.[k], o);
  for (const jl of ada) {
    const p = jl.split('.').map(k => /^\d+$/.test(k) ? +k : k), v = K.map(f => ambil(f, p)); if (v.every(x => x === undefined)) continue;
    for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) if (v[i] === undefined) v[i] = v[(i - 1 + n) % n]; // yang tidak disebut mengikuti kunci sebelumnya
    for (let i = 0; i < n; i++) if (v[i] === undefined) v[i] = v.find(x => x !== undefined);
    if (typeof v[0] !== 'number') { C.push({ p, v }); continue; }
    if (v.every(x => x === v[0])) { C.push({ p, c: v[0] }); continue; }
    if (padat && p[1] === 'h' && Math.abs(v[0] - v[n - 1]) > 180) { C.push({ p, v, fase: 360 * Math.sign(v[1] - v[0]) }); continue; }
    if (FASE[p[0]]) { C.push({ p, v, fase: FASE[p[0]] }); continue; }
    const keras = KERAS.has(p[0]) || (p[0] === 'p' && K[0].lurus), utuh = p[0] === 'bw' || p[0] === 'bp', I = v.map((_, i) => i).filter(i => utuh || n < 4 || !(D[(i - 1 + n) % n] <= .06 && Math.abs(v[i] - v[(i - 1 + n) % n]) < 1e-6) || i === 0);
    C.push(lengkung(p, I.map(i => v[i]), I.map(i => W[i]), I.map((i, q) => p[0] === 'y' ? Ey[i] : E[(I[q + 1] ?? n) - 1] === E[i] || n < 4 ? E[i] : E[(I[q + 1] ?? n) - 1]), T, keras, padat));
  }
  // kedua kaki lepas landas dan mendarat bersama badan, jadi kaki tidak lebih dulu melesat
  const by = C.find(c => c.p[0] === 'y' && c.m0); if (by && !padat) for (const s of ['kL', 'kR']) { const c = C.find(c => c.p[0] === s && c.p[1] === 'y' && c.m0); if (!c || c.v.length !== n || by.v.length !== n) continue; for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = K.map(f => f.kL.y ?? 1), Q = K.map(f => f.kR.y ?? 1), l = (c.v[j] - c.v[i]) / D[i]; if (L[i] < .1 && Q[i] < .1 && L[j] > .1 && Q[j] > .1 && l > 0) c.m0[i] = Math.max(0, Math.min(by.m0[i], 3 * l)); if (L[j] < .1 && Q[j] < .1 && L[i] > .1 && Q[i] > .1 && l < 0) c.m1[i] = Math.min(0, Math.max(by.m1[i], 3 * l)); } }
  if (!(S.g.alat || []).some(a => ['barbel', 'palang', 'bola', 'dinding'].includes(a.k))) for (const s of ['aL', 'aR']) if (K.every(f => f[s].t && (f[s].q === 'd' || f[s].q === 'b')) && K.some(f => JSON.stringify(f[s].t) !== JSON.stringify(K[0][s].t))) {
    const V_ = K.map(f => f[s].t.map((x, i) => x - (f[s].q === 'd' ? BAHU[i] : 0))); C.push(lengkung([s, '_r'], V_.map(len), W, E, T, false, padat));
    (S.lk ||= {})[s] = V_.map((a, i) => { const b = V_[(i + 1) % n], c = Math.acos(Math.max(-1, Math.min(1, dot(nor(a), nor(b))))) / D_; return c > 95 ? 3.4 * Math.min(1, (c - 95) / 70) : 0; });
  }
  return C;
}
const D_ = Math.PI / 180, BAHU = [1.76, 12.98, .1];
const taruh = (o, p, x) => { let q = o; for (let i = 0; i < p.length - 1; i++) q = q[p[i]] ??= typeof p[i + 1] === 'number' ? [] : {}; q[p.at(-1)] = x; };
function nilai(S, t, i) {
  const n = S.K.length, d = (S.W[i + 1] ?? S.T) - S.W[i], o = {}; let u = d ? (t - S.W[i]) / d : 0;
  // dua posisi: turun mengalir ke titik balik, naik langsung bertenaga, tenang di ujung awal
  if (n === 2 && !S.g.tahan) u = (S.g.naik ? i === 1 : i === 0) ? u ** 1.14 : u ** .88;
  const h = c => { const n = c.v.length; let i = n - 1, d, q; if (S.K.length === 2 && n === 2) { i = S.i2; q = u; d = c.D[i]; } else { while (i > 0 && c.w[i] > t) i--; d = c.D[i]; q = (t - c.w[i]) / d; } const a = c.v[i], b = c.v[(i + 1) % n], U = q * q, Q = U * q; return a * (2 * Q - 3 * U + 1) + b * (3 * U - 2 * Q) + d * (c.m0[i] * (Q - 2 * U + q) + c.m1[i] * (Q - U)); }; S.i2 = i;
  for (const c of S.C) { let x; if (c.c !== undefined) x = c.c; else if (c.fase) x = c.v[0] + t / S.T * c.fase; else if (!c.m0) x = u < .5 ? c.v[i] : c.v[(i + 1) % n]; else x = h(c); taruh(o, c.p, x); }
  for (const s in S.lk) { const A = S.lk[s][i]; if (A) { const e = u * u * (3 - 2 * u), q = 4 * e * (1 - e) * A; o[s].t = add(o[s].t, [q, 0, q * .45]); } }
  o.i = i; o.u = u; return o;
}
const mentah = (S, t) => { t = ((t % S.T) + S.T) % S.T; let i = S.W.length - 1; while (i > 0 && S.W[i] > t) i--; return nilai(S, t, i); };
// Bagian yang mengikuti (kepala, tulang belakang, lengan bebas) diberi pegas: sedikit terlambat lalu meredam, seperti tubuh berbobot.
function siapkanGerak(S, R) {
  const { K, g } = S, N = Math.max(48, Math.min(480, Math.round(S.T * 90))), dt = S.T / N, L = Array.from({ length: N }, (_, i) => mentah(S, i * dt)), jalur = [];
  const dunia = s => K.some(f => f[s].t && (f[s].q !== 'd' && f[s].q !== 'b')), tanganBebas = !dunia('aL') && !dunia('aR');
  const tambah = (p, f, z) => { const A = L.map(o => p.reduce((q, k) => q?.[k], o)); if (typeof A[0] !== 'number' || A.every(x => Math.abs(x - A[0]) < 1e-6)) return; const w = 2 * Math.PI * f; let x = A[0], v = 0; const sub = 4, h = dt / sub, B = []; for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) { for (let q = 0; q < sub; q++) { const a = A[i] + (A[(i + 1) % N] - A[i]) * q / sub; v += (w * w * (a - x) - 2 * z * w * v) * h; x += v * h; } B[(i + 1) % N] = x; } jalur.push({ p, B }); };
  const cepat = Math.max(1, 1.1 / S.T); if (!g.diam) {
    for (const k of ['n', 'nt']) tambah([k], 3 * cepat, .62);
    if (tanganBebas && !K[0].lurus) for (const k of ['s', 'sb', 'st']) tambah([k], 5 * cepat, .75);
    const lempar = K.some(f => f.bp);
    for (const s of ['aL', 'aR']) if (!dunia(s) && !lempar) for (const c of S.C) if (c.p[0] === s && c.m0 && !['c', 'e'].includes(c.p[1])) tambah(c.p, (c.p[1] === 'k' || c.p[1] === 'ha' || c.p[1] === 'hp' ? 3.6 : 4.6) * cepat, .7);
  }
  S.jl = jalur; S.N = N; S.cari = (B, t) => { const q = (((t % S.T) + S.T) % S.T) / dt, i = Math.floor(q) % N, u = q - Math.floor(q); return B[i] + (B[(i + 1) % N] - B[i]) * u; };
  if (K[0].auto) { // tinggi badan dari kaki terbawah, dihaluskan supaya tidak tersentak saat ganti tumpuan
    const Y = L.map((_, i) => { const q = susun(S, i * dt), p = pose1(R, q); return (q.y ?? 8.66) - terendah(p) + (q.lo || 0); }), w = Math.max(1, Math.round(N * .022)), G = []; let j = 0; for (let k = -2 * w; k <= 2 * w; k++) j += G[k + 2 * w] = Math.exp(-k * k / (2 * w * w));
    S.Y = Y.map((_, i) => G.reduce((a, b, k) => a + b * Y[(i + k - 2 * w + N * 4) % N], 0) / j);
  }
  // arah siku: di posisi yang rancu (tangan segaris dengan arah siku) mengikuti posisi terdekat yang jelas, supaya siku tidak meloncat
  const po = {}; for (const s of ['aL', 'aR']) if (K.some(f => f[s].t)) { const q = s === 'aL' ? 'ki' : 'ka', E = L.map((_, i) => { const o = susun(S, i * dt); if (S.Y) { o.y = S.Y[i]; o.auto = 0; } return pose1(R, o).siku[q] || [[0, 0, 0], [0, 1, 0]]; }); if (E.every(e => len(e[0]) > .8)) continue;
    // sudut siku diukur terhadap acuan yang dibawa sejajar, lalu dihaluskan; putaran selalu lewat jalan terpendek
    const A = []; let f = orth([1, .1, .2], E[0][1]); for (let i = 0; i <= N; i++) { const u = E[i % N][1]; f = orth(f, u); A.push([f, cross(u, f)]); } const sud = (i, F) => Math.atan2(dot(E[i % N][0], F[1]), dot(E[i % N][0], F[0]));
    const th = [sud(0, A[0])], B = E.map(e => len(e[0]) ** 2 + 1e-4); let mx = 0, im = 0; for (let i = 1; i <= N; i++) { let d = sud(i, A[i]) - th[i - 1]; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > mx) { mx = Math.abs(d); im = i; } th.push(th[i - 1] + d); }
    const put = Math.atan2(dot(A[N][0], A[0][1]), dot(A[N][0], A[0][0])), sisa = th[N] + put - th[0], kali = Math.round(sisa / 2 / Math.PI); if (kali) for (let i = im; i <= N; i++) th[i] -= kali * 2 * Math.PI; const Ha = th[N] - th[0], w = Math.max(1, Math.round(Math.min(.09, S.T * .05) / dt));
    po[s] = E.map((_, i) => { let x = 0, j = 0; for (let k = -3 * w; k <= 3 * w; k++) { const n_ = i + k, m = ((n_ % N) + N) % N, g_ = B[m] * Math.exp(-k * k / (2 * w * w)); x += g_ * (th[m] + Math.floor(n_ / N) * Ha); j += g_; } x /= j; return add(mul(A[i][0], Math.cos(x)), mul(A[i][1], Math.sin(x))); }); }
  S.po = po;
  // ayunan pergelangan dan jari untuk lengan bebas
  S.pg = {}; for (const s of ['aL', 'aR']) if (!K.some(f => f[s].t || (f[s].c ?? 0) > 65)) { const H = L.map((_, i) => { const a = susun(S, i * dt)[s]; return a.h + a.k; }), w = 2 * Math.PI * 3.2 * cepat; let x = 0, v = 0; const B = []; for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) { const om = (H[(i + 1) % N] - H[(i - 1 + N) % N]) / (2 * dt), a = Math.max(-24, Math.min(24, -om * .045)); for (let q = 0; q < 4; q++) { v += (w * w * (a - x) - 1.3 * w * v) * dt / 4; x += v * dt / 4; } B[(i + 1) % N] = x; } S.pg[s] = B; }
  S.berdiri = !K[0].lurus && !K[0].auto && K.every(f => f.p < 60 && f.p > -20 && f.kL.y !== undefined && f.kR.y !== undefined && f.y > 3.5) && S.E.every(e => e === 'io');
}
const susun = (S, t) => { const o = mentah(S, t); for (const j of S.jl || []) taruh(o, j.p, S.cari(j.B, t)); for (const s of ['aL', 'aR']) { const a = o[s]; if (a._r) { const P = a.q === 'd' ? BAHU : [0, 0, 0], d = sub(a.t, P), l = len(d); if (l > .8) a.t = add(P, mul(d, 1 + (a._r / l - 1) * Math.min(1, (l - .8) / .6))); } if (S.po?.[s]) { const q = (((t % S.T) + S.T) % S.T) / S.T * S.N, i = Math.floor(q) % S.N, u = q - Math.floor(q); a.po = lerp(S.po[s][i], S.po[s][(i + 1) % S.N], u); } } return o; };
export function saat(S, t) {
  const o = susun(S, t); if (!S.cari) return o; if (S.Y) { o.y = S.cari(S.Y, t); o.auto = 0; }
  for (const s in S.pg) o[s].wf = S.cari(S.pg[s], t);
  // napas, dan keseimbangan kecil saat berdiri: tubuh hidup tidak pernah benar-benar diam
  const nf = Math.sin(t * 2.1), b = S.g.kat === 'tahan' || S.g.kat === 'power' || S.g.kat === 'kecepatan' ? .5 : 1; o.s += -.9 * nf * b; o.n += .7 * nf * b; for (const s of ['aL', 'aR']) o[s].sh = (o[s].sh || 0) + .8 * nf * b;
  if (S.berdiri) { o.x += .035 * Math.sin(t * .93 + 1); o.z += .05 * Math.sin(t * .71); o.nt += .8 * Math.sin(t * .57); }
  if (S.g.tahan && K0lurus(S)) { o.n += .8 * Math.sin(t * .8); }
  return o;
}
const K0lurus = S => S.K[0].lurus;

// Kecepatan lantai bergeser untuk lari di tempat: diukur dari kaki yang sedang menumpu, supaya kaki tidak tampak meluncur.
export function lajuLantai(R, g, S = rapikan(g, R)) {
  if (g.kecepatan !== undefined) return g.kecepatan; if (!g.v_) return 0; const N = 120; let j = 0, n = 0, L = null;
  for (let i = 0; i <= N; i++) { const p = pose(R, saat(S, S.T * i / N)), y = SISI.map(s => p.T['ujung_' + s][1]), z = SISI.map(s => p.T['ujung_' + s][2]); if (L) for (const k of [0, 1]) if (y[k] < .6 && L.y[k] < .6) { const d = (L.z[k] - z[k]) / (S.T / N); if (d > 0) { j += d; n++; } } L = { y, z }; }
  return n ? j / n : 0;
}
export const tengah = (a, b, t) => campur(a, b, t);
