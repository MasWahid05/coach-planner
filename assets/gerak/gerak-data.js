import { BAWAH, ATAS, ALAT } from './gerak-1.js';
import { POWER, CEPAT, LINCAH } from './gerak-2.js';
import { TEKNIK } from './gerak-teknik.js';
import { INTI, TAHAN, LENTUR, SEIMBANG } from './gerak-3.js';
ALAT.karetpinggang = { n: 'Ditahan karet', alat: [{ k: 'karet', a: [0, 8.4, -13], b: 'pinggul', lewat: 1 }] }; ALAT.piringan = { n: 'Piringan beban', alat: [{ k: 'piringan' }] };
export const KATEGORI = { kekuatan: 'Kekuatan', power: 'Power', kecepatan: 'Kecepatan', kelincahan: 'Kelincahan', inti: 'Otot inti', tahan: 'Daya tahan', lentur: 'Kelentukan', seimbang: 'Keseimbangan' };
const K = (kat, A) => A.map(g => ({ kat, ...g, ...TEKNIK[g.id] }));
export const DASARAN = [...K('kekuatan', BAWAH), ...K('kekuatan', ATAS), ...K('power', POWER), ...K('kecepatan', CEPAT), ...K('kelincahan', LINCAH), ...K('inti', INTI), ...K('tahan', TAHAN), ...K('lentur', LENTUR), ...K('seimbang', SEIMBANG)];
export const pakaiAlat = (g, id) => { const A = ALAT[id] || {}; return { ...g, alat: [...(g.alat || []), ...(A.alat || [])], k: g.k.map((f, i) => { const o = { ...f }; if (A.a && !g.tetapLengan) { delete o.a; delete o.aL; delete o.aR; if (!i || g.v_) o.a = A.a; } if (g.lenganAlat?.[id]) { delete o.aL; delete o.aR; o.a = g.lenganAlat[id][i]; } return o; }) }; };
export { ALAT };

// Lama melayang mengikuti gaya jatuh sungguhan: naik dan turun h desimeter perlu akar(2h/98,1) detik.
const jatuh = g => { if (g.k.every(f => f.e === 'lin')) return; const K = rapikan(g).K, n = K.length, yk = f => Math.min(f.kL.y ?? 0, f.kR.y ?? 0); K.forEach((f, i) => { const a = K[(i - 1 + n) % n], b = K[(i + 1) % n]; if (f.kL.h !== undefined || yk(f) < .3 || f.y < 7 || f.y <= a.y || f.y <= b.y) return; const w = h => Math.max(.09, Math.min(.42, Math.sqrt(2 * h / 98.1) * 1.08)); if (yk(a) < .1) g.k[(i - 1 + n) % n].d = +w(f.y - a.y).toFixed(3); if (yk(b) < .1) g.k[i].d = +w(f.y - b.y).toFixed(3); }); };
DASARAN.forEach(jatuh);

