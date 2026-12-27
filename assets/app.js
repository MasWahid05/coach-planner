import * as E from './engine.js';
import { chartSVG, COLORS } from './chart.js';
import { store, extendFrom, isPro } from './store.js';
import { CONFIG } from '../config.js';
import { DAYS, CNS } from './templates.js';
import { weekData, weekHTML, encodeWeek, decodeWeek, weekImage, rentang } from './week.js';
import { catatanHTML, summaryHTML, logFields, logged } from './catatan.js';
import { cariGerak, tombolGerak } from './gerak/cocok.js';
import { mulai as mulaiLuring, simpanPustaka, pasang, caraManual, bisaDitawarkan, terpasang, saatBerubah } from './pasang.js';
import { semua, kondisiHTML, ringkasHTML, cekHTML, teksLapor, buat, gabung, cariLapor, status, TANYA, encodeCek, decodeCek, encodeLapor, decodeLapor } from './kondisi.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app');
const rupiah = n => 'Rp' + n.toLocaleString('id-ID');
// ---------- tutorial bergerak (dimuat saat dibutuhkan) ----------
const TUTOR_KEY = 'cp.tutor', tutorSudah = () => { try { return JSON.parse(localStorage.getItem(TUTOR_KEY)) || {}; } catch { return {}; } };
const muatTutor = () => import('./tutor.js');
const IKON_MAIN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const tombolTutor = k => `<button type="button" class="btn btn-sm btn-tutor no-print ${tutorSudah()[k] ? '' : 'baru-tutor'}" data-tutor="${k}">${IKON_MAIN}Lihat caranya</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-tutor]'); if (!b) return; b.classList.remove('baru-tutor'); muatTutor().then(m => m.buka(b.dataset.tutor)).catch(err => { console.error(err); toast('Tutorial gagal dimuat. Periksa koneksi internet.'); }); });
// ---------- peraga gerakan (dimuat saat dibutuhkan) ----------
const muatGerak = f => import('./gerak/halaman.js').then(m => { f(m); simpanPustaka(); }).catch(err => { console.error(err); toast('Peraga gerakan gagal dimuat. Periksa koneksi internet.'); });
const bukaPaket = fn => muatGerak(m => m.pilihPaket ? fn(m) : toast('Sambungkan internet sekali untuk memuat paket latihan.'));
const tombolPustaka = s => `<button type="button" class="btn btn-ghost btn-sm" data-pustaka="${s}">+ Tambah dari pustaka gerakan</button> <button type="button" class="btn btn-ghost btn-sm" data-paketku="${s}">+ Paket latihan</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-gerak]'); if (b) { e.preventDefault(); muatGerak(m => m.bukaTeks(b.dataset.gerak)); } });
document.addEventListener('input', e => { const b = e.target.nextElementSibling; if (b?.dataset?.gerak === undefined || !e.target.matches('input')) return; b.dataset.gerak = e.target.value; b.hidden = !cariGerak(e.target.value).length; });
// ---------- mode latihan (dimuat saat dibutuhkan) ----------
let mingguTampil = null;
const muatLatih = () => import('./latihan.js');
const tandaLanjut = async () => { if (!mingguTampil) return; try { if (!localStorage.getItem('cp.latih')) return $$('[data-latih] span').forEach(s => { s.textContent = 'Mulai latihan'; }); } catch { return; } const m = await muatLatih(), d = mingguTampil; $$('[data-latih]').forEach(b => { b.querySelector('span').textContent = m.adaLanjutan(d, +b.dataset.latih) ? 'Lanjutkan latihan' : 'Mulai latihan'; }); };
document.addEventListener('click', e => { const b = e.target.closest('[data-latih]'); if (!b || !mingguTampil) return; const d = mingguTampil; muatLatih().then(m => { m.mulai(d, +b.dataset.latih, { toast }); simpanPustaka(); }).catch(err => { console.error(err); toast('Mode latihan gagal dimuat. Periksa koneksi internet.'); }); });
window.addEventListener('cp-latih', () => tandaLanjut());
const SPORT_IC = { sprint: '⚡', endurance: '🏃', renang: '🏊', permainan: '⚽', beladiri: '🥋', raket: '🏸', umum: '🏅' };

