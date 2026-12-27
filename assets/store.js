// Lapisan data: Firebase (login Google + Firestore) bila config tersedia, selain itu mode perangkat (localStorage).
import { CONFIG } from '../config.js';
import * as S from './salinan.js';

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const hasFirebase = !!(CONFIG.firebase && CONFIG.firebase.apiKey);
let fb = null; // { auth, db, m:{...} }
let user = null; // { uid, name, email, photo, tier }
const listeners = new Set();
const emit = () => listeners.forEach(f => f(user));

const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
};

// ---------- tanpa internet: salinan di perangkat & antrean kirim (lihat salinan.js) ----------
const AKHIR = 'cp.akhir', BATAS = 8000;
const kabari = (nama, detail) => window.dispatchEvent(new CustomEvent(nama, { detail }));
const klon = x => JSON.parse(JSON.stringify(x));
const lambat = () => Object.assign(new Error('Koneksi internet terlalu lambat'), { code: 'lambat' });
const batas = (janji, ms = BATAS) => { let t; return Promise.race([janji, new Promise((_, no) => { t = setTimeout(() => no(lambat()), ms); })]).finally(() => clearTimeout(t)); };
const soalJaringan = e => ['lambat', 'unavailable', 'deadline-exceeded', 'cancelled'].includes(e?.code) || navigator.onLine === false;
let jedaSampai = 0; // setelah gagal karena sinyal, langsung pakai salinan dulu supaya tidak menunggu berulang
const siap = () => !!(fb && user && fb.auth.currentUser?.uid === user.uid && navigator.onLine !== false && Date.now() > jedaSampai);
const catatGagal = e => { if (!soalJaringan(e)) throw e; jedaSampai = Date.now() + 12000; };
const dariSalinan = new Set(); // rencana yang dibuka dari salinan: periksa versi server sebelum menimpanya
const ganti = new Map(); // id lama → id baru setelah dua perangkat mengubah rencana yang sama
const refPlan = (uid, id) => fb.F.doc(fb.db, 'users', uid, 'plans', id);
const untukAwan = p => { const { id, ...d } = p; d.freq = JSON.stringify(p.freq); d.ci = JSON.stringify(p.ci); return klon(d); }; // Firestore tidak menerima array bersarang
const pernahDaftar = uid => 'cp.daftar.' + uid;

async function tulis(uid, plan) { // kirim satu rencana lalu tandai bersih bila tidak ada perubahan yang lebih baru
  const cap = plan.updatedAt, e = S.ambil(uid, plan.id);
  if (e) { e.k = [...(e.k || []).filter(x => x !== cap), cap].slice(-20); S.taruh(uid, e); }
  await fb.F.setDoc(refPlan(uid, plan.id), untukAwan(plan));
  const s = S.ambil(uid, plan.id); if (s) { s.d = Math.max(s.d || 0, cap); if (s.p.updatedAt === cap) s.t = false; S.taruh(uid, s); }
}
// Kirim perubahan tertunda. Bila rencana juga diubah di perangkat lain, keduanya disimpan: tidak ada yang ditimpa.
async function kirim(uid, id) {
  const e = S.ambil(uid, id); if (!e?.t) return;
  const s = await fb.F.getDocFromServer(refPlan(uid, id)), diServer = s.exists() ? s.data().updatedAt || 0 : null;
  const kini = S.ambil(uid, id); if (!kini?.t) return;
  if (diServer === null || diServer === kini.d || (kini.k || []).includes(diServer)) return tulis(uid, kini.p);
  const baru = { ...klon(kini.p), id: id + '-' + kini.p.updatedAt.toString(36), title: (kini.p.title || 'Rencana') + ' (perubahan dari perangkat ini)' };
  await fb.F.setDoc(refPlan(uid, baru.id), untukAwan(baru));
  S.taruh(uid, { p: baru, d: baru.updatedAt, t: false });
  S.taruh(uid, { p: revive({ id, ...s.data() }), d: diServer, t: false });
  ganti.set(id, baru.id); dariSalinan.delete(id); kabari('cp-bentrok', { id, baru: baru.id });
}
let mengirim = null;
function sinkron() {
  if (!siap()) return Promise.resolve(); const uid = user.uid, T = S.tertunda(uid); if (!T.length) return Promise.resolve();
  return mengirim ||= (async () => {
    let ada = 0; for (const e of T) try { await batas(kirim(uid, e.p.id)); ada++; } catch (g) { console.warn('kirim', g); if (soalJaringan(g)) { jedaSampai = Date.now() + 12000; break; } }
    mengirim = null; kabari('cp-tunda'); if (ada) kabari('cp-terkirim');
  })();
}
const ingat = () => { if (user) LS.set(AKHIR, { uid: user.uid, name: user.name, email: user.email, photo: user.photo || null, tier: user.tier, proUntil: user.proUntil || null }); };
const dariIngatan = a => ({ ...a, tier: a.tier === 'pro' && isPro(a) ? 'pro' : 'free' });

