// POST /api/bayar → membuat transaksi Midtrans Snap dan mengembalikan token pembayaran.
// Coach Planner: { produk: 'cp-month'|'cp-year' } + header Authorization: Bearer <Firebase ID token>
// Benteng Spirit Run: { produk: 'bsr', nama, email, hp, lomba, tgl, catatan }
const { PRODUK, cors, fb, midtrans, slug, bodyJson } = require('./_lib');

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metode tidak diizinkan' });
  try {
    const b = await bodyJson(req);
    const p = PRODUK[b.produk];
    if (!p) return res.status(400).json({ error: 'Produk tidak dikenal' });
    const { db, auth, FieldValue } = fb();
    const mt = midtrans();
    const now = Date.now();
    let pembeli, data;

    if (b.produk.startsWith('cp-')) {
      const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!tok) return res.status(401).json({ error: 'Silakan masuk dulu' });
      const u = await auth.verifyIdToken(tok);
      pembeli = { first_name: (u.name || 'Pelatih').slice(0, 50), email: u.email || undefined };
      data = { uid: u.uid, email: (u.email || '').toLowerCase() };
    } else {
      const email = String(b.email || '').trim().toLowerCase();
      const nama = String(b.nama || '').trim().slice(0, 60);
      const lomba = String(b.lomba || '').trim().slice(0, 80);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Email Google tidak valid' });
      if (!nama || !lomba) return res.status(400).json({ error: 'Nama dan nama lomba wajib diisi' });
      const hp = String(b.hp || '').replace(/[^\d+]/g, '').slice(0, 16);
      pembeli = { first_name: nama, email, phone: hp || undefined };
      data = { email, nama, lomba, hp, tgl: String(b.tgl || '').slice(0, 10), catatan: String(b.catatan || '').slice(0, 300) };
    }

    const orderId = b.produk + '-' + now.toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    const r = await fetch(mt.snap, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: mt.auth },
      body: JSON.stringify({
        transaction_details: { order_id: orderId, gross_amount: p.harga },
        item_details: [{ id: b.produk, price: p.harga, quantity: 1, name: p.nama.slice(0, 50) }],
        customer_details: pembeli,
        enabled_payments: ['other_qris', 'gopay', 'shopeepay', 'bca_va', 'bni_va', 'bri_va', 'permata_va', 'echannel', 'other_va'],
        credit_card: { secure: true },
      }),
    });
    const j = await r.json();
    if (!r.ok || !j.token) { console.error('snap', r.status, j); return res.status(502).json({ error: 'Gagal membuat pembayaran: ' + ((j.error_messages || []).join(', ') || r.status) }); }

    await db.collection('payments').doc(orderId).set({
      produk: b.produk, harga: p.harga, status: 'pending', ...data,
      lombaKode: data.lomba ? slug(data.lomba) : null,
      env: mt.prod ? 'production' : 'sandbox', dibuat: FieldValue.serverTimestamp(),
    });
    return res.status(200).json({ token: j.token, redirect_url: j.redirect_url, orderId });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message || 'Kesalahan server' });
  }
};
