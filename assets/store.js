// Lapisan data: Firebase (login Google + Firestore) bila config tersedia, selain itu mode perangkat (localStorage).
import { CONFIG } from '../config.js';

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

export const store = {
  mode: hasFirebase ? 'cloud' : 'local',
  get user() { return user; },
  onUser(f) { listeners.add(f); f(user); return () => listeners.delete(f); },

  async init() {
    if (!hasFirebase) { user = LS.get('cp.guest', null); emit(); return; }
    const [{ initializeApp }, A, F] = await Promise.all([
      import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')]);
    // Di Vercel/domain sendiri, login lewat proxy /__/auth di domain yang sama (lihat vercel.json)
    const sameOrigin = (CONFIG.authProxyHosts || []).some(h => location.hostname === h || location.hostname.endsWith('.' + h));
    const app = initializeApp({ ...CONFIG.firebase, ...(sameOrigin ? { authDomain: location.host } : {}) });
    fb = { auth: A.getAuth(app), db: F.getFirestore(app), A, F };
    A.getRedirectResult(fb.auth).catch(e => { console.warn('login redirect', e); window.dispatchEvent(new CustomEvent('cp-auth-error', { detail: e })); });
    await new Promise(res => {
      A.onAuthStateChanged(fb.auth, async u => {
        if (!u) { user = null; emit(); res(); return; }
        user = { uid: u.uid, name: u.displayName || u.email, email: u.email, photo: u.photoURL, tier: 'free' };
        try {
          const ref = F.doc(fb.db, 'users', u.uid);
          const s = await F.getDoc(ref);
          if (!s.exists()) await F.setDoc(ref, { name: user.name, email: user.email, tier: 'free', createdAt: F.serverTimestamp() });
          else { const d = s.data(); user.tier = isPro(d) ? 'pro' : 'free'; user.proUntil = d.proUntil || null; }
          // Aktivasi Pro yang disiapkan admin lewat email (setelah konfirmasi pembayaran)
          if (user.tier !== 'pro' && u.email) {
            const g = await F.getDoc(F.doc(fb.db, 'grants', u.email.toLowerCase())).catch(() => null);
            const gd = g && g.exists() ? g.data() : null;
            if (gd && gd.until > Date.now()) {
              await F.updateDoc(ref, { tier: 'pro', proUntil: gd.until, proBy: 'grant', proAt: F.serverTimestamp() });
              user.tier = 'pro'; user.proUntil = gd.until;
            }
          }
          user.admin = (await F.getDoc(F.doc(fb.db, 'admins', u.uid))).exists();
        } catch (e) { console.warn('profil', e); }
        emit(); res();
      });
    });
  },

  async signIn() {
    if (!hasFirebase) { // mode perangkat: akun tamu lokal
      user = { uid: 'lokal', name: 'Pelatih (perangkat ini)', email: '', tier: LS.get('cp.tier', 'free') };
      LS.set('cp.guest', user); emit(); return user;
    }
    const p = new fb.A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { await fb.A.signInWithPopup(fb.auth, p); }
    catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code || '')) { sessionStorage.setItem('cp.next', sessionStorage.getItem('cp.next') || '#/dasbor'); await fb.A.signInWithRedirect(fb.auth, p); } else throw e; }
    await new Promise(r => { const off = store.onUser(u => { if (u) { off(); r(); } }); });
    return user;
  },
  // Catat bahwa pengguna menekan "Bayar" (membantu admin mencocokkan pesanan Lynk.id)
  async noteCheckout(bill) {
    if (!hasFirebase || !user) return;
    try { await fb.F.updateDoc(fb.F.doc(fb.db, 'users', user.uid), { checkout: { bill, at: Date.now() } }); } catch (e) { console.warn('checkout', e); }
  },
  async signOut() { if (!hasFirebase) { user = null; LS.set('cp.guest', null); emit(); return; } await fb.A.signOut(fb.auth); },

  // sisa hari Pro: angka (≤0 = sudah habis) atau null bila tidak berbatas / belum pernah Pro
  get proDays() { return user?.proUntil ? Math.ceil((user.proUntil - Date.now()) / 864e5) : null; },
  get isPro() { return user?.tier === 'pro'; },
  limits() { return this.isPro ? { plans: Infinity, watermark: false } : { plans: CONFIG.freePlans, watermark: true }; },

  async list() {
    if (!hasFirebase) return Object.values(LS.get('cp.plans', {})).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).map(meta);
    const { F, db } = fb;
    const qs = await F.getDocs(F.query(F.collection(db, 'users', user.uid, 'plans'), F.orderBy('updatedAt', 'desc')));
    return qs.docs.map(d => meta({ id: d.id, ...d.data() }));
  },
  async get(id) {
    if (!hasFirebase) return LS.get('cp.plans', {})[id] || null;
    const s = await fb.F.getDoc(fb.F.doc(fb.db, 'users', user.uid, 'plans', id));
    return s.exists() ? revive({ id: s.id, ...s.data() }) : null;
  },
  async save(plan) {
    plan.updatedAt = Date.now(); if (!plan.createdAt) plan.createdAt = plan.updatedAt;
    if (!plan.id) plan.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (!hasFirebase) { const all = LS.get('cp.plans', {}); all[plan.id] = plan; LS.set('cp.plans', all); return plan; }
    const { id, ...data } = plan;
    // Firestore tidak menerima array bersarang → simpan freq/ci sebagai string
    data.freq = JSON.stringify(plan.freq); data.ci = JSON.stringify(plan.ci);
    await fb.F.setDoc(fb.F.doc(fb.db, 'users', user.uid, 'plans', id), JSON.parse(JSON.stringify(data)));
    return plan;
  },
  async remove(id) {
    if (!hasFirebase) { const all = LS.get('cp.plans', {}); delete all[id]; LS.set('cp.plans', all); return; }
    await fb.F.deleteDoc(fb.F.doc(fb.db, 'users', user.uid, 'plans', id));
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