// ---------- gaya ulangan (tempo) ----------
import { rapikan, tengah } from './mesin.js';
export const TEMPO = { biasa: 'Biasa', lambat: 'Turun lambat 3 detik', tahan: 'Tahan 2 detik', eksplosif: 'Eksplosif', satusetengah: 'Satu setengah ulangan', denyut: 'Denyut pendek', pelan: 'Pelan dua arah' };
export const daftarTempo = g => g.tp && g.k.length === 2 ? Object.keys(TEMPO) : ['biasa'];
// K0 = awal, K1 = ujung gerakan. naik: ujungnya di atas (misal curl), jadi fase turun adalah K1 ke K0.
export function buatVarian(g, alat, tempo = 'biasa') {
  const h = pakaiAlat(g, alat || g.ka || g.v[0]); if (tempo === 'biasa' || !daftarTempo(g).includes(tempo)) return h;
  const [A, B] = rapikan(h).K, [t0, t1] = g.k.map(f => f.d), F = (f, d, e = 'io') => ({ ...f, d, e }), M = q => tengah(A, B, q);
  const k = { lambat: g.naik ? [F(A, t0), F(B, .3), F(B, 3)] : [F(A, 3), F(B, t1), F(A, .3)], tahan: [F(A, t0), F(B, 2), F(B, t1), F(A, .3)], eksplosif: g.naik ? [F(A, .32, 'in'), F(B, .35), F(B, 1), F(A, .35)] : [F(A, 1), F(B, .25), F(B, .32, 'in'), F(A, .5)], pelan: [F(A, 3), F(B, 3)], satusetengah: [F(A, t0), F(B, .7), F(M(.5), .7), F(B, t1), F(A, .2)], denyut: [F(A, t0), F(B, .32), F(M(.72), .32), F(B, .32), F(M(.72), .32), F(B, .32), F(M(.72), .32), F(B, t1), F(A, .3)] }[tempo];
  return { ...h, k };
}
export const cari = Object.fromEntries(DASARAN.map(g => [g.id, g]));
export const JUMLAH = DASARAN.reduce((n, g) => n + g.v.length * daftarTempo(g).length, 0);
export const namaVarian = (g, alat, tempo) => [g.n, g.v.length > 1 && alat !== 'kosong' ? ALAT[alat].n : '', tempo !== 'biasa' ? TEMPO[tempo] : ''].filter(Boolean).join(' · ');
export const bacaVarian = (g, teks) => { const q = String(teks).toLowerCase(), c = (daf, nama) => daf.filter(x => q.includes(nama(x).toLowerCase())).sort((a, b) => nama(b).length - nama(a).length)[0]; return { alat: c(g.v, x => ALAT[x].n) || (g.v.includes('kosong') ? 'kosong' : g.ka || g.v[0]), tempo: c(daftarTempo(g), x => TEMPO[x]) || 'biasa' }; };
// saran awal per kemampuan: bagian sesi, dosis, usaha %, istirahat, fase yang cocok
const S = (fase, dosis, int, rest, f) => ({ fase, dosis, int, rest, f });
export const SARAN = { kekuatan: S('Kekuatan', '3 × 8–12', 70, '90 dtk', ['PU', 'PK']), power: S('Power', '4 × 5', 85, '2–3 mnt', ['PK', 'PRA', 'KOM']), kecepatan: S('Inti — kecepatan', '5 × 20–30 m', 95, '3 mnt', ['PK', 'PRA', 'KOM']), kelincahan: S('Inti — agility', '5 × 15 dtk', 90, '90 dtk', ['PK', 'PRA']), inti: S('Core', '3 × 12–15', 60, '45 dtk', ['PU', 'PK', 'PRA']), tahan: S('Inti — aerobik', '4 × 45 dtk', 70, '45 dtk', ['PU', 'PK']), lentur: S('Mobilitas', '2 × 20–30 dtk tiap sisi', 30, '—', ['PU', 'PK', 'PRA', 'KOM', 'TR']), seimbang: S('Koordinasi', '3 × 30 dtk tiap sisi', 50, '30 dtk', ['PU', 'PK', 'TR']) };
export const saranUntuk = g => ({ ...SARAN[g.kat], ...(g.tahan && g.kat !== 'lentur' ? { dosis: '3 × 30 dtk' } : {}), ...(g.id === 'jogging' ? { dosis: '20–30 mnt', rest: '—', int: 60 } : g.id === 'jalancepat' ? { dosis: '20–30 mnt', rest: '—', int: 50 } : g.id === 'nordic' ? { dosis: '3 × 5', rest: '2 mnt' } : g.id === 'farmerwalk' ? { dosis: '4 × 20 m' } : {}) });
export const DUKUNG = { lari: 'Lari', lompat: 'Lompat', arah: 'Ubah arah', tendang: 'Menendang', renang: 'Renang', beladiri: 'Bela diri', raket: 'Raket', lempar: 'Melempar', pukul: 'Memukul', cegah: 'Mencegah cedera', tahan: 'Daya tahan', pulih: 'Pemulihan', lentur: 'Kelenturan', mobil: 'Kelenturan' };
export const CABANG = { sprint: ['lari', 'lompat'], endurance: ['lari', 'tahan'], renang: ['renang'], permainan: ['lari', 'arah', 'tendang', 'lompat'], beladiri: ['beladiri', 'pukul', 'tendang'], raket: ['raket', 'arah'] };
