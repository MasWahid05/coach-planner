// Pengaturan Coach Planner. Ubah di sini saja.
export const CONFIG = {
  // Config web Firebase (Project settings → Your apps → Web). Kosongkan apiKey = mode perangkat (tanpa login online).
  firebase: {
    apiKey: 'AIzaSyCW1NMcaLLcvfKlJKObPoEzg3JJudhm8LQ',
    authDomain: 'coach-planner-8a3ec.firebaseapp.com',
    projectId: 'coach-planner-8a3ec',
    storageBucket: 'coach-planner-8a3ec.firebasestorage.app',
    messagingSenderId: '639970788778',
    appId: '1:639970788778:web:9ee8f819bd3ed1ac6d97d3',
  },
  // Host yang memakai proxy login /__/auth (vercel.json). Di host lain dipakai authDomain di atas.
  authProxyHosts: ['vercel.app'],
  freePlans: 1,                // jumlah rencana untuk akun Gratis
  price: { month: 49000, year: 399000 },
  // Nomor WhatsApp admin untuk konfirmasi pembayaran & aktivasi Pro (format 62…)
  waAdmin: '6281218970872',
  // Link produk Lynk.id (isi setelah produk dibuat di lynk.id). Kosong = pembeli langsung diarahkan ke WhatsApp.
  // Di Lynk.id, isi "link setelah pembelian" dengan: https://coach-planner-alpha.vercel.app/#/sudah-bayar
  // Langsung ke halaman checkout Lynk.id (melewati halaman produk)
  lynk: { month: 'https://lynk.id/maswahid05/dy17v9ye7643/checkout', year: 'https://lynk.id/maswahid05/9k1e6yyrk358/checkout' },
};
