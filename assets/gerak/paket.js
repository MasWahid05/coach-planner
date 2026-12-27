// Paket latihan siap pakai: susunan gerakan dari pustaka yang bisa dimasukkan ke satu sesi. Dimuat hanya saat dibutuhkan (lewat halaman.js).
// Baris isi: 'gerakan~alat | bagian sesi | dosis | usaha % | istirahat | petunjuk (kosong = petunjuk dari pustaka)'.
import { cari, namaVarian } from './gerak-data.js';

const P = (id, nama, jenis, menit, tingkat, alat, cocok, tujuan, isi) => ({ id, nama, jenis, menit, tingkat, alat, cocok: cocok.split(' '), tujuan, isi: isi.trim().split('\n').map(b => {
  const [g0, fase, dosis, int, rest, cue] = b.split('|').map(x => x.trim()), [gid, v = 'kosong'] = g0.split('~'), g = cari[gid];
  return { id: gid, fase, latihan: namaVarian(g, v, 'biasa'), dosis, int: +int, rest, cue: cue || g.c.replace(/\.$/, '') };
}) });
const LARI = 'sprint endurance', SEMUA = 'sprint endurance renang permainan beladiri raket';

export const PAKET = [
  P('panas-sprint', 'Pemanasan sprint', 'Pemanasan', 15, 'Semua tingkat', 'Tanpa alat', 'sprint permainan', 'Menyiapkan otot dan teknik lari sebelum latihan kecepatan.', `
jogging | Pemanasan | 4 mnt | 50 | —
ayundepan | Pemanasan | 10 per kaki | 50 | —
greateststretch | Pemanasan | 4 per sisi | 50 | —
askip | Pemanasan | 2 × 20 m | 60 | Jalan balik
bskip | Pemanasan | 2 × 20 m | 60 | Jalan balik
highknee | Pemanasan | 2 × 20 m | 70 | Jalan balik
akselerasi | Pemanasan | 3 × 30 m | 80 | 60 dtk | Naikkan kecepatan bertahap di tiap ulangan, belum maksimal`),
  P('panas-lapangan', 'Pemanasan permainan dan raket', 'Pemanasan', 10, 'Semua tingkat', 'Tanpa alat', 'permainan raket beladiri', 'Menyiapkan pinggul, bahu, dan gerak ke segala arah.', `
jogging | Pemanasan | 3 mnt | 50 | —
putarlengan | Pemanasan | 10 kali | 50 | —
ayunsamping | Pemanasan | 10 per kaki | 50 | —
shuffle | Pemanasan | 2 × 10 m | 60 | Jalan balik
carioca | Pemanasan | 2 × 10 m | 60 | Jalan balik
backpedal | Pemanasan | 2 × 10 m | 60 | Jalan balik
splitstep | Pemanasan | 2 × 10 dtk | 75 | 30 dtk`),
  P('dingin', 'Pendinginan dan peregangan', 'Pendinginan', 10, 'Semua tingkat', 'Tanpa alat', SEMUA, 'Menurunkan denyut perlahan dan meregangkan otot yang baru dipakai.', `
jalancepat | Pendinginan | 3 mnt | 30 | — | Jalan santai, atur napas sampai tenang
hamstringduduk | Pendinginan | 2 × 30 dtk | 30 | —
quadberdiri | Pendinginan | 30 dtk per kaki | 30 | —
betisdinding | Pendinginan | 30 dtk per kaki | 30 | —
hipflexor | Pendinginan | 30 dtk per kaki | 30 | —
figure4 | Pendinginan | 30 dtk per kaki | 30 | —
childpose | Pendinginan | 45 dtk | 30 | —`),
  P('power-tungkai', 'Power tungkai', 'Power', 35, 'Menengah', 'Kotak lompat', 'sprint permainan raket beladiri', 'Meningkatkan daya ledak kaki. Lakukan setelah pemanasan, saat badan masih segar.', `
pogo | Plyometrik | 3 × 10 | 75 | 60 dtk
cmj | Power | 4 × 4 | 95 | 2 mnt
broadjump | Power | 3 × 4 | 95 | 2 mnt
boxjump | Power | 3 × 4 | 90 | 2 mnt | Mendarat lembut di tengah kotak, turun dengan melangkah
skater | Power | 3 × 5 per sisi | 85 | 90 dtk`),
  P('power-badan-atas', 'Power badan atas bola medicine', 'Power', 25, 'Menengah', 'Bola medicine', 'raket permainan beladiri renang', 'Menyalurkan tenaga dari kaki dan pinggul ke lengan.', `
chestpass | Power | 3 × 6 | 85 | 90 dtk
overheadthrow | Power | 3 × 6 | 85 | 90 dtk
rotasilempar | Power | 3 × 6 per sisi | 85 | 90 dtk
slam | Power | 3 × 8 | 85 | 90 dtk`),
  P('kuat-tanpa-alat', 'Kekuatan tanpa alat', 'Kekuatan', 30, 'Pemula', 'Tanpa alat', SEMUA, 'Melatih kekuatan seluruh tubuh, bisa dilakukan di rumah atau di lapangan.', `
squat | Kekuatan | 3 × 15 | 60 | 60 dtk
pushup | Kekuatan | 3 × 10 | 65 | 60 dtk | Badan lurus, dada mendekati lantai. Bila belum kuat, lutut boleh menumpu
lungemundur | Kekuatan | 3 × 8 per kaki | 65 | 60 dtk
glutebridgesatu | Kekuatan | 3 × 8 per kaki | 60 | 45 dtk
superman | Kekuatan | 3 × 12 | 60 | 30 dtk
plank | Core | 3 × 30 dtk | 60 | 30 dtk`),
  P('kuat-dumbel', 'Kekuatan dasar dengan dumbel', 'Kekuatan', 35, 'Menengah', 'Dumbel, bangku', SEMUA, 'Membangun kekuatan dasar seluruh tubuh di fase persiapan.', `
squat~dumbel | Kekuatan | 3 × 10 | 70 | 90 dtk
rdl~dumbel | Kekuatan | 3 × 10 | 70 | 90 dtk
floorpress~dumbel | Kekuatan | 3 × 10 | 70 | 90 dtk
rowsatu~dumbelsatu | Kekuatan | 3 × 10 per lengan | 70 | 60 dtk
overheadpress~dumbel | Kekuatan | 3 × 8 | 70 | 90 dtk
calfraise~dumbel | Kekuatan | 3 × 15 | 65 | 45 dtk`),
  P('cegah-lutut', 'Pencegahan cedera lutut dan hamstring', 'Pencegahan cedera', 20, 'Semua tingkat', 'Matras', 'sprint endurance permainan raket beladiri', 'Menguatkan hamstring, bokong, dan kendali lutut. Cukup dua kali seminggu.', `
satukaki | Penguatan | 2 × 30 dtk per kaki | 50 | 15 dtk
glutebridgesatu | Penguatan | 2 × 10 per kaki | 60 | 45 dtk
splitsquat | Penguatan | 2 × 8 per kaki | 65 | 60 dtk
nordic | Penguatan | 2 × 5 | 80 | 90 dtk | Turun sepelan mungkin, badan lurus. Pemula mulai dari 3 ulangan
sideplank | Core | 2 × 20 dtk per sisi | 60 | 30 dtk
hopstick | Koordinasi | 2 × 5 per kaki | 65 | 60 dtk | Mendarat satu kaki, diam dua detik, lutut tidak masuk ke dalam`),
  P('cegah-bahu', 'Pencegahan cedera bahu', 'Pencegahan cedera', 15, 'Semua tingkat', 'Karet resistansi', 'renang raket permainan beladiri', 'Menguatkan otot kecil bahu untuk perenang, pelempar, dan pemain raket.', `
pullapart | Bahu | 2 × 15 | 50 | 45 dtk
rotasiluar | Bahu | 2 × 12 per lengan | 50 | 45 dtk
facepull | Bahu | 2 × 12 | 55 | 45 dtk
yraise | Bahu | 2 × 10 | 50 | 45 dtk
shouldertap | Core | 2 × 8 per sisi | 60 | 45 dtk`),
  P('inti', 'Otot inti', 'Otot inti', 10, 'Pemula', 'Matras', SEMUA, 'Menguatkan perut, pinggang, dan panggul. Cocok di akhir sesi.', `
deadbug | Core | 2 × 6 per sisi | 55 | 20 dtk
plank | Core | 2 × 30 dtk | 60 | 20 dtk
birddog | Core | 2 × 6 per sisi | 55 | 20 dtk
sideplank | Core | 2 × 20 dtk per sisi | 60 | 20 dtk
bicycle | Core | 2 × 10 per sisi | 65 | 20 dtk`),
  P('lincah', 'Kelincahan ladder dan kerucut', 'Kelincahan', 25, 'Menengah', 'Ladder, kerucut', 'permainan raket beladiri', 'Melatih langkah cepat, lalu mengubah arah dengan tenaga penuh.', `
laddersatu | Kelincahan | 2 × 5 m | 75 | 45 dtk
ladderinout | Kelincahan | 2 × 5 m | 75 | 45 dtk
icky | Kelincahan | 2 × 5 m | 80 | 45 dtk
shuffle | Kelincahan | 4 × 10 m | 85 | 60 dtk
zigzag | Kelincahan | 4 × 20 m | 90 | 90 dtk
shuttle | Kelincahan | 4 × 20 m | 95 | 2 mnt`),
  P('akselerasi', 'Akselerasi dan start', 'Kecepatan', 35, 'Menengah', 'Dinding atau pagar', 'sprint permainan', 'Memperbaiki dorongan di langkah awal. Lakukan setelah pemanasan, istirahat penuh.', `
walldrill | Teknik | 3 × 10 dtk | 75 | 45 dtk
akselerasi | Inti — akselerasi | 4 × 20 m | 95 | 2 mnt
startjongkok | Inti — start | 4 × 20 m | 95 | 3 mnt
sprint | Inti — sprint | 2 × 40 m | 97 | 4 mnt`),
];

// Pemanasan masuk di awal sesi, pendinginan di akhir, lainnya sebelum pendinginan yang sudah ada. Baris lama tidak diubah.
export const barisPaket = p => p.isi.map(({ fase, latihan, dosis, int, rest, cue }) => ({ fase, latihan, dosis, int, rest, cue }));
export function masukkan(items, p) {
  let i = items.length; if (p.jenis === 'Pemanasan') i = 0; else if (p.jenis !== 'Pendinginan') while (i > 0 && /pendingin/i.test(items[i - 1].fase || '')) i--;
  items.splice(i, 0, ...barisPaket(p)); return i;
}
export const untukCabang = sport => [...PAKET].sort((a, b) => b.cocok.includes(sport) - a.cocok.includes(sport));
