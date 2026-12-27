// Membuat Coach Planner bisa dibuka tanpa internet. Saat ada internet, berkas selalu diambil dari server (terbaru);
// simpanan di perangkat hanya dipakai bila internet mati atau sangat lambat.
// Berkas baru yang selalu dimuat aplikasi: tambahkan ke INTI. Simpanan INTI diperbarui sekaligus supaya versinya tidak tercampur.
const SIMPAN = 'cp-1', TUNGGU = 3000;
const A = n => '/assets/' + n;
const INTI = ['/', '/config.js', '/manifest.webmanifest', A('app.css'), A('tutor.css'), A('gerak/cocok.js'), A('ikon/ikon-192.png'),
  ...['app', 'catatan', 'chart', 'engine', 'export', 'grafik-excel', 'kondisi', 'latihan', 'linked', 'menus', 'notif-beli', 'pasang', 'salinan', 'store', 'templates', 'tutor-isi', 'tutor', 'week'].map(n => A(n + '.js'))];
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const LUAR = [FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js'];
const TETAP = /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com\/ajax\/libs|fonts\.gstatic\.com)\//; // alamat berversi, isinya tidak berubah
const inti = new Set(INTI), luring = new Set();
const kunci = u => { const x = new URL(u, location.origin); return x.pathname === '/index.html' ? '/' : x.origin === location.origin ? x.pathname : x.href; };
const buka = () => caches.open(SIMPAN);

async function segarkan() { // semua atau tidak sama sekali
  const isi = await Promise.all(INTI.map(async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok || r.redirected) throw new Error(u + ' ' + r.status); return [u, r]; }));
  const c = await buka(); await Promise.all(isi.map(([u, r]) => c.put(u, r)));
}
async function simpanLuar(daftar) {
  const c = await buka(); const antre = [...daftar];
  await Promise.all(Array.from({ length: 5 }, async () => { for (let u; (u = antre.shift());) try {
    if (await c.match(kunci(u))) continue;
    const r = await fetch(u, /^https?:/.test(u) && !u.startsWith(location.origin) ? { mode: 'cors', credentials: 'omit' } : {}); if (r.ok) await c.put(kunci(u), r);
  } catch { } }));
}
async function pustaka({ berkas = [], foto = [], luar = [] }) { // peraga 3D: berkas program selalu disegarkan bersama, gambar cukup sekali
  try { const isi = await Promise.all(berkas.map(async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw 0; return [kunci(u), r]; })); const c = await buka(); await Promise.all(isi.map(([u, r]) => c.put(u, r))); } catch { }
  await simpanLuar([...luar, ...foto]);
}

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(segarkan().then(() => simpanLuar(LUAR))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('cp-') && k !== SIMPAN) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data?.jenis === 'segarkan') e.waitUntil(segarkan().catch(() => { }));
  if (e.data?.jenis === 'pustaka') e.waitUntil(pustaka(e.data));
});

async function halaman(e) {
  const c = await buka(), ada = await c.match('/'), net = fetch(e.request);
  if (!ada) return net;
  const r = await Promise.race([net.catch(() => null), new Promise(res => setTimeout(res, TUNGGU, null))]);
  if (r && r.status < 500) return r;
  luring.add(e.resultingClientId); return ada; // muatan ini seluruhnya memakai simpanan
}
async function berkas(e) {
  const c = await buka(), k = kunci(e.request.url);
  if (luring.has(e.clientId)) { const ada = await c.match(k); if (ada) return ada; }
  try {
    const r = await fetch(e.request);
    if (r.status >= 500) { const ada = await c.match(k); if (ada) return ada; }
    if (r.status === 200 && !inti.has(k)) e.waitUntil(c.put(k, r.clone()));
    return r;
  } catch (g) { const ada = await c.match(k); if (ada) return ada; throw g; }
}
async function tetap(e) {
  const c = await buka(), k = kunci(e.request.url), ada = await c.match(k); if (ada) return ada;
  const r = await fetch(e.request.url, { mode: 'cors', credentials: 'omit' }); if (r.ok) e.waitUntil(c.put(k, r.clone())); return r;
}
async function huruf(e) {
  const c = await buka(), k = kunci(e.request.url), ada = await c.match(k);
  const baru = fetch(e.request.url, { mode: 'cors', credentials: 'omit' }).then(async r => { if (r.ok) await c.put(k, r.clone()); return r; });
  if (ada) { e.waitUntil(baru.catch(() => { })); return ada; } return baru;
}
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return;
  const u = new URL(q.url);
  if (u.origin === location.origin) {
    if (q.mode === 'navigate') { if (u.pathname === '/' || u.pathname === '/index.html') e.respondWith(halaman(e)); return; }
    if (u.pathname.startsWith('/assets/') || inti.has(u.pathname)) e.respondWith(berkas(e));
    return; // login (/__/) dan lainnya langsung ke jaringan
  }
  if (TETAP.test(q.url)) e.respondWith(tetap(e));
  else if (u.hostname === 'fonts.googleapis.com') e.respondWith(huruf(e));
});
