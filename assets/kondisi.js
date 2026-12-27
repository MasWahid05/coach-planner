// Laporan atlet: kondisi sebelum latihan + rasa berat sesudah latihan. Tidak lewat server:
// pelatih mengirim tautan #/cek, atlet membalas lewat WhatsApp dengan tautan #/terima yang berisi laporannya.
// Disimpan di plan.lapor sebagai teks "tanggal|nama|k|43454|catatan" (kondisi) atau "tanggal|nama|s|7x90|catatan" (sesudah).
import * as E from './engine.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bersih = (s, n) => String(s ?? '').replace(/[|\s]+/g, ' ').trim().slice(0, n);
export const TANYA = [
  ['Tidur semalam', 'sangat kurang', 'nyenyak'], ['Badan', 'sangat lelah', 'segar'], ['Otot dan sendi', 'sakit sekali', 'tidak sakit'],
  ['Pikiran', 'tertekan', 'tenang'], ['Semangat latihan', 'tidak ada', 'tinggi']];
export const MAKS = 4000; // jaga ukuran dokumen tetap jauh di bawah batas 1 MB

const b64 = t => { let s = ''; new TextEncoder().encode(t).forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
export const encodeCek = plan => b64(JSON.stringify([1, plan.id, plan.title, plan.coach || '']));
export const decodeCek = s => { const [v, id, title, coach] = JSON.parse(unb64(s)); if (v !== 1 || !/^[\w-]{1,60}$/.test(id)) throw new Error('format'); return { id, title: bersih(title, 120), coach: bersih(coach, 60) }; };
export const encodeLapor = (id, r) => b64(JSON.stringify([1, id, r]));
export const decodeLapor = s => { const [v, id, r] = JSON.parse(unb64(s)); const x = baca(r); if (v !== 1 || !/^[\w-]{1,60}$/.test(id) || !x) throw new Error('format'); return { id, teks: x.teks, x }; };

// teks laporan → objek (null bila tidak sah)
export function baca(t) {
  const [d, n0, k, isi, c0] = String(t).split('|'), n = bersih(n0, 40), note = bersih(c0, 200);
  if (!/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d) || !n) return null;
  if (k === 'k' && /^[1-5]{5}$/.test(isi)) { const a = [...isi].map(Number); return { teks: [d, n, k, isi, note].join('|'), d, n, k, a, skor: Math.round((E.sum(a) - 5) / 20 * 100), note }; }
  const m = k === 's' && /^(10|[1-9])x(\d{1,3})$/.exec(isi); if (!m || +m[2] < 1 || +m[2] > 600) return null;
  return { teks: [d, n, k, isi, note].join('|'), d, n, k, rpe: +m[1], min: +m[2], beban: m[1] * m[2], note };
}
export const buat = ({ d, n, a, rpe, min, note }) => baca([d, bersih(n, 40), a ? 'k' : 's', a ? a.join('') : `${rpe}x${min}`, bersih(note, 200)].join('|'));
export const semua = plan => (plan.lapor || []).map(baca).filter(Boolean);
const kunci = x => `${x.d}|${x.n.toLowerCase()}|${x.k}`;
// gabungkan laporan baru; laporan terbaru dari atlet, tanggal, dan jenis yang sama menggantikan yang lama
export function gabung(plan, teks) {
  const m = new Map(semua(plan).map(x => [kunci(x), x])); let n = 0;
  teks.map(baca).filter(Boolean).forEach(x => { if (m.get(kunci(x))?.teks !== x.teks) n++; m.set(kunci(x), x); });
  const a = [...m.values()].sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : 0);
  plan.lapor = a.slice(-MAKS).map(x => x.teks); return n;
}
// ambil semua tautan laporan dari teks WhatsApp yang ditempel
export const cariLapor = t => [...String(t).matchAll(/#\/terima\/([\w-]+)/g)].map(m => { try { return decodeLapor(m[1]); } catch { return null; } }).filter(Boolean);

export const status = x => x.skor < 50 || x.a.includes(1) ? ['Perlu perhatian', 'high', 'Tanyakan keadaannya dan kurangi beban hari ini.'] : x.skor < 75 ? ['Cukup', 'sedang', 'Latihan sesuai rencana, jangan ditambah.'] : ['Baik', 'low', 'Latihan sesuai rencana.'];
export const hariIni = (plan, d = E.fmtISO(E.todayUTC())) => semua(plan).filter(x => x.k === 'k' && x.d === d).sort((p, q) => (q.a.includes(1) || q.skor < 50) - (p.a.includes(1) || p.skor < 50) || p.skor - q.skor);

// ---------- beban minggu = RPE × menit ----------
export function beban(plan, w, L = semua(plan)) {
  const l = plan.log?.[w]; if (+l?.rpe && +l?.menit) return Math.round(l.rpe * l.menit);
  const per = {}; L.forEach(x => { if (x.k === 's' && E.weekOfDate(plan, x.d) === w) per[x.n.toLowerCase()] = (per[x.n.toLowerCase()] || 0) + x.beban; });
  const v = Object.values(per); return v.length ? Math.round(E.sum(v) / v.length) : null;
}
export function tren(plan, w, L = semua(plan)) {
  const v = beban(plan, w, L), prev = [1, 2, 3, 4].map(k => w - k < 0 ? null : beban(plan, w - k, L)).filter(x => x !== null);
  if (v === null || prev.length < 2) return { v, avg: null };
  const avg = E.sum(prev) / prev.length, p = Math.round((v / avg - 1) * 100);
  return { v, avg: Math.round(avg), p, st: p > 50 ? ['Naik tajam', 'high', 'Beban naik jauh di atas kebiasaan atlet. Pertimbangkan meringankan minggu depan.'] : p > 30 ? ['Naik cepat', 'sedang', 'Pantau tidur dan nyeri otot atlet sebelum menambah beban lagi.'] : p < -30 ? ['Turun', 'low', 'Beban jauh di bawah kebiasaan. Wajar untuk minggu pemulihan atau menjelang lomba.'] : ['Wajar', 'low', 'Perubahan beban masih dekat dengan kebiasaan atlet.'] };
}

const chip = ([t, c]) => `<span class="cns cns-${c}">${t}</span>`;
const jawab = x => TANYA.map((q, i) => `${q[0]} ${x.a[i]}`).join(' · ');
const tglS = d => E.fmtShort(E.parseDate(d));
export function ringkasHTML(plan) {
  const h = hariIni(plan), p = h.filter(x => status(x)[1] === 'high').length;
  return `<div class="kd-mini"><span><b>Kondisi atlet hari ini:</b> ${h.length ? `${h.length} laporan${p ? ` · <b style="color:#c92a2a">${p} perlu perhatian</b>` : ' · tidak ada yang perlu perhatian'}` : 'belum ada laporan'}</span><button class="btn btn-ghost btn-sm" id="tokond">${h.length ? 'Lihat' : 'Minta laporan'}</button></div>`;
}
export function kondisiHTML(plan) {
  const L = semua(plan), h = hariIni(plan), nw = E.nowWeek(plan), w = E.clamp(nw, 0, plan.weeks - 1), T = tren(plan, w, L);
  const ws = Array.from({ length: Math.min(12, w + 1) }, (_, i) => w - Math.min(12, w + 1) + 1 + i), bs = ws.map(k => beban(plan, k, L)), mx = Math.max(1, ...bs.map(x => x || 0));
  const idx = new Map((plan.lapor || []).map((t, i) => [t, i]));
  return `<div class="panel"><div class="panel-head"><h2>Kondisi atlet hari ini</h2><button class="btn btn-primary btn-sm" id="minta">Minta laporan ke atlet</button></div>
    ${h.length ? `<div class="kd-list">${h.map(x => { const s = status(x); return `<div class="kd"><div><b>${esc(x.n)}</b> ${chip(s)}<small>${jawab(x)}</small>${x.note ? `<p>“${esc(x.note)}”</p>` : ''}</div><span>${s[2]}</span></div>`; }).join('')}</div>` : '<p class="tip" style="padding:14px 16px;margin:0">Belum ada laporan hari ini. Kirim satu tautan ke grup atlet. Mereka mengisi lima pertanyaan singkat tanpa mendaftar, lalu membalas lewat WhatsApp.</p>'}
    <details class="kd-tempel"><summary>Tempel laporan dari WhatsApp</summary><p class="tip">Ketuk tautan di pesan atlet untuk menyimpannya satu per satu, atau salin banyak pesan sekaligus dan tempel di sini.</p><textarea class="in" id="tempel" rows="4" aria-label="Pesan laporan atlet"></textarea><button class="btn btn-ghost btn-sm" id="simpant" style="margin-top:8px">Simpan laporan</button></details></div>
    <div class="panel"><div class="panel-head"><h2>Beban latihan mingguan</h2><span class="tip">Rasa berat (1–10) × menit latihan</span></div>
    <div class="wk-stats"><div><small>Minggu ${w + 1}${w === nw ? ' (berjalan)' : ''}</small><b>${T.v ?? '—'}</b></div><div><small>Rata-rata 4 minggu sebelumnya</small><b>${T.avg ?? '—'}</b></div><div><small>Perubahan</small><b>${T.avg === null ? '—' : (T.p > 0 ? '+' : '') + T.p + '%'}</b></div><div><small>Status</small><b>${T.st ? chip(T.st) : '—'}</b></div></div>
    ${bs.some(x => x) ? `<div class="kd-bars" role="img" aria-label="Beban ${ws.length} minggu terakhir">${ws.map((k, i) => `<div title="Minggu ${k + 1}: ${bs[i] ?? 'belum ada data'}"><i style="height:${Math.round((bs[i] || 0) / mx * 90)}px"></i><small>${k + 1}</small></div>`).join('')}</div>` : ''}
    <p class="tip" style="padding:10px 16px 14px;margin:0">${T.st ? T.st[2] + ' ' : 'Perbandingan muncul setelah ada catatan minggu ini dan minimal dua minggu sebelumnya. '}Angkanya dari laporan sesudah latihan, atau dari tab Catatan bila rasa berat dan lama latihan diisi. Ini panduan kasar; keputusan tetap di pelatih.</p></div>
    <div class="panel"><div class="panel-head"><h2>Riwayat laporan</h2><span class="tip">${L.length} laporan</span></div>${L.length ? `<div style="overflow-x:auto;max-height:60vh"><table class="prog"><thead><tr><th>Tanggal</th><th>Atlet</th><th>Laporan</th><th></th></tr></thead><tbody>${L.slice(-60).reverse().map(x => `<tr><td>${tglS(x.d)}</td><td><b>${esc(x.n)}</b></td><td>${x.k === 'k' ? `${chip(status(x))} <small>${jawab(x)}</small>` : `Sesudah latihan: rasa berat ${x.rpe}, ${x.min} menit (beban ${x.beban})`}${x.note ? `<br><small>“${esc(x.note)}”</small>` : ''}</td><td><button class="btn btn-ghost btn-icon" data-dell="${idx.get(x.teks) ?? -1}" aria-label="Hapus laporan ${esc(x.n)}">×</button></td></tr>`).join('')}</tbody></table></div>${L.length > 60 ? '<p class="tip" style="padding:8px 16px;margin:0">Menampilkan 60 laporan terbaru.</p>' : ''}` : '<p class="tip" style="padding:14px 16px;margin:0">Belum ada laporan.</p>'}</div>`;
}

// ---------- halaman atlet: isi laporan ----------
export function cekHTML(info, nama) {
  const skala = (name, n, lab) => `<div class="skala" style="--n:${n}">${Array.from({ length: n }, (_, i) => `<label><input type="radio" name="${name}" value="${i + 1}" aria-label="${lab} ${i + 1}"><span>${i + 1}</span></label>`).join('')}</div>`;
  return `<div class="page"><div class="wrap" style="max-width:560px"><span class="eyebrow">Laporan atlet</span><h1 style="font-size:1.6rem;margin-bottom:4px">${esc(info.title)}</h1>${info.coach ? `<p class="muted">Untuk pelatih ${esc(info.coach)}</p>` : ''}
    <form class="card" id="cekf" novalidate><div class="row"><label class="f"><span>Nama Anda</span><input class="in" name="n" maxlength="40" autocomplete="name" value="${esc(nama)}"></label><label class="f"><span>Tanggal</span><input class="in" type="date" name="d" value="${E.fmtISO(E.todayUTC())}" max="${E.fmtISO(E.todayUTC())}"></label></div>
    <div class="seg-toggle" role="group" aria-label="Jenis laporan"><button type="button" data-m="k" aria-pressed="true">Sebelum latihan</button><button type="button" data-m="s" aria-pressed="false">Sesudah latihan</button></div>
    <div id="mk">${TANYA.map(([q, a, b], i) => `<fieldset class="tanya"><legend>${q}</legend>${skala('q' + i, 5, q)}<div class="ujung"><span>${a}</span><span>${b}</span></div></fieldset>`).join('')}</div>
    <div id="ms" hidden><fieldset class="tanya"><legend>Seberapa berat latihan hari ini?</legend>${skala('rpe', 10, 'Rasa berat')}<div class="ujung"><span>sangat ringan</span><span>maksimal</span></div></fieldset><label class="f"><span>Lama latihan hari ini (menit)</span><input class="in" name="min" type="number" inputmode="numeric" min="1" max="600" placeholder="mis. 90"><span class="hint">Kalau latihan dua kali, jumlahkan.</span></label></div>
    <label class="f"><span>Catatan (opsional)</span><input class="in" name="note" maxlength="200" placeholder="mis. lutut kanan nyeri"></label>
    <button class="btn btn-primary" style="width:100%">Lanjut</button></form><div id="cekh"></div>
    <p class="small muted center" style="margin-top:14px">Laporan dikirim lewat WhatsApp Anda sendiri dan tidak disimpan di situs ini.</p></div></div>`;
}
export function teksLapor(x, url, sesi = '') { // url kosong = tautan program lama yang belum membawa id rencana
  return `Laporan ${x.k === 'k' ? 'kondisi' : 'sesudah latihan'} · ${x.n} · ${E.fmtLong(E.parseDate(x.d))}${sesi ? `\nSesi: ${sesi}` : ''}\n${x.k === 'k' ? jawab(x) : `Rasa berat ${x.rpe} dari 10 · ${x.min} menit`}${x.note ? `\nCatatan: ${x.note}` : ''}${url ? `\n\nUntuk pelatih, ketuk untuk menyimpan:\n${url}` : ''}`;
}
