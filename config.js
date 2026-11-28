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
  // Pembayaran langsung di web lewat Midtrans Snap (server: folder api/, kunci rahasia di Vercel).
  // clientKey = Client Key dari Midtrans Dashboard › Settings › Access Keys (boleh publik).
  // production: false = Sandbox (uji coba, uang pura-pura). Ganti true setelah akun Midtrans aktif.
  // clientKey kosong = tombol bayar memakai cadangan di bawah (Lynk.id / WhatsApp).
  midtrans: { clientKey: '', production: false },
  // Cadangan bila Midtrans belum diatur
  lynk: { month: 'https://lynk.id/maswahid05/dy17v9ye7643', year: 'https://lynk.id/maswahid05/9k1e6yyrk358' },
};
