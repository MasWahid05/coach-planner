// Salinan rencana di perangkat (localStorage), supaya rencana tetap bisa dibuka dan diubah tanpa internet.
// Isi satu salinan: p = rencana, d = updatedAt terakhir yang diketahui di server (0 = belum pernah terkirim),
// t = ada perubahan yang belum terkirim, k = updatedAt yang pernah dikirim dari perangkat ini.
const AWAL = 'cp.s.';
const kunci = (uid, id) => AWAL + uid + '.' + id;
const baca = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const daftarKunci = awal => Object.keys(localStorage).filter(k => k.startsWith(awal));

export const ambil = (uid, id) => baca(kunci(uid, id));
export const semua = uid => daftarKunci(kunci(uid, '')).map(baca).filter(e => e?.p);
export const tertunda = uid => semua(uid).filter(e => e.t);
export const hapus = (uid, id) => localStorage.removeItem(kunci(uid, id));
// Dibuang saat keluar; yang belum terkirim tetap disimpan
export const bersihkan = uid => { for (const k of daftarKunci(kunci(uid, ''))) if (!baca(k)?.t) localStorage.removeItem(k); };
export function taruh(uid, e) {
  const k = kunci(uid, e.p.id), isi = JSON.stringify(e);
  for (;;) try { localStorage.setItem(k, isi); return true; }
  catch (g) { // penuh: buang salinan bersih yang paling lama
    const tua = daftarKunci(AWAL).filter(x => x !== k).map(x => [x, baca(x)]).filter(x => !x[1]?.t).sort((a, b) => (a[1]?.p?.updatedAt || 0) - (b[1]?.p?.updatedAt || 0))[0];
    if (!tua) { if (e.t) throw new Error('Penyimpanan perangkat penuh'); return false; }
    localStorage.removeItem(tua[0]);
  }
}
