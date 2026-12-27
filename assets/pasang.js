// Pemasangan ke layar utama HP dan penyimpanan berkas supaya aplikasi terbuka tanpa internet (lihat sw.js).
let ajakan = null; const pendengar = new Set();
export const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const HP = iPhone || /Android/.test(navigator.userAgent);
export const bisaDitawarkan = () => !terpasang() && (HP || !!ajakan);
export const saatBerubah = f => { pendengar.add(f); return () => pendengar.delete(f); };
const beri = () => pendengar.forEach(f => f());
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ajakan = e; beri(); });
addEventListener('appinstalled', () => { ajakan = null; beri(); });

// true bila jendela pemasangan milik browser sudah dibuka; false bila perlu petunjuk manual
export async function pasang() {
  if (!ajakan) return false; const a = ajakan; ajakan = null; a.prompt(); await a.userChoice.catch(() => { }); beri(); return true;
}
export function caraManual(dalamAplikasi) {
  const L = dalamAplikasi ? ['Buka Coach Planner di Chrome (Android) atau Safari (iPhone) dulu, bukan dari dalam WhatsApp atau Instagram.', 'Setelah terbuka, tekan lagi tombol Pasang.']
    : iPhone ? ['Buka halaman ini di Safari.', 'Tekan tombol Bagikan (kotak dengan panah ke atas).', 'Pilih “Tambah ke Layar Utama”, lalu tekan Tambah.']
      : HP ? ['Tekan titik tiga (⋮) di pojok kanan atas Chrome.', 'Pilih “Tambahkan ke layar utama” atau “Instal aplikasi”.', 'Tekan Instal.']
        : ['Buka halaman ini di Chrome atau Edge.', 'Tekan ikon pasang di ujung kanan kolom alamat, atau buka menu lalu pilih “Instal Coach Planner”.'];
  return `<ol class="cara-pasang">${L.map(x => `<li>${x}</li>`).join('')}</ol>`;
}

const kirim = pesan => navigator.serviceWorker?.ready.then(r => r.active?.postMessage(pesan)).catch(() => { });
const hemat = () => navigator.connection?.saveData === true;
let pustakaSudah = false;
// Simpan pustaka gerakan 3D supaya bisa dibuka di lapangan. Dipanggil setelah pustaka dibuka, atau bila aplikasi terpasang.
export async function simpanPustaka() {
  if (pustakaSudah || !navigator.onLine || hemat() || !('serviceWorker' in navigator)) return; pustakaSudah = true;
  const { DASARAN } = await import('./gerak/gerak-data.js'), G = new URL('./gerak/', import.meta.url).href;
  kirim({ jenis: 'pustaka',
    berkas: ['halaman.js', 'tampil.js', 'mesin.js', 'gerak-data.js', 'gerak-1.js', 'gerak-2.js', 'gerak-3.js', 'gerak-rekam.js', 'gerak-teknik.js', 'paket.js', 'kartu.js', 'gerak.css', 'tubuh.json', 'tubuh.bin', 'kulit.webp', 'relief.webp', 'otot.png'].map(f => G + f),
    foto: DASARAN.map(g => `${G}foto/${g.id}.webp`), luar: ['https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.min.js'] });
}
export function mulai() {
  if (!('serviceWorker' in navigator) || location.hostname.endsWith('github.io')) return;
  addEventListener('load', async () => {
    const lama = !!navigator.serviceWorker.controller;
    try { await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }); } catch (e) { console.warn('simpan luring', e); return; }
    setTimeout(() => {
      if (lama && navigator.onLine) kirim({ jenis: 'segarkan' });
      if (terpasang()) { navigator.storage?.persist?.().catch(() => { }); simpanPustaka(); if (!hemat()) kirim({ jenis: 'pustaka', luar: ['exceljs/4.4.0/exceljs.min.js', 'jszip/3.10.1/jszip.min.js'].map(f => 'https://cdnjs.cloudflare.com/ajax/libs/' + f) }); }
    }, 4000);
  });
}