// Hubungkan ke Firebase dan tunggu status login. Dipakai saat mulai, dan diulang bila tadinya tanpa internet.
let menyambung = null;
function awan() {
  return menyambung ||= (async () => {
    const [{ initializeApp }, A, F] = await Promise.all([
      import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')]);
    // Di Vercel/domain sendiri, login lewat proxy /__/auth di domain yang sama (lihat vercel.json)
    const sameOrigin = (CONFIG.authProxyHosts || []).some(h => location.hostname === h || location.hostname.endsWith('.' + h));
    const app = initializeApp({ ...CONFIG.firebase, ...(sameOrigin ? { authDomain: location.host } : {}) });
    fb = { auth: A.getAuth(app), db: F.getFirestore(app), A, F };
    A.getRedirectResult(fb.auth).catch(e => { console.warn('login redirect', e); if (navigator.onLine !== false) window.dispatchEvent(new CustomEvent('cp-auth-error', { detail: e })); });
    await new Promise(res => {
      A.onAuthStateChanged(fb.auth, async u => {
        if (!u) { const dulu = user; user = null; try { localStorage.removeItem(AKHIR); } catch { } if (dulu) S.bersihkan(dulu.uid); emit(); res(); if (dulu) kabari('cp-keluar'); return; }
        const akhir = LS.get(AKHIR, null), kenal = akhir?.uid === u.uid ? dariIngatan(akhir) : null;
        const me = { uid: u.uid, name: u.displayName || u.email, email: u.email, photo: u.photoURL, tier: kenal?.tier || 'free', proUntil: kenal?.proUntil || null };
        if (navigator.onLine === false && kenal) { user = me; emit(); res(); return; }
        try {
          const ref = F.doc(fb.db, 'users', u.uid);
          const s = await F.getDoc(ref);
          if (!s.exists()) await F.setDoc(ref, { name: me.name, email: me.email, tier: 'free', createdAt: F.serverTimestamp() });
          else { const d = s.data(); me.tier = isPro(d) ? 'pro' : 'free'; me.proUntil = d.proUntil || null; }
          // Aktivasi Pro yang disiapkan admin lewat email (setelah konfirmasi pembayaran)
          if (me.tier !== 'pro' && u.email) {
            const g = await F.getDoc(F.doc(fb.db, 'grants', u.email.toLowerCase())).catch(() => null);
            const gd = g && g.exists() ? g.data() : null;
            if (gd && gd.until > Date.now()) {
              await F.updateDoc(ref, { tier: 'pro', proUntil: gd.until, proBy: 'grant', proAt: F.serverTimestamp() });
              me.tier = 'pro'; me.proUntil = gd.until;
            }
          }
          me.admin = (await F.getDoc(F.doc(fb.db, 'admins', u.uid))).exists();
          user = me; ingat();
        } catch (e) { console.warn('profil', e); user = me; if (!kenal && !soalJaringan(e)) ingat(); }
        emit(); res(); sinkron();
      });
    });
  })().catch(e => { menyambung = null; throw e; });
}

export const store = {
  mode: hasFirebase ? 'cloud' : 'local',
  get user() { return user; },
  onUser(f) { listeners.add(f); f(user); return () => listeners.delete(f); },

  async init() {
    if (!hasFirebase) { user = LS.get('cp.guest', null); emit(); return; }
    const lanjut = () => { jedaSampai = 0; (fb ? sinkron() : awan()).then(() => kabari('cp-terkirim'), () => { }); };
    window.addEventListener('online', lanjut);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sinkron(); });
    setInterval(() => { if (user && S.tertunda(user.uid).length) sinkron(); }, 30000);
    const akhir = LS.get(AKHIR, null), masuk = awan();
    if (!akhir) return masuk.catch(e => { console.error(e); user = null; emit(); });
    // Pernah masuk di perangkat ini: jangan menunggu lama bila sinyal jelek
    try { await batas(masuk, navigator.onLine === false ? 1200 : 3500); }
    catch (e) { jedaSampai = Date.now() + 12000; if (!user) { user = dariIngatan(akhir); emit(); } masuk.catch(g => console.warn('login', g)); }
  },
  async signIn() {
    if (!hasFirebase) { // mode perangkat: akun tamu lokal
      user = { uid: 'lokal', name: 'Pelatih (perangkat ini)', email: '', tier: LS.get('cp.tier', 'free') };
      LS.set('cp.guest', user); emit(); return user;
    }
    if (!fb) await awan();
    const p = new fb.A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { await fb.A.signInWithPopup(fb.auth, p); }
    catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code || '')) { sessionStorage.setItem('cp.next', sessionStorage.getItem('cp.next') || '#/dasbor'); await fb.A.signInWithRedirect(fb.auth, p); } else throw e; }
    await new Promise(r => { if (user) return r(); const off = store.onUser(u => { if (u) { off(); r(); } }); });
    return user;
  },
  // Catat bahwa pengguna menekan "Bayar" (membantu admin mencocokkan pesanan Lynk.id)
  async noteCheckout(bill) {
    if (!hasFirebase || !user) return;
    try { await fb.F.updateDoc(fb.F.doc(fb.db, 'users', user.uid), { checkout: { bill, at: Date.now() } }); } catch (e) { console.warn('checkout', e); }
  },
  async signOut() { if (!hasFirebase) { user = null; LS.set('cp.guest', null); emit(); return; } if (!fb) throw new Error('Keluar perlu internet'); await fb.A.signOut(fb.auth); },

  // jumlah rencana dengan perubahan yang belum terkirim, dan kirim sekarang
  get tunda() { return hasFirebase && user ? S.tertunda(user.uid).length : 0; },
  tertunda(id) { return !!(hasFirebase && user && S.ambil(user.uid, id)?.t); },
  kirimSekarang() { jedaSampai = 0; return sinkron(); },

  // sisa hari Pro: angka (≤0 = sudah habis) atau null bila tidak berbatas / belum pernah Pro
  get proDays() { return user?.proUntil ? Math.ceil((user.proUntil - Date.now()) / 864e5) : null; },
  get isPro() { return user?.tier === 'pro'; },
  limits() { return this.isPro ? { plans: Infinity, watermark: false } : { plans: CONFIG.freePlans, watermark: true }; },

  async list() {
    if (!hasFirebase) return Object.values(LS.get('cp.plans', {})).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).map(meta);
    const uid = user.uid, dariHP = () => S.semua(uid).map(e => revive(e.p));
    let isi = null;
    if (siap()) try {
      const { F, db } = fb; await sinkron(); if (!siap()) throw lambat();
      const qs = await batas(F.getDocsFromServer(F.query(F.collection(db, 'users', uid, 'plans'), F.orderBy('updatedAt', 'desc'))));
      const tunda = new Map(S.tertunda(uid).map(e => [e.p.id, e.p])), ada = new Set(qs.docs.map(d => d.id));
      isi = qs.docs.map(d => revive({ id: d.id, ...d.data() }));
      for (const p of isi) if (!tunda.has(p.id)) S.taruh(uid, { p, d: p.updatedAt || 0, t: false });
      for (const e of S.semua(uid)) if (!e.t && !ada.has(e.p.id)) S.hapus(uid, e.p.id);
      isi = isi.filter(p => !tunda.has(p.id)).concat([...tunda.values()]); LS.set(pernahDaftar(uid), 1);
    } catch (e) { catatGagal(e); isi = null; }
    if (!isi) { isi = dariHP(); if (!isi.length && !LS.get(pernahDaftar(uid), 0)) throw lambat(); }
    return isi.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).map(meta);
  },
  async get(id) {
    if (!hasFirebase) return LS.get('cp.plans', {})[id] || null;
    const uid = user.uid; ganti.delete(id);
    if (siap()) try {
      if (S.ambil(uid, id)?.t) await batas(kirim(uid, id));
      if (!S.ambil(uid, id)?.t) {
        const s = await batas(fb.F.getDocFromServer(refPlan(uid, id)));
        if (!s.exists()) { S.hapus(uid, id); return null; }
        const p = revive({ id: s.id, ...s.data() }); ganti.delete(id); dariSalinan.delete(id);
        S.taruh(uid, { p, d: p.updatedAt || 0, t: false }); return p;
      }
    } catch (e) { catatGagal(e); }
    const e = S.ambil(uid, id); if (!e) throw lambat();
    dariSalinan.add(id); return revive(e.p);
  },
  async save(plan) {
    plan.updatedAt = Date.now(); if (!plan.createdAt) plan.createdAt = plan.updatedAt;
    if (!plan.id) plan.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (!hasFirebase) { const all = LS.get('cp.plans', {}); all[plan.id] = plan; LS.set('cp.plans', all); return plan; }
    const uid = user.uid; if (ganti.has(plan.id)) plan.id = ganti.get(plan.id);
    const id = plan.id, lama = S.ambil(uid, id), periksa = lama?.t || dariSalinan.has(id), isi = klon(plan);
    // Simpan di perangkat dulu, baru dikirim. Sinyal hilang di tengah jalan tidak menghilangkan perubahan.
    let aman = true; try { S.taruh(uid, { p: isi, d: lama?.d || 0, t: true, k: lama?.k }); } catch (e) { aman = false; if (!siap()) throw e; }
    try {
      if (siap()) { await batas(aman && periksa ? kirim(uid, id) : tulis(uid, isi)); if (!S.ambil(uid, id)?.t) dariSalinan.delete(id); }
    } catch (e) { if (!aman) throw e; catatGagal(e); }
    kabari('cp-tunda'); return plan;
  },
  async remove(id) {
    if (!hasFirebase) { const all = LS.get('cp.plans', {}); delete all[id]; LS.set('cp.plans', all); return; }
    const uid = user.uid, e = S.ambil(uid, id);
    if (e?.t && !e.d && !e.k?.length) { S.hapus(uid, id); kabari('cp-tunda'); return; } // belum pernah terkirim
    if (!siap()) throw new Error('Menghapus rencana perlu internet');
    await batas(fb.F.deleteDoc(refPlan(uid, id))); S.hapus(uid, id); kabari('cp-tunda');
  },

  // ---- admin (aktivasi Pro manual setelah pembayaran diterima) ----
  async adminUsers() {
    const { F, db } = fb; const qs = await F.getDocs(F.query(F.collection(db, 'users'), F.orderBy('createdAt', 'desc'), F.limit(200)));
    return qs.docs.map(d => ({ uid: d.id, ...d.data() }));
  },
  async adminSetPro(uid, months) {
    const { F, db } = fb;
    const until = months > 0 ? extendFrom((await F.getDoc(F.doc(db, 'users', uid))).data(), months) : null;
    await F.updateDoc(F.doc(db, 'users', uid), { tier: months > 0 ? 'pro' : 'free', proUntil: until, proBy: user.uid, proAt: F.serverTimestamp() });
    if (!months) { const d = (await F.getDoc(F.doc(db, 'users', uid))).data(); if (d && d.email) await F.deleteDoc(F.doc(db, 'grants', d.email.toLowerCase())).catch(() => { }); }
  },
  // Aktivasi lewat email: langsung bila akun sudah ada, dan disimpan di grants/{email} untuk login pertama
  async adminGrant(email, months) {
    const { F, db } = fb; email = email.trim().toLowerCase();
    const qs = await F.getDocs(F.query(F.collection(db, 'users'), F.where('email', '==', email), F.limit(5)));
    if (!months) { await F.deleteDoc(F.doc(db, 'grants', email)); for (const d of qs.docs) await this.adminSetPro(d.id, 0); return { found: !qs.empty }; }
    const until = await this.adminPreview(email, months);
    await F.setDoc(F.doc(db, 'grants', email), { email, until, months, by: user.uid, at: F.serverTimestamp() });
    for (const d of qs.docs) await F.updateDoc(d.ref, { tier: 'pro', proUntil: until, proBy: user.uid, proAt: F.serverTimestamp() });
    return { found: !qs.empty };
  },
  // Tanggal akhir baru: sisa masa aktif ikut ditambahkan
  async adminPreview(email, months) {
    const { F, db } = fb; email = email.trim().toLowerCase();
    const [qs, g] = await Promise.all([F.getDocs(F.query(F.collection(db, 'users'), F.where('email', '==', email), F.limit(5))), F.getDoc(F.doc(db, 'grants', email))]);
    const ends = qs.docs.map(d => d.data()).concat(g.exists() ? [{ tier: 'pro', proUntil: g.data().until }] : []);
    return Math.max(...[{}, ...ends].map(d => extendFrom(d, months)));
  },
  async adminGrants() {
    const { F, db } = fb; const qs = await F.getDocs(F.collection(db, 'grants'));
    const used = new Set((await this.adminUsers()).filter(isPro).map(u => (u.email || '').toLowerCase()));
    return qs.docs.map(d => d.data()).filter(g => g.until > Date.now() && !used.has(g.email));
  },
};

export function extendFrom(d, months) { return Math.max(Date.now(), d && d.tier === 'pro' && d.proUntil || 0) + months * 30.44 * 864e5; }
export function isPro(d) { return d.tier === 'pro' && (!d.proUntil || d.proUntil > Date.now()); }
function meta(p) { return { id: p.id, title: p.title, athlete: p.athlete, sportName: p.sportName, start: p.start, weeks: p.weeks, updatedAt: p.updatedAt, events: p.events, phases: p.phases }; }
export function revive(p) { // dari Firestore
  if (p && typeof p.freq === 'string') p.freq = JSON.parse(p.freq);
  if (p && typeof p.ci === 'string') p.ci = JSON.parse(p.ci);
  return p;
}
