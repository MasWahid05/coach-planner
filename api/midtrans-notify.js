// POST /api/midtrans-notify ← dipanggil Midtrans setiap status pembayaran berubah.
// Pasang di Midtrans Dashboard › Settings › Payment › Notification URL:
//   https://coach-planner-alpha.vercel.app/api/midtrans-notify
// Setelah LUNAS: Coach Planner → Pro aktif otomatis; Benteng Spirit Run → akun admin lomba
// dibuat (status "Disiapkan") di panel super admin, pemilik tinggal mengisi alamat mesin.
const { PRODUK, fb, midtrans, cekTandaTangan, slug, bodyJson } = require('./_lib');

const BULAN = 30.44 * 864e5;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(200).send('ok');
  try {
    const n = await bodyJson(req);
    const mt = midtrans();
    if (!n.order_id || !cekTandaTangan(n, mt.key)) return res.status(403).json({ error: 'Tanda tangan tidak valid' });

    // Konfirmasi ulang langsung ke Midtrans (jangan percaya isi notifikasi saja)
    const s = await (await fetch(`${mt.api}/${encodeURIComponent(n.order_id)}/status`, { headers: { Accept: 'application/json', Authorization: mt.auth } })).json();
    const st = s.transaction_status;
    const lunas = st === 'settlement' || (st === 'capture' && s.fraud_status === 'accept');

    const { db, FieldValue } = fb();
    const ref = db.collection('payments').doc(String(n.order_id));
    const snap = await ref.get();
    if (!snap.exists) return res.status(200).json({ ok: true, note: 'order tidak dikenal' });
    const pay = snap.data();
    const p = PRODUK[pay.produk];

    if (!lunas) {
      await ref.update({ status: st || 'unknown', metode: s.payment_type || null, diubah: FieldValue.serverTimestamp() });
      return res.status(200).json({ ok: true, status: st });
    }
    if (pay.status === 'lunas') return res.status(200).json({ ok: true, note: 'sudah diproses' });
    if (Number(s.gross_amount) < p.harga) { await ref.update({ status: 'nominal-kurang' }); return res.status(200).json({ ok: true }); }

    if (pay.produk.startsWith('cp-')) {
      const uref = db.collection('users').doc(pay.uid);
      await db.runTransaction(async t => {
        const u = await t.get(uref);
        const d = u.exists ? u.data() : {};
        const dasar = Math.max(Date.now(), d.tier === 'pro' && d.proUntil ? d.proUntil : 0);
        t.set(uref, { tier: 'pro', proUntil: dasar + p.bulan * BULAN, proBy: 'midtrans:' + n.order_id, proAt: FieldValue.serverTimestamp() }, { merge: true });
        t.update(ref, { status: 'lunas', metode: s.payment_type || null, lunasPada: FieldValue.serverTimestamp() });
      });
    } else {
      // Benteng Spirit Run: buat / perpanjang akun admin lomba
      const aref = db.collection('bsr_admins').doc(pay.email);
      let kode = pay.lombaKode || slug(pay.lomba) || 'lomba';
      const sama = await db.collection('bsr_admins').where('lomba', '==', kode).get();
      if (sama.docs.some(d => d.id !== pay.email)) kode = (kode + '-' + Date.now().toString(36).slice(-4)).slice(0, 44);
      await db.runTransaction(async t => {
        const a = await t.get(aref);
        const d = a.exists ? a.data() : {};
        const dasar = Math.max(Date.now(), d.sampai || 0);
        t.set(aref, {
          email: pay.email, nama: d.nama || pay.lomba, kontak: d.kontak || pay.hp || '', lomba: d.lomba || kode,
          api: d.api || '', aktif: true, sampai: dasar + p.bulan * BULAN,
          dibuat: d.dibuat || Date.now(), diubah: Date.now(), bayar: n.order_id, pemesan: pay.nama, tglLomba: pay.tgl || '',
        }, { merge: true });
        t.update(ref, { status: 'lunas', metode: s.payment_type || null, lunasPada: FieldValue.serverTimestamp() });
      });
    }
    return res.status(200).json({ ok: true, status: 'lunas' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
};
