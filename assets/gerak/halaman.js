// Pustaka gerakan: halaman, jendela peraga 3D, dan pemilih untuk menu harian. Dimuat hanya saat dibutuhkan.
import { DASARAN, KATEGORI, ALAT, TEMPO, daftarTempo, buatVarian, cari, JUMLAH, namaVarian, bacaVarian, saranUntuk, DUKUNG, CABANG } from './gerak-data.js';
import { cariGerak } from './cocok.js';
import { PAKET, untukCabang, masukkan } from './paket.js';
import { bukaKartu } from './kartu.js';
const DI = new URL('.', import.meta.url).href;
if (!document.querySelector('link[data-gerak-css]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = DI + 'gerak.css'; l.dataset.gerakCss = 1; document.head.append(l); }
const FASE = { PU: 'Persiapan umum', PK: 'Persiapan khusus', PRA: 'Prakompetisi', KOM: 'Kompetisi', TR: 'Transisi' };
const NAMA_CABANG = { sprint: 'Atletik: sprint / lompat', endurance: 'Atletik: jarak menengah / jauh', renang: 'Renang', permainan: 'Permainan bola', beladiri: 'Bela diri', raket: 'Raket' };
const besar = s => s[0].toUpperCase() + s.slice(1), OTOT = [...new Set(DASARAN.flatMap(g => [...g.u, ...g.bt]))].sort();
const foto = id => `${DI}foto/${id}.webp`;
const rapi = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ');

// ---------- daftar ----------
function daftar(el, { buka, sport = '', judul = 'h1' }) {
  const f = { kat: '', q: '', cab: CABANG[sport] ? sport : '', otot: '' }; let batas = 24, otomatis = !!f.cab;
  el.innerHTML = `<div class="gk-kepala"><${judul}>Pustaka gerakan</${judul}><p class="muted">${DASARAN.length} gerakan dasar, ${JUMLAH.toLocaleString('id-ID')} variasi alat dan gaya. Otot utama berwarna <b class="gk-m">merah</b>, otot pembantu <b class="gk-j">jingga</b>.</p></div>
    <div class="gk-saring"><input class="in" type="search" placeholder="Cari: push up, sprint, betis…" aria-label="Cari gerakan"><select class="in" data-f="cab" aria-label="Cabang olahraga"><option value="">Semua cabang</option>${Object.entries(NAMA_CABANG).map(([k, n]) => `<option value="${k}" ${k === f.cab ? 'selected' : ''}>${n}</option>`).join('')}</select><select class="in" data-f="otot" aria-label="Otot"><option value="">Semua otot</option>${OTOT.map(o => `<option value="${o}">${besar(o)}</option>`).join('')}</select></div>
    <div class="gk-kat" role="group" aria-label="Kemampuan"><button type="button" aria-pressed="true" data-kat="">Semua</button>${Object.entries(KATEGORI).map(([k, n]) => `<button type="button" aria-pressed="false" data-kat="${k}">${n}</button>`).join('')}</div><p class="small muted gk-n" role="status"></p><div class="gk-grid"></div><div class="center"><button type="button" class="btn btn-ghost gk-lagi">Tampilkan lebih banyak</button></div>`;
  const grid = el.querySelector('.gk-grid'), lagi = el.querySelector('.gk-lagi');
  const isi = () => {
    const kata = rapi(f.q).split(' ').filter(Boolean), alias = kata.length ? cariGerak(f.q) : [];
    const L = DASARAN.filter(g => (!f.kat || g.kat === f.kat) && (!f.cab || g.d.split(' ').some(t => CABANG[f.cab].includes(t))) && (!f.otot || g.u.includes(f.otot) || g.bt.includes(f.otot)) && (!kata.length || alias.includes(g.id) || kata.every(k => rapi([g.n, KATEGORI[g.kat], ...g.u, ...g.v.map(a => ALAT[a].n)].join(' ')).includes(k))));
    if (alias.length) L.sort((a, b) => alias.includes(b.id) - alias.includes(a.id)); else if (f.otot) L.sort((a, b) => b.u.includes(f.otot) - a.u.includes(f.otot));
    el.querySelector('.gk-n').textContent = L.length ? `${L.length} gerakan` : 'Tidak ada gerakan yang cocok. Coba kata lain atau hapus saringan.'; lagi.hidden = L.length <= batas;
    grid.innerHTML = L.slice(0, batas).map(g => `<button type="button" class="gk-kartu" data-id="${g.id}"><img src="${foto(g.id)}" alt="" width="300" height="250" loading="lazy" decoding="async"><b>${g.n}</b><small>${KATEGORI[g.kat]} · ${g.u.map(besar).join(', ')}</small></button>`).join('');
  };
  const ulang = () => { batas = 24; isi(); };
  el.querySelector('[type=search]').oninput = e => { f.q = e.target.value; if (otomatis && f.q) { otomatis = false; f.cab = el.querySelector('[data-f=cab]').value = ''; } ulang(); }; el.querySelectorAll('[data-f]').forEach(s => s.onchange = () => { otomatis = false; f[s.dataset.f] = s.value; ulang(); });
  el.querySelectorAll('[data-kat]').forEach(b => b.onclick = () => { f.kat = b.dataset.kat; el.querySelectorAll('[data-kat]').forEach(x => x.setAttribute('aria-pressed', x === b)); ulang(); });
  lagi.onclick = () => { batas += 24; isi(); }; grid.onclick = e => { const k = e.target.closest('[data-id]'); if (k) buka(k.dataset.id); }; isi();
}

// ---------- jendela ----------
let P = null, urut = 0; const tutupP = () => { urut++; P?.tutup(); P = null; };
function kotak() {
  let d = document.getElementById('gerak'); if (!d) { d = document.createElement('dialog'); d.id = 'gerak'; d.className = 'gk-dialog no-print'; document.body.append(d); d.addEventListener('close', () => { tutupP(); d.innerHTML = ''; }); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-tutup]')) d.close(); }); }
  if (!d.open) d.showModal(); return d;
}
const IKON = { jeda: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>', main: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' };
function rinci(d, ids, { teks = '', pilih, kembali, balik = '← Pustaka' } = {}) {
  let g = cari[ids[0]], alat, tempo, pelan = false, nomor;
  const set = id => { g = cari[id]; ({ alat, tempo } = bacaVarian(g, teks)); };
  const muat = async () => {
    const w = d.querySelector('.gk-layar'), saya = ++urut; P?.tutup(); P = null;
    try { const m = await import('./tampil.js'), p = await m.panggung(w); if (saya !== urut || !w.isConnected) { p.tutup(); return; } P = p; w.classList.add('siap'); main(!matchMedia('(prefers-reduced-motion: reduce)').matches); tayang(); }
    catch (e) { console.error(e); if (saya === urut && w.isConnected) w.querySelector('.gk-ket').textContent = 'Peraga 3D tidak bisa dibuka di perangkat ini. Periksa koneksi internet, atau pakai gambar dan petunjuk di samping.'; }
  };
  const main = v => { P?.main(v); const b = d.querySelector('[data-main]'); b.innerHTML = v ? IKON.jeda : IKON.main; b.setAttribute('aria-label', v ? 'Jeda' : 'Putar'); };
  const tayang = () => { if (!P) return; const az = P.sudutku; P.tampil(buatVarian(g, alat, tempo)); if (az !== undefined) P.sudut(az); P.laju(pelan ? .4 : 1); };
  const gambar = () => {
    const s = saranUntuk(g), T = daftarTempo(g), dk = [...new Set(g.d.split(' ').map(t => DUKUNG[t]))];
    d.querySelector('.gk-info').innerHTML = `<span class="badge">${KATEGORI[g.kat]}</span><h2>${g.n}</h2>
      <div class="gk-otot"><div><i class="gk-dot m"></i><b>Otot utama</b> ${g.u.map(besar).join(', ')}</div>${g.bt.length ? `<div><i class="gk-dot j"></i><b>Pembantu</b> ${g.bt.map(besar).join(', ')}</div>` : ''}</div>
      ${g.v.length > 1 ? `<fieldset><legend>Alat</legend>${g.v.map(a => `<button type="button" data-alat="${a}" aria-pressed="${a === alat}">${ALAT[a].n}</button>`).join('')}</fieldset>` : ''}
      ${T.length > 1 ? `<fieldset><legend>Gaya ulangan</legend>${T.map(t => `<button type="button" data-tempo="${t}" aria-pressed="${t === tempo}">${TEMPO[t]}</button>`).join('')}</fieldset>` : ''}
      <p class="gk-ya"><b>Lakukan</b> ${g.c}</p><p class="gk-tdk"><b>Hindari</b> ${g.h}</p>
      <dl><dt>Saran awal</dt><dd>${s.dosis}${s.rest !== '—' ? `, istirahat ${s.rest}` : ''}, usaha ${s.int}%</dd><dt>Mendukung</dt><dd>${dk.join(', ')}</dd><dt>Cocok di fase</dt><dd>${s.f.map(x => FASE[x]).join(', ')}</dd></dl>
      ${pilih ? `<button type="button" class="btn btn-primary gk-pakai">Tambahkan ke menu</button>` : ''}<button type="button" class="btn btn-ghost gk-kartukan">Buat kartu gerakan</button>`;
  };
  const susun = () => { d.scrollTop = 0;
    set(g.id); tutupP();
    d.innerHTML = `<div class="gk-atas">${kembali ? `<button type="button" class="btn btn-ghost btn-sm" data-kembali>${balik}</button>` : `<b>${ids.length > 1 ? 'Gerakan di baris ini' : 'Peraga gerakan'}</b>`}<button type="button" class="btn btn-ghost btn-icon" data-tutup aria-label="Tutup">×</button></div>
      ${ids.length > 1 ? `<div class="gk-tab" role="group" aria-label="Pilih gerakan">${ids.map(i => `<button type="button" data-tab="${i}" aria-pressed="${i === g.id}">${cari[i].n}</button>`).join('')}</div>` : ''}
      <div class="gk-dua"><div><div class="gk-layar"><img src="${foto(g.id)}" alt="Gambar ${g.n}"><span class="gk-ket">Menyiapkan peraga 3D…</span></div>
      <div class="gk-tombol"><button type="button" data-main aria-label="Jeda">${IKON.jeda}</button><button type="button" data-pelan aria-pressed="false">Pelan</button><span></span><button type="button" data-az="0">Depan</button><button type="button" data-az="-90">Samping</button><button type="button" data-az="180">Belakang</button></div><p class="small muted center gk-geser">Geser gambar untuk memutar tokoh.</p></div><div class="gk-info"></div></div>`;
    gambar(); muat();
  };
  d.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
    if (D.kembali !== undefined) { tutupP(); d.onclick = null; kembali(); }
    else if (D.tab) { set(D.tab); d.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (P) P.sudutku = undefined; else d.querySelector('.gk-layar img').src = foto(g.id); gambar(); tayang(); }
    else if (D.alat) { alat = D.alat; gambar(); tayang(); d.querySelector(`[data-alat="${alat}"]`).focus(); } else if (D.tempo) { tempo = D.tempo; gambar(); tayang(); d.querySelector(`[data-tempo="${tempo}"]`).focus(); }
    else if (D.main !== undefined) { if (P) main(!P.jalan); } else if (D.pelan !== undefined) { pelan = !pelan; b.setAttribute('aria-pressed', pelan); P?.laju(pelan ? .4 : 1); } else if (D.az !== undefined) { if (P) { P.sudutku = +D.az; P.sudut(+D.az); } }
    else if (b.classList.contains('gk-kartukan')) { const s = saranUntuk(g); if (P) main(false); bukaKartu({ judul: g.n, items: [{ latihan: namaVarian(g, alat, tempo), dosis: s.dosis, int: s.int, rest: s.rest, cue: g.c }] }); }
    else if (b.classList.contains('gk-pakai')) { const s = saranUntuk(g); pilih({ fase: s.fase, latihan: namaVarian(g, alat, tempo), dosis: s.dosis, int: s.int, rest: s.rest, cue: g.c.replace(/\.$/, '') }); d.close(); }
  };
  susun();
}
export function bukaTeks(teks) { const ids = cariGerak(teks).filter(i => cari[i]); if (ids.length) rinci(kotak(), ids, { teks }); }
export function halaman(app) { app.innerHTML = '<div class="page"><div class="wrap gk"></div></div>'; daftar(app.querySelector('.gk'), { buka: id => rinci(kotak(), [id]) }); }
export function pilihGerak({ sport, pilih }) {
  const d = kotak(); d.onclick = null; const el = document.createElement('div'); let y = 0; el.className = 'gk gk-pilih';
  const tampil = () => { d.innerHTML = '<div class="gk-atas"><b>Pilih gerakan untuk menu</b><button type="button" class="btn btn-ghost btn-icon" data-tutup aria-label="Tutup">×</button></div>'; d.append(el); d.scrollTop = y; };
  daftar(el, { sport, judul: 'h2', buka: id => { y = d.scrollTop; el.remove(); d.scrollTop = 0; rinci(d, [id], { pilih, kembali: tampil }); } }); tampil();
}

// ---------- paket latihan ----------
export { masukkan, bukaKartu };
const nBaris = p => `${p.menit} menit · ${p.isi.length} gerakan · ${p.alat}`;
export const isiPaket = p => `<ol class="pk-isi">${p.isi.map(x => `<li><img src="${foto(x.id)}" alt="" width="90" height="75" loading="lazy"><div><b>${x.latihan}</b><span>${x.dosis}${x.rest !== '—' ? ` · istirahat ${x.rest}` : ''} · usaha ${x.int}%</span><small>${x.cue}</small></div><button type="button" class="btn-gerak" data-lihat="${x.id}" data-nama="${x.latihan}">Lihat gerakan</button></li>`).join('')}</ol>`;
export function pilihPaket({ sport, pilih }) {
  const d = kotak(); let y = 0;
  const kepala = (t, balik) => `<div class="gk-atas">${balik ? '<button type="button" class="btn btn-ghost btn-sm" data-balik>← Semua paket</button>' : `<b>${t}</b>`}<button type="button" class="btn btn-ghost btn-icon" data-tutup aria-label="Tutup">×</button></div>`;
  const semua = () => {
    d.innerHTML = `${kepala('Pilih paket latihan')}<p class="muted pk-ket">Semua gerakan, set, dan waktu istirahat langsung masuk ke sesi. Baris yang sudah ada tidak berubah.</p><div class="pk-grid">${untukCabang(sport).map(p => `<button type="button" class="pk-kartu" data-paket="${p.id}"><span class="pk-foto">${p.isi.slice(0, 3).map(x => `<img src="${foto(x.id)}" alt="" width="90" height="75" loading="lazy">`).join('')}</span><span class="badge">${p.jenis}</span><b>${p.nama}</b><small>${nBaris(p)}<br>${p.tingkat}${p.cocok.includes(sport) ? ' · cocok untuk cabang ini' : ''}</small></button>`).join('')}</div>`; d.scrollTop = y;
  };
  const satu = p => {
    d.innerHTML = `${kepala('', true)}<span class="badge">${p.jenis}</span><h2 class="pk-judul">${p.nama}</h2><p class="muted">${nBaris(p)} · ${p.tingkat}</p><p>${p.tujuan}</p><button type="button" class="btn btn-ghost btn-sm" data-kartu>Kartu gerakan</button>${isiPaket(p)}<div class="pk-kaki"><button type="button" class="btn btn-primary" data-masuk>Masukkan ke sesi</button></div>`; d.scrollTop = 0;
  };
  let kini = null; const klik = e => {
    const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
    if (D.paket) { y = d.scrollTop; satu(kini = PAKET.find(p => p.id === D.paket)); } else if (D.balik !== undefined) semua();
    else if (D.lihat) { const s = d.scrollTop; rinci(d, [D.lihat], { teks: D.nama, balik: '← Kembali ke paket', kembali: () => { d.onclick = klik; satu(kini); d.scrollTop = s; } }); d.scrollTop = 0; }
    else if (D.kartu !== undefined) bukaKartu({ judul: kini.nama, sub: nBaris(kini), items: kini.isi });
    else if (D.masuk !== undefined) { pilih(kini); d.close(); }
  };
  d.onclick = klik; semua();
}
