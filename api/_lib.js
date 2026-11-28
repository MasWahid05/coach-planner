// Pustaka bersama server pembayaran Midtrans (Vercel Functions).
// Rahasia hanya dari Environment Variables Vercel, TIDAK PERNAH ditulis di kode:
//   MIDTRANS_SERVER_KEY        kunci server Midtrans (Sandbox: SB-Mid-server-…)
//   MIDTRANS_PRODUCTION        'true' untuk uang sungguhan; selain itu Sandbox
//   FIREBASE_SERVICE_ACCOUNT   isi file JSON service account Firebase (proyek coach-planner-8a3ec)
const admin = require('firebase-admin');
const crypto = require('crypto');

// Daftar harga resmi ada di server, bukan di browser (supaya tidak bisa diakali).
const PRODUK = {
  'cp-month': { nama: 'Coach Planner Pro - Bulanan', harga: 49000, bulan: 1 },
  'cp-year': { nama: 'Coach Planner Pro - Tahunan', harga: 399000, bulan: 12 },
  'bsr': { nama: 'Sistem Perlombaan Benteng Spirit Run - 1 Lomba', harga: 250000, bulan: 3 },
};

const ORIGINS = [
  'https://coach-planner-alpha.vercel.app',
  'https://benteng-spirit-run.vercel.app',
  'http://localhost:5180', 'http://localhost:5181', 'http://localhost:5182',
];

function cors(req, res) {
  const o = req.headers.origin;
  if (o && ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.status(204).end(); return true; }
  return false;
}

function fb() {
  if (!admin.apps.length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT belum diisi di Vercel.');
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
  }
  return { db: admin.firestore(), auth: admin.auth(), FieldValue: admin.firestore.FieldValue };
}

function midtrans() {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Error('MIDTRANS_SERVER_KEY belum diisi di Vercel.');
  const prod = process.env.MIDTRANS_PRODUCTION === 'true';
  return {
    key, prod,
    snap: prod ? 'https://app.midtrans.com/snap/v1/transactions' : 'https://app.sandbox.midtrans.com/snap/v1/transactions',
    api: prod ? 'https://api.midtrans.com/v2' : 'https://api.sandbox.midtrans.com/v2',
    auth: 'Basic ' + Buffer.from(key + ':').toString('base64'),
  };
}

// Tanda tangan notifikasi Midtrans: SHA512(order_id + status_code + gross_amount + server_key)
function cekTandaTangan(n, key) {
  const s = crypto.createHash('sha512').update(String(n.order_id) + String(n.status_code) + String(n.gross_amount) + key).digest('hex');
  return s === n.signature_key;
}

function slug(t) {
  return String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

async function bodyJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}

module.exports = { PRODUK, cors, fb, midtrans, cekTandaTangan, slug, bodyJson };
