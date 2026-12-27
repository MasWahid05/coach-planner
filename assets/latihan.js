// Mode Latihan: menuntun atlet satu gerakan demi satu gerakan (peraga 3D, hitungan set, waktu istirahat), lalu laporan ke pelatih.
// Kemajuan disimpan di perangkat atlet (localStorage) supaya bisa dilanjutkan bila halaman tertutup. Tidak ada yang dikirim ke server.
import { cariGerak } from './gerak/cocok.js';
import { buat, teksLapor, encodeLapor } from './kondisi.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KUNCI = 'cp.latih', KEDALUWARSA = 12 * 36e5;

// ---------- membaca dosis & istirahat yang ditulis pelatih ----------
const SATUAN = { dtk: 1, detik: 1, dt: 1, s: 1, sec: 1, mnt: 60, menit: 60, min: 60 };
const POLA = '(\\d+)(?:\\s*[–-]\\s*(\\d+))?\\s*(dtk|detik|dt|sec|s|mnt|menit|min)\\b';
// "60–90 dtk" → 90, "1 mnt 30 dtk" → 90, "Jalan balik" → 0. Rentang memakai angka terbesar; atlet boleh melewati.
export function detik(t, utuh = false) {
  const s = String(t ?? '').toLowerCase().replace(/[′']/g, ' mnt').replace(/[″"]/g, ' dtk').trim(), m = new RegExp((utuh ? '^' : '') + POLA).exec(s); if (!m) return 0;
  let n = +(m[2] || m[1]) * SATUAN[m[3]], sisa = s.slice(m.index + m[0].length);
  if (SATUAN[m[3]] === 60) { const d = /^\s*(\d+)\s*(dtk|detik|dt|s)\b/.exec(sisa); if (d) { n += +d[1]; sisa = sisa.slice(d[0].length); } }
  return utuh && /^\s*[+/,]/.test(sisa) ? 0 : n;
}
// "3 × 12" → 3 set isi "12 kali"; "3 × 30 dtk" → 3 set berwaktu; "15 mnt" → 1 set berwaktu; "400 m" → 1 set
export function bacaDosis(t, adaIstirahat) {
  const s = String(t ?? '').trim(); let n = 1, isi = s;
  const a = /^(\d+)(?:\s*[–-]\s*(\d+))?\s*(set|seri|putaran|ronde|repetisi|rep|kali)?\s*(?:[×x*]\s*|(?<=set|seri|putaran|ronde)\s+@?\s*)(?=\d)(.+)$/i.exec(s);
  const b = !a && /^(\d+)(?:\s*[–-]\s*(\d+))?\s*(set|seri|putaran|ronde|babak|game|repetisi|kali|rangkaian)\b\s*(.*)$/i.exec(s);
  if (a) { n = +(a[2] || a[1]); isi = a[4].trim(); }
  else if (b && (/set|seri|putaran|ronde|babak|game/i.test(b[3]) || (adaIstirahat && +b[1] <= 12))) { n = +(b[2] || b[1]); isi = b[4].trim(); }
  if (n < 1 || n > 30) { n = 1; isi = s; }
  if (/^\d+(\s*[–-]\s*\d+)?$/.test(isi)) isi += ' kali';
  const sisi = /\b(?:per|tiap|setiap)\s+(?:sisi|kaki|lengan|tangan)\b/i.test(isi), dtk = detik(isi, true); // "30 dtk per kaki" = 60 detik, ganti sisi di tengah
  return { n, isi, dtk: sisi ? dtk * 2 : dtk, sisi: sisi && !!dtk };
}
export const daftarLatihan = ses => ses.flatMap(s => s[1].map(it => ({ bagian: it[0] || '', nama: it[1] || 'Latihan', dosis: it[2] || '', usaha: +it[3] || 0, rest: it[4] && it[4] !== '—' && it[4] !== '-' ? it[4] : '', cue: it[5] || '', ...bacaDosis(it[2], !!it[4] && it[4] !== '—' && it[4] !== '-') })));

// ---------- kemajuan ----------
const cap = (d, i) => { let h = 5381; for (const c of JSON.stringify([d.title, d.start, i, d.days[i].ses])) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const bacaSimpanan = k => { try { const s = JSON.parse(localStorage.getItem(KUNCI)); return s?.k === k && Date.now() - s.w < KEDALUWARSA ? s : null; } catch { return null; } };
const lupakan = () => { try { localStorage.removeItem(KUNCI); } catch { } };
export const adaLanjutan = (d, i) => { const s = bacaSimpanan(cap(d, i)); return !!(s && (s.i || s.s || s.f !== 'siap')); };

const jam = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const sebut = s => s % 60 ? s > 60 ? `${Math.floor(s / 60)} mnt ${s % 60} dtk` : `${s} detik` : `${s / 60} menit`;
const IK = { tutup: '×', suara: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="on" d="M16.5 8.5a5 5 0 010 7M19 6a8.500 8.500 0 010 12"/><path class="off" d="M17 9l5 6M22 9l-5 6"/></svg>' };

export function mulai(d, hari, { toast = () => { } } = {}) {
  const L = daftarLatihan(d.days[hari].ses), k = cap(d, hari); if (!L.length) return;
  const judul = d.days[hari].ses.map(s => s[0]).join(' + ');
  // i = latihan ke-, s = set selesai, f = siap | waktu | istirahat | akhir, z = batas waktu hitung mundur, h = hasil tiap latihan, l = lama terpakai (ms)
  let st = bacaSimpanan(k) || { k, i: 0, s: 0, f: 'siap', z: 0, p: 0, h: L.map(() => null), l: 0 }, sejak = Date.now(), tik, P = null, urut = 0, kunciLayar = null, nadaLalu = -1, form = {};
  let bersuara = true; try { bersuara = localStorage.getItem('cp.senyap') !== '1'; } catch { }
  const simpan = () => { const n = Date.now(); if (st.f !== 'akhir') st.l += n - sejak; sejak = n; st.w = n; try { localStorage.setItem(KUNCI, JSON.stringify(st)); } catch { } };

  // ---------- suara, getar, layar tetap menyala ----------
  let ac; const siapkanSuara = () => { if (!bersuara) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => { }); } catch { } };
  const nada = (f, lama, kapan = 0) => { if (!bersuara || !ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + kapan; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + lama); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + lama + .05); };
  const habis = () => { nada(880, .18); nada(1320, .45, .2); try { navigator.vibrate?.([200, 100, 300]); } catch { } };
  const jagaLayar = async () => { try { if (!document.hidden && !kunciLayar) { kunciLayar = await navigator.wakeLock?.request('screen') || null; kunciLayar?.addEventListener('release', () => { kunciLayar = null; }); } } catch { } };

  // ---------- jendela ----------
  document.getElementById('latih')?.remove();
  const D = document.createElement('dialog'); D.id = 'latih'; D.className = 'lt no-print'; D.setAttribute('aria-label', 'Mode latihan');
  D.innerHTML = `<div class="lt-atas"><button type="button" class="lt-ik" data-a="tutup" aria-label="Tutup mode latihan">${IK.tutup}</button><div><b>${esc(judul)}</b><span class="lt-n"></span></div><button type="button" class="lt-ik" data-a="suara" aria-label="Suara">${IK.suara}</button></div>
    <div class="lt-maju" role="progressbar" aria-label="Kemajuan latihan" aria-valuemin="0" aria-valuemax="${L.length}"></div>
    <div class="lt-badan"><div class="lt-peraga" hidden><div class="gk-layar"><img alt=""><span class="gk-ket">Menyiapkan peraga 3D…</span></div><div class="lt-tab" role="group" aria-label="Pilih gerakan"></div></div><div class="lt-isi"></div></div>`;
  document.body.append(D); D.showModal(); document.documentElement.classList.add('lt-buka');
  const q = s => D.querySelector(s), isi = q('.lt-isi');

  // ---------- peraga 3D ----------
  let G = null, tampilNama = '', pilihan = '';
  const muatG = () => G ||= (async () => {
    if (!document.querySelector('link[data-gerak-css]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./gerak/gerak.css', import.meta.url).href; l.dataset.gerakCss = 1; document.head.append(l); }
    const [a, b] = await Promise.all([import('./gerak/gerak-data.js'), import('./gerak/tampil.js')]); return { ...a, ...b };
  })().catch(e => { G = null; throw e; });
  async function peraga(nama, id) {
    const w = q('.lt-peraga'), ids = cariGerak(nama); if (!ids.length) { w.hidden = true; tampilNama = ''; P?.main(false); return; }
    id = ids.includes(id) ? id : ids[0]; if (!w.hidden && tampilNama === nama && pilihan === id) return;
    tampilNama = nama; pilihan = id; w.hidden = false; const saya = ++urut, lay = q('.gk-layar'), img = q('.gk-layar img');
    if (!P) { img.hidden = false; img.onerror = () => { img.hidden = true; }; img.src = new URL(`./gerak/foto/${id}.webp`, import.meta.url).href; }
    try {
      const g = await muatG(); if (saya !== urut) return;
      q('.lt-tab').innerHTML = ids.length > 1 ? ids.filter(x => g.cari[x]).map(x => `<button type="button" data-g="${x}" aria-pressed="${x === id}">${esc(g.cari[x].n)}</button>`).join('') : '';
      if (!P) { const p = await g.panggung(lay); if (!D.isConnected || P) { p.tutup(); if (!D.isConnected || saya !== urut) return; } else P = p; if (saya !== urut) return; }
      lay.classList.add('siap'); const x = g.cari[id], v = g.bacaVarian(x, nama); P.tampil(g.buatVarian(x, v.alat, v.tempo)); P.main(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { console.warn('peraga', e); if (saya === urut) q('.gk-ket').textContent = 'Peraga bergerak belum bisa dimuat. Ikuti petunjuk di bawah.'; }
  }

  // ---------- langkah ----------
  const pergi = f => { st.f = f; st.z = st.p = 0; nadaLalu = -1; simpan(); gambar(); };
  const hitung = (f, dtk) => { st.f = f; st.p = dtk; st.z = Date.now() + dtk * 1000; nadaLalu = -1; simpan(); gambar(); };
  const istirahat = teks => { const n = detik(teks); if (n) hitung('istirahat', n); else if (teks && st.s) { pergi('istirahat'); } else pergi('siap'); };
  function maju(hasil) { const lalu = L[st.i]; st.h[st.i] = hasil; st.i++; st.s = 0; if (st.i >= L.length) return pergi('akhir'); hasil ? istirahat(lalu.rest) : pergi('siap'); }
  function setSelesai() { st.s++; if (st.s >= L[st.i].n) return maju(1); istirahat(L[st.i].rest); }
  function tikTok() {
    if (!st.z) return; const sisa = Math.max(0, Math.ceil((st.z - Date.now()) / 1000)), b = isi.querySelector('.lt-jam'); if (b) { b.textContent = jam(sisa); isi.querySelector('.lt-cincin')?.style.setProperty('--p', Math.min(1, sisa / st.p)); }
    if (st.f === 'waktu' && L[st.i].sisi) { const kedua = sisa <= st.p / 2, t = isi.querySelector('.lt-sisi'); if (t && kedua !== t.classList.contains('dua')) { t.classList.toggle('dua', kedua); t.textContent = kedua ? 'Ganti sisi' : 'Sisi pertama'; if (kedua) { nada(990, .15); nada(990, .15, .22); try { navigator.vibrate?.(200); } catch { } } } }
    if (sisa !== nadaLalu) { if (sisa > 0 && sisa <= 3 && nadaLalu > 0) nada(660, .12); nadaLalu = sisa; }
    if (!sisa) { habis(); if (st.f === 'waktu') setSelesai(); else pergi('siap'); }
  }
  const cincin = ket => `<div class="lt-cincin" style="--p:1"><div><b class="lt-jam" role="timer">${jam(Math.max(0, Math.ceil((st.z - Date.now()) / 1000)))}</b><span>${ket}</span></div></div>`;
  const rincian = x => `<p class="lt-bag">${esc(x.bagian)}</p><h2>${esc(x.nama)}</h2>`;
  const titik = x => x.n > 1 && x.n <= 12 ? `<div class="lt-set" aria-hidden="true">${Array.from({ length: x.n }, (_, i) => `<i class="${i < st.s ? 'ok' : i === st.s ? 'kini' : ''}"></i>`).join('')}</div>` : '';
  function gambar() {
    const x = L[st.i], n = st.f === 'akhir' ? L.length : st.i;
    q('.lt-n').textContent = st.f === 'akhir' ? 'Selesai' : `Latihan ${st.i + 1} dari ${L.length}`;
    const pb = q('.lt-maju'); pb.setAttribute('aria-valuenow', n); pb.innerHTML = L.map((_, i) => `<i class="${st.h[i] === 1 && i < n ? 'ok' : st.h[i] === 0 && i < n ? 'lewat' : i === n ? 'kini' : ''}"></i>`).join('');
    D.classList.toggle('tenang', st.f === 'istirahat');
    if (st.f === 'akhir') return akhir();
    peraga(x.nama, pilihan);
    const kaki = `<div class="lt-kaki">${st.i || st.s ? '<button type="button" data-a="mundur">← Sebelumnya</button>' : '<span></span>'}<button type="button" data-a="lewat">Lewati latihan ini</button></div>`;
    if (st.f === 'istirahat') {
      const r = st.s ? x.rest : L[st.i - 1]?.rest;
      isi.innerHTML = `${st.z ? cincin('Istirahat') : `<div class="lt-besar"><small>Istirahat</small><b>${esc(r)}</b></div>`}
        <p class="lt-lanjut">Berikutnya: <b>${st.s ? `set ${st.s + 1} dari ${x.n}` : esc(x.nama)}</b>${st.s ? '' : `<br>${esc(x.dosis)}`}</p>
        <div class="lt-aksi">${st.z ? '<button type="button" class="btn btn-ghost" data-a="tambah">+15 detik</button>' : ''}<button type="button" class="btn btn-primary" data-a="siap">${st.z ? 'Lewati istirahat' : 'Lanjut'}</button></div>`;
    } else if (st.f === 'waktu') {
      isi.innerHTML = `${rincian(x)}${cincin(x.n > 1 ? `Set ${st.s + 1} dari ${x.n}` : 'Berjalan')}${x.sisi ? '<p class="lt-sisi" role="status">Sisi pertama</p>' : ''}${x.cue ? `<p class="lt-cue">${esc(x.cue)}</p>` : ''}<div class="lt-aksi"><button type="button" class="btn btn-primary" data-a="beres">Selesai</button></div>${kaki}`;
    } else {
      isi.innerHTML = `${rincian(x)}<div class="lt-besar">${x.n > 1 ? `<small>${x.isi ? `Set ${st.s + 1} dari ${x.n}` : 'Ulangan ke'}</small>` : ''}<b>${esc(x.n > 1 && !x.isi ? `${st.s + 1} dari ${x.n}` : x.isi || x.dosis || 'Sesuai arahan pelatih')}</b>${x.usaha ? `<span>usaha ${x.usaha}%</span>` : ''}</div>${titik(x)}
        ${x.cue ? `<p class="lt-cue">${esc(x.cue)}</p>` : ''}
        <div class="lt-aksi">${x.dtk ? `<button type="button" class="btn btn-ghost" data-a="beres">Selesai</button><button type="button" class="btn btn-primary" data-a="waktu">Mulai ${sebut(x.dtk)}</button>` : `<button type="button" class="btn btn-primary" data-a="beres">${x.n > 1 ? `Selesai set ${st.s + 1}` : 'Selesai'}</button>`}</div>${kaki}`;
    }
    isi.scrollTop = 0; q('.lt-badan').scrollTop = 0;
  }

  // ---------- laporan ----------
  function akhir() {
    P?.main(false); q('.lt-peraga').hidden = true; tampilNama = '';
    const ok = st.h.filter(x => x === 1).length, lewat = L.filter((_, i) => st.h[i] !== 1).map(x => x.nama), menit = Math.min(600, Math.max(1, Math.round(st.l / 6e4)));
    let nama = ''; try { nama = localStorage.getItem('cp.nama') || ''; } catch { }
    isi.innerHTML = `<div class="lt-tamat"><h2>${ok === L.length ? 'Latihan selesai, kerja bagus!' : 'Latihan selesai'}</h2><p class="muted">${ok} dari ${L.length} latihan dikerjakan.${lewat.length ? ` Dilewati: ${esc(lewat.join(', '))}.` : ''}</p>
      <form novalidate><fieldset class="tanya"><legend>Seberapa berat latihan tadi?</legend><div class="skala" style="--n:10">${Array.from({ length: 10 }, (_, i) => `<label><input type="radio" name="rpe" value="${i + 1}" aria-label="Rasa berat ${i + 1}"><span>${i + 1}</span></label>`).join('')}</div><div class="ujung"><span>sangat ringan</span><span>maksimal</span></div></fieldset>
      <div class="row"><label class="f"><span>Nama Anda</span><input class="in" name="n" maxlength="40" autocomplete="name" value="${esc(form.n ?? nama)}"></label><label class="f"><span>Lama latihan (menit)</span><input class="in" name="min" type="number" inputmode="numeric" min="1" max="600" value="${form.min ?? menit}"></label></div>
      <label class="f"><span>Catatan (opsional)</span><input class="in" name="note" maxlength="100" placeholder="mis. lutut kanan nyeri" value="${esc(form.note ?? '')}"></label>
      <div class="lt-aksi"><button type="button" class="btn btn-ghost" data-a="salin">Salin laporan</button><button type="submit" class="btn btn-primary">Kirim lewat WhatsApp</button></div></form>
      <p class="small muted">WhatsApp terbuka dengan laporan yang sudah terisi. Pilih chat pelatih, lalu kirim.</p>
      <div class="lt-kaki"><button type="button" data-a="mundur">← Kembali ke latihan</button><button type="button" data-a="usai">Selesai tanpa laporan</button></div></div>`;
    const F = isi.querySelector('form'); if (form.rpe) F.elements.rpe.value = form.rpe;
    F.oninput = () => { form = Object.fromEntries(new FormData(F)); };
    F.onsubmit = e => { e.preventDefault(); const t = laporan(F, ok, lewat); if (!t) return; const u = 'https://wa.me/?text=' + encodeURIComponent(t); if (!window.open(u, '_blank')) location.href = u; terkirim(); };
    q('.lt-badan').scrollTop = 0;
  }
  function laporan(F, ok, lewat) {
    const v = new FormData(F), n = String(v.get('n')).trim(), salah = t => { toast(t); let p = isi.querySelector('.lt-salah'); if (!p) { p = document.createElement('p'); p.className = 'lt-salah'; p.setAttribute('role', 'alert'); F.querySelector('.lt-aksi').before(p); } p.textContent = t; return null; };
    if (!v.get('rpe')) return salah('Pilih seberapa berat latihannya.'); if (!n) return salah('Isi nama Anda.');
    const t = new Date(), hariIni = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    let l = lewat.join(', '); if (l.length > 60) l = l.slice(0, 57).trimEnd() + '…';
    const x = buat({ d: hariIni, n, rpe: v.get('rpe'), min: Math.round(+v.get('min')), note: `Selesai ${ok} dari ${L.length} latihan${l ? ` (dilewati: ${l})` : ''}.${String(v.get('note')).trim() ? ' ' + String(v.get('note')).trim() : ''}` });
    if (!x) return salah('Isi lama latihan 1–600 menit.'); isi.querySelector('.lt-salah')?.remove();
    try { localStorage.setItem('cp.nama', n); } catch { }
    return teksLapor(x, d.id ? location.origin + '/#/terima/' + encodeLapor(d.id, x.teks) : '', judul);
  }
  const terkirim = () => { const b = isi.querySelector('[data-a=usai]'); if (b) b.textContent = 'Tutup'; };

  // ---------- kendali ----------
  function tutup(usai) {
    if (usai) lupakan(); else simpan(); clearInterval(tik); urut++; P?.tutup(); P = null; kunciLayar?.release?.().catch(() => { }); ac?.close().catch(() => { }); ac = null;
    document.removeEventListener('visibilitychange', lihat); removeEventListener('pagehide', simpan); document.documentElement.classList.remove('lt-buka'); if (D.open) D.close(); D.remove();
    if (!usai) toast('Latihan disimpan. Bisa dilanjutkan nanti.'); dispatchEvent(new Event('cp-latih'));
  }
  const lihat = () => { if (document.hidden) simpan(); else { tikTok(); jagaLayar(); } };
  D.addEventListener('cancel', e => { e.preventDefault(); tutup(); }); D.addEventListener('close', () => { if (D.isConnected) tutup(); });
  D.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; siapkanSuara(); const a = b.dataset.a;
    if (b.dataset.g) return peraga(tampilNama, b.dataset.g);
    if (a === 'tutup') tutup(); else if (a === 'usai') tutup(true);
    else if (a === 'suara') { bersuara = !bersuara; try { localStorage.setItem('cp.senyap', bersuara ? '0' : '1'); } catch { } tandaSuara(); if (bersuara) { siapkanSuara(); setTimeout(() => nada(880, .15), 60); } }
    else if (a === 'beres') setSelesai(); else if (a === 'waktu') hitung('waktu', L[st.i].dtk); else if (a === 'siap') pergi('siap'); else if (a === 'lewat') maju(0);
    else if (a === 'tambah') { st.z += 15000; st.p = Math.max(st.p, Math.ceil((st.z - Date.now()) / 1000)); simpan(); tikTok(); }
    else if (a === 'mundur') { if (st.f === 'akhir') { st.i = L.length - 1; st.s = 0; sejak = Date.now(); } else if (st.s) st.s--; else st.i = Math.max(0, st.i - 1); st.h[st.i] = null; pergi('siap'); }
    else if (a === 'salin') { const F = isi.querySelector('form'), t = laporan(F, st.h.filter(x => x === 1).length, L.filter((_, i) => st.h[i] !== 1).map(x => x.nama)); if (!t) return; try { await navigator.clipboard.writeText(t); b.textContent = 'Tersalin ✓'; terkirim(); } catch { prompt('Salin laporan ini:', t); } }
  };
  const tandaSuara = () => { const b = q('[data-a=suara]'); b.setAttribute('aria-pressed', bersuara); b.setAttribute('aria-label', bersuara ? 'Suara menyala' : 'Suara mati'); };
  document.addEventListener('visibilitychange', lihat); addEventListener('pagehide', simpan);
  tandaSuara(); siapkanSuara(); jagaLayar(); if (st.z && st.z < Date.now()) { st.z = 0; if (st.f === 'waktu' || st.f === 'istirahat') st.f = 'siap'; }
  gambar(); tik = setInterval(tikTok, 200); return { tutup };
}