// ---------- util UI ----------
let toastT;
function toast(msg, action) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>` + (action ? `<button>${esc(action.label)}</button>` : '');
  if (action) t.querySelector('button').onclick = () => { action.run(); t.classList.remove('show'); };
  t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), action ? 7000 : 2800);
}
function modal(html, bind) {
  const m = $('#modal'); m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false;
  const close = () => { m.hidden = true; m.innerHTML = ''; };
  m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) close(); };
  bind?.(m, close); m.querySelector('button, input, a')?.focus(); return close;
}
const confirmBox = (title, text, ok = 'Ya, lanjutkan', danger = false) => new Promise(res => {
  modal(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="acts"><button class="btn btn-ghost" data-close>Batal</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="ok">${esc(ok)}</button></div>`,
    (m, close) => { m.querySelector('#ok').onclick = () => { close(); res(true); }; m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) res(false); }); });
});
function drawer(html, bind) {
  const d = $('#drawer'); d.innerHTML = `<div class="sheet-panel" role="dialog" aria-modal="true">${html}</div>`; d.hidden = false;
  const close = () => { d.hidden = true; d.innerHTML = ''; };
  d.onclick = e => { if (e.target === d || e.target.closest('[data-close]')) close(); };
  bind?.(d, close); d.querySelector('input,select,button')?.focus(); return close;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#drawer').hidden = true; $('#modal').hidden = true; } });

function paywall(reason) {
  modal(`<span class="badge pro">PRO</span><h2 style="margin-top:10px">${esc(reason)}</h2>
    <p class="muted">Akun Gratis dapat menyimpan ${CONFIG.freePlans} rencana dan ekspor bertanda “versi Gratis”. Upgrade ke <b>Pro</b> untuk rencana tanpa batas, duplikat rencana, dan ekspor Excel/PDF bersih.</p>
    <p><b>${rupiah(CONFIG.price.month)}</b>/bulan atau <b>${rupiah(CONFIG.price.year)}</b>/tahun.</p>
    <div class="acts"><button class="btn btn-ghost" data-close>Nanti saja</button><a class="btn btn-primary" href="#/harga" data-close>Lihat paket Pro</a></div>`);
}

// ---------- navigasi ----------
function renderNav() {
  const u = store.user, r = location.hash || '#/';
  const cur = h => r.startsWith(h) ? ' aria-current="page"' : '';
  $('#menu').innerHTML = u
    ? `<li><a href="#/dasbor"${cur('#/dasbor')}>Rencana saya</a></li><li><a href="#/gerakan"${cur('#/gerakan')}>Gerakan</a></li><li><a href="#/tutorial"${cur('#/tutorial')}>Tutorial</a></li><li><a href="#/harga"${cur('#/harga')}>Harga</a></li>
       ${u.admin ? `<li><a href="#/admin"${cur('#/admin')}>Admin</a></li>` : ''}
       <li><a href="#/akun"${cur('#/akun')} style="display:flex;align-items:center;gap:8px">${u.photo ? `<img class="avatar" src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : ''}<span>${esc(u.name.split(' ')[0])}</span> <span class="badge ${store.isPro ? 'pro' : ''}">${store.isPro ? 'PRO' : 'Gratis'}</span></a></li>
       <li><a class="btn btn-primary btn-sm" href="#/baru">+ Rencana baru</a></li>`
    : `<li><a href="#/#fitur">Fitur</a></li><li><a href="#/#cara">Cara kerja</a></li><li><a href="#/gerakan"${cur('#/gerakan')}>Gerakan</a></li><li><a href="#/tutorial"${cur('#/tutorial')}>Tutorial</a></li><li><a href="#/harga"${cur('#/harga')}>Harga</a></li>
       <li><a href="#/masuk">Masuk</a></li><li><a class="btn btn-primary btn-sm" href="#/masuk">Mulai gratis</a></li>`;
  $('#banner').innerHTML = store.mode === 'local'
    ? `<div class="banner"><div class="wrap"><b>Mode perangkat.</b> Rencana tersimpan di browser ini saja. Login Google &amp; sinkron online aktif setelah server disambungkan.</div></div>` : luringHTML();
}
// ---------- tanpa internet ----------
function luringHTML() {
  const n = store.tunda, mati = navigator.onLine === false;
  if (mati) return `<div class="banner luring"><div class="wrap"><b>Tidak ada internet.</b> ${store.user ? `Rencana tetap bisa dibuka dan diubah. ${n ? `${n} rencana menunggu dikirim.` : 'Perubahan dikirim saat internet kembali.'}` : 'Beberapa halaman belum bisa dibuka.'}</div></div>`;
  return n ? `<div class="banner luring"><div class="wrap"><b>${n} rencana belum terkirim.</b> Perubahannya aman di perangkat ini. <button type="button" class="btn btn-ghost btn-sm" data-kirim>Kirim sekarang</button></div></div>` : '';
}
let tundaT;
const segarBanner = () => { if (store.mode === 'local') return; $('#banner').innerHTML = luringHTML(); const s = $('#ss'), id = location.hash.match(/^#\/r\/([\w-]+)/)?.[1]; if (s && id && /^✓/.test(s.textContent)) s.textContent = tersimpan(id); };
const tersimpan = id => store.tertunda(id) ? '✓ Tersimpan di perangkat ini' : '✓ Tersimpan';
$('#banner').addEventListener('click', async e => { const b = e.target.closest('[data-kirim]'); if (!b) return; b.disabled = true; b.textContent = 'Mengirim…'; await store.kirimSekarang(); segarBanner(); toast(store.tunda ? 'Belum terkirim. Coba lagi saat sinyal lebih baik.' : 'Semua perubahan terkirim'); });
for (const n of ['online', 'offline', 'cp-tunda']) window.addEventListener(n, () => { clearTimeout(tundaT); tundaT = setTimeout(segarBanner, n === 'cp-tunda' ? 300 : 0); });
window.addEventListener('cp-terkirim', () => { if (location.hash === '#/dasbor' && $('#modal').hidden && !document.querySelector('dialog[open]')) dasbor(); });
window.addEventListener('cp-bentrok', e => {
  if ($('#ss') && location.hash.startsWith('#/r/' + e.detail.id)) location.hash = '#/r/' + e.detail.baru;
  setTimeout(() => toast('Rencana ini juga diubah di perangkat lain. Keduanya disimpan: cek “perubahan dari perangkat ini” di Rencana saya.', { label: 'Lihat', run: () => { location.hash = '#/dasbor'; } }), 600);
});
window.addEventListener('cp-keluar', () => { if (!tanpaLogin()) route(); });
// ---------- pasang di layar HP ----------
const TUTUP_PASANG = 'cp.pasang';
function pasangHTML(diAkun) {
  if (terpasang()) return diAkun ? '<p class="small muted">Coach Planner sudah terpasang di perangkat ini.</p>' : '';
  if (!diAkun) { try { if (localStorage.getItem(TUTUP_PASANG)) return ''; } catch { } if (!bisaDitawarkan()) return ''; }
  return `<div class="card pasang-kartu"><img src="assets/ikon/ikon-192.png" alt="" width="52" height="52"><div><b>Pasang Coach Planner di layar utama</b><span class="small muted">Dibuka seperti aplikasi biasa. Rencana dan peraga gerakan tetap bisa dilihat saat sinyal jelek.</span></div><div class="toolbar"><button type="button" class="btn btn-primary btn-sm" data-pasang>Pasang</button>${diAkun ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-pasang-nanti>Nanti saja</button>'}</div></div>`;
}
const gambarPasang = () => $$('[data-tempat-pasang]').forEach(x => { x.innerHTML = pasangHTML(x.dataset.tempatPasang === 'akun'); });
saatBerubah(gambarPasang);
document.addEventListener('click', async e => {
  if (e.target.closest('[data-pasang-nanti]')) { try { localStorage.setItem(TUTUP_PASANG, '1'); } catch { } gambarPasang(); toast('Bisa dipasang kapan saja dari halaman Akun saya.'); return; }
  if (!e.target.closest('[data-pasang]')) return;
  if (!await pasang()) modal(`<h2>Pasang di layar utama</h2>${caraManual(IN_APP)}<div class="acts"><button class="btn btn-primary" data-close>Mengerti</button></div>`);
});
$('#burger').onclick = () => { const m = $('#menu'), o = !m.classList.contains('open'); m.classList.toggle('open', o); $('#burger').setAttribute('aria-expanded', o); };
$('#menu').addEventListener('click', e => { if (e.target.closest('a')) $('#menu').classList.remove('open'); });

const routes = [
  [/^#?\/?$/, landing], [/^#\/#(\w+)$/, landing], [/^#\/masuk$/, masuk], [/^#\/dasbor$/, dasbor], [/^#\/baru$/, wizard], [/^#\/tutorial(?:\/(\w+))?$/, tutorial], [/^#\/gerakan$/, gerakan],
  [/^#\/r\/([\w-]+)(?:\/(minggu|catatan|kondisi))?$/, editor], [/^#\/lihat\/([\w-]+)$/, lihat], [/^#\/cek\/([\w-]+)$/, cek], [/^#\/terima\/([\w-]+)$/, terima], [/^#\/harga$/, harga], [/^#\/akun$/, akun], [/^#\/admin$/, admin], [/^#\/sudah-bayar$/, sudahBayar],
];
let cleanup = null;
async function route() {
  cleanup?.(); cleanup = null; document.getElementById('tutor')?.close(); document.getElementById('gerak')?.close(); document.getElementById('latih')?.close(); mingguTampil = null;
  $('#drawer').hidden = true; $('#modal').hidden = true;
  const h = location.hash || '#/';
  renderNav();
  for (const [re, fn] of routes) { const m = h.match(re); if (m) { await fn(...m.slice(1)); if (!/^#\/#/.test(h)) window.scrollTo(0, 0); app.focus({ preventScroll: true }); return; } }
  landing();
}
function needLogin() { if (!store.user) { sessionStorage.setItem('cp.next', location.hash); location.hash = '#/masuk'; return true; } return false; }

// ---------- beranda ----------
function samplePlan() {
  const y = new Date().getFullYear();
  const p = E.generate({ sport: 'sprint', start: `${y}-01-05`, end: `${y}-12-27`, mainDate: `${y}-10-14`, mainName: 'Kejuaraan Daerah', athlete: 'Tim Sprint', sessions: 6, others: [{ date: `${y}-07-08`, name: 'Kejurkot' }] });
  p.title = 'Contoh: Periodisasi Sprint 100 m'; p.tests = [0, 16, 26, 34]; p.camps = [30, 31]; return p;
}
function landing(anchor) {
  const sp = samplePlan();
  app.innerHTML = `
  <section class="hero"><div class="wrap hero-grid">
    <div>
      <span class="eyebrow">Untuk pelatih semua cabang olahraga</span>
      <h1>Periodisasi tahunan rapi dalam 5 menit.</h1>
      <p class="lead">Masukkan tanggal latihan dan lomba utama. Coach Planner menyusun fase, mesosiklus, minggu, dan gelombang volume–intensitas, lalu Anda tinggal menyesuaikan dan mengekspornya ke Excel.</p>
      <div class="actions"><a class="btn btn-primary" href="${store.user ? '#/baru' : '#/masuk'}">Buat rencana gratis</a><a class="btn btn-ghost" href="#/#video">▶ Tonton video 2 menit</a></div>
      <ul class="ticks"><li>Tanpa kartu kredit</li><li>Ekspor Excel berwarna</li><li>Bisa dibuka di HP</li><li><a href="#/tutorial">Tutorial bergerak</a></li></ul>
    </div>
    <div class="shot" aria-label="Contoh tampilan rencana tahunan"><div class="bar"><i></i><i></i><i></i></div>
      ${miniSheet(sp)}${chartSVG(sp, { colW: 12, height: 190, dots: false }).svg}</div>
  </div></section>

  <section class="s" id="video" style="padding-top:24px"><div class="wrap" style="max-width:980px">
    <div class="center"><span class="eyebrow">Video</span><h2>Lihat Coach Planner bekerja dalam 2 menit</h2></div>
    <div class="video-box"><iframe src="https://www.youtube-nocookie.com/embed/mGQZw4_UiG4?rel=0" title="Video promo Coach Planner" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
  </div></section>

  <section class="s alt" id="fitur"><div class="wrap">
    <div class="center"><span class="eyebrow">Fitur</span><h2>Semua bagian rencana tahunan, dalam satu layar</h2><p class="muted">Susunannya mengikuti format annual training plan yang biasa dipakai pelatih: periode, fase, mesosiklus, komponen biomotor, kalender lomba, sampai beban latihan.</p></div>
    <div class="grid">
      ${[['M3 3h18v18H3zM3 9h18M9 21V9', 'Pembagian fase otomatis', 'Persiapan umum, persiapan khusus, pra-kompetisi, kompetisi, dan transisi dihitung dari tanggal lomba utama.'],
      ['M4 19V5m0 14h16M8 15l3-4 3 2 5-7', 'Gelombang volume–intensitas', 'Pola beban 3:1 per mesosiklus, taper menjelang lomba, dan grafik yang bisa diubah langsung dengan menyeret titiknya.'],
      ['M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7z', 'Kalender lomba', 'Tandai lomba utama dan lomba antara, geser ke minggu lain, dan beban di sekitarnya ikut menyesuaikan.'],
      ['M4 6h16M4 12h10M4 18h7', 'Komponen biomotor', 'Kekuatan, kecepatan, daya tahan, dan teknik/taktik dengan contoh isi per cabang: atletik, renang, permainan, bela diri, raket.'],
      ['M12 3v12m0 0l-4-4m4 4l4-4M4 21h16', 'Ekspor Excel & PDF', 'File .xlsx berwarna lengkap dengan sel gabung, rumus beban, dan grafik. Atau cetak langsung ke PDF A4.'],
      ['M5 11V7a7 7 0 0114 0v4M4 11h16v10H4z', 'Tersimpan di akun Anda', 'Masuk dengan Google, simpan banyak rencana untuk atlet dan tim yang berbeda, buka dari HP maupun laptop. Bisa dipasang di layar HP dan dibuka saat sinyal jelek.'],
      ['M4 5h16v15H4zM4 10h16M9 3v4M15 3v4M8 14h3', 'Menu harian per fase', 'Contoh sesi berbeda untuk tiap fase dan tiap cabang olahraga, dari persiapan umum sampai transisi. Tinggal disesuaikan.'],
      ['M12 3v12M7 8l5-5 5 5M5 14v6h14v-6', 'Bagikan ke atlet', 'Program minggu ini terkirim lewat WhatsApp. Atlet dituntun satu gerakan demi satu gerakan, lengkap dengan peraga 3D dan waktu istirahat, tanpa mendaftar.'],
      ['M4 20V10M10 20V4M16 20v-8M3 20h18', 'Catatan dan hasil tes', 'Catat sesi terlaksana, kehadiran, dan hasil tes, lalu lihat rencana berdampingan dengan kenyataan.'],
      ['M3 12h4l3-8 4 16 3-8h4', 'Tiga metode periodisasi', 'Pilih linier, blok, atau bergelombang. Volume dan intensitas tiap minggu dihitung sesuai metode dan lomba Anda.'],
      ['M12 21s-7-4.6-9.3-9A5.2 5.2 0 0112 6a5.2 5.2 0 019.3 6C19 16.4 12 21 12 21z', 'Laporan kondisi atlet', 'Atlet mengisi lima pertanyaan singkat dari HP tanpa mendaftar. Anda langsung tahu siapa yang perlu perhatian.'],
      ['M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', 'Alur kerja 6 langkah', 'Dari target lomba sampai evaluasi mingguan, aplikasi menunjukkan langkah yang perlu dikerjakan berikutnya.']]
      .map(([d, t, p]) => `<div class="card feat"><div class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg></div><h3>${t}</h3><p>${p}</p></div>`).join('')}
    </div></div></section>

  <section class="s" id="cara"><div class="wrap">
    <div class="center"><span class="eyebrow">Cara kerja</span><h2>Dari target lomba sampai evaluasi</h2></div>
    <div class="steps">
      <div class="card"><h3>Isi 7 langkah awal</h3><p class="muted">Cabang, atlet, lomba, metode, tujuan, dan menu diisi berurutan. Tidak ada bagian penting yang terlewat.</p></div>
      <div class="card"><h3>Susun fase dan beban</h3><p class="muted">Pilih metode periodisasi. Fase, mesosiklus, volume, dan intensitas terhitung otomatis dan bisa diubah.</p></div>
      <div class="card"><h3>Periksa menu harian</h3><p class="muted">Tiap fase sudah berisi contoh sesi sesuai cabang. Sesuaikan dengan kemampuan atlet Anda.</p></div>
      <div class="card"><h3>Kirim ke atlet</h3><p class="muted">Bagikan program minggu ini lewat WhatsApp. Untuk klub atau KONI, unduh Excel atau cetak PDF.</p></div>
      <div class="card"><h3>Peraga gerakan 3D</h3><p class="muted">170 gerakan bergerak dengan otot yang bekerja berwarna merah, lengkap dengan petunjuk dan kesalahan umum. <a href="#/gerakan">Lihat pustakanya</a></p></div>
      <div class="card"><h3>Cek kondisi</h3><p class="muted">Atlet melaporkan tidur, lelah, dan nyeri otot sebelum latihan, serta rasa berat sesudahnya.</p></div>
      <div class="card"><h3>Catat dan evaluasi</h3><p class="muted">Bandingkan rencana dengan kenyataan, pantau kenaikan beban, dan lihat perkembangan hasil tes.</p></div>
    </div></div></section>

  <section class="s alt" id="harga-ringkas"><div class="wrap center">
    <span class="eyebrow">Harga</span><h2>Mulai gratis, upgrade saat butuh</h2>
    ${pricingCards()}
  </div></section>

  <section class="s"><div class="wrap" style="max-width:780px">
    <div class="center"><h2>Pertanyaan umum</h2></div>
    ${[['Apakah sesuai teori periodisasi?', 'Pembagian fase mengikuti model periodisasi klasik (Bompa): persiapan ±65%, kompetisi ±35% sebelum lomba utama, ditutup transisi. Metode bawaannya linier dengan pola 3 minggu naik, 1 minggu pemulihan. Anda juga bisa memilih metode blok atau bergelombang, dan semua angka bisa diubah.'],
      ['Bisa untuk cabang olahraga apa saja?', 'Ada contoh isi untuk atletik (sprint dan jarak jauh), renang, permainan bola, bela diri, dan raket. Cabang lain memakai template umum yang labelnya bisa diganti.'],
      ['Apakah file Excel-nya bisa diedit lagi?', 'Bisa. File .xlsx dibuka di Microsoft Excel, Google Sheets, atau WPS. Baris total dan beban latihan memakai rumus.'],
      ['Bagaimana cara membayar Pro?', 'Bayar di Lynk.id lewat QRIS, GoPay, OVO, DANA, ShopeePay, atau transfer bank. Setelah itu kirim konfirmasi lewat WhatsApp, dan Pro aktif maksimal 1×24 jam. Saat diperpanjang, sisa masa aktif ikut ditambahkan.']]
      .map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join('')}
  </div></section>
  ${footer()}`;
  if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' }), 30);
  bindPricing();
}
const footer = () => `<footer class="foot"><div class="wrap"><span>© ${new Date().getFullYear()} Coach Planner · Pembuat periodisasi latihan</span><span><a href="#/harga">Harga</a> · <a href="#/masuk">Masuk</a></span></div></footer>`;

function miniSheet(p) {
  const ph = E.segStarts(p.phases);
  return `<div style="display:grid;grid-template-columns:repeat(${p.weeks},1fr);gap:1px;font-size:9px;font-weight:700;color:#fff;margin-bottom:8px">
    ${E.periodSpans(p).map(s => `<div style="grid-column:span ${s.len};background:${E.PERIOD_COLORS[s.name]};padding:3px 2px;text-align:center;border-radius:3px">${s.name}</div>`).join('')}
    ${p.phases.map((f, i) => `<div style="grid-column:span ${f.len};background:${E.phaseColor(f)};padding:3px 2px;text-align:center;border-radius:3px;white-space:nowrap;overflow:hidden">${f.label}</div>`).join('')}
    ${p.meso.map((m, i) => `<div style="grid-column:span ${m.len};background:${i % 2 ? '#e2e8f0' : '#f1f5f9'};color:#334155;padding:2px;text-align:center;border-radius:3px;overflow:hidden;white-space:nowrap">${m.len > 3 ? m.label.replace('Meso ', 'M') : ''}</div>`).join('')}
  </div>`;
}

function pricingCards() {
  const pro = store.isPro, renew = pro && store.proDays !== null && store.proDays <= 30;
  return `<div style="margin-top:18px"><div class="seg-toggle" role="group" aria-label="Periode tagihan"><button data-bill="month" aria-pressed="false">Bulanan</button><button data-bill="year" aria-pressed="true">Tahunan · hemat 32%</button></div></div>
  <div class="price-grid" style="text-align:left">
    <div class="card price"><h3>Gratis</h3><div class="amt">Rp0</div><p class="muted small">Untuk mencoba dan rencana satu atlet/tim.</p>
      <ul><li>${CONFIG.freePlans} rencana tersimpan</li><li>Wizard & editor lengkap</li><li>Grafik volume–intensitas</li><li>Ekspor Excel & PDF (bertanda “versi Gratis”)</li><li class="no">Duplikat rencana</li></ul>
      <a class="btn btn-ghost" href="${store.user ? '#/baru' : '#/masuk'}">${store.user ? 'Buat rencana' : 'Mulai gratis'}</a></div>
    <div class="card price pop"><h3>Pro</h3><div class="amt" id="pro-amt"></div><p class="muted small" id="pro-note"></p>
      <ul><li>Rencana tanpa batas</li><li>Ekspor Excel & PDF tanpa tanda</li><li>Duplikat rencana untuk atlet lain</li><li>Semua template cabang olahraga</li><li>Bantuan prioritas via WhatsApp</li></ul>
      ${pro && !renew ? `<span class="btn btn-ghost" aria-disabled="true">Paket Anda saat ini</span>` : `<button class="btn btn-primary" id="buy">${renew ? 'Perpanjang Pro' : 'Upgrade ke Pro'}</button>`}</div>
  </div>`;
}
function bindPricing() {
  let bill = 'year';
  const upd = () => {
    $$('[data-bill]').forEach(b => b.setAttribute('aria-pressed', b.dataset.bill === bill));
    const a = $('#pro-amt'); if (!a) return;
    a.innerHTML = bill === 'year' ? `${rupiah(CONFIG.price.year)}<small>/tahun</small>` : `${rupiah(CONFIG.price.month)}<small>/bulan</small>`;
    $('#pro-note').textContent = bill === 'year' ? `Setara ${rupiah(Math.round(CONFIG.price.year / 12))} per bulan.` : 'Bisa berhenti kapan saja.';
  };
  $$('[data-bill]').forEach(b => b.onclick = () => { bill = b.dataset.bill; upd(); }); upd();
  const buy = $('#buy'); if (buy) buy.onclick = () => {
    if (!store.user) { sessionStorage.setItem('cp.next', '#/harga'); location.hash = '#/masuk'; return; }
    setBill(bill);
    const lynk = (CONFIG.lynk || {})[bill];
    const paket = paketLabel(bill);
    if (!lynk) {
      modal(`<h2>Upgrade ke Pro</h2><p class="muted">Kirim pesan WhatsApp ke admin. Admin akan mengirim cara pembayaran, lalu mengaktifkan Pro di akun Anda (biasanya kurang dari 1×24 jam).</p>
        <p class="small">Paket: <b>${esc(paket)}</b><br>Akun: <b>${esc(store.user.email || '')}</b></p>
        <div class="acts"><button class="btn btn-ghost" data-close>Batal</button><a class="btn btn-primary" target="_blank" rel="noopener" href="${waHref(bill, false)}">Lanjut ke WhatsApp</a></div>`);
      return;
    }
    const em = store.user.email || '';
    modal(`<h2>${store.isPro ? 'Perpanjang Pro' : 'Upgrade ke Pro'}</h2>${store.isPro ? '<p class="small muted">Sisa masa aktif Anda tidak hangus, langsung ditambahkan.</p>' : ''}<p class="muted">Paket <b>${esc(paket)}</b> · dua langkah singkat:</p>
      <ol class="pay-steps"><li><b>Bayar di Lynk.id</b><span class="small muted">QRIS, GoPay, OVO, DANA, ShopeePay, atau transfer bank. Di kolom <b>Email</b> isi email akun ini:</span>
        <span class="em-copy"><code>${esc(em)}</code><button type="button" class="btn btn-ghost btn-sm" id="cp-em">Salin</button></span>
        <a class="btn btn-primary" id="pay-lynk" target="_blank" rel="noopener" href="${esc(lynk)}">Bayar ${esc(rupiah(bill === 'year' ? CONFIG.price.year : CONFIG.price.month))} di Lynk.id</a></li>
      <li><b>Konfirmasi via WhatsApp</b><span class="small muted">Setelah bayar, kembali ke sini dan tekan tombol ini. Pesannya sudah terisi otomatis; lampirkan tangkapan layar bukti bayar. Pro aktif maksimal 1×24 jam.</span><a class="btn btn-ghost" id="pay-wa" target="_blank" rel="noopener" href="${waHref(bill, true)}">Kirim konfirmasi WhatsApp</a></li></ol>
      <p class="small muted" style="margin:6px 0 0">Bukti bayar juga dikirim Lynk.id ke email Anda.</p>
      <div class="acts"><button class="btn btn-ghost" data-close>Tutup</button></div>`, m => {
      m.querySelector('#cp-em').onclick = async () => { try { await navigator.clipboard.writeText(em); toast('Email disalin'); } catch { prompt('Salin email ini:', em); } };
      m.querySelector('#pay-lynk').addEventListener('click', () => { store.noteCheckout(bill); m.querySelector('#pay-wa').classList.replace('btn-ghost', 'btn-primary'); });
    });
  };
}
// Paket yang dipilih disimpan di perangkat (halaman Lynk.id membuka tab baru), berlaku 3 hari
function setBill(b) { try { b ? localStorage.setItem('cp.bill', JSON.stringify({ b, at: Date.now() })) : localStorage.removeItem('cp.bill'); } catch { } }
function getBill() { try { const d = JSON.parse(localStorage.getItem('cp.bill') || 'null'); return d && Date.now() - d.at < 3 * 864e5 ? d.b : null; } catch { return null; } }
function paketLabel(bill) { return bill === 'year' ? `Tahunan (${rupiah(CONFIG.price.year)})` : `Bulanan (${rupiah(CONFIG.price.month)})`; }
function waHref(bill, paid) {
  const u = store.user || {};
  const id = `\n\nNama: ${u.name || '-'}\nEmail akun: ${u.email || '-'}\nID akun: ${u.uid || '-'}`;
  const msg = paid
    ? `Halo Kak Wahid, saya sudah membayar Coach Planner Pro paket ${paketLabel(bill)} lewat Lynk.id.${id}\n\nBukti pembayaran saya lampirkan. Mohon akun saya diaktifkan. Terima kasih.`
    : `Halo Kak Wahid, saya ingin upgrade Coach Planner Pro paket ${paketLabel(bill)}.${id}`;
  return `https://wa.me/${CONFIG.waAdmin}?text=${encodeURIComponent(msg)}`;
}
// Halaman tujuan setelah membayar di Lynk.id → langsung ke WhatsApp admin dengan pesan otomatis
function sudahBayar() {
  if (!store.user) { sessionStorage.setItem('cp.next', '#/sudah-bayar'); location.hash = '#/masuk'; return; }
  const known = getBill();
  const draw = bill => {
    app.innerHTML = `<div class="page"><div class="wrap card center" style="max-width:560px"><span class="eyebrow">Pembayaran</span><h1 style="font-size:clamp(1.8rem,2vw + 1rem,2.4rem)">Terima kasih! Satu langkah lagi</h1>
      <p class="muted">Kirim konfirmasi ke WhatsApp admin supaya Pro di akun <b>${esc(store.user.email || '')}</b> segera diaktifkan. Lampirkan bukti pembayaran Lynk.id.</p>
      ${bill ? `<p class="small">Paket: <b>${esc(paketLabel(bill))}</b> · <a href="#/sudah-bayar" id="ganti">ganti</a></p><a class="btn btn-primary" href="${waHref(bill, true)}" style="min-width:260px">Kirim konfirmasi WhatsApp</a><p class="small muted">Membuka WhatsApp otomatis…</p>`
        : `<p class="small"><b>Paket yang Anda bayar:</b></p><div class="toolbar" style="justify-content:center"><button class="btn btn-primary" data-b="month">${esc(paketLabel('month'))}</button><button class="btn btn-primary" data-b="year">${esc(paketLabel('year'))}</button></div>`}
      ${store.isPro ? '<p class="note small">Akun Anda sudah Pro.</p>' : ''}<p style="margin-top:18px"><a href="#/dasbor">Kembali ke rencana saya</a></p></div></div>`;
    $$('[data-b]').forEach(x => x.onclick = () => { setBill(x.dataset.b); draw(x.dataset.b); setTimeout(() => { location.href = waHref(x.dataset.b, true); }, 600); });
    const g = $('#ganti'); if (g) g.onclick = e => { e.preventDefault(); setBill(null); draw(null); };
  };
  draw(known);
  if (known && !store.isPro) { const t = setTimeout(() => { if (location.hash === '#/sudah-bayar') location.href = waHref(known, true); }, 1500); cleanup = () => clearTimeout(t); }
}
function harga() {
  app.innerHTML = `<section class="s"><div class="wrap center"><span class="eyebrow">Harga</span><h1 style="font-size:clamp(2rem,3vw + 1rem,3rem)">Pilih paket Coach Planner</h1><p class="muted">Mulai gratis. Upgrade ke Pro saat Anda menangani lebih dari satu atlet atau tim.</p>${pricingCards()}</div></section>${footer()}`;
  bindPricing();
}

// ---------- masuk ----------
const IN_APP = /FBAN|FBAV|Instagram|Line\/|WhatsApp|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(navigator.userAgent);
function authMsg(e) {
  const c = (e && e.code) || '';
  const M = {
    'auth/popup-closed-by-user': 'Jendela login ditutup sebelum selesai. Coba lagi.',
    'auth/cancelled-popup-request': 'Login dibatalkan. Coba lagi.',
    'auth/network-request-failed': 'Koneksi internet bermasalah. Periksa sinyal lalu coba lagi.',
    'auth/unauthorized-domain': 'Alamat web ini belum diizinkan untuk login. Buka lewat coach-planner-alpha.vercel.app.',
    'auth/web-storage-unsupported': 'Browser memblokir penyimpanan login. Matikan mode penyamaran / izinkan cookie, atau pakai Chrome.',
    'auth/operation-not-supported-in-this-environment': 'Browser ini tidak mendukung login Google. Buka di Chrome atau Safari.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  };
  return M[c] || ('Gagal masuk: ' + (c || (e && e.message) || 'tidak diketahui'));
}
window.addEventListener('cp-auth-error', e => { if (e.detail?.code !== 'auth/popup-closed-by-user') toast(authMsg(e.detail)); });
function masuk() {
  if (store.user) { location.hash = sessionStorage.getItem('cp.next') || '#/dasbor'; sessionStorage.removeItem('cp.next'); return; }
  app.innerHTML = `<section class="s"><div class="wrap" style="max-width:460px"><div class="card" style="padding:32px;text-align:center">
    <span class="mark" style="margin:0 auto 14px;width:52px;height:52px;border-radius:14px"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M3 17l5-6 4 3.5L21 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <h1 style="font-size:1.7rem">Masuk ke Coach Planner</h1>
    <p class="muted">${store.mode === 'cloud' ? 'Gunakan akun Google Anda. Rencana tersimpan aman dan bisa dibuka dari perangkat mana pun.' : 'Mode perangkat: rencana disimpan di browser ini.'}</p>
    <button class="btn btn-ghost" id="g" style="width:100%;min-height:50px">${store.mode === 'cloud' ? `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg> Masuk dengan Google` : 'Mulai di perangkat ini'}</button>
    ${IN_APP && store.mode === 'cloud' ? `<div class="card" style="margin-top:14px;padding:14px;text-align:left;background:#fff7e0;border-color:#f5d48a"><b>Buka di Chrome / Safari</b><p class="small" style="margin:6px 0 10px">Google tidak mengizinkan login dari browser bawaan WhatsApp/Instagram/TikTok. Ketuk ⋮ atau ··· lalu pilih <i>Buka di browser</i>, atau salin tautan ini.</p><button class="btn btn-ghost btn-sm" id="cp-copy">Salin tautan</button></div>` : ''}
    <p class="small muted" style="margin-top:16px">Dengan masuk, Anda menyetujui penggunaan data akun (nama & email) hanya untuk menyimpan rencana Anda.</p>
  </div></div></section>`;
  const cpy = $('#cp-copy'); if (cpy) cpy.onclick = async () => { try { await navigator.clipboard.writeText(location.origin + '/#/masuk'); toast('Tautan disalin. Tempel di Chrome/Safari.'); } catch { prompt('Salin tautan ini:', location.origin + '/#/masuk'); } };
  $('#g').onclick = async () => {
    $('#g').disabled = true;
    try { await store.signIn(); const n = sessionStorage.getItem('cp.next') || '#/dasbor'; sessionStorage.removeItem('cp.next'); location.hash = n; }
    catch (e) { console.error(e); toast(authMsg(e)); $('#g').disabled = false; }
  };
}
function akun() {
  if (needLogin()) return; const u = store.user;
  app.innerHTML = `<div class="page"><div class="wrap" style="max-width:640px"><div class="page-head"><h1>Akun saya</h1></div>
    <div class="card"><p><b>${esc(u.name)}</b><br><span class="muted">${esc(u.email || 'Akun perangkat')}</span></p>
    <p>Paket: <span class="badge ${store.isPro ? 'pro' : ''}">${store.isPro ? 'PRO' : 'Gratis'}</span>${u.proUntil ? ` <span class="small muted">${store.isPro ? 'berlaku sampai' : 'Pro berakhir'} ${E.fmtLong(new Date(u.proUntil))}</span>` : ''}</p>${proNotice()}
    <p class="small muted">ID akun: <code>${esc(u.uid)}</code></p>
    <div class="toolbar">${u.admin ? '<a class="btn btn-primary" href="#/admin">Buka Admin</a>' : ''}${store.isPro ? '' : '<a class="btn btn-primary" href="#/harga">Upgrade ke Pro</a>'}<button class="btn btn-ghost" id="out">Keluar</button></div></div>
    <div data-tempat-pasang="akun" style="margin-top:16px">${pasangHTML(true)}</div></div></div>`;
  $('#out').onclick = async () => {
    if (store.tunda) { toast('Mengirim perubahan terakhir…'); await store.kirimSekarang(); }
    if (store.tunda && !await confirmBox('Keluar sekarang?', 'Ada perubahan rencana yang belum terkirim karena internet. Perubahan itu tetap aman di perangkat ini dan dikirim saat Anda masuk lagi dengan akun yang sama.', 'Keluar')) return;
    try { await store.signOut(); location.hash = '#/'; } catch (e) { toast(e.message); }
  };
}

// pengingat masa aktif Pro: mulai 14 hari sebelum habis, dan 60 hari setelah habis
function proNotice() {
  const n = store.proDays; if (n === null || n > 14 || n < -60) return '';
  const t = E.fmtLong(new Date(store.user.proUntil));
  return `<div class="pro-note"><span>${store.isPro ? `<b>Pro berakhir ${n <= 1 ? 'dalam 1 hari' : `${n} hari lagi`}</b> (${t}). Perpanjang sekarang, sisa harinya ikut ditambahkan.` : `<b>Pro berakhir ${t}.</b> Semua rencana Anda tetap tersimpan dan bisa dibuka.`}</span><a class="btn btn-primary btn-sm" href="#/harga">Perpanjang</a></div>`;
}
// ---------- dasbor ----------
function drafHTML() {
  const x = bacaDraf(); if (!x || !(x.jauh > 0)) return ''; const n = Math.min(x.jauh, 6);
  return `<div class="card draf-kartu"><div><b>${esc(x.d.athlete ? 'Rencana ' + x.d.athlete : 'Rencana baru')} belum selesai</b><span class="small muted">Sampai langkah ${n + 1} dari 7: ${TAHAP[n][1].toLowerCase()}. Tersimpan di perangkat ini.</span><div class="draf-bar"><i style="width:${Math.round(n / 7 * 100)}%"></i></div></div><div class="toolbar"><a class="btn btn-primary btn-sm" href="#/baru">Lanjutkan</a><button class="btn btn-ghost btn-sm" id="drx">Hapus</button></div></div>`;
}
async function dasbor() {
  if (needLogin()) return;
  app.innerHTML = `<div class="page"><div class="wrap"><div class="page-head"><div><span class="eyebrow">Dasbor</span><h1>Rencana saya</h1></div><button class="btn btn-primary" id="new">+ Rencana baru</button></div>${proNotice()}<div data-tempat-pasang="dasbor">${pasangHTML()}</div>${drafHTML()}<div id="list" class="loading">Memuat rencana…</div></div></div>`;
  $('#new').onclick = newPlan;
  $('#drx') && ($('#drx').onclick = async () => { if (await confirmBox('Hapus isian ini?', 'Isian yang belum selesai dihapus. Rencana yang sudah jadi tidak berubah.', 'Hapus', true)) { hapusDraf(); $('.draf-kartu').remove(); } });
  let list = [];
  try { list = await store.list(); } catch (e) { console.error(e); $('#list').textContent = 'Gagal memuat rencana. Periksa koneksi internet.'; return; }
  const lim = store.limits();
  if (!list.length) {
    $('#list').className = ''; $('#list').innerHTML = `<div class="card empty"><svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="1.4"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 14h4M7 17h7"/></svg>
      <h2 style="font-size:1.4rem">Belum ada rencana</h2><p class="muted">Ikuti 7 langkah singkat. Siapkan nama atlet, target, dan tanggal lomba utama.</p><div class="toolbar" style="justify-content:center"><button class="btn btn-primary" id="new2">Buat rencana pertama</button>${tombolTutor('baru')}</div></div>`;
    $('#new2').onclick = newPlan; return;
  }
  $('#list').className = 'plans';
  $('#list').innerHTML = list.map(p => {
    const next = (p.events || []).find(e => e.main);
    const nw = E.nowWeek(p), ph = nw >= 0 && nw < p.weeks && p.phases ? p.phases[E.segAt(p.phases, nw)] : null;
    return `<div class="card plan-card"><a href="#/r/${p.id}" style="text-decoration:none;color:inherit"><span class="badge">${esc(p.sportName || '')}</span>
      <h3 style="margin-top:10px">${esc(p.title)}</h3><div class="muted small">${esc(p.athlete || '')} · ${p.weeks} minggu · mulai ${E.fmtLong(E.parseDate(p.start))}</div>
      ${next ? `<div class="small" style="margin-top:6px">★ ${esc(next.name)} · ${E.evShort(p, next)} · minggu ${next.week + 1}</div>` : ''}${ph ? `<div class="small" style="margin-top:6px">Sekarang: <b>minggu ${nw + 1}</b> · ${esc(ph.label)}</div>` : ''}</a>
      <div class="acts"><a class="btn btn-primary btn-sm" href="#/r/${p.id}">Buka</a>${ph ? `<a class="btn btn-ghost btn-sm" href="#/r/${p.id}/minggu">Minggu ini</a>` : ''}<button class="btn btn-ghost btn-sm" data-dup="${p.id}">Duplikat${store.isPro ? '' : ' · Pro'}</button><button class="btn btn-danger btn-sm" data-del="${p.id}">Hapus</button></div></div>`;
  }).join('') + (lim.plans !== Infinity ? `<div class="card" style="display:flex;flex-direction:column;justify-content:center;gap:8px;background:var(--brand-soft);border-style:dashed"><b>${list.length}/${lim.plans} rencana (paket Gratis)</b><span class="small muted">Pro: rencana tanpa batas & ekspor tanpa tanda.</span><a class="btn btn-ghost btn-sm" href="#/harga" style="align-self:flex-start">Lihat Pro</a></div>` : '');
  $$('[data-del]').forEach(b => b.onclick = async () => {
    const p = list.find(x => x.id === b.dataset.del);
    if (!await confirmBox('Hapus rencana?', `“${p.title}” akan dihapus permanen dan tidak bisa dikembalikan.`, 'Hapus', true)) return;
    try { await store.remove(p.id); } catch (e) { console.error(e); return toast(e.message + '. Coba lagi saat ada sinyal.'); } toast('Rencana dihapus'); dasbor();
  });
  $$('[data-dup]').forEach(b => b.onclick = async () => {
    if (!store.isPro) return paywall('Duplikat rencana adalah fitur Pro');
    const p = await store.get(b.dataset.dup); delete p.id; delete p.createdAt; delete p.log; delete p.results; delete p.lapor; delete p.flow; p.title += ' (salinan)';
    await store.save(p); toast('Rencana diduplikat'); dasbor();
  });
}
async function newPlan() {
  if (!store.isPro) { let n; try { n = (await store.list()).length; } catch { return toast('Internet sedang tidak lancar. Coba lagi sebentar.'); } if (n >= CONFIG.freePlans) return paywall(`Paket Gratis hanya ${CONFIG.freePlans} rencana`); }
  location.hash = '#/baru';
}

// ---------- wizard ----------
const metodeHTML = sel => `<div class="metode" role="radiogroup" aria-label="Metode periodisasi">${Object.entries(E.METHODS).map(([k, m]) => `<label><input type="radio" name="method" value="${k}" ${k === sel ? 'checked' : ''}><span><b>${m.name}</b>${m.ket}<small>Cocok untuk: ${m.cocok}</small></span></label>`).join('')}</div>`;
// ---------- rencana baru: 7 langkah yang wajib lengkap ----------
// Isian yang belum selesai disimpan di perangkat ini saja; rencana baru tersimpan ke akun setelah langkah terakhir.
const drafKey = () => 'cp.draf.' + (store.user?.uid || 'lokal');
const bacaDraf = () => { try { const x = JSON.parse(localStorage.getItem(drafKey()) || 'null'); return x && x.d && E.SPORTS[x.d.sport || 'umum'] ? x : null; } catch { return null; } };
const hapusDraf = () => { try { localStorage.removeItem(drafKey()); } catch { } };
const TAHAP = [['Cabang', 'Cabang olahraga'], ['Atlet', 'Atlet dan target'], ['Lomba', 'Kalender dan lomba'], ['Metode', 'Metode dan sesi'], ['Tujuan', 'Tujuan dan tes awal'], ['Menu', 'Menu latihan pertama'], ['Periksa', 'Periksa sekali lagi']];
const MENU_KOLOM = [['fase', 'Bagian', 150, ''], ['latihan', 'Latihan', 220, ''], ['dosis', 'Dosis', 110, ''], ['int', 'Usaha %', 80, 'type="number" min="0" max="110"'], ['rest', 'Istirahat', 90, ''], ['cue', 'Petunjuk', 200, '']];
const TUJUAN = [['fisik', 'Persiapan fisik'], ['teknik', 'Persiapan teknik'], ['taktik', 'Persiapan taktik'], ['mental', 'Persiapan mental']];

async function wizard() {
  if (needLogin()) return;
  let jumlah = 0; if (!store.isPro) try { jumlah = (await store.list()).length; } catch { location.hash = '#/dasbor'; return; }
  if (!store.isPro && jumlah >= CONFIG.freePlans) { location.hash = '#/dasbor'; setTimeout(() => paywall(`Paket Gratis hanya ${CONFIG.freePlans} rencana`), 50); return; }
  const kosong = () => {
    const today = new Date(), st = E.mondayOf(E.addDays(new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())), 7));
    return { sport: '', sportName: '', athlete: '', coach: store.user.name !== 'Pelatih (perangkat ini)' ? store.user.name : '', target: '', longTarget: '',
      start: E.fmtISO(st), end: E.fmtISO(E.addDays(st, 52 * 7 - 1)), mainName: '', mainDate: '', mainPlace: '', others: [], sessions: 6, method: 'linier',
      goals: null, norms: null, tanpaTes: false, menu: null, menuOk: false };
  };
  const lama = bacaDraf(); let d = lama ? { ...kosong(), ...lama.d } : kosong(), jauh = lama?.jauh || 0, step = Math.min(lama?.step || 0, 6), galat = null;
  // Kembali [pesan, pemilih kolom] untuk isian pertama yang masih kurang, atau null bila langkah sudah lengkap
  const kurang = i => {
    const isi = v => String(v || '').trim();
    if (i === 0) return d.sport ? null : ['Pilih salah satu cabang olahraga.', '.sport'];
    if (i === 1) return !isi(d.athlete) ? ['Isi nama atlet atau tim.', '[name=athlete]'] : !isi(d.coach) ? ['Isi nama pelatih. Nama ini tampil di Excel dan cetakan.', '[name=coach]'] : !isi(d.target) ? ['Isi target prestasi, misalnya “Medali emas 100 m”.', '[name=target]'] : null;
    if (i === 2) {
      if (!isi(d.mainName)) return ['Isi nama lomba utama.', '[name=mainName]'];
      if (!d.mainDate) return ['Isi tanggal lomba utama.', '[name=mainDate]'];
      if (!d.start) return ['Isi tanggal mulai latihan.', '[name=start]']; if (!d.end) return ['Isi tanggal selesai latihan.', '[name=end]'];
      const s = E.parseDate(d.start), en = E.parseDate(d.end), m = E.parseDate(d.mainDate);
      if ((en - s) / 864e5 < 56) return ['Rentang rencana minimal 8 minggu.', '[name=end]'];
      if ((en - s) / 864e5 > 728) return ['Rentang rencana maksimal 2 tahun.', '[name=end]'];
      if (m < E.addDays(s, 35)) return ['Lomba utama minimal 5 minggu setelah tanggal mulai.', '[name=mainDate]'];
      if (m > en) return ['Lomba utama harus sebelum tanggal selesai.', '[name=mainDate]'];
      for (let j = 0; j < d.others.length; j++) { const o = d.others[j]; if (!isi(o.name)) return ['Isi nama lomba tambahan, atau hapus barisnya.', `[data-o="${j}"][data-k=name]`]; if (!o.date) return [`Isi tanggal “${o.name}”.`, `[data-o="${j}"][data-k=date]`]; const t = E.parseDate(o.date); if (t < s || t > en) return [`Tanggal “${o.name}” di luar rentang rencana.`, `[data-o="${j}"][data-k=date]`]; }
      return null;
    }
    if (i === 4) {
      if (d.goals) for (const [k, l] of TUJUAN) if (!d.goals[k]?.length) return [`Isi minimal satu butir ${l.toLowerCase()}.`, `[data-goal=${k}]`];
      if (d.tanpaTes) return null;
      const n = d.norms || []; const j = n.findIndex(x => isi(x.value) && !isi(x.name)); if (j >= 0) return ['Beri nama tesnya.', `[data-n="${j}"][data-k=name]`];
      return n.some(x => isi(x.name) && isi(x.value)) ? null : ['Isi minimal satu hasil tes awal, atau centang “Belum ada hasil tes”.', '[data-n="0"][data-k=value]'];
    }
    if (i === 5) {
      const M = d.menu; if (!M?.length) return ['Tambahkan minimal satu sesi latihan.', '#adds'];
      for (let s = 0; s < M.length; s++) {
        if (!isi(M[s].title)) return ['Beri judul sesi ini.', `[data-s="${s}"][data-k=title]`]; if (!M[s].items.length) return [`Sesi “${M[s].title}” belum punya latihan.`, `[data-addi="${s}"]`];
        for (let r = 0; r < M[s].items.length; r++) for (const [k, l] of [['latihan', 'nama latihan'], ['dosis', 'dosis']]) if (!isi(M[s].items[r][k])) return [`Isi ${l} baris ${r + 1} di sesi “${M[s].title}”.`, `[data-s="${s}"][data-r="${r}"][data-k=${k}]`];
      }
      return d.menuOk ? null : ['Centang kotak “Menu ini sudah saya periksa”.', '[name=menuOk]'];
    }
    return null;
  };
  // Langkah terjauh yang boleh dibuka: berhenti di langkah pertama yang belum lengkap
  const batas = () => { let i = 0; while (i < jauh && !kurang(i)) i++; return i; };
  const simpan = () => { try { localStorage.setItem(drafKey(), JSON.stringify({ d, step, jauh, at: Date.now() })); } catch { } };
  const buat = () => {
    const p = E.generate(d); p.title = `Periodisasi ${d.athlete.trim()}${d.mainName ? ' – ' + d.mainName.trim() : ''}`;
    if (d.goals) p.goals = d.goals; if (d.norms) p.norms = d.norms.filter(n => n.name || n.value);
    const k = p.phases[0].key; if (d.menu) p.menus[k] = d.menu; p.flow = { wajib: 1, menu: { [k]: true } };
    return p;
  };
  const siapkan = () => { // isian contoh sesuai cabang, dibuat saat langkahnya dibuka
    if (step < 4) return; const p = E.generate(d);
    d.goals ||= JSON.parse(JSON.stringify(p.goals)); d.norms ||= p.norms.map(n => ({ ...n })); d.menu ||= JSON.parse(JSON.stringify(p.menus[p.phases[0].key]));
  };
  const grafik = p => `<div class="preview-bar">${p.phases.map(f => `<div style="flex:${f.len};background:${E.phaseColor(f)}" title="${f.label}">${f.len > 3 ? esc(f.label) : ''}<br>${f.len} mg</div>`).join('')}</div><div class="wiz-chart">${chartSVG(p, { colW: 12, height: 170, dots: false }).svg}</div>`;
  const wajib = '<em class="wajib">wajib</em>';
  const ISI = [
    () => `<p class="muted">Pilihan ini mengisi contoh latihan, komponen biomotor, dan kategori beban. Semuanya bisa diubah nanti.</p>
      <div class="sports">${Object.entries(E.SPORTS).map(([k, s]) => `<button type="button" class="sport" data-sport="${k}" aria-pressed="${d.sport === k}"><span class="ic" aria-hidden="true">${SPORT_IC[k]}</span><span><b>${esc(s.name)}</b><span class="small muted">${s.cats.join(' · ')}</span></span></button>`).join('')}</div>
      <label class="f"><span>Nomor atau spesialisasi</span><input class="in" name="sportName" placeholder="mis. Atletik 100 m putra, Renang 50 m gaya bebas" value="${esc(d.sportName)}"></label>`,
    () => `<div class="row"><label class="f"><span>Nama atlet atau tim ${wajib}</span><input class="in" name="athlete" placeholder="mis. Tim Sprint PPLP" value="${esc(d.athlete)}"></label>
      <label class="f"><span>Nama pelatih ${wajib}</span><input class="in" name="coach" value="${esc(d.coach)}"></label></div>
      <label class="f"><span>Target prestasi ${wajib}</span><input class="in" name="target" placeholder="mis. Medali emas 100 m" value="${esc(d.target)}"></label>
      <label class="f"><span>Target jangka panjang</span><textarea class="in" name="longTarget" placeholder="mis. Lolos PON 2028, catatan waktu 10,9 detik">${esc(d.longTarget)}</textarea></label>`,
    () => `<div class="card sub"><b>★ Lomba utama (puncak prestasi)</b>
        <div class="row" style="margin-top:10px"><label class="f"><span>Nama lomba ${wajib}</span><input class="in" name="mainName" placeholder="mis. POPDA, Porprov, Kejurnas" value="${esc(d.mainName)}"></label>
        <label class="f"><span>Tanggal ${wajib}</span><input class="in" type="date" name="mainDate" value="${d.mainDate}"></label>
        <label class="f"><span>Tempat</span><input class="in" name="mainPlace" value="${esc(d.mainPlace)}"></label></div></div>
      <div class="row"><label class="f"><span>Tanggal mulai latihan ${wajib}</span><input class="in" type="date" name="start" value="${d.start}"><span class="hint">Dibulatkan ke hari Senin.</span></label>
      <label class="f"><span>Tanggal selesai ${wajib}</span><input class="in" type="date" name="end" value="${d.end}"><span class="hint">Sisakan 2–4 minggu setelah lomba untuk pemulihan.</span></label></div>
      <b>Lomba lain atau uji coba</b><p class="small muted" style="margin:2px 0 8px">Boleh dikosongkan. Dipakai sebagai lomba antara menuju lomba utama.</p>
      <div class="others">${d.others.map((o, i) => `<div class="o"><input class="in" data-o="${i}" data-k="name" placeholder="Nama lomba" aria-label="Nama lomba ${i + 1}" value="${esc(o.name)}"><input class="in" type="date" data-o="${i}" data-k="date" aria-label="Tanggal lomba ${i + 1}" value="${o.date}"><input class="in" data-o="${i}" data-k="place" placeholder="Tempat" aria-label="Tempat lomba ${i + 1}" value="${esc(o.place)}"><button type="button" class="btn btn-ghost btn-icon" data-rm="${i}" aria-label="Hapus lomba">×</button></div>`).join('')}</div>
      <button type="button" class="btn btn-ghost btn-sm" id="addO">+ Tambah lomba</button>`,
    () => { const p = buat(); return `${metodeHTML(d.method)}
      <label class="f"><span>Jumlah sesi per minggu: <b id="sv">${d.sessions}</b></span><input class="range" type="range" min="2" max="14" name="sessions" value="${d.sessions}"><span class="hint">Dibagi otomatis ke kategori ${E.SPORTS[d.sport].cats.join(', ')} sesuai fase.</span></label>
      <h3 style="margin-top:18px">Pratinjau fase dan beban</h3>${grafik(p)}<p class="small muted">${p.weeks} minggu · ${p.meso.length} mesosiklus · lomba utama di minggu ke-${p.events[0].week + 1}${p.events.length > 1 ? ` · ${p.events.length - 1} lomba lain` : ''}</p>`; },
    () => `<p class="muted">Contoh tujuan sudah disesuaikan dengan cabang. Ubah sampai cocok dengan atlet Anda. Satu butir per baris.</p>
      <div class="goals tuju">${TUJUAN.map(([k, l]) => `<label class="f"><span>${l} ${wajib}</span><textarea class="in" rows="5" data-goal="${k}">${esc(d.goals[k].join('\n'))}</textarea></label>`).join('')}</div>
      <h3 style="margin-top:10px">Hasil tes awal ${wajib}</h3><p class="small muted">Titik awal untuk menilai kemajuan. Tes ulang sudah dijadwalkan di akhir tiap fase.</p>
      <div id="norms" class="${d.tanpaTes ? 'redup' : ''}">${d.norms.map((n, i) => `<div class="row tes"><input class="in" data-n="${i}" data-k="name" value="${esc(n.name)}" placeholder="Nama tes" aria-label="Nama tes ${i + 1}"><input class="in" data-n="${i}" data-k="value" value="${esc(n.value)}" placeholder="Hasil" aria-label="Hasil tes ${i + 1}"><input class="in" data-n="${i}" data-k="unit" value="${esc(n.unit)}" placeholder="Satuan" aria-label="Satuan tes ${i + 1}"></div>`).join('')}</div>
      <button type="button" class="btn btn-ghost btn-sm" id="addN">+ Tambah tes</button>
      <label class="cek"><input type="checkbox" name="tanpaTes" ${d.tanpaTes ? 'checked' : ''}><span>Belum ada hasil tes<small>Tes awal akan dilakukan di minggu 1.</small></span></label>`,
    () => { const p = E.generate(d), f = p.phases[0]; return `<p class="muted">Ini menu untuk fase pertama, <b>${esc(f.label)}</b> (minggu 1–${f.len}). Menu fase berikutnya juga sudah terisi contoh dan diperiksa saat fasenya tiba.</p>
      ${d.menu.map((s, si) => `<details class="panel sesi" ${si === 0 || galat?.[1]?.includes(`[data-s="${si}"]`) ? 'open' : ''}><summary><b>${esc(s.title || 'Sesi tanpa judul')}</b><span class="tip">${esc(s.day)} · ${s.items.length} latihan</span></summary>
        <div class="sesi-kep"><label class="f"><span>Judul sesi</span><input class="in" data-s="${si}" data-k="title" value="${esc(s.title)}"></label><label class="f"><span>Hari</span><select class="in" data-s="${si}" data-k="day">${DAYS.map(h => `<option ${h === s.day ? 'selected' : ''}>${h}</option>`).join('')}</select></label></div>
        <div class="sheet-wrap"><table class="prog menuh"><thead><tr><th>No</th>${MENU_KOLOM.map(c => `<th style="min-width:${c[2]}px">${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>${s.items.map((it, r) => `<tr><td class="n">${r + 1}</td>${MENU_KOLOM.map(([k, l, , x]) => `<td data-l="${l}"><input class="in" data-s="${si}" data-r="${r}" data-k="${k}" value="${esc(it[k])}" aria-label="${l} ${r + 1}" ${x}>${k === 'latihan' ? tombolGerak(it[k], true) : ''}</td>`).join('')}<td class="del"><button type="button" class="btn btn-ghost btn-icon" data-deli="${si}.${r}" aria-label="Hapus baris ${r + 1}">×</button></td></tr>`).join('')}</tbody></table></div>
        <div class="toolbar sesi-kaki"><button type="button" class="btn btn-ghost btn-sm" data-addi="${si}">+ Tambah baris</button>${tombolPustaka(si)}<button type="button" class="btn btn-danger btn-sm" data-dels="${si}">Hapus sesi</button></div></details>`).join('')}
      <button type="button" class="btn btn-ghost btn-sm" id="adds">+ Tambah sesi</button>
      <label class="cek"><input type="checkbox" name="menuOk" ${d.menuOk ? 'checked' : ''}><span>Menu ini sudah saya periksa ${wajib}<small>Sesuai dengan kemampuan atlet dan alat yang tersedia.</small></span></label>`; },
    () => {
      const p = buat(), b = (i, t, v) => `<div class="pil"><div><b>${t}</b><div class="small muted">${v}</div></div><button type="button" class="btn btn-ghost btn-sm" data-ke="${i}">Ubah<span class="sr"> ${t}</span></button></div>`, m = p.events[0];
      return `<p class="muted">Semuanya masih bisa diubah setelah rencana jadi.</p>${grafik(p)}<div class="pils">
        ${b(0, esc(p.sportName), p.cats.map(esc).join(', '))}
        ${b(1, esc(d.athlete), `Pelatih ${esc(d.coach)} · Target: ${esc(d.target)}`)}
        ${b(2, '★ ' + esc(m.name), `${esc(E.evLong(p, m))}, minggu ke-${m.week + 1} dari ${p.weeks}${p.events.length > 1 ? ` · ${p.events.length - 1} lomba lain` : ''}`)}
        ${b(3, 'Metode ' + E.METHODS[p.method].name.toLowerCase(), `${d.sessions} sesi per minggu · ${p.meso.length} mesosiklus`)}
        ${b(4, 'Tujuan dan tes awal', `${TUJUAN.reduce((n, [k]) => n + d.goals[k].length, 0)} butir tujuan · ${d.tanpaTes ? 'tes awal di minggu 1' : d.norms.filter(n => n.name && n.value).map(n => esc(`${n.name} ${n.value} ${n.unit}`)).join(', ')}`)}
        ${b(5, `Menu ${esc(p.phases[0].label)}`, d.menu.map(s => `${esc(s.day)}: ${esc(s.title)}`).join(' · '))}</div>`;
    },
  ];
  const draw = fokus => {
    step = Math.min(step, batas()); siapkan(); const B = batas();
    app.innerHTML = `<div class="page"><div class="wrap wiz"><div class="wiz-atas"><span class="eyebrow">Rencana baru</span>${tombolTutor('baru')}</div>
      <ol class="tahap" aria-label="Langkah membuat rencana">${TAHAP.map(([s], i) => `<li><button type="button" data-ke="${i}" class="${i !== step && i < 6 && i <= jauh && !kurang(i) && i <= B ? 'beres' : ''}" ${i === step ? 'aria-current="step"' : ''} ${i > B ? 'disabled title="Lengkapi langkah sebelumnya dulu"' : ''}><i>${i !== step && i < 6 && i < B ? '✓' : i + 1}</i><span>${s}</span></button></li>`).join('')}</ol>
      ${lama && step === (lama.step || 0) && !draw.sudah ? `<p class="draf">Melanjutkan isian terakhir Anda. <button type="button" class="linkish" id="ulangi">Mulai dari awal</button></p>` : ''}
      <form class="card" id="wf" novalidate><p class="langkah-ke">Langkah ${step + 1} dari 7</p><h2>${TAHAP[step][1]}</h2>${ISI[step]()}
      <p class="galat" id="galat" role="alert" ${galat ? '' : 'hidden'}>${galat ? esc(galat[0]) : ''}</p>
      <div class="wiz-foot"><button type="button" class="btn btn-ghost" id="back">${step ? '← Kembali' : 'Batal'}</button><button class="btn btn-primary" id="next">${step < 6 ? 'Simpan dan lanjut →' : 'Buat rencana'}</button></div></form></div></div>`;
    pasang(); simpan();
    if (fokus === 'galat') tandai(); else if (fokus) $(fokus)?.focus();
  };
  const tandai = () => { if (!galat) return; const el = $(galat[1], $('#wf')); $('#galat').textContent = galat[0]; $('#galat').hidden = false; if (!el) return; el.classList.add('salah'); el.setAttribute('aria-describedby', 'galat'); el.closest('details')?.setAttribute('open', ''); el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center' }); };
  const pergi = i => { galat = null; draw.sudah = true; step = Math.min(i, batas()); draw(); window.scrollTo(0, 0); $('#wf input:not([type=range]):not([type=radio]):not([type=checkbox])')?.focus({ preventScroll: true }); };
  const pasang = () => {
    const f = $('#wf');
    f.addEventListener('input', e => {
      const t = e.target, D = t.dataset; if (galat) { galat = null; $('#galat').hidden = true; $$('.salah', f).forEach(x => { x.classList.remove('salah'); x.removeAttribute('aria-describedby'); }); }
      if (D.o !== undefined) d.others[+D.o][D.k] = t.value;
      else if (D.goal) d.goals[D.goal] = t.value.split('\n').map(s => s.trim()).filter(Boolean);
      else if (D.n !== undefined) d.norms[+D.n][D.k] = t.value;
      else if (D.s !== undefined) { const s = d.menu[+D.s]; if (D.r === undefined) { s[D.k] = t.value; const h = t.closest('details').querySelector('summary'); h.children[0].textContent = s.title || 'Sesi tanpa judul'; h.children[1].textContent = `${s.day} · ${s.items.length} latihan`; } else s.items[+D.r][D.k] = D.k === 'int' ? E.clamp(+t.value || 0, 0, 120) : t.value; }
      else if (t.name) d[t.name] = t.type === 'range' ? +t.value : t.type === 'checkbox' ? t.checked : t.value;
      if (t.name === 'sessions') $('#sv').textContent = t.value; if (t.name === 'tanpaTes') $('#norms').classList.toggle('redup', t.checked);
      simpan();
    });
    f.addEventListener('change', e => { const n = e.target.name; if (n === 'sessions' || n === 'method') draw(n === 'method' ? `[name=method][value=${d.method}]` : '[name=sessions]'); });
    $$('[data-sport]').forEach(b => b.onclick = () => { if (d.sport !== b.dataset.sport) { d.goals = d.menu = d.norms = null; d.menuOk = false; } d.sport = b.dataset.sport; galat = null; $('#galat').hidden = true; $$('[data-sport]').forEach(x => { x.setAttribute('aria-pressed', x === b); x.classList.remove('salah'); }); simpan(); });
    $('#addO')?.addEventListener('click', () => { d.others.push({ name: '', date: '', place: '' }); draw(`[data-o="${d.others.length - 1}"]`); });
    $$('[data-rm]').forEach(b => b.onclick = () => { d.others.splice(+b.dataset.rm, 1); galat = null; draw('#addO'); });
    $('#addN')?.addEventListener('click', () => { d.norms.push({ name: '', value: '', unit: '' }); draw(`[data-n="${d.norms.length - 1}"]`); });
    const buka = () => $$('details.sesi').map(x => x.open), ubah = (fn, fokus) => { const o = buka(); fn(o); galat = null; draw(); $$('details.sesi').forEach((x, i) => x.open = !!o[i]); $(fokus)?.focus(); };
    $$('[data-addi]').forEach(b => b.onclick = () => { const s = +b.dataset.addi; ubah(() => d.menu[s].items.push({ fase: '', latihan: '', dosis: '', int: 70, rest: '', cue: '' }), `[data-s="${s}"][data-r="${d.menu[s].items.length}"]`); });
    $$('[data-pustaka]').forEach(b => b.onclick = () => { const s = +b.dataset.pustaka; muatGerak(m => m.pilihGerak({ sport: d.sport, pilih: it => { ubah(() => d.menu[s].items.push(it), `[data-s="${s}"][data-r="${d.menu[s].items.length}"]`); toast('Gerakan ditambahkan'); } })); });
    $$('[data-paketku]').forEach(b => b.onclick = () => { const s = +b.dataset.paketku; bukaPaket(m => m.pilihPaket({ sport: d.sport, pilih: p => { ubah(() => m.masukkan(d.menu[s].items, p), `[data-s="${s}"][data-r="0"]`); toast(`${p.nama} dimasukkan (${p.isi.length} gerakan)`); } })); });
    $$('[data-deli]').forEach(b => b.onclick = () => { const [s, r] = b.dataset.deli.split('.').map(Number); ubah(() => d.menu[s].items.splice(r, 1), `[data-addi="${s}"]`); });
    $$('[data-dels]').forEach(b => b.onclick = async () => { const s = +b.dataset.dels; if (await confirmBox('Hapus sesi?', `“${d.menu[s].title}” dihapus dari menu ini.`, 'Hapus', true)) ubah(o => { d.menu.splice(s, 1); o.splice(s, 1); }, '#adds'); });
    $('#adds')?.addEventListener('click', () => ubah(o => { d.menu.push({ title: `Sesi ${d.menu.length + 1}`, day: 'Senin', items: [{ fase: 'Pemanasan', latihan: '', dosis: '', int: 60, rest: '', cue: '' }] }); o.push(true); }, `[data-s="${d.menu.length}"]`));
    $$('[data-ke]').forEach(b => b.onclick = () => pergi(+b.dataset.ke));
    $('#ulangi')?.addEventListener('click', async () => { if (await confirmBox('Mulai dari awal?', 'Isian yang belum selesai ini dihapus. Rencana yang sudah jadi tidak berubah.', 'Mulai dari awal')) { hapusDraf(); d = kosong(); jauh = 0; pergi(0); } });
    $('#back').onclick = () => { if (step) pergi(step - 1); else location.hash = '#/dasbor'; };
    f.onsubmit = async e => {
      e.preventDefault();
      galat = kurang(step); if (galat) { if (step === 5) draw('galat'); else tandai(); return; }
      if (step < 6) { jauh = Math.max(jauh, step + 1); pergi(step + 1); return; }
      const b = $('#next'); b.disabled = true; b.textContent = 'Menyimpan…';
      try {
        const saved = await store.save(buat()); hapusDraf(); location.hash = '#/r/' + saved.id;
        setTimeout(() => toast('Rencana jadi. Ikuti langkah berikutnya di bagian atas.'), 300);
      } catch (e2) { console.error(e2); toast('Gagal menyimpan: ' + e2.message); b.disabled = false; b.textContent = 'Buat rencana'; }
    };
  };
  draw();
}

// ---------- editor ----------
async function editor(id, param) {
  if (needLogin()) return;
  app.innerHTML = `<div class="loading">Memuat rencana…</div>`;
  let plan;
  let putus = false; try { plan = await store.get(id); } catch (e) { console.error(e); putus = true; }
  if (putus) { app.innerHTML = `<div class="page"><div class="wrap empty card"><h2>Rencana belum bisa dibuka</h2><p class="muted">Internet sedang tidak lancar dan rencana ini belum tersimpan di perangkat ini. Sambungkan internet, lalu coba lagi.</p><div class="toolbar" style="justify-content:center"><button class="btn btn-primary" id="ulang">Coba lagi</button><a class="btn btn-ghost" href="#/dasbor">Kembali ke dasbor</a></div></div></div>`; $('#ulang').onclick = route; return; }
  if (!plan) { app.innerHTML = `<div class="page"><div class="wrap empty card"><h2>Rencana tidak ditemukan</h2><a class="btn btn-primary" href="#/dasbor">Kembali ke dasbor</a></div></div>`; return; }
  plan.id = id; E.ensureExtras(plan);
  const hist = []; let saveT, dirty = false;
  const snapshot = () => { hist.push(JSON.stringify({ ...plan, lapor: undefined })); if (hist.length > 60) hist.shift(); $('#undo') && ($('#undo').disabled = false); };
  const persist = () => {
    dirty = true; $('#ss').textContent = 'Menyimpan…'; clearTimeout(saveT); renderAlur();
    saveT = setTimeout(async () => { try { await store.save(plan); dirty = false; $('#ss').textContent = tersimpan(plan.id); } catch (e) { console.error(e); $('#ss').textContent = '⚠ Gagal menyimpan'; } }, 700);
  };
  const change = (fn, { structural = false } = {}) => { snapshot(); fn(); persist(); renderAll(); if (structural) toast('Struktur diubah.', { label: 'Sesuaikan beban otomatis', run: () => change(() => E.autoLoad(plan)) }); };
  let editSeries = 'vol';

  app.innerHTML = `<div class="page"><div class="wrap">
    <div class="ed-head"><div><a href="#/dasbor" class="small no-print" style="text-decoration:none">← Rencana saya</a><h1 id="ttl"></h1><div class="ed-meta" id="meta"></div></div>
      <div class="toolbar"><span class="save-state" id="ss">${tersimpan(id)}</span>
        <span id="tutr"></span>
        <button class="btn btn-ghost btn-sm" id="undo" disabled title="Urungkan (Ctrl+Z)">↶ Urungkan</button>
        <button class="btn btn-ghost btn-sm" id="info">Info & label</button>
        <button class="btn btn-ghost btn-sm" id="auto">Metode & beban</button>
        <button class="btn btn-ghost btn-sm" id="print">Cetak / PDF</button>
        <button class="btn btn-primary btn-sm" id="xlsx">Ekspor Excel</button></div></div>
    <div class="alur no-print" id="alur" role="group" aria-label="Alur kerja"></div>
    <div class="tabs no-print" role="tablist" aria-label="Bagian program">${[['minggu', 'Minggu ini'], ['annual', 'Tahunan'], ['bulanan', 'Bulanan'], ['mingguan', 'Mingguan'], ['harian', 'Harian'], ['kondisi', 'Kondisi'], ['catatan', 'Catatan']].map(([k, l]) => `<button role="tab" data-view="${k}" aria-selected="${k === 'annual'}">${l}</button>`).join('')}</div>
    <div id="v-other" hidden></div>
    <div id="v-annual">
    <div class="panel print-zoom"><div class="panel-head"><h2>Tabel periodisasi</h2><div class="legend">${E.PHASE_ORDER.map(k => `<span><i style="background:${E.PHASES[k].color}"></i>${E.PHASES[k].label}</span>`).join('')}</div></div>
      <p class="tip no-print" style="margin:10px 16px 0">Klik blok berwarna untuk mengubah nama/panjang, klik sel Tes/TC untuk menandai, klik baris Pertandingan untuk menambah atau menggeser lomba, ketik angka di baris volume/intensitas/frekuensi.</p>
      <div class="sheet-wrap" id="sw"></div></div>
    <div class="panel print-zoom"><div class="panel-head"><h2>Grafik volume & intensitas</h2>
      <div class="chart-tools"><button class="btn btn-ghost btn-sm touch-only" id="cedit" aria-pressed="false">Ubah grafik</button><span class="tip" id="ctip">Seret titik untuk mengubah:</span><div class="seg-toggle" role="group" aria-label="Seri yang diubah"><button data-series="vol" aria-pressed="true">Volume</button><button data-series="int" aria-pressed="false">Intensitas</button></div></div></div>
      <div class="chart-box" id="cb"></div></div>
    </div>
    <div class="print-only print-wm" id="pwm"></div>
  </div></div>`;

  const renderHead = () => {
    $('#ttl').textContent = plan.title;
    const endD = E.addDays(E.weekDate(plan, plan.weeks - 1), 6);
    $('#meta').innerHTML = [plan.sportName, plan.athlete && 'Atlet/tim: ' + plan.athlete, plan.coach && 'Pelatih: ' + plan.coach, plan.target && 'Target: ' + plan.target, `${E.fmtLong(E.weekDate(plan, 0))} – ${E.fmtLong(endD)} · ${plan.weeks} minggu · ${plan.sessions} sesi/minggu`, plan.method && 'Metode: ' + E.METHODS[plan.method].name.toLowerCase()]
      .filter(Boolean).map(s => `<span>${esc(s)}</span>`).join('');
    $('#pwm').textContent = store.limits().watermark ? 'Dibuat dengan Coach Planner — versi Gratis' : '';
  };
  const segRow = (name, segs, rowKey, colorFn, cls = '') => {
    const st = E.segStarts(segs);
    return `<tr class="${cls}"><th class="lab" scope="row">${name}</th>${segs.map((g, i) => {
      const c = colorFn(g, i); return `<td class="seg ${c.dark ? 'dark' : ''}" colspan="${g.len}" style="background:${c.bg}" data-row="${rowKey}" data-i="${i}" title="${esc(g.label)} · minggu ${st[i] + 1}–${st[i] + g.len} (klik untuk mengubah)">${esc(g.len * 34 > 40 ? g.label : '')}</td>`;
    }).join('')}</tr>`;
  };
  const numRow = (name, cls, get, key, k) => `<tr class="${cls}"><th class="lab" scope="row">${name}</th>${Array.from({ length: plan.weeks }, (_, w) => `<td class="num"><input inputmode="numeric" aria-label="${esc(name.replace(/<[^>]+>/g, ''))} minggu ${w + 1}" data-key="${key}" data-w="${w}" ${k !== undefined ? `data-k="${k}"` : ''} value="${get(w)}"></td>`).join('')}</tr>`;
  const calcRow = (name, cls, get, id) => `<tr class="${cls}"><th class="lab" scope="row">${name}</th>${Array.from({ length: plan.weeks }, (_, w) => `<td data-calc="${id}" data-w="${w}">${get(w)}</td>`).join('')}</tr>`;
  const gap = () => `<tr class="gap"><td colspan="${plan.weeks + 1}"></td></tr>`;
  const SOFT = ['#d3f9d8', '#fff3bf', '#ffe8cc', '#d0ebff', '#e5dbff', '#c3fae8', '#ffdeeb'];
  const BIO = ['#00b050', '#74b816', '#f59f00', '#1c9fd6', '#845ef7', '#f06595'];

  const renderSheet = () => {
    const W = plan.weeks, months = E.monthSpans(plan);
    const nowW = E.nowWeek(plan);
    let h = `<table class="sheet"><thead>
      <tr><th class="lab">Bulan</th>${months.map((m, i) => `<th class="mon ${i % 2 ? 'alt' : ''}" colspan="${m.len}">${m.len > 1 ? m.name : m.name.slice(0, 3)}${m.len > 2 ? ' ' + String(m.year).slice(2) : ''}</th>`).join('')}</tr>
      <tr><th class="lab">Tanggal (Senin)</th>${Array.from({ length: W }, (_, w) => `<th class="wk">${E.weekDate(plan, w).getUTCDate()}</th>`).join('')}</tr>
      <tr><th class="lab">Minggu ke</th>${Array.from({ length: W }, (_, w) => `<th class="wk wno ${w === nowW ? 'today' : ''}" ${w === nowW ? 'title="Minggu ini"' : ''}>${w + 1}</th>`).join('')}</tr></thead><tbody>`;
    { let s = 0; h += `<tr class="tall"><th class="lab" scope="row">Periode latihan</th>${E.periodSpans(plan).map(p => { const r = `<td colspan="${p.len}" style="background:${E.PERIOD_COLORS[p.name]};color:#fff;font-weight:800;letter-spacing:.06em">${p.len > 1 ? p.name : ''}</td>`; s += p.len; return r; }).join('')}</tr>`; }
    h += segRow('Fase latihan', plan.phases, 'phases', g => ({ bg: E.phaseColor(g), dark: true }), 'tall');
    h += segRow('Mesosiklus', plan.meso, 'meso', (g, i) => ({ bg: i % 2 ? '#e2e8f0' : '#f1f5f9' }));
    h += `<tr><th class="lab" scope="row">Tes</th>${Array.from({ length: W }, (_, w) => { const on = plan.tests.includes(w); return `<td class="tog ${on ? 'on' : ''}" data-tog="tests" data-w="${w}" style="${on ? 'background:#ffd8a8' : ''}" title="Tes minggu ${w + 1}">${on ? 'T' : ''}</td>`; }).join('')}</tr>`;
    h += `<tr><th class="lab" scope="row">Training camp</th>${Array.from({ length: W }, (_, w) => { const on = plan.camps.includes(w); return `<td class="tog ${on ? 'on' : ''}" data-tog="camps" data-w="${w}" style="${on ? 'background:#d0bfff' : ''}" title="Training camp minggu ${w + 1}">${on ? 'TC' : ''}</td>`; }).join('')}</tr>`;
    h += gap();
    plan.bio.forEach((b, bi) => { h += segRow(esc(b.name), b.segs, 'bio:' + bi, (g, i) => i % 2 ? { bg: SOFT[(bi + i) % SOFT.length] } : { bg: BIO[bi % BIO.length], dark: true }, 'tall'); });
    h += gap();
    h += `<tr><th class="lab" scope="row">Pertandingan<small>klik untuk menambah</small></th>${Array.from({ length: W }, (_, w) => {
      const ev = plan.events.filter(e => e.week === w);
      return `<td class="ev" data-ev="${w}" title="Minggu ${w + 1}">${ev.length ? ev.map(e => `<span class="chip ${e.main ? 'main' : ''}" data-eid="${e.id}" title="${esc(e.name)} · ${esc(E.evLong(plan, e))}">${e.main ? '★ ' : ''}${esc(e.name)}</span>`).join('') : '<span class="add" aria-hidden="true">+</span>'}</td>`;
    }).join('')}</tr>`;
    h += segRow('Target jangka menengah', plan.targets, 'targets', (g, i) => ({ bg: SOFT[i % SOFT.length] }), 'tall');
    h += gap();
    h += numRow('Volume (%)', 'vol', w => plan.vol[w], 'vol');
    h += numRow('Intensitas (%)', 'int', w => plan.int[w], 'int');
    h += calcRow('Indeks puncak<small>1 rendah – 5 puncak</small>', '', w => E.peakIdx(plan, w), 'peak');
    h += `<tr class="sec"><td class="lab" colspan="1">Beban latihan</td><td colspan="${W}"></td></tr>`;
    h += `<tr class="sec"><td class="lab" style="background:#475569">Intensitas (1–5)</td><td colspan="${W}" style="background:#475569"></td></tr>`;
    plan.cats.forEach((c, k) => { h += numRow(`<small>Intensitas</small>${esc(c)}`, '', w => plan.ci[w][k], 'ci', k); });
    h += calcRow('Total intensitas', 'tot', w => E.sum(plan.ci[w]), 'ciT');
    h += `<tr class="sec"><td class="lab" style="background:#475569">Frekuensi (sesi)</td><td colspan="${W}" style="background:#475569"></td></tr>`;
    plan.cats.forEach((c, k) => { h += numRow(`<small>Frekuensi</small>${esc(c)}`, '', w => plan.freq[w][k], 'freq', k); });
    h += calcRow('Total frekuensi', 'tot', w => E.sum(plan.freq[w]), 'fT');
    h += calcRow('Beban latihan<small>intensitas × frekuensi</small>', 'load', w => E.weekLoad(plan, w), 'load');
    h += `</tbody></table>`;
    const sw = $('#sw'), sl = sw.scrollLeft, stp = sw.scrollTop; sw.innerHTML = h; sw.scrollLeft = sl; sw.scrollTop = stp;
  };
  const renderCalc = () => {
    $$('[data-calc]').forEach(td => {
      const w = +td.dataset.w;
      td.textContent = { peak: () => E.peakIdx(plan, w), ciT: () => E.sum(plan.ci[w]), fT: () => E.sum(plan.freq[w]), load: () => E.weekLoad(plan, w) }[td.dataset.calc]();
    });
  };
  let chartGeom;
  const renderChart = () => { const c = chartSVG(plan, { colW: 34, height: 280 }); chartGeom = c; $('#cb').innerHTML = c.svg; };
  let view = 'annual', selWeek = Math.max(0, Math.min(plan.weeks - 1, E.nowWeek(plan)));
  const renderAll = () => { renderHead(); renderAlur(); renderSheet(); renderChart(); if (view !== 'annual') renderOther(); };

  // --- tab Bulanan / Mingguan / Harian (semua terhubung ke data Tahunan) ---
  const vo = $('#v-other');
  const phaseOf = w => plan.phases[E.segAt(plan.phases, w)];
  const mesoOf = w => plan.meso[E.segAt(plan.meso, w)];
  const weekOpts = sel => Array.from({ length: plan.weeks }, (_, w) => `<option value="${w}" ${w === sel ? 'selected' : ''}>Minggu ${w + 1} · ${E.fmtShort(E.weekDate(plan, w))} · ${esc(phaseOf(w).label)}</option>`).join('');
  const dayOpts = sel => DAYS.map(d => `<option ${d === sel ? 'selected' : ''}>${d}</option>`).join('');
  const cnsBadge = c => `<span class="cns cns-${(c || '').toLowerCase()}">${esc(c)}</span>`;
  const linkNote = t => `<p class="tip" style="margin:0 0 12px">🔗 ${t}</p>`;
  // --- alur kerja 6 langkah ---
  const flowSteps = () => {
    const nw = E.nowWeek(plan), jalan = nw >= 0 && nw < plan.weeks, main = plan.events.find(e => e.main), ph = phaseOf(E.clamp(nw, 0, plan.weeks - 1));
    const belum = nw < 0 ? `Mulai ${E.fmtShort(E.parseDate(plan.start))}` : 'Program selesai';
    return [
      { t: 'Target & lomba', ok: !!main && Number.isInteger(main.day), ket: main ? 'Isi tanggal lomba utama' : 'Tambahkan lomba utama', go: () => { setView('annual'); main ? editEvent(main) : editEvent(null, Math.max(5, plan.weeks - 3)); } },
      { t: 'Fase & beban', ok: !!main && phaseOf(main.week).key !== 'TR', ket: 'Tepatkan fase dengan lomba', go: () => { setView('annual'); if (main) editEvent(main); } },
      { t: 'Menu harian', ok: !!plan.flow.menu?.[ph.key], ket: `Periksa menu ${E.PHASES[ph.key].label}`, go: () => { selWeek = E.clamp(nw, 0, plan.weeks - 1); setView('harian'); } },
      { t: 'Kirim ke atlet', ok: jalan && plan.flow.kirim === nw, off: !jalan, ket: jalan ? `Bagikan program minggu ${nw + 1}` : belum, go: () => { selWeek = E.clamp(nw, 0, plan.weeks - 1); setView('minggu'); shareWeek().catch(console.error); } },
      { t: 'Cek kondisi', ok: jalan && semua(plan).some(x => x.k === 'k' && E.weekOfDate(plan, x.d) === nw), off: !jalan, ket: jalan ? 'Minta laporan kondisi atlet' : belum, go: () => setView('kondisi') },
      { t: 'Catat & evaluasi', ok: jalan && logged(plan).includes(nw), off: !jalan, ket: jalan ? `Catat pelaksanaan minggu ${nw + 1}` : belum, go: () => { selWeek = E.clamp(nw, 0, plan.weeks - 1); setView('catatan'); } },
    ];
  };
  // Rencana yang dibuat lewat 7 langkah: program baru bisa dikirim setelah menu fasenya diperiksa. Rencana lama tidak dikunci.
  const menuBelum = w => { const k = phaseOf(w).key; return plan.flow.wajib && !plan.flow.menu?.[k] ? k : null; };
  const periksaDulu = w => { const k = menuBelum(w); if (k) modal(`<h2>Periksa menu dulu</h2><p>Minggu ${w + 1} masuk fase <b>${E.PHASES[k].label}</b>. Menu fase ini belum ditandai sudah diperiksa, jadi belum bisa dikirim ke atlet.</p><div class="acts"><button class="btn btn-ghost" data-close>Nanti</button><button class="btn btn-primary" id="kemenu">Buka menu harian</button></div>`, (m, close) => { m.querySelector('#kemenu').onclick = () => { close(); selWeek = w; setView('harian'); }; }); return !!k; };
  const renderAlur = () => {
    const nk = E.nowWeek(plan), tahan = nk >= 0 && nk < plan.weeks && menuBelum(nk);
    const S = flowSteps(), next = S.findIndex(s => !s.ok && !s.off), done = S.filter(s => s.ok).length;
    $('#alur').innerHTML = S.map((s, i) => `<button data-alur="${i}" class="${s.ok ? 'ok' : ''} ${i === next ? 'next' : ''} ${s.off ? 'off' : ''} ${tahan && i === 3 ? 'kunci' : ''}"><i>${s.ok ? '✓' : i + 1}</i><span><b>${s.t}</b><small>${s.ok ? (i < 3 ? 'Siap' : 'Sudah minggu ini') : tahan && i === 3 ? 'Terkunci. Periksa menu dulu' : esc(s.ket)}</small></span></button>`).join('') + (next < 0 ? `<p class="alur-ok">✓ ${done === 6 ? 'Semua langkah minggu ini selesai.' : 'Rencana siap dijalankan.'}</p>` : '');
  };
  $('#alur').onclick = e => { const b = e.target.closest('[data-alur]'); if (b) flowSteps()[+b.dataset.alur].go(); };
  function renderOther() {
    if (view === 'bulanan') {
      const rows = E.monthRows(plan), G = plan.goals;
      vo.innerHTML = `<div class="panel"><div class="panel-head"><h2>Tujuan latihan tahunan</h2><span class="tip">Satu butir per baris. Dipakai di Excel semua sheet.</span></div>
        <div class="goals">${[['fisik', 'Persiapan fisik'], ['teknik', 'Persiapan teknik'], ['taktik', 'Persiapan taktik'], ['mental', 'Persiapan mental']].map(([k, l]) => `<label class="f"><span>${l}</span><textarea class="in" rows="6" data-p="goals.${k}" data-kind="lines">${esc(G[k].join('\n'))}</textarea></label>`).join('')}</div></div>
        <div class="panel"><div class="panel-head"><h2>Program bulanan (mesosiklus)</h2></div><div style="padding:12px 16px 0">${linkNote('Minggu, fase, mesosiklus, volume, intensitas, beban, tes, dan lomba diambil otomatis dari tab Tahunan. Kolom fokus boleh diketik sendiri; bila kosong, Excel memakai teks abu-abu sebagai isinya.')}</div>
        <div class="sheet-wrap"><table class="prog"><thead><tr><th>No</th><th>Bulan</th><th>Minggu</th><th>Fase</th><th>Vol</th><th>Int</th><th>Beban</th><th style="min-width:180px">Sub-fase / fokus utama</th><th style="min-width:220px">Fokus fisik & biomotor</th><th style="min-width:220px">Fokus teknik & taktik</th><th style="min-width:200px">Tes, lomba & agenda</th></tr></thead><tbody>
        ${rows.map(m => { const p = `monthNotes.${m.key}`, sr = E.saranBulan(plan, m); return `<tr><td>${m.no}</td><td><b>${m.name}</b><br><small>${m.year}</small></td><td>W${m.start + 1}–W${m.end + 1}<br><small>${m.meso.join(', ')}</small></td>
          <td><span class="ph" style="background:${E.phaseColor(plan.phases[E.segAt(plan.phases, m.start)])}">${esc(m.phase)}</span></td><td class="n">${m.vol}%</td><td class="n">${m.int}%</td><td class="n">${m.load}</td>
          <td><textarea class="in" rows="2" placeholder="${esc(sr.focus)}" data-p="${p}.focus">${esc(m.note.focus || '')}</textarea></td><td><textarea class="in" rows="3" placeholder="${esc(sr.fisik)}" data-p="${p}.fisik">${esc(m.note.fisik || '')}</textarea></td><td><textarea class="in" rows="3" placeholder="${esc(sr.teknik)}" data-p="${p}.teknik">${esc(m.note.teknik || '')}</textarea></td>
          <td><small>${[m.tests.length ? 'Tes: W' + m.tests.join(', W') : '', m.camps.length ? 'TC: W' + m.camps.join(', W') : '', ...m.events.map(e => (e.main ? '★ ' : '● ') + e.name + ' · ' + E.evShort(plan, e))].filter(Boolean).map(esc).join('<br>') || '—'}</small><textarea class="in" rows="2" placeholder="Agenda lain" data-p="${p}.agenda">${esc(m.note.agenda || '')}</textarea></td></tr>`; }).join('')}
        </tbody></table></div></div>`;
    } else if (view === 'mingguan') {
      const w = selWeek;
      vo.innerHTML = `<div class="panel"><div class="panel-head"><h2>Mikrosiklus standar (Senin–Minggu)</h2><label class="tip" style="display:flex;gap:8px;align-items:center">Pratinjau <select class="in" id="selw" style="min-height:36px;width:auto">${weekOpts(w)}</select></label></div>
        <div style="padding:12px 16px 0">${linkNote(`Intensitas hari = intensitas minggu dari tab Tahunan × intensitas relatif. Minggu ${w + 1}: intensitas ${plan.int[w]}%, volume ${plan.vol[w]}%, fase ${esc(phaseOf(w).label)}.`)}</div>
        <div class="sheet-wrap"><table class="prog"><thead><tr><th>Hari</th><th>Beban CNS</th><th style="min-width:260px">Fokus sesi</th><th style="min-width:200px">Komponen biomotor</th><th>Intensitas relatif</th><th>Target minggu ${w + 1}</th></tr></thead><tbody>
        ${plan.micro.map((d, i) => `<tr><td><b>${d.day}</b></td><td><select class="in" data-p="micro.${i}.cns" data-rerender>${CNS.map(c => `<option ${c === d.cns ? 'selected' : ''}>${c}</option>`).join('')}</select></td>
          <td><input class="in" data-p="micro.${i}.fokus" value="${esc(d.fokus)}"></td><td><input class="in" data-p="micro.${i}.komponen" value="${esc(d.komponen)}"></td>
          <td><input class="in n" type="number" min="0" max="120" data-p="micro.${i}.rel" data-kind="pct" value="${Math.round(d.rel * 100)}" style="width:90px"> %</td><td class="n" data-dayt="${i}"><b>${d.cns === 'REST' ? 'Istirahat' : Math.round(plan.int[w] * d.rel) + '%'}</b></td></tr>`).join('')}
        </tbody></table></div></div>
        <div class="panel"><div class="panel-head"><h2>Program mingguan (${plan.weeks} minggu)</h2><span class="tip">Diambil dari tab Tahunan — ubah di sana.</span></div><div class="sheet-wrap" style="max-height:60vh"><table class="prog"><thead><tr><th>Minggu</th><th>Tanggal</th><th>Fase</th><th>Meso</th><th>Vol</th><th>Int</th><th>Puncak</th><th>Sesi</th><th>Beban</th><th>Tes/TC</th><th>Lomba</th></tr></thead><tbody>
        ${Array.from({ length: plan.weeks }, (_, k) => `<tr class="${k === w ? 'sel' : ''}"><td class="n"><b>${k + 1}</b></td><td>${E.fmtShort(E.weekDate(plan, k))}</td><td><span class="ph" style="background:${E.phaseColor(phaseOf(k))}">${esc(phaseOf(k).label)}</span></td><td>${esc(mesoOf(k).label)}</td><td class="n">${plan.vol[k]}%</td><td class="n">${plan.int[k]}%</td><td class="n">${E.peakIdx(plan, k)}</td><td class="n">${E.sum(plan.freq[k])}</td><td class="n">${E.weekLoad(plan, k)}</td><td>${[plan.tests.includes(k) ? 'Tes' : '', plan.camps.includes(k) ? 'TC' : ''].filter(Boolean).join(', ')}</td><td>${plan.events.filter(e => e.week === k).map(e => (e.main ? '★ ' : '') + esc(e.name) + ' · ' + E.evShort(plan, e)).join(' / ')}</td></tr>`).join('')}
        </tbody></table></div></div>`;
    } else if (view === 'harian') {
      const w = selWeek, dm = Object.fromEntries(plan.micro.map(d => [d.day, d])), ph = phaseOf(w), key = ph.key, st = E.segStarts(plan.phases);
      const rng = plan.phases.map((p, i) => p.key === key ? `${st[i] + 1}–${st[i] + p.len}` : '').filter(Boolean).join(', ');
      vo.innerHTML = `<div class="panel"><div class="panel-head"><h2>Menu harian · <span style="color:${E.phaseText(key)}">${esc(E.PHASES[key].label)}</span></h2><label class="tip" style="display:flex;gap:8px;align-items:center;max-width:100%">Untuk <select class="in" id="selw" style="min-height:36px;width:auto;min-width:0">${weekOpts(w)}</select></label></div>
        <div style="padding:12px 16px"><p style="margin:0 0 8px"><b>Menu ini berlaku untuk minggu ${rng}.</b> Fase lain punya menunya sendiri; pilih minggu di fase itu untuk mengubahnya.</p>
        ${linkNote(`Minggu ${w + 1} (${E.fmtLong(E.weekDate(plan, w))}) · ${esc(mesoOf(w).label)} · volume ${plan.vol[w]}% · intensitas ${plan.int[w]}%. Target beban hari dari tab Mingguan; kolom Usaha adalah persen dari kemampuan maksimal untuk tiap latihan.`)}
        <button class="btn btn-ghost btn-sm" id="adds">+ Tambah sesi</button> <button class="btn btn-ghost btn-sm" id="resetm">Pakai contoh bawaan fase ini</button> <button class="btn btn-sm ${plan.flow.menu?.[key] ? 'btn-ghost' : 'btn-primary'}" id="okmenu" aria-pressed="${!!plan.flow.menu?.[key]}">${plan.flow.menu?.[key] ? '✓ Menu sudah diperiksa' : 'Tandai menu sudah diperiksa'}</button></div></div>
        ${plan.menus[key].map((s, si) => { const d = dm[s.day], pre = `menus.${key}.${si}`; const tgt = d ? (d.cns === 'REST' ? 'Istirahat' : Math.round(plan.int[w] * d.rel) + '%') : '—'; return `<div class="panel"><div class="panel-head" style="gap:8px">
          <input class="in" style="flex:1;min-width:200px;font-weight:700" data-p="${pre}.title" value="${esc(s.title)}" aria-label="Judul sesi">
          <select class="in" style="width:auto" data-p="${pre}.day" data-rerender aria-label="Hari">${dayOpts(s.day)}</select>
          <span class="tip">${d ? cnsBadge(key === 'TR' && d.cns !== 'REST' ? 'LOW' : d.cns) : ''} target beban <b>${tgt}</b></span>
          <button class="btn btn-danger btn-sm" data-dels="${si}">Hapus sesi</button></div>
          <div class="sheet-wrap"><table class="prog menuh"><thead><tr><th>No</th><th style="min-width:150px">Bagian sesi</th><th style="min-width:220px">Latihan / drill</th><th style="min-width:110px">Dosis</th><th>Usaha %</th><th style="min-width:90px">Istirahat</th><th style="min-width:200px">Petunjuk / coaching cue</th><th></th></tr></thead><tbody>
          ${s.items.map((it, ii) => { const c = (k, l, x = '') => `<td data-l="${l}"><input class="in" data-p="${pre}.items.${ii}.${k}" value="${esc(it[k])}" aria-label="${l} ${ii + 1}" ${x}></td>`; return `<tr><td class="n">${ii + 1}</td>${c('fase', 'Bagian')}${c('latihan', 'Latihan').replace('</td>', tombolGerak(it.latihan, true) + '</td>')}${c('dosis', 'Dosis')}${c('int', 'Usaha %', 'type="number" min="0" max="110" data-kind="num"')}${c('rest', 'Istirahat')}${c('cue', 'Petunjuk')}
            <td class="del"><button class="btn btn-ghost btn-icon" data-deli="${si}.${ii}" aria-label="Hapus baris">×</button></td></tr>`; }).join('')}
          </tbody></table></div><div style="padding:10px 16px"><button class="btn btn-ghost btn-sm" data-addi="${si}">+ Tambah baris</button> ${tombolPustaka(si)} <button type="button" class="btn btn-ghost btn-sm" data-kartu="${si}">Kartu gerakan</button></div></div>`; }).join('') || '<div class="card muted">Belum ada sesi di fase ini.</div>'}`;
    } else if (view === 'minggu') {
      const w = selWeek, nw = E.nowWeek(plan);
      const ket = nw < 0 ? `Program dimulai ${E.fmtLong(E.parseDate(plan.start))}.` : nw >= plan.weeks ? 'Program ini sudah selesai.' : w === nw ? 'Minggu berjalan' : `<button class="linkish" id="wnow">Kembali ke minggu berjalan (${nw + 1})</button>`;
      vo.innerHTML = `<div class="panel wk"><div class="wk-nav"><button class="btn btn-ghost btn-icon" id="wprev" aria-label="Minggu sebelumnya" ${w ? '' : 'disabled'}>◀</button><div><h2>Minggu ${w + 1} <small>dari ${plan.weeks}</small></h2><span class="tip">${rentang(E.weekDate(plan, w))} · ${ket}</span></div><button class="btn btn-ghost btn-icon" id="wnext" aria-label="Minggu berikutnya" ${w < plan.weeks - 1 ? '' : 'disabled'}>▶</button></div>
        ${weekHTML(mingguTampil = weekData(plan, w))}
        ${nw >= 0 && nw < plan.weeks ? ringkasHTML(plan) : ''}<div class="wk-acts no-print"><button class="btn btn-primary" id="share">Bagikan ke atlet</button><button class="btn btn-ghost" id="tomenu">Ubah menu</button></div></div>
        <div class="panel no-print"><div class="panel-head"><h2>Catat pelaksanaan minggu ${w + 1}</h2></div><div style="padding:14px 16px">${logFields(plan, w)}</div></div>`; tandaLanjut();
    } else if (view === 'kondisi') vo.innerHTML = kondisiHTML(plan);
    else if (view === 'catatan') { vo.innerHTML = catatanHTML(plan, selWeek, weekOpts(selWeek)); showLog(); }
  }
  function showLog() { const c = $('#lc'); if (c) c.scrollLeft = Math.max(0, 44 + selWeek * 30 - c.clientWidth / 2); }
  function drawSum() { $('#cat-sum').innerHTML = summaryHTML(plan); showLog(); }
  // --- laporan atlet ---
  const simpanLapor = teks => { const n = gabung(plan, teks); if (n) { persist(); if (view === 'kondisi' || view === 'minggu') renderOther(); } return n; };
  function mintaLapor() {
    const url = location.origin + '/#/cek/' + encodeCek(plan), text = `Isi laporan latihan sebelum dan sesudah latihan ya. Kurang dari 1 menit, tanpa mendaftar:\n${url}`;
    modal(`<h2>Minta laporan ke atlet</h2><p class="muted">Kirim tautan ini sekali ke grup atau ke tiap atlet. Tautannya bisa dipakai setiap hari.</p>
      <div class="share-acts"><a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}">Kirim lewat WhatsApp</a><button class="btn btn-ghost" id="ck-copy">Salin tautan</button><a class="btn btn-ghost" target="_blank" rel="noopener" href="${url}">Lihat seperti atlet</a></div>
      <p class="small muted" style="margin:14px 0 0">Atlet membalas lewat WhatsApp. Ketuk tautan di balasannya supaya laporan tersimpan di rencana ini.</p><div class="acts"><button class="btn btn-ghost" data-close>Tutup</button></div>`,
      m => { m.querySelector('#ck-copy').onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Tautan disalin'); } catch { prompt('Salin tautan ini:', url); } }; });
  }
  // laporan yang disimpan dari tab lain di browser yang sama ikut masuk ke sini, supaya tidak tertimpa
  const kanal = 'BroadcastChannel' in window ? new BroadcastChannel('cp-lapor') : null;
  if (kanal) kanal.onmessage = e => { if (e.data?.id === id && Array.isArray(e.data.teks) && simpanLapor(e.data.teks)) toast('Laporan atlet masuk'); };
  // --- bagikan program satu minggu ---
  async function shareWeek() {
    if (periksaDulu(selWeek)) return;
    const d = weekData(plan, selWeek), brand = store.limits().watermark, url = location.origin + '/#/lihat/' + await encodeWeek(d, brand);
    const text = `Program latihan minggu ${d.w} (${rentang(E.parseDate(d.start))})\n${plan.title}`;
    modal(`<h2>Bagikan ke atlet</h2><p class="muted">Program minggu ${d.w} dikirim seperti keadaannya sekarang. Atlet cukup menekan <b>Mulai latihan</b>, dan hasilnya dibalas lewat WhatsApp. Kalau nanti Anda ubah, bagikan lagi.</p>
      <div class="share-acts"><a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text + '\n' + url)}">Kirim tautan lewat WhatsApp</a><button class="btn btn-ghost" id="sh-img">Kirim sebagai gambar</button><button class="btn btn-ghost" id="sh-copy">Salin tautan</button><a class="btn btn-ghost" target="_blank" rel="noopener" href="${url}">Lihat seperti atlet</a></div>
      <p class="small muted" style="margin:14px 0 0">Siapa pun yang punya tautan bisa membacanya, tetapi tidak bisa mengubah rencana Anda. Catatan pelaksanaan dan hasil tes tidak ikut dikirim.</p>
      <div class="acts"><button class="btn btn-ghost" data-close>Tutup</button></div>`, m => {
      const terkirim = () => { if (selWeek === E.nowWeek(plan) && plan.flow.kirim !== selWeek) { plan.flow.kirim = selWeek; persist(); } };
      m.querySelectorAll('.btn-primary, #sh-img, #sh-copy').forEach(b => b.addEventListener('click', terkirim));
      let img; const siap = weekImage(d, brand).then(b => img = new File([b], `program-minggu-${d.w}.png`, { type: 'image/png' })); siap.catch(() => { });
      m.querySelector('#sh-copy').onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Tautan disalin'); } catch { prompt('Salin tautan ini:', url); } };
      m.querySelector('#sh-img').onclick = async () => {
        try {
          if (!img) await siap;
          if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [img] })) { await navigator.share({ files: [img], text }); return; }
          const a = document.createElement('a'); a.href = URL.createObjectURL(img); a.download = img.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Gambar terunduh. Kirim dari galeri atau folder unduhan.');
        } catch (e) { if (e.name !== 'AbortError') { console.error(e); toast('Gagal membuat gambar: ' + e.message); } }
      };
    });
  }
  const setPath = (obj, path, val) => { const ks = path.split('.'); let o = obj; for (let i = 0; i < ks.length - 1; i++) o = (o[ks[i]] ??= {}); o[ks[ks.length - 1]] = val; };
  let otherSnap = false;
  vo.addEventListener('focusin', () => { otherSnap = false; });
  vo.addEventListener('input', e => {
    const t = e.target, p = t.dataset.p; if (!p) return;
    if (!otherSnap) { snapshot(); otherSnap = true; }
    let v = t.value; const k = t.dataset.kind;
    if (k === 'lines') v = v.split('\n').map(s => s.trim()).filter(Boolean);
    else if (k === 'pct') v = E.clamp(+v || 0, 0, 150) / 100;
    else if (k === 'num') v = E.clamp(+v || 0, 0, 120);
    else if (k === 'opt') v = v === '' ? '' : E.clamp(+v || 0, +t.min, +t.max);
    setPath(plan, p, v); persist();
    if (k === 'pct') { const i = +p.split('.')[1]; const d = plan.micro[i]; const c = vo.querySelector(`[data-dayt="${i}"]`); if (c) c.innerHTML = `<b>${d.cns === 'REST' ? 'Istirahat' : Math.round(plan.int[selWeek] * d.rel) + '%'}</b>`; }
  });
  vo.addEventListener('change', e => { if (e.target.id === 'selw') { selWeek = +e.target.value; renderOther(); }
    else if (e.target.dataset.kind === 'opt') { const v = e.target.dataset.p.split('.').reduce((o, k) => o?.[k], plan); if (String(v ?? '') !== e.target.value) e.target.value = v ?? ''; if ($('#cat-sum')) drawSum(); }
    else if ($('#cat-sum') && /^(results|log)\./.test(e.target.dataset.p || '')) drawSum();
    else if (e.target.hasAttribute('data-rerender')) renderOther(); });
  vo.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const menu = plan.menus[phaseOf(selWeek).key];
    if (b.id === 'wprev' || b.id === 'wnext') { selWeek = E.clamp(selWeek + (b.id === 'wnext' ? 1 : -1), 0, plan.weeks - 1); renderOther(); }
    else if (b.id === 'wnow') { selWeek = E.nowWeek(plan); renderOther(); }
    else if (b.id === 'tomenu') setView('harian');
    else if (b.id === 'okmenu') { const k = phaseOf(selWeek).key; plan.flow.menu = { ...plan.flow.menu, [k]: !plan.flow.menu?.[k] }; persist(); renderOther(); }
    else if (b.id === 'tokond') setView('kondisi');
    else if (b.id === 'minta') mintaLapor();
    else if (b.id === 'simpant') { const a = cariLapor($('#tempel').value), cocok = a.filter(x => x.id === id), lain = a.length - cocok.length, n = simpanLapor(cocok.map(x => x.teks)); toast(!a.length ? 'Tidak ada tautan laporan di teks itu.' : `${n} laporan baru disimpan.${lain ? ` ${lain} laporan milik rencana lain dilewati.` : ''}`); }
    else if (b.dataset.dell) { const t = plan.lapor[+b.dataset.dell]; if (t) confirmBox('Hapus laporan?', 'Laporan ini dihapus permanen dari rencana.', 'Hapus', true).then(ok => { if (ok) { plan.lapor = plan.lapor.filter(x => x !== t); persist(); renderOther(); } }); }
    else if (b.id === 'share') shareWeek().catch(e2 => { console.error(e2); toast('Gagal membagikan: ' + e2.message); });
    else if (b.id === 'resetm') confirmBox('Pakai contoh bawaan?', 'Menu harian di fase ini diganti dengan contoh bawaan (bisa diurungkan). Fase lain tidak berubah.', 'Ganti menu').then(ok => ok && change(() => { const k = phaseOf(selWeek).key; plan.menus[k] = E.defaultMenus(plan)[k]; if (plan.flow.menu) plan.flow.menu = { ...plan.flow.menu, [k]: false }; }));
    else if (b.id === 'addr') change(() => plan.results.push({ date: E.fmtISO(E.todayUTC()), athlete: plan.results.at(-1)?.athlete || '', name: '', value: '', unit: '' }));
    else if (b.dataset.delr) change(() => plan.results.splice(+b.dataset.delr, 1));
    else if (b.id === 'adds') change(() => menu.push({ title: `Sesi ${menu.length + 1}`, day: 'Senin', items: [{ fase: 'Pemanasan', latihan: '', dosis: '', int: 60, rest: '', cue: '' }] }));
    else if (b.dataset.pustaka) { const s = +b.dataset.pustaka; muatGerak(m => m.pilihGerak({ sport: plan.sport, pilih: it => { change(() => menu[s].items.push(it)); toast('Gerakan ditambahkan'); } })); }
    else if (b.dataset.kartu) { const s = menu[+b.dataset.kartu]; muatGerak(m => m.bukaKartu ? m.bukaKartu({ judul: s.title || 'Menu latihan', sub: [plan.title, s.day].filter(Boolean).join(' · '), coach: plan.coach, items: s.items, toast }) : toast('Sambungkan internet sekali untuk memuat kartu gerakan.')); }
    else if (b.dataset.paketku) { const s = +b.dataset.paketku; bukaPaket(m => m.pilihPaket({ sport: plan.sport, pilih: p => { change(() => m.masukkan(menu[s].items, p)); toast(`${p.nama} dimasukkan (${p.isi.length} gerakan)`, { label: 'Urungkan', run: () => $('#undo')?.click() }); } })); }
    else if (b.dataset.addi) change(() => menu[+b.dataset.addi].items.push({ fase: '', latihan: '', dosis: '', int: 80, rest: '', cue: '' }));
    else if (b.dataset.deli) { const [s, i] = b.dataset.deli.split('.').map(Number); change(() => menu[s].items.splice(i, 1)); }
    else if (b.dataset.dels) { const s = +b.dataset.dels; confirmBox('Hapus sesi?', `“${menu[s].title}” akan dihapus (bisa diurungkan).`, 'Hapus', true).then(ok => ok && change(() => plan.menus[phaseOf(selWeek).key].splice(s, 1))); }
  });
  const TUTOR_VIEW = { annual: 'tahunan', bulanan: 'program', mingguan: 'program', harian: 'harian', minggu: 'kirim', kondisi: 'kondisi', catatan: 'catatan' };
  const drawTutor = () => { $('#tutr').innerHTML = tombolTutor(TUTOR_VIEW[view]); };
  drawTutor();
  const setView = v => {
    view = v; drawTutor(); $$('[data-view]').forEach(x => x.setAttribute('aria-selected', x.dataset.view === v));
    $('#v-annual').hidden = view !== 'annual'; vo.hidden = view === 'annual'; if (view !== 'annual') renderOther();
    $('.ed-head').classList.toggle('ringkas', view === 'minggu'); const tb = $('.tabs'), on = $(`[data-view=${v}]`); tb.scrollLeft = on.offsetLeft - tb.offsetLeft - 40;
  };
  $$('[data-view]').forEach(b => b.onclick = () => setView(b.dataset.view));
  renderAll();
  { const nw = E.nowWeek(plan); if (param) setView(param); else if (innerWidth <= 640 && nw >= 0 && nw < plan.weeks) setView('minggu'); }

  // --- interaksi tabel ---
  const sw = $('#sw');
  sw.addEventListener('click', e => {
    const seg = e.target.closest('td.seg'); if (seg) return editSeg(seg.dataset.row, +seg.dataset.i);
    const tog = e.target.closest('td.tog'); if (tog) { const k = tog.dataset.tog, w = +tog.dataset.w; return change(() => { const a = plan[k]; const i = a.indexOf(w); i >= 0 ? a.splice(i, 1) : a.push(w); }); }
    const chip = e.target.closest('.chip'); if (chip) return editEvent(plan.events.find(x => x.id === chip.dataset.eid));
    const ev = e.target.closest('td.ev'); if (ev) return editEvent(null, +ev.dataset.ev);
  });
  let numSnap = false;
  sw.addEventListener('focusin', e => { if (e.target.matches('td.num input')) { e.target.select(); numSnap = false; } });
  sw.addEventListener('input', e => {
    const t = e.target; if (!t.matches('td.num input')) return;
    if (!numSnap) { snapshot(); numSnap = true; }
    const w = +t.dataset.w, key = t.dataset.key, max = key === 'ci' ? 5 : key === 'freq' ? 14 : 100;
    let v = parseInt(t.value, 10); if (isNaN(v)) return; v = E.clamp(v, 0, max);
    if (key === 'vol' || key === 'int') plan[key][w] = v; else plan[key][w][+t.dataset.k] = v;
    renderCalc(); renderChart(); persist();
  });
  sw.addEventListener('change', e => { const t = e.target; if (t.matches('td.num input')) { numSnap = false; const w = +t.dataset.w, key = t.dataset.key; t.value = key === 'vol' || key === 'int' ? plan[key][w] : plan[key][w][+t.dataset.k]; } });
  sw.addEventListener('keydown', e => { // panah atas/bawah/kiri/kanan antar sel angka
    const t = e.target; if (!t.matches('td.num input')) return;
    const td = t.parentElement, tr = td.parentElement; const idx = [...tr.children].indexOf(td);
    let target;
    if (e.key === 'ArrowRight' && t.selectionStart === t.value.length) target = td.nextElementSibling;
    else if (e.key === 'ArrowLeft' && t.selectionStart === 0) target = td.previousElementSibling;
    else if (e.key === 'ArrowDown' || e.key === 'Enter') { let r = tr.nextElementSibling; while (r && !r.children[idx]?.querySelector('input')) r = r.nextElementSibling; target = r?.children[idx]; }
    else if (e.key === 'ArrowUp') { let r = tr.previousElementSibling; while (r && !r.children[idx]?.querySelector('input')) r = r.previousElementSibling; target = r?.children[idx]; }
    const inp = target?.querySelector?.('input'); if (inp) { e.preventDefault(); inp.focus(); }
  });

  // --- grafik yang bisa diseret ---
  const cb = $('#cb');
  $$('[data-series]').forEach(b => b.onclick = () => { editSeries = b.dataset.series; $$('[data-series]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  let dragging = false, touchEdit = false; // di layar sentuh, grafik hanya berubah setelah tombol "Ubah grafik" ditekan
  $('#cedit').onclick = () => { touchEdit = !touchEdit; $('#cedit').setAttribute('aria-pressed', touchEdit); $('#cedit').textContent = touchEdit ? 'Selesai mengubah' : 'Ubah grafik'; $('#cedit').classList.toggle('btn-primary', touchEdit); $('#cedit').classList.toggle('btn-ghost', !touchEdit); cb.classList.toggle('edit', touchEdit); };
  const setFromPointer = e => {
    const svg = cb.querySelector('svg'); const r = svg.getBoundingClientRect();
    const sx = chartGeom.w / r.width, sy = chartGeom.h / r.height;
    const x = (e.clientX - r.left) * sx, y = (e.clientY - r.top) * sy;
    const w = Math.floor((x - chartGeom.padL) / chartGeom.cw); if (w < 0 || w >= plan.weeks) return;
    const v = E.clamp(Math.round((1 - (y - chartGeom.padT) / chartGeom.ih) * 100), 5, 100);
    plan[editSeries][w] = v;
    const inp = sw.querySelector(`input[data-key="${editSeries}"][data-w="${w}"]`); if (inp) inp.value = v;
    renderCalc(); renderChart();
  };
  cb.addEventListener('pointerdown', e => { if (!e.target.closest('svg') || (e.pointerType === 'touch' && !touchEdit)) return; dragging = true; snapshot(); cb.setPointerCapture(e.pointerId); setFromPointer(e); });
  cb.addEventListener('pointermove', e => { if (dragging) setFromPointer(e); });
  const endDrag = () => { if (dragging) { dragging = false; persist(); } };
  cb.addEventListener('pointerup', endDrag); cb.addEventListener('pointercancel', endDrag);

  // --- toolbar ---
  $('#undo').onclick = () => { const s = hist.pop(); if (!s) return; plan = Object.assign(JSON.parse(s), { id, lapor: plan.lapor, flow: plan.flow }); persist(); renderAll(); $('#undo').disabled = !hist.length; };
  const onKey = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.matches('input,textarea') && $('#drawer').hidden) { e.preventDefault(); $('#undo').click(); } };
  document.addEventListener('keydown', onKey);
  $('#auto').onclick = () => modal(`<h2>Metode dan beban</h2><p class="muted">Volume, intensitas, dan frekuensi semua minggu dihitung ulang dari metode, fase, mesosiklus, dan lomba. Perubahan manual pada angka akan tertimpa (bisa diurungkan).</p>${metodeHTML(plan.method || 'linier')}<div class="acts"><button class="btn btn-ghost" data-close>Batal</button><button class="btn btn-primary" id="ok">Hitung ulang</button></div>`,
    (m, close) => { m.querySelector('#ok').onclick = () => { const k = m.querySelector('[name=method]:checked').value; close(); change(() => { plan.method = k; E.autoLoad(plan); }); toast(`Beban dihitung ulang dengan metode ${E.METHODS[k].name.toLowerCase()}.`); }; });
  $('#xlsx').onclick = async () => {
    const b = $('#xlsx'); b.disabled = true; b.textContent = 'Menyiapkan…';
    try { const { exportXlsx } = await import('./export.js'); await exportXlsx(plan, { watermark: store.limits().watermark }); toast(store.limits().watermark ? 'Excel terunduh (versi Gratis bertanda).' : 'Excel terunduh.'); }
    catch (e) { console.error(e); toast('Ekspor gagal: ' + e.message); }
    b.disabled = false; b.textContent = 'Ekspor Excel';
  };
  $('#print').onclick = () => window.print();
  const beforePrint = () => { const t = sw.querySelector('table'); const z = Math.min(1, 1080 / (t?.scrollWidth || 1080)); $$('.wk-days details').forEach(x => x.open = true); $$('.print-zoom').forEach(el => el.style.setProperty('--pz', z.toFixed(3))); };
  window.addEventListener('beforeprint', beforePrint);
  $('#info').onclick = editInfo;
  const onLeave = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', onLeave);
  cleanup = () => { kanal?.close(); document.removeEventListener('keydown', onKey); window.removeEventListener('beforeprint', beforePrint); window.removeEventListener('beforeunload', onLeave); if (dirty) { clearTimeout(saveT); store.save(plan).catch(console.error); } };

  // --- editor segmen ---
  function rowSegs(key) { if (key.startsWith('bio:')) return plan.bio[+key.slice(4)].segs; return plan[key]; }
  function rowName(key) { return key.startsWith('bio:') ? plan.bio[+key.slice(4)].name : { phases: 'Fase latihan', meso: 'Mesosiklus', targets: 'Target jangka menengah' }[key]; }
  function editSeg(key, i) {
    const segs = rowSegs(key), g = segs[i], st = E.segStarts(segs)[i];
    const isPhase = key === 'phases';
    drawer(`<h2>${esc(rowName(key))}<button class="btn btn-ghost btn-icon" data-close aria-label="Tutup">×</button></h2>
      <p class="muted small">Blok ${i + 1} dari ${segs.length} · minggu ${st + 1}–${st + g.len} (${E.fmtShort(E.weekDate(plan, st))} – ${E.fmtShort(E.addDays(E.weekDate(plan, st + g.len - 1), 6))})</p>
      ${isPhase ? `<label class="f"><span>Jenis fase</span><select class="in" id="pk">${E.PHASE_ORDER.map(k => `<option value="${k}" ${g.key === k ? 'selected' : ''}>${E.PHASES[k].label} (${E.PHASES[k].period})</option>`).join('')}</select></label>` : ''}
      <label class="f"><span>Nama / isi blok</span><input class="in" id="lb" value="${esc(g.label)}"></label>
      <label class="f"><span>Panjang (minggu)</span><span class="stepper"><button class="btn btn-ghost btn-icon" id="mn" aria-label="Kurangi">−</button><input class="in" id="ln" type="number" min="1" value="${g.len}"><button class="btn btn-ghost btn-icon" id="pl" aria-label="Tambah">+</button></span>
        <span class="hint">${i < segs.length - 1 ? 'Blok sesudahnya' : 'Blok sebelumnya'} ikut memendek/memanjang.</span></label>
      <div class="acts"><button class="btn btn-ghost btn-sm" id="sp" ${g.len < 2 ? 'disabled' : ''}>Bagi dua</button><button class="btn btn-ghost btn-sm" id="mg" ${i >= segs.length - 1 ? 'disabled' : ''}>Gabung dengan berikutnya</button>
        ${key === 'phases' ? '' : `<button class="btn btn-ghost btn-sm" id="cp">Samakan dengan fase</button>`}</div>
      <div class="acts" style="margin-top:22px"><button class="btn btn-primary" id="ok" style="flex:1">Simpan</button></div>`,
      (d, close) => {
        const ln = $('#ln', d);
        $('#mn', d).onclick = () => ln.value = Math.max(1, +ln.value - 1);
        $('#pl', d).onclick = () => ln.value = +ln.value + 1;
        if (isPhase) $('#pk', d).onchange = e => { const k = e.target.value; if (Object.values(E.PHASES).some(p => p.label === $('#lb', d).value) || !$('#lb', d).value) $('#lb', d).value = E.PHASES[k].label; };
        $('#ok', d).onclick = () => {
          const nl = +ln.value, lb = $('#lb', d).value.trim() || g.label, nk = isPhase ? $('#pk', d).value : null;
          if (nl !== g.len) { const test = JSON.parse(JSON.stringify(segs)); if (!E.setSegLen(test, i, nl)) { toast('Panjang tidak muat: blok di sebelahnya minimal 1 minggu.'); return; } }
          change(() => { g.label = lb; if (nk) { g.key = nk; delete g.color; } if (nl !== g.len) { E.setSegLen(segs, i, nl); if (isPhase) E.syncToPhases(plan); } if (key === 'meso') relabelMeso(); }, { structural: (isPhase && nl !== g.len) || key === 'meso' || !!nk });
          close();
        };
        const n0 = plan.phases.length;
        $('#sp', d).onclick = () => { change(() => { E.splitSeg(segs, i, Math.ceil(g.len / 2)); if (isPhase) E.syncToPhases(plan, n0); if (key === 'meso') relabelMeso(); }, { structural: isPhase || key === 'meso' }); close(); };
        $('#mg', d).onclick = () => { change(() => { E.mergeNext(segs, i); if (isPhase) E.syncToPhases(plan, n0); if (key === 'meso') relabelMeso(); }, { structural: isPhase || key === 'meso' }); close(); };
        $('#cp', d) && ($('#cp', d).onclick = () => { // salin batas fase ke baris ini
          change(() => { const labels = segs.map(s => s.label); const nw = plan.phases.map((p, j) => ({ label: labels[j] ?? p.label, len: p.len })); segs.splice(0, segs.length, ...nw); if (key === 'meso') relabelMeso(); }); close();
        });
      });
  }
  function relabelMeso() { E.labelMeso(plan); }

  // --- editor lomba ---
  function editEvent(ev, week) {
    const isNew = !ev; ev = ev ? { ...ev } : { id: E.rid(), week, name: '', place: '', main: false };
    const opts = () => Array.from({ length: plan.weeks }, (_, w) => `<option value="${w}" ${w === ev.week ? 'selected' : ''}>Minggu ${w + 1} · ${E.fmtShort(E.weekDate(plan, w))}</option>`).join('');
    drawer(`<h2>${isNew ? 'Tambah lomba' : 'Ubah lomba'}<button class="btn btn-ghost btn-icon" data-close aria-label="Tutup">×</button></h2>
      <label class="f"><span>Nama lomba</span><input class="in" id="nm" value="${esc(ev.name)}" placeholder="mis. Kejurkot, Uji coba"></label>
      <label class="f"><span>Tempat</span><input class="in" id="pl" value="${esc(ev.place)}"></label>
      <label class="f"><span>Tanggal lomba</span><input class="in" type="date" id="dt" min="${plan.start}" max="${E.fmtISO(E.addDays(E.weekDate(plan, plan.weeks - 1), 6))}" value="${E.evDate(plan, ev) ? E.fmtISO(E.evDate(plan, ev)) : ''}">${isNew || E.evDate(plan, ev) ? '' : '<span class="hint">Isi tanggalnya supaya tidak hanya tertulis minggunya.</span>'}</label>
      <label class="f"><span>Minggu</span><span class="stepper" style="width:100%"><button class="btn btn-ghost btn-icon" id="lf" aria-label="Geser ke minggu sebelumnya">◀</button><select class="in" id="wk">${opts()}</select><button class="btn btn-ghost btn-icon" id="rt" aria-label="Geser ke minggu berikutnya">▶</button></span></label>
      <label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="mn" ${ev.main ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--brand)"> <span style="margin:0">★ Lomba utama (target puncak)</span></label>
      <label class="f" id="rpw" style="display:flex;gap:10px;align-items:center" ${ev.main ? '' : 'hidden'}><input type="checkbox" id="rp" checked style="width:20px;height:20px;accent-color:var(--brand)"> <span style="margin:0">Geser fase latihan supaya puncaknya tepat di lomba ini</span></label>
      <label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="rl" ${isNew ? '' : 'checked'} style="width:20px;height:20px;accent-color:var(--brand)"> <span style="margin:0">Hitung ulang beban bila lomba pindah minggu<small class="hint" style="display:block">Angka volume dan intensitas yang diubah manual akan tertimpa.</small></span></label>
      <div class="acts" style="margin-top:18px"><button class="btn btn-primary" id="ok" style="flex:1">Simpan</button>${isNew ? '' : '<button class="btn btn-danger" id="del">Hapus</button>'}</div>`,
      (d, close) => {
        const wk = $('#wk', d);
        const dt = $('#dt', d), setWk = w => { w = E.clamp(w, 0, plan.weeks - 1); if (dt.value) dt.value = E.fmtISO(E.addDays(E.parseDate(dt.value), (w - E.weekOfDate(plan, dt.value)) * 7)); wk.value = w; };
        $('#lf', d).onclick = () => setWk(+wk.value - 1);
        $('#rt', d).onclick = () => setWk(+wk.value + 1);
        wk.onchange = () => setWk(+wk.value);
        dt.onchange = () => { if (!dt.value) return; const w = E.weekOfDate(plan, dt.value); if (w < 0 || w >= plan.weeks) { toast('Tanggal di luar rentang rencana.'); dt.value = ''; return; } wk.value = w; };
        $('#mn', d).onchange = e => { $('#rpw', d).hidden = !e.target.checked; };
        $('#ok', d).onclick = () => {
          const nm = $('#nm', d).value.trim(); if (!nm) { toast('Isi nama lomba.'); return; }
          const nw = +wk.value, main = $('#mn', d).checked, rl = $('#rl', d).checked, rp = main && $('#rp', d).checked;
          if (dt.value && E.weekOfDate(plan, dt.value) !== nw) { toast('Tanggal di luar rentang rencana.'); return; }
          const moved = isNew || nw !== ev.week || main !== ev.main; let fit = true;
          change(() => {
            if (main) plan.events.forEach(x => { if (x.id !== ev.id) x.main = false; });
            const upd = { ...ev, name: nm, place: $('#pl', d).value.trim(), week: nw, main }; if (dt.value) upd.day = (E.parseDate(dt.value).getUTCDay() + 6) % 7; else delete upd.day;
            const i = plan.events.findIndex(x => x.id === ev.id); if (i >= 0) plan.events[i] = upd; else plan.events.push(upd);
            if (rp && moved) fit = E.alignPhases(plan, nw);
            if (rl && moved) E.autoLoad(plan);
          });
          close(); if (!main || !moved) return;
          if (!fit) toast('Fase tidak digeser: lomba terlalu dekat dengan awal rencana.');
          else if (phaseOf(nw).key === 'TR') toast('Perhatian: lomba utama sekarang berada di fase Transisi.', { label: 'Geser fase', run: () => change(() => { E.alignPhases(plan, nw); E.autoLoad(plan); }) });
          else if (rp) toast(rl ? 'Fase dan beban sudah disesuaikan dengan lomba.' : 'Fase sudah digeser.', rl ? undefined : { label: 'Sesuaikan beban', run: () => change(() => E.autoLoad(plan)) });
        };
        $('#del', d) && ($('#del', d).onclick = () => { change(() => { plan.events = plan.events.filter(x => x.id !== ev.id); }); close(); });
      });
  }

  // --- info rencana & label ---
  function editInfo() {
    drawer(`<h2>Info rencana<button class="btn btn-ghost btn-icon" data-close aria-label="Tutup">×</button></h2>
      <label class="f"><span>Judul</span><input class="in" name="title" value="${esc(plan.title)}"></label>
      <label class="f"><span>Cabang olahraga / nomor</span><input class="in" name="sportName" value="${esc(plan.sportName)}"></label>
      <div class="row"><label class="f"><span>Atlet / tim</span><input class="in" name="athlete" value="${esc(plan.athlete)}"></label><label class="f"><span>Pelatih</span><input class="in" name="coach" value="${esc(plan.coach)}"></label></div>
      <label class="f"><span>Target prestasi</span><input class="in" name="target" value="${esc(plan.target)}"></label>
      <label class="f"><span>Target jangka panjang</span><textarea class="in" name="longTarget">${esc(plan.longTarget)}</textarea></label>
      <div class="row"><label class="f"><span>Sesi / minggu</span><input class="in" type="number" min="1" max="21" name="sessions" value="${plan.sessions}"></label><label class="f"><span>Jumlah minggu</span><input class="in" type="number" min="4" max="104" name="weeks" value="${plan.weeks}"></label></div>
      <label class="f"><span>Tanggal mulai (Senin)</span><input class="in" type="date" name="start" value="${plan.start}"><span class="hint">Menggeser seluruh kalender; struktur minggu tetap.</span></label>
      <h3 style="margin-top:8px">Norma / data tes awal</h3>
      <div id="norms">${plan.norms.map((n, i) => `<div class="row" style="grid-template-columns:1.4fr .8fr .8fr;margin-bottom:6px"><input class="in" data-n="${i}" data-k="name" value="${esc(n.name)}" placeholder="Komponen" aria-label="Komponen tes ${i + 1}"><input class="in" data-n="${i}" data-k="value" value="${esc(n.value)}" placeholder="Nilai" aria-label="Nilai"><input class="in" data-n="${i}" data-k="unit" value="${esc(n.unit)}" placeholder="Satuan" aria-label="Satuan"></div>`).join('')}</div>
      <button class="btn btn-ghost btn-sm" id="an">+ Tambah norma</button>
      <h3 style="margin-top:18px">Kategori beban latihan</h3>
      <div class="row" style="grid-template-columns:repeat(3,1fr)">${plan.cats.map((c, i) => `<input class="in" data-cat="${i}" value="${esc(c)}" aria-label="Kategori ${i + 1}">`).join('')}</div>
      <h3 style="margin-top:18px">Baris komponen biomotor</h3>
      <div id="bios">${plan.bio.map((b, i) => `<div style="display:flex;gap:6px;margin-bottom:6px"><input class="in" data-bio="${i}" value="${esc(b.name)}" aria-label="Nama baris ${i + 1}"><button class="btn btn-ghost btn-icon" data-rmbio="${i}" aria-label="Hapus baris">×</button></div>`).join('')}</div>
      <button class="btn btn-ghost btn-sm" id="ab">+ Tambah baris</button>
      <div class="acts" style="margin-top:22px"><button class="btn btn-primary" id="ok" style="flex:1">Simpan</button></div>`,
      (d, close) => {
        const tmp = { norms: plan.norms.map(n => ({ ...n })), bio: plan.bio.map(b => b.name), rm: new Set() };
        $('#an', d).onclick = () => { tmp.norms.push({ name: '', value: '', unit: '' }); const i = tmp.norms.length - 1; $('#norms', d).insertAdjacentHTML('beforeend', `<div class="row" style="grid-template-columns:1.4fr .8fr .8fr;margin-bottom:6px"><input class="in" data-n="${i}" data-k="name" placeholder="Komponen"><input class="in" data-n="${i}" data-k="value" placeholder="Nilai"><input class="in" data-n="${i}" data-k="unit" placeholder="Satuan"></div>`); };
        $('#ab', d).onclick = () => { tmp.bio.push('Latihan baru'); const i = tmp.bio.length - 1; $('#bios', d).insertAdjacentHTML('beforeend', `<div style="display:flex;gap:6px;margin-bottom:6px"><input class="in" data-bio="${i}" value="Latihan baru"><button class="btn btn-ghost btn-icon" data-rmbio="${i}" aria-label="Hapus baris">×</button></div>`); };
        d.addEventListener('click', e => { const b = e.target.closest('[data-rmbio]'); if (b) { tmp.rm.add(+b.dataset.rmbio); b.parentElement.remove(); } });
        $('#ok', d).onclick = () => {
          const v = n => $(`[name=${n}]`, d).value;
          change(() => {
            ['title', 'sportName', 'athlete', 'coach', 'target', 'longTarget'].forEach(k => plan[k] = v(k).trim());
            plan.sessions = E.clamp(+v('sessions') || plan.sessions, 1, 21);
            if (v('start') && v('start') !== plan.start) plan.start = E.fmtISO(E.mondayOf(E.parseDate(v('start'))));
            $$('[data-n]', d).forEach(inp => { tmp.norms[+inp.dataset.n][inp.dataset.k] = inp.value; }); plan.norms = tmp.norms.filter(n => n.name || n.value);
            $$('[data-cat]', d).forEach(inp => plan.cats[+inp.dataset.cat] = inp.value.trim() || plan.cats[+inp.dataset.cat]);
            $$('[data-bio]', d).forEach(inp => tmp.bio[+inp.dataset.bio] = inp.value.trim() || tmp.bio[+inp.dataset.bio]);
            const nb = []; tmp.bio.forEach((name, i) => { if (tmp.rm.has(i)) return; const old = plan.bio[i]; nb.push(old ? { ...old, name } : { name, segs: plan.phases.map(p => ({ label: '', len: p.len })) }); });
            plan.bio = nb;
            const nw = +v('weeks'); if (nw && nw !== plan.weeks) E.resizeWeeks(plan, nw);
          });
          close(); toast('Info rencana disimpan');
        };
      });
  }
}

// ---------- halaman tutorial ----------
async function tutorial(kode) {
  app.innerHTML = '<div class="loading">Memuat tutorial…</div>'; let m;
  try { m = await muatTutor(); } catch (e) { console.error(e); app.innerHTML = '<div class="page"><div class="wrap card empty"><h2>Tutorial gagal dimuat</h2><p class="muted">Periksa koneksi internet, lalu muat ulang halaman ini.</p></div></div>'; return; }
  cleanup = m.halaman(app, kode, { mulai: store.user ? '#/baru' : '#/masuk' });
}

// ---------- halaman pustaka gerakan ----------
async function gerakan() {
  app.innerHTML = '<div class="loading">Memuat pustaka gerakan…</div>';
  try { const m = await import('./gerak/halaman.js'); if (location.hash === '#/gerakan') m.halaman(app); simpanPustaka(); }
  catch (e) { console.error(e); app.innerHTML = '<div class="page"><div class="wrap card empty"><h2>Pustaka gerakan gagal dimuat</h2><p class="muted">Periksa koneksi internet, lalu muat ulang halaman ini.</p></div></div>'; }
}

// ---------- halaman atlet (tautan baca-saja, tanpa login) ----------
async function lihat(kode) {
  let d; try { d = await decodeWeek(kode); app.innerHTML = `<div class="page"><div class="wrap" style="max-width:720px"><span class="eyebrow">Program latihan</span><h1 style="font-size:1.6rem;margin-bottom:4px">${esc(d.title)}</h1>
    <p class="muted">Minggu ${+d.w} dari ${+d.W} · ${rentang(E.parseDate(d.start))}${d.coach ? ' · Pelatih: ' + esc(d.coach) : ''}</p><p class="note small">Tekan <b>Mulai latihan</b> di harinya. Gerakan, hitungan set, dan waktu istirahat ditampilkan satu per satu.</p><div class="panel wk">${weekHTML(d)}</div>
    ${d.brand ? '<p class="small muted center">Dibuat dengan <a href="#/">Coach Planner</a></p>' : ''}</div></div>`; mingguTampil = d; tandaLanjut(); }
  catch (e) { console.warn(e); app.innerHTML = '<div class="page"><div class="wrap card empty"><h2>Tautan tidak lengkap</h2><p class="muted">Minta pelatih mengirim ulang tautan programnya, lalu buka dari pesan aslinya.</p></div></div>'; }
}

// ---------- laporan atlet: isi (tanpa login) & terima (pelatih) ----------
function cek(kode) {
  let info; try { info = decodeCek(kode); } catch { app.innerHTML = '<div class="page"><div class="wrap card empty"><h2>Tautan tidak lengkap</h2><p class="muted">Minta pelatih mengirim ulang tautan laporan, lalu buka dari pesan aslinya.</p></div></div>'; return; }
  let nama = '', mode = 'k'; try { nama = localStorage.getItem('cp.nama') || ''; } catch { }
  app.innerHTML = cekHTML(info, nama); const f = $('#cekf');
  $$('[data-m]', f).forEach(b => b.onclick = () => { mode = b.dataset.m; $$('[data-m]', f).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#mk').hidden = mode !== 'k'; $('#ms').hidden = mode !== 's'; $('#cekh').innerHTML = ''; });
  f.oninput = () => { $('#cekh').innerHTML = ''; };
  f.onsubmit = e => {
    e.preventDefault(); const v = new FormData(f), n = String(v.get('n')).trim(), d = v.get('d'), note = v.get('note');
    if (!n) return toast('Isi nama Anda.'); if (!d || d > E.fmtISO(E.todayUTC())) return toast('Periksa tanggalnya.');
    let x;
    if (mode === 'k') { const a = TANYA.map((_, i) => v.get('q' + i)), i = a.findIndex(q => !q); if (i >= 0) return toast(`Pilih angka untuk “${TANYA[i][0]}”.`); x = buat({ d, n, a, note }); }
    else { if (!v.get('rpe')) return toast('Pilih seberapa berat latihannya.'); x = buat({ d, n, rpe: v.get('rpe'), min: Math.round(+v.get('min')), note }); if (!x) return toast('Isi lama latihan 1–600 menit.'); }
    if (!x) return toast('Periksa lagi isiannya.');
    try { localStorage.setItem('cp.nama', n); } catch { }
    const teks = teksLapor(x, location.origin + '/#/terima/' + encodeLapor(info.id, x.teks));
    $('#cekh').innerHTML = `<div class="card" style="margin-top:14px"><h2 style="font-size:1.2rem">Tinggal kirim ke pelatih</h2><p class="muted">WhatsApp terbuka dengan laporan yang sudah terisi. Pilih chat pelatih, lalu kirim.</p><div class="share-acts"><a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(teks)}">Kirim lewat WhatsApp</a><button class="btn btn-ghost" id="lp-copy">Salin laporan</button></div></div>`;
    $('#lp-copy').onclick = async () => { try { await navigator.clipboard.writeText(teks); toast('Laporan disalin'); } catch { prompt('Salin laporan ini:', teks); } };
    $('#cekh').scrollIntoView({ block: 'center' });
  };
}
async function terima(kode) {
  let r; try { r = decodeLapor(kode); } catch { app.innerHTML = '<div class="page"><div class="wrap card empty"><h2>Laporan tidak lengkap</h2><p class="muted">Minta atlet mengirim ulang laporannya, lalu ketuk tautan di pesan aslinya.</p></div></div>'; return; }
  if (needLogin()) return;
  app.innerHTML = '<div class="loading">Memuat rencana…</div>'; let plan, gagal;
  try { plan = await store.get(r.id); } catch (e) { console.error(e); gagal = true; }
  const x = r.x, s = x.k === 'k' ? status(x) : null;
  app.innerHTML = `<div class="page"><div class="wrap" style="max-width:560px"><span class="eyebrow">Laporan atlet</span><div class="card"><h1 style="font-size:1.5rem">${esc(x.n)}</h1><p class="muted">${E.fmtLong(E.parseDate(x.d))} · ${x.k === 'k' ? 'sebelum latihan' : 'sesudah latihan'}</p>
    ${x.k === 'k' ? `<p><span class="cns cns-${s[1]}">${s[0]}</span> ${s[2]}</p><ul class="kd-jawab">${TANYA.map((q, i) => `<li><span>${q[0]}</span><b>${x.a[i]} dari 5</b></li>`).join('')}</ul>` : `<p>Rasa berat <b>${x.rpe} dari 10</b>, <b>${x.min} menit</b>.</p>`}${x.note ? `<p>Catatan: “${esc(x.note)}”</p>` : ''}
    ${plan ? `<p class="small muted">Disimpan ke rencana <b>${esc(plan.title)}</b>.</p><div class="toolbar"><button class="btn btn-primary" id="sv">Simpan laporan</button><a class="btn btn-ghost" href="#/r/${esc(r.id)}/kondisi">Buka tanpa menyimpan</a></div>` : `<p class="note small">${gagal ? 'Rencana tidak bisa dimuat. Periksa koneksi internet, atau pastikan Anda masuk dengan akun pelatih yang mengirim tautan laporan.' : 'Rencana untuk laporan ini tidak ada di akun Anda. Masuk dengan akun yang membuat rencananya.'}</p><a class="btn btn-ghost" href="#/dasbor">Rencana saya</a>`}</div></div></div>`;
  if (plan) $('#sv').onclick = async () => {
    $('#sv').disabled = true;
    try {
      const p = await store.get(r.id); p.id = r.id; gabung(p, [r.teks]); await store.save(p);
      if ('BroadcastChannel' in window) { const c = new BroadcastChannel('cp-lapor'); c.postMessage({ id: r.id, teks: [r.teks] }); setTimeout(() => c.close(), 500); }
      location.hash = `#/r/${r.id}/kondisi`; setTimeout(() => toast('Laporan disimpan'), 400);
    } catch (e) { console.error(e); toast('Gagal menyimpan: ' + e.message); $('#sv').disabled = false; }
  };
}

// ---------- admin ----------
async function admin() {
  if (needLogin()) return;
  if (!store.user.admin) {
    app.innerHTML = `<div class="page"><div class="wrap card empty" style="max-width:520px"><h2>Khusus admin</h2><p class="muted">Anda sedang masuk sebagai <b>${esc(store.user.email || store.user.name)}</b>, yang bukan akun admin. Keluar lalu masuk lagi dengan akun Google admin.</p><div class="toolbar" style="justify-content:center"><button class="btn btn-primary" id="sw">Masuk dengan akun lain</button><a class="btn btn-ghost" href="#/dasbor">Kembali</a></div></div></div>`;
    $('#sw').onclick = async () => { await store.signOut(); sessionStorage.setItem('cp.next', '#/admin'); location.hash = '#/masuk'; };
    return;
  }
  app.innerHTML = `<div class="page"><div class="wrap"><div class="page-head"><div><span class="eyebrow">Admin</span><h1>Pengguna & aktivasi Pro</h1></div><input class="in" id="q" placeholder="Cari email / ID" style="max-width:280px"></div>
    <form class="card" id="gf" style="margin-bottom:16px"><b>Aktifkan Pro lewat email pembeli</b><p class="small muted" style="margin:4px 0 10px">Ketik email Google pembeli dari pesan WhatsApp. Jika pembeli belum pernah login, Pro aktif otomatis saat ia login pertama kali.</p>
      <div class="toolbar"><input class="in" id="ge" type="email" required placeholder="email@gmail.com" style="flex:1;min-width:220px"><button class="btn btn-primary btn-sm" data-g="1">Pro 1 bln</button><button class="btn btn-primary btn-sm" data-g="12">Pro 12 bln</button></div><div id="gl" class="small" style="margin-top:10px"></div></form>
    <div class="card" style="overflow-x:auto" id="ul">Memuat…</div></div></div>`;
  const drawGrants = async () => { try { const g = await store.adminGrants(); $('#gl').innerHTML = g.length ? `<b>Menunggu login pertama:</b> ${g.map(x => `<span class="badge pro" style="margin:2px">${esc(x.email)} · s.d. ${E.fmtLong(new Date(x.until))} <a href="#" data-rg="${esc(x.email)}" aria-label="Batalkan">✕</a></span>`).join(' ')}` : ''; } catch (e) { $('#gl').textContent = 'Daftar aktivasi: ' + e.message; } };
  let gm = 1; $('#gf').addEventListener('click', e => { const x = e.target.closest('[data-g]'); if (x) gm = +x.dataset.g; });
  $('#gf').onsubmit = async e => {
    e.preventDefault(); const email = $('#ge').value.trim().toLowerCase(); if (!email) return;
    try {
      const sd = E.fmtLong(new Date(await store.adminPreview(email, gm)));
      if (!await confirmBox('Aktifkan Pro?', `Pro ${gm} bulan untuk ${email}. Aktif sampai ${sd} (sisa masa aktif, bila ada, ikut dihitung).`)) return; const r = await store.adminGrant(email, gm); toast(r.found ? 'Pro aktif di akun ' + email : 'Tersimpan. Pro aktif saat ' + email + ' login.'); $('#ge').value = ''; users = await store.adminUsers(); draw(); drawGrants(); } catch (err) { toast('Gagal: ' + err.message); }
  };
  $('#gl').addEventListener('click', async e => { const x = e.target.closest('[data-rg]'); if (!x) return; e.preventDefault(); try { await store.adminGrant(x.dataset.rg, 0); drawGrants(); toast('Dibatalkan'); } catch (err) { toast('Gagal: ' + err.message); } });
  drawGrants();
  let users = [];
  const draw = () => {
    const q = $('#q').value.toLowerCase();
    $('#ul').innerHTML = `<p class="small muted" style="margin:0 0 8px">${users.length} pengguna · ${users.filter(isPro).length} Pro aktif · ${users.filter(x => isPro(x) && x.proUntil && x.proUntil - Date.now() < 14 * 864e5).length} habis dalam 14 hari</p><table class="admin"><tr><th>Pengguna</th><th>Paket</th><th>Aksi</th></tr>${users.filter(u => !q || (u.email || '').toLowerCase().includes(q) || u.uid.toLowerCase().includes(q)).map(u => `<tr><td><b>${esc(u.name || '')}</b><br><span class="small muted">${esc(u.email || '')}<br><code>${esc(u.uid)}</code></span></td>
      <td data-l="Paket"><span class="badge ${isPro(u) ? 'pro' : ''}">${isPro(u) ? 'PRO' : u.tier === 'pro' ? 'Pro habis' : 'Gratis'}</span>${u.proUntil ? `<div class="small ${isPro(u) && u.proUntil - Date.now() < 14 * 864e5 ? '' : 'muted'}">s.d. ${E.fmtLong(new Date(u.proUntil))}</div>` : ''}${u.checkout && (!isPro(u) || (u.proUntil && u.proUntil - Date.now() < 30 * 864e5)) && Date.now() - u.checkout.at < 14 * 864e5 ? `<div class="small" style="color:#b45309">Klik bayar ${u.checkout.bill === 'year' ? 'Tahunan' : 'Bulanan'} · ${E.fmtLong(new Date(u.checkout.at))}</div>` : ''}</td>
      <td data-l="Aksi"><div class="toolbar"><button class="btn btn-ghost btn-sm" data-pro="${u.uid}" data-m="1">Pro 1 bln</button><button class="btn btn-ghost btn-sm" data-pro="${u.uid}" data-m="12">Pro 12 bln</button><button class="btn btn-danger btn-sm" data-pro="${u.uid}" data-m="0">Gratis</button></div></td></tr>`).join('')}</table>`;
  };
  try { users = await store.adminUsers(); draw(); } catch (e) { $('#ul').textContent = 'Gagal memuat: ' + e.message; return; }
  $('#q').oninput = draw;
  $('#ul').addEventListener('click', async e => {
    const b = e.target.closest('[data-pro]'); if (!b) return; const m = +b.dataset.m;
    if (!await confirmBox('Ubah paket?', m ? `Tambah Pro ${m} bulan untuk akun ini. Aktif sampai ${E.fmtLong(new Date(extendFrom(users.find(x => x.uid === b.dataset.pro), m)))} (sisa masa aktif ikut dihitung).` : 'Kembalikan akun ini ke paket Gratis?')) return;
    try { await store.adminSetPro(b.dataset.pro, m); toast('Paket diperbarui'); users = await store.adminUsers(); draw(); } catch (err) { toast('Gagal: ' + err.message); }
  });
}

// ---------- mulai ----------
mulaiLuring();
store.onUser(() => renderNav());
window.addEventListener('cp-auth-error', e => toast('Gagal masuk: ' + (e.detail?.code || e.detail?.message || 'coba lagi')));
window.addEventListener('hashchange', route);
const tanpaLogin = () => /^#\/(lihat|cek)\//.test(location.hash);
if (tanpaLogin()) route();
store.init().then(() => { if (!tanpaLogin()) return route(); }).catch(e => { console.error(e); app.innerHTML = `<div class="page"><div class="wrap card"><h2>Gagal memuat aplikasi</h2><p class="muted">${esc(e.message)}</p></div></div>`; });
