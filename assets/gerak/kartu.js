// Kartu gerakan: lembar bergambar (dosis, petunjuk, otot) untuk dicetak A4 atau dikirim lewat WhatsApp. Dimuat hanya saat dibutuhkan (lewat halaman.js).
import { cari, bacaVarian, buatVarian } from './gerak-data.js';
import { cariGerak } from './cocok.js';
import { rapikan, saat, pose } from './mesin.js';
import { store } from '../store.js';
const DI = new URL('.', import.meta.url).href, F = "Inter,'Segoe UI',Arial,sans-serif", FJ = "'Plus Jakarta Sans',Inter,'Segoe UI',Arial,sans-serif";
const ada = s => s && s !== '—' && s !== '-', MAKS = 6; // baris per lembar A4

// Dua saat yang paling berbeda dalam satu ulangan (misalnya berdiri dan jongkok); satu saja bila gerakannya ditahan.
function duaPose(R, v) {
  const S = rapikan(v, R), N = 24, L = Array.from({ length: N }, (_, i) => { const p = pose(R, saat(S, S.T * i / N)), o = p.T.pinggul; return R.nama.map(k => [p.T[k][0] - o[0], p.T[k][1], p.T[k][2] - o[2]]); });
  let m = 0, a = 0, b = 0; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { let s = 0; for (let k = 0; k < R.nama.length; k++) s += Math.hypot(L[i][k][0] - L[j][k][0], L[i][k][1] - L[j][k][1], L[i][k][2] - L[j][k][2]); s /= R.nama.length; if (s > m + 1e-6) { m = s; a = i; b = j; } }
  return m < .6 ? [a / N] : [a / N, b / N];
}
const muatFoto = id => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${DI}foto/${id}.webp`; });
const salin = (k, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(k, 0, 0, w, h); return c; };

async function gambarGerak(items, lebar, tinggi, { kabar, batal }) {
  const w = document.createElement('div'); w.style.cssText = `position:fixed;left:-9999px;top:0;width:${lebar}px;height:${tinggi}px`; document.body.append(w);
  let P = null; try { P = await (await import('./tampil.js')).panggung(w); P.main(false); } catch (e) { console.warn('kartu tanpa 3D', e); }
  try {
    for (const [i, x] of items.entries()) {
      if (batal()) return; kabar(i + 1); x.ids = cariGerak(x.latihan).filter(k => cari[k]); x.gambar = [];
      const satu = x.ids.length === 1;
      for (const id of x.ids.slice(0, 2)) {
        const g = cari[id]; let jadi = false;
        if (P) try {
          const { alat, tempo } = bacaVarian(g, x.latihan), v = buatVarian(g, alat, tempo); P.tampil(v); const T = duaPose(P.R, v);
          for (const t of satu ? T : T.slice(-1)) { P.ke(t); x.gambar.push(salin(P.kanvas, lebar * 1.5, tinggi * 1.5)); } jadi = true;
        } catch (e) { console.warn(id, e); }
        if (!jadi) { const f = await muatFoto(id); if (f) x.gambar.push(f); }
      }
      await new Promise(r => setTimeout(r)); // beri kesempatan layar menggambar
    }
  } finally { P?.tutup(); w.remove(); }
}

const alatTulis = g => {
  const font = (sz, wt = 500, f = F) => { g.font = `${wt} ${sz}px ${f}`; };
  const baris = (t, max) => { const L = []; let l = ''; for (const k of String(t).split(/\s+/)) { const n = l ? l + ' ' + k : k; if (g.measureText(n).width > max && l) { L.push(l); l = k; } else l = n; } L.push(l); return L; };
  const muatSatu = (t, max) => { t = String(t); if (g.measureText(t).width <= max) return t; while (t.length > 3 && g.measureText(t + '…').width > max) t = t.slice(0, -1).trimEnd(); return t + '…'; };
  const bulat = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  return { font, baris, muatSatu, bulat };
};
function taruhGambar(g, im, x, y, w, h, no) { // penuh satu kotak, latar sama dengan peraga
  const { bulat, font } = alatTulis(g), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.min(w / iw, h / ih);
  g.save(); bulat(x, y, w, h, 14); g.clip(); g.fillStyle = '#f4f5f7'; g.fillRect(x, y, w, h); g.drawImage(im, x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k); g.restore();
  if (no) { g.fillStyle = '#0f766e'; g.beginPath(); g.arc(x + 24, y + 24, 15, 0, 7); g.fill(); g.fillStyle = '#fff'; font(18, 800); g.textAlign = 'center'; g.fillText(no, x + 24, y + 30.5); g.textAlign = 'left'; }
}
// Tulisan satu gerakan. Mengembalikan tinggi yang terpakai; tanpa menggambar bila uji = true.
function tulisan(g, x, X, Y, W, s, { uji, hindari, no }) {
  const { font, baris } = alatTulis(g); let y = Y; const t = (teks, sz, wt, warna, lh, f) => { font(sz * s, wt, f); g.fillStyle = warna; for (const l of baris(teks, W)) { y += lh * s; if (!uji) g.fillText(l, X, y); } };
  t(`${no ? no + '. ' : ''}${x.latihan}`, 30, 800, '#0f172a', 35, FJ); y += 6 * s;
  if (ada(x.dosis)) t(x.dosis, 34, 800, '#0f766e', 38);
  const r = [ada(x.rest) && `Istirahat ${/^[A-Z][a-z]/.test(x.rest) ? x.rest[0].toLowerCase() + x.rest.slice(1) : x.rest}`, +x.int > 0 && `Usaha ${x.int}%`].filter(Boolean).join(' · '); if (r) t(r, 22, 600, '#334155', 30); y += 5 * s;
  if (x.cue) t(x.cue, 21, 500, '#0f172a', 28);
  const q = x.ids.length === 1 && cari[x.ids[0]]; if (!q) return y - Y;
  if (hindari) t(`Hindari: ${q.h}`, 20, 500, '#9f1239', 27);
  y += 5 * s; for (const [warna, L, n] of [['#d6221c', q.u, 'Otot utama'], ['#e28026', q.bt, 'Pembantu']]) if (L.length) { font(19 * s, 600); const b = baris(`${n}: ${L.join(', ')}`, W - 24 * s); b.forEach((l, i) => { y += 26 * s; if (uji) return; if (!i) { g.fillStyle = warna; g.beginPath(); g.arc(X + 7 * s, y - 6.5 * s, 7 * s, 0, 7); g.fill(); } g.fillStyle = '#475569'; g.fillText(l, X + 24 * s, y); }); }
  return y - Y;
}
function muatTulisan(g, x, X, Y, W, H, o) { // perkecil sampai muat; "Hindari" dilepas lebih dulu sebelum huruf jadi terlalu kecil
  for (const hindari of [true, false]) for (let s = o.maks || 1; s >= (hindari ? .84 : .5); s -= .04) { const h = tulisan(g, x, X, Y, W, s, { ...o, uji: true, hindari }); if (h <= H) { tulisan(g, x, X, Y + (o.tengah ? (H - h) / 2 : 0), W, s, { ...o, hindari }); return; } }
  tulisan(g, x, X, Y, W, .5, { ...o, hindari: false });
}
const kanvas = (w, h, k) => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.textBaseline = 'alphabetic'; return [c, g]; };
const kaki = (g, W, y, P, kiri, kanan) => { const { font, muatSatu } = alatTulis(g); font(19, 600); g.fillStyle = '#64748b'; g.textAlign = 'right'; g.fillText(kanan, W - P, y); const w = g.measureText(kanan).width; g.textAlign = 'left'; g.fillText(muatSatu(kiri, W - 2 * P - w - 30), P, y); };
const merek = () => store.limits().watermark ? 'Dibuat dengan Coach Planner' : '';

function lembar(o, items, no0, hal, nHal) { // A4 tegak
  const W = 1240, H = 1754, P = 56, [c, g] = kanvas(W, H, 4 / 3), { font, muatSatu } = alatTulis(g);
  g.fillStyle = '#0f766e'; g.fillRect(0, 0, W, 14);
  font(46, 800, FJ); g.fillStyle = '#0f172a'; g.fillText(muatSatu(o.judul, W - 2 * P), P, 88); font(25, 500); g.fillStyle = '#475569'; g.fillText(muatSatu(o.sub || '', W - 2 * P), P, 128);
  const y0 = 156, sisa = H - y0 - 62, h = Math.min(300, sisa / items.length); let y = y0;
  items.forEach((x, i) => {
    g.fillStyle = '#d7dee6'; g.fillRect(P, y, W - 2 * P, 2); const t = h - 28, w = x.gambar.length === 1 ? 510 : 250; x.gambar.forEach((im, j) => taruhGambar(g, im, P + j * (w + 10), y + 15, w, t, x.ids.length === 1 && x.gambar.length > 1 ? j + 1 : 0));
    const X = x.gambar.length ? P + 546 : P; muatTulisan(g, x, X, y + 13, W - P - X, t + 2, { no: no0 + i, tengah: true }); y += h;
  });
  kaki(g, W, H - 26, P, [o.coach && 'Pelatih: ' + o.coach, merek()].filter(Boolean).join(' · '), nHal > 1 ? `Lembar ${hal} dari ${nHal}` : ''); return c;
}
function tunggal(o, x) { // satu gerakan, ukuran pas untuk WhatsApp dan status
  const W = 1080, H = 1350, P = 48, [c, g] = kanvas(W, H, 1.5), n = x.gambar.length, w = (W - 2 * P - 16) / 2; g.fillStyle = '#0f766e'; g.fillRect(0, 0, W, 14);
  x.gambar.forEach((im, j) => n > 1 ? taruhGambar(g, im, P + j * (w + 16), 50, w, 660, x.ids.length === 1 ? j + 1 : 0) : taruhGambar(g, im, P, 50, W - 2 * P, 660));
  muatTulisan(g, x, P, n ? 730 : 60, W - 2 * P, n ? 545 : 1200, { maks: 1.72 }); kaki(g, W, H - 30, P, [o.coach && 'Pelatih: ' + o.coach, merek()].filter(Boolean).join(' · '), ''); return c;
}
const rapi = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'gerakan';

let selesaikan = null; // penutup kartu yang sedang terbuka
export async function bukaKartu(o) {
  const items = o.items.filter(x => String(x.latihan || '').trim()).map(x => ({ ...x })); if (!items.length) { o.toast?.('Sesi ini belum punya latihan.'); return; }
  let d = document.getElementById('kartu'); if (!d) { d = document.createElement('dialog'); d.id = 'kartu'; d.className = 'gk-dialog no-print'; document.body.append(d); }
  const url = []; let tutup = false, cetak = null; const bersih = () => { cetak?.forEach(x => x.remove()); cetak = null; };
  d.innerHTML = `<div class="gk-atas"><b>Kartu gerakan</b><button type="button" class="btn btn-ghost btn-icon" data-x aria-label="Tutup">×</button></div><p class="muted kt-ket" role="status">Menyiapkan kartu…</p><div class="kt-isi"></div>`;
  selesaikan?.(); const tamat = () => { if (tutup) return; tutup = true; bersih(); url.forEach(u => URL.revokeObjectURL(u)); }; selesaikan = tamat; d.onclose = () => { if (!d.open) { tamat(); d.innerHTML = ''; } }; /* sinyal tutup bisa datang setelah kartu berikutnya dibuka */ d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }; if (!d.open) d.showModal();
  const ket = d.querySelector('.kt-ket'), satu = items.length === 1;
  try {
    try { await Promise.all([document.fonts.load(`800 30px 'Plus Jakarta Sans'`), document.fonts.load(`600 20px Inter`), document.fonts.ready]); } catch { }
    await gambarGerak(items, satu ? 484 : 300, satu ? 660 : 320, { batal: () => tutup, kabar: i => { ket.textContent = satu ? 'Menyiapkan gambar gerakan…' : `Menyiapkan gerakan ${i} dari ${items.length}…`; } }); if (tutup) return;
    const n = Math.ceil(items.length / MAKS), per = Math.ceil(items.length / n), K = satu ? [tunggal(o, items[0])] : Array.from({ length: n }, (_, i) => lembar(o, items.slice(i * per, (i + 1) * per), i * per + 1, i + 1, n));
    const B = await Promise.all(K.map(c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Gambar gagal dibuat')), 'image/png')))); if (tutup) return;
    const nama = 'kartu-' + rapi(satu ? items[0].latihan : o.judul), berkas = B.map((b, i) => new File([b], `${nama}${n > 1 ? '-' + (i + 1) : ''}.png`, { type: 'image/png' })); url.push(...B.map(b => URL.createObjectURL(b)));
    const bagi = matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: berkas });
    ket.textContent = n > 1 ? `${items.length} gerakan dalam ${n} lembar.` : satu ? 'Kartu siap dikirim atau dicetak.' : `${items.length} gerakan dalam satu lembar.`;
    d.querySelector('.kt-isi').innerHTML = `${url.map((u, i) => `<img src="${u}" alt="Lembar ${i + 1} kartu gerakan" width="${K[i].width}" height="${K[i].height}">`).join('')}<div class="kt-kaki"><button type="button" class="btn btn-primary" data-bagi>${bagi ? 'Bagikan' : 'Simpan gambar'}</button><button type="button" class="btn btn-ghost" data-cetak>Cetak</button></div>`;
    d.querySelector('[data-bagi]').onclick = async () => {
      if (bagi) { try { await navigator.share({ files: berkas }); } catch (e) { if (e.name !== 'AbortError') { console.error(e); o.toast?.('Kartu belum bisa dibagikan. Tekan lama gambarnya untuk menyimpan.'); } } return; }
      for (const [i, f] of berkas.entries()) { const a = document.createElement('a'); a.href = url[i]; a.download = f.name; a.click(); if (n > 1) await new Promise(r => setTimeout(r, 400)); } ket.textContent = 'Gambar tersimpan di folder unduhan.';
    };
    d.querySelector('[data-cetak]').onclick = async () => { // lembar cetak sementara: A4 tegak, tidak ikut aturan cetak rencana
      bersih(); const s = document.createElement('style'), k = document.createElement('div'); k.className = 'kt-cetak'; s.textContent = '.kt-cetak{display:none}@media print{@page{size:A4 portrait;margin:0}html,body{margin:0!important;padding:0!important;background:#fff!important}body>*{display:none!important}body>.kt-cetak{display:block!important}.kt-cetak img{display:block;width:100%;height:auto;max-height:296mm;object-fit:contain;break-after:page;break-inside:avoid}.kt-cetak img:last-child{break-after:auto}}';
      k.innerHTML = url.map(u => `<img src="${u}" alt="">`).join(''); document.head.append(s); document.body.append(k); cetak = [s, k]; await Promise.all([...k.children].map(i => i.decode?.().catch(() => { }))); print();
    };
  } catch (e) { console.error(e); if (!tutup) ket.textContent = 'Kartu gagal dibuat. Tutup lalu coba lagi.'; }
}
