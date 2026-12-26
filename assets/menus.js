// Menu harian per cabang olahraga dan per fase (contoh awal, bebas diubah pelatih).
// Tiap sesi: [judul, hari, ...'fase|latihan|dosis|usaha %|istirahat|petunjuk']; pemanasan & pendinginan ditambahkan otomatis.
const LARI = ['Pemanasan|Jogging, mobilitas dinamis, drill A-skip/B-skip|15–20 mnt|55|—|Naikkan suhu tubuh bertahap', 'Pendinginan|Jogging ringan + peregangan|10–15 mnt|30|—|Napas tenang, denyut turun'];
const AIR = ['Pemanasan|Renang campuran + drill|600–800 m|55|—|Teknik rileks, kayuhan panjang', 'Pendinginan|Renang ringan|300 m|40|—|Kayuhan panjang'];
const BOLA = ['Pemanasan|Jogging, mobilitas dinamis, passing ringan|15 mnt|55|—|Libatkan bola sejak awal', 'Pendinginan|Jogging ringan + peregangan|10 mnt|30|—|Evaluasi singkat bersama tim'];
const LAGA = ['Pemanasan|Lompat tali, mobilitas panggul, shadow ringan|15 mnt|55|—|Buka panggul dan bahu', 'Pendinginan|Peregangan statis + napas|10 mnt|30|—|Tahan 20–30 detik'];
const RKT = ['Pemanasan|Jogging, mobilitas bahu, shadow footwork|15 mnt|55|—|Aktifkan bahu dan ankle', 'Pendinginan|Peregangan bahu, pinggul, betis|10 mnt|30|—|Tahan 20–30 detik'];
const UM = ['Pemanasan|Jogging + mobilitas dinamis|15 mnt|55|—|Naikkan suhu tubuh bertahap', 'Pendinginan|Jogging ringan + peregangan|10 mnt|30|—|Napas tenang'];

const M = {
  sprint: { w: LARI,
    PU: [
      ['Kekuatan dasar & koordinasi', 'Senin', 'Teknik|A-march, A-skip, ankling|3 × 20 m|60|60 dtk|Kontak di bawah pinggul', 'Inti — lari|Lari progresif di rumput|6 × 60 m|70|Jalan balik|Naikkan kecepatan bertahap', 'Kekuatan|Squat, lunge, push-up (beban ringan)|3 × 12|60|60–90 dtk|Gerak penuh dan terkontrol', 'Core|Plank depan & samping|3 × 30 dtk|60|30 dtk|Panggul sejajar'],
      ['Daya tahan aerobik ringan', 'Selasa', 'Inti — tempo|Extensive tempo di rumput|8 × 100 m|65|Jalan 100 m|Ritme halus, bukan adu cepat', 'Penguatan|Calf raise & jembatan panggul|3 × 15|60|45 dtk|Kuatkan betis dan hamstring', 'Mobilitas|Peregangan dinamis panggul & ankle|10 mnt|40|—|Rentang gerak penuh'],
      ['Koordinasi lari & lompat dasar', 'Rabu', 'Teknik|Lari melewati gawang rendah|5 × 6 gawang|65|60 dtk|Lutut naik, badan tegak', 'Inti — akselerasi|Start berdiri|5 × 20 m|75|2 mnt|Condong dari ankle, bukan pinggang', 'Lompat|Skipping & pogo hops rendah|3 × 15|60|60 dtk|Pantulan ringan'],
      ['Sirkuit stabilisasi', 'Sabtu', 'Inti — sirkuit|6 pos: squat, push-up, step-up, core, lompat tali, band|3 putaran × 40 dtk|65|20 dtk antarpos|Jaga bentuk gerak', 'Inti — lari|Fartlek ringan|10 mnt|65|—|1 mnt sedang, 1 mnt santai']],
    PK: [
      ['Akselerasi & kekuatan', 'Senin', 'Teknik|A-skip & wall drill|3 × 20 m|80|60 dtk|Dorong tanah ke belakang', 'Inti — akselerasi|Start 3 titik|5 × 30 m|90|3 mnt|3 langkah awal kuat', 'Inti — akselerasi|Lari menanjak atau tarik beban ringan|4 × 20 m|90|3 mnt|Sudut badan terjaga', 'Kekuatan|Back squat / trap bar deadlift|4 × 5|82|3 mnt|Teknik benar sebelum beban'],
      ['Tempo & penguatan hamstring', 'Selasa', 'Inti — tempo|Extensive tempo|8 × 150 m|70|Jalan 100 m|Ritme stabil', 'Penguatan|Nordic hamstring curl|3 × 5|75|2 mnt|Turun perlahan', 'Core|Copenhagen plank|3 × 20 dtk|65|45 dtk|Panggul tetap lurus'],
      ['Transisi ke kecepatan & plyometrik', 'Rabu', 'Teknik|Dribble run ankle ke lutut|3 × 30 m|80|90 dtk|Putaran kaki melingkar', 'Inti — kecepatan|Build-up sprint|5 × 50 m|90|4 mnt|Bahu dan rahang rileks', 'Plyometrik|Bounding & hurdle hop rendah|4 × 6|85|2 mnt|Kontak tanah singkat'],
      ['Daya tahan kekuatan', 'Sabtu', 'Inti — lari|Lari 150 m terkendali|5 × 150 m|80|4 mnt|Postur tetap saat lelah', 'Power|Lempar bola medicine ke depan|4 × 6|80|90 dtk|Tenaga dari panggul']],
    PRA: [
      ['Block start & power', 'Senin', 'Inti — start|Block start dengan aba-aba|5 × 30 m|97|4–5 mnt|Reaksi cepat, dorong dua kaki', 'Kekuatan|Squat cepat beban sedang|4 × 3|80|3 mnt|Angkat secepat mungkin', 'Power|Lompat box|4 × 4|90|2 mnt|Mendarat lembut'],
      ['Pemulihan aktif', 'Selasa', 'Inti — tempo|Tempo ringan di rumput|6 × 100 m|65|Jalan 100 m|Rileks', 'Mobilitas|Foam rolling & mobilitas panggul|15 mnt|35|—|Fokus area kaku'],
      ['Kecepatan maksimal', 'Rabu', 'Inti — max speed|Flying 20 m (awalan 25 m)|4 × 20 m|100|5–6 mnt|Tegak, langkah ringan', 'Inti — max speed|Sprint-float-sprint 20-20-20|2 × 60 m|95|6 mnt|Ubah ritme sambil rileks', 'Plyometrik|Hurdle hop reaktif|3 × 5|95|2 mnt|Pantulan cepat'],
      ['Speed endurance', 'Sabtu', 'Inti — speed end.|Sprint 80 – 100 – 120 m|3 repetisi|93|6–8 mnt|Pertahankan frekuensi langkah', 'Model lomba|Simulasi pemanasan & start lomba|1 rangkaian|85|—|Ikuti urutan hari lomba']],
    KOM: [
      ['Start tajam, volume rendah', 'Senin', 'Inti — start|Block start|4 × 20–30 m|97|5 mnt|Kualitas, berhenti bila melambat', 'Kekuatan|Squat cepat (pemeliharaan)|2 × 3|75|3 mnt|Tidak sampai lelah'],
      ['Pemulihan aktif', 'Selasa', 'Inti|Jogging ringan & mobilitas|20 mnt|45|—|Badan terasa segar', 'Mental|Visualisasi lomba|5 mnt|30|—|Bayangkan start sampai finis'],
      ['Kecepatan spesifik lomba', 'Rabu', 'Inti — kecepatan|Flying 20 m|3 × 20 m|98|6 mnt|Rileks pada kecepatan tinggi', 'Model lomba|Lari 60 m dengan aba-aba|1–2 repetisi|97|8 mnt|Seperti hari lomba'],
      ['Aktivasi atau uji coba', 'Sabtu', 'Inti|Stride|4 × 50 m|85|2 mnt|Ringan dan cepat', 'Taktik|Bahas pembagian fase lari|10 mnt|30|—|Start, akselerasi, pertahankan']],
    TR: [
      ['Aktif rekreatif', 'Senin', 'Inti|Sepeda, renang, atau permainan santai|30 mnt|50|—|Bersenang-senang', 'Mobilitas|Peregangan seluruh tubuh|15 mnt|30|—|Tanpa memaksa'],
      ['Evaluasi & kebugaran ringan', 'Sabtu', 'Inti|Jogging ringan|20 mnt|50|—|Bisa sambil mengobrol', 'Evaluasi|Bahas catatan musim ini|15 mnt|20|—|Apa yang berhasil dan perlu diubah']] },

  endurance: { w: LARI,
    PU: [
      ['Lari dasar & kekuatan', 'Senin', 'Inti — aerobik|Lari santai|35–45 mnt|65|—|Masih bisa berbicara', 'Kekuatan|Squat, lunge, step-up|3 × 12|60|60 dtk|Lutut searah jari kaki', 'Core|Plank & side plank|3 × 30 dtk|60|30 dtk|Badan lurus'],
      ['Ekonomi lari', 'Rabu', 'Teknik|Drill A-skip, high knee, butt kick|3 × 30 m|65|45 dtk|Langkah ringan', 'Inti — aerobik|Lari stabil|30 mnt|68|—|Kecepatan rata', 'Inti — stride|Stride|6 × 80 m|75|Jalan balik|Cepat tetapi rileks'],
      ['Lari jauh', 'Sabtu', 'Inti — long run|Lari jauh santai|60–75 mnt|65|—|Tambah durasi bertahap', 'Penguatan|Calf raise|3 × 15|55|45 dtk|Naik-turun penuh']],
    PK: [
      ['Ambang laktat', 'Senin', 'Inti — ambang|Lari ambang|4 × 6 mnt|85|90 dtk jogging|Berat tetapi terkendali', 'Kekuatan|Single-leg squat & deadlift|3 × 8|72|90 dtk|Seimbang kanan dan kiri'],
      ['Bukit & kekuatan lari', 'Rabu', 'Inti — bukit|Lari menanjak|8 × 45 dtk|88|Turun jogging|Badan sedikit condong', 'Inti — aerobik|Lari stabil|20 mnt|68|—|Pulihkan ritme'],
      ['Lari jauh progresif', 'Sabtu', 'Inti — long run|Lari jauh, 15 mnt akhir lebih cepat|70–85 mnt|72|—|Minum tiap 20 mnt']],
    PRA: [
      ['Interval VO2max', 'Senin', 'Inti — interval|Interval 800 m|5 × 800 m|93|2–3 mnt jogging|Waktu tiap ulangan stabil', 'Core|Core dinamis|10 mnt|60|30 dtk|Panggul stabil'],
      ['Kecepatan lomba', 'Rabu', 'Inti — race pace|Interval 400 m kecepatan lomba|8 × 400 m|92|90 dtk|Hafalkan rasa pace', 'Inti — stride|Stride|4 × 100 m|85|Jalan balik|Langkah cepat'],
      ['Tempo panjang', 'Sabtu', 'Inti — tempo|Lari tempo|25–30 mnt|85|—|Pace rata', 'Inti — aerobik|Lari santai|20 mnt|65|—|Turunkan denyut']],
    KOM: [
      ['Race pace singkat', 'Senin', 'Inti — race pace|Interval 300–400 m|5 × 400 m|94|2 mnt|Selesai dalam keadaan segar', 'Kekuatan|Kekuatan pemeliharaan|2 × 6|70|2 mnt|Ringan'],
      ['Kick finis', 'Rabu', 'Inti — kick|Sprint 150 m akhir|5 × 150 m|95|3 mnt|Ganti gigi di akhir', 'Taktik|Latihan posisi & menyalip|10 mnt|75|—|Baca gerakan lawan'],
      ['Aktivasi atau uji coba', 'Sabtu', 'Inti|Lari ringan + stride|20 mnt + 4 × 80 m|70|—|Ringan dan percaya diri']],
    TR: [
      ['Aerobik lintas olahraga', 'Senin', 'Inti|Sepeda atau renang santai|30–40 mnt|50|—|Istirahatkan kaki dari benturan'],
      ['Lari bebas & evaluasi', 'Sabtu', 'Inti|Lari santai tanpa target|25 mnt|50|—|Nikmati rutenya', 'Evaluasi|Bahas catatan musim ini|15 mnt|20|—|Tentukan fokus berikutnya']] },

  renang: { w: AIR,
    PU: [
      ['Aerobik dasar & teknik', 'Selasa', 'Teknik|Drill catch-up & streamline|8 × 50 m|60|20 dtk|Tubuh lurus di air', 'Inti — aerobik|Renang gaya utama A1–A2|6 × 200 m|65|20 dtk|Napas teratur', 'Darat|Core & band bahu|15 mnt|55|30 dtk|Bahu stabil'],
      ['Kick & pull', 'Kamis', 'Inti — kick|Kick dengan papan|8 × 50 m|68|20 dtk|Tendangan dari pinggul', 'Inti — pull|Pull dengan pull buoy|6 × 100 m|65|20 dtk|Siku tinggi', 'Teknik|Pembalikan dasar|10 kali|60|30 dtk|Dorongan streamline'],
      ['Empat gaya', 'Sabtu', 'Inti — aerobik|Gaya ganti|8 × 100 m|68|20 dtk|Teknik rapi tiap gaya', 'Inti — aerobik|Renang jauh tanpa henti|600 m|65|—|Jumlah kayuhan stabil']],
    PK: [
      ['Ambang laktat', 'Selasa', 'Inti — ambang|Gaya utama pada ambang|8 × 200 m|85|20 dtk|Waktu tiap ulangan rata', 'Inti — kecepatan|Sprint pendek|6 × 25 m|92|40 dtk|Kayuhan cepat dan rapi', 'Darat|Pull-up, squat, core|3 × 8|75|90 dtk|Gerak penuh'],
      ['Sprint pendek & start', 'Kamis', 'Teknik|Start sampai 15 m|6 × 15 m|88|1 mnt|Masuk air satu titik', 'Inti — kecepatan|Sprint gaya utama|10 × 50 m|88|45 dtk|Jaga panjang kayuhan', 'Inti — kick|Kick cepat|6 × 25 m|85|30 dtk|Tendangan rapat'],
      ['Aerobik campuran', 'Sabtu', 'Inti — aerobik|Renang progresif|5 × 300 m|75|30 dtk|Tiap 100 m makin cepat', 'Teknik|Turn cepat|8 kali|80|30 dtk|Putaran rapat']],
    PRA: [
      ['VO2max', 'Selasa', 'Inti — VO2max|Gaya utama|6 × 100 m|93|1–2 mnt|Kuat sampai sentuhan akhir', 'Inti — kick|Underwater kick|8 × 15 m|88|30 dtk|Streamline ketat'],
      ['Race pace, start & turn', 'Kamis', 'Teknik|Start dari balok|6 × 15 m|95|1 mnt|Reaksi cepat', 'Inti — race pace|50 m pada target lomba|8 × 50 m|95|1 mnt|Hitung kayuhan', 'Teknik|Turn + 10 m bawah air|6 kali|90|45 dtk|Dorongan kuat'],
      ['Simulasi lomba', 'Sabtu', 'Inti — time trial|Nomor utama|1–2 kali|97|10 mnt|Pakai rencana split', 'Inti — aerobik|Renang pemulihan|400 m|55|—|Lepaskan ketegangan']],
    KOM: [
      ['Kecepatan tajam', 'Selasa', 'Inti — kecepatan|Sprint 25 m|6 × 25 m|97|1 mnt|Berhenti sebelum teknik rusak', 'Inti — aerobik|Renang ringan|600 m|55|—|Rasakan air'],
      ['Start, turn & finis', 'Kamis', 'Teknik|Start & finis lomba|4 × 25 m|95|2 mnt|Sentuhan akhir tanpa napas', 'Inti — race pace|50 m pace lomba|3 × 50 m|95|2 mnt|Tenang dan tepat'],
      ['Aktivasi atau uji coba', 'Sabtu', 'Inti|Renang ringan + 4 sprint 15 m|800 m|65|—|Badan segar', 'Taktik|Bahas split & strategi|10 mnt|30|—|Satu rencana sederhana']],
    TR: [
      ['Bermain air', 'Selasa', 'Inti|Polo air atau permainan air|30 mnt|50|—|Bersenang-senang'],
      ['Renang bebas & evaluasi', 'Sabtu', 'Inti|Renang santai gaya bebas pilih|600 m|45|—|Tanpa target waktu', 'Evaluasi|Bahas catatan musim ini|15 mnt|20|—|Tentukan fokus berikutnya']] },

  permainan: { w: BOLA,
    PU: [
      ['Teknik dasar & kekuatan', 'Senin', 'Teknik|Passing & kontrol berpasangan|4 × 4 mnt|60|1 mnt|Sentuhan pertama terarah', 'Kekuatan|Squat, push-up, lunge|3 × 12|60|60 dtk|Gerak terkontrol', 'Core|Plank & jembatan panggul|3 × 30 dtk|60|30 dtk|Panggul stabil'],
      ['Daya tahan dengan bola', 'Rabu', 'Inti — aerobik|Sirkuit dribel & lari|4 × 5 mnt|70|2 mnt|Kepala tetap terangkat', 'Teknik|Teknik individu sesuai posisi|15 mnt|60|—|Banyak pengulangan benar'],
      ['Permainan kecil', 'Sabtu', 'Inti — game|Permainan 4 lawan 4|4 × 5 mnt|72|2 mnt|Semua ikut bergerak', 'Koordinasi|Agility ladder|6 repetisi|65|45 dtk|Kaki ringan']],
    PK: [
      ['Kekuatan & taktik unit', 'Senin', 'Kekuatan|Squat & hip hinge|4 × 6|80|2–3 mnt|Teknik sebelum beban', 'Taktik|Kerja sama lini / unit|3 × 8 mnt|78|2 mnt|Jarak antarpemain rapat', 'Teknik|Teknik di bawah tekanan|10 mnt|75|—|Ambil keputusan cepat'],
      ['Akselerasi & kelincahan', 'Rabu', 'Inti — agility|Sprint ubah arah 5-10-5|6 repetisi|90|90 dtk|Turunkan badan saat berbelok', 'Inti — interval|Lari 15 dtk cepat, 15 dtk pelan|2 × 6 mnt|85|3 mnt|Ulangan tetap cepat', 'Lompat|Lompat ke samping & mendarat|3 × 6|78|60 dtk|Lutut tidak masuk ke dalam'],
      ['Game terarah', 'Sabtu', 'Inti — game|Permainan 5 lawan 5 dengan aturan|4 × 6 mnt|82|2 mnt|Aturan sesuai fokus minggu ini']],
    PRA: [
      ['Power & taktik tim', 'Senin', 'Power|Lompat box & lempar bola medicine|4 × 5|88|2 mnt|Gerak meledak', 'Taktik|Serangan dan pertahanan tim|3 × 10 mnt|82|2 mnt|Komunikasi jelas'],
      ['Sprint berulang', 'Rabu', 'Inti — sprint|Repeated sprint 25 m|2 × 6 repetisi|95|20 dtk / 4 mnt|Jaga kualitas', 'Taktik|Transisi menyerang ke bertahan|3 × 6 mnt|85|2 mnt|Reaksi 3 detik pertama'],
      ['Simulasi pertandingan', 'Sabtu', 'Inti — game|Permainan penuh|2 babak singkat|88|5 mnt|Terapkan rencana tim', 'Taktik|Bola mati|10 mnt|70|—|Peran tiap pemain jelas']],
    KOM: [
      ['Strategi lawan & aktivasi', 'Senin', 'Taktik|Rencana melawan tim berikutnya|20 mnt|70|—|Dua atau tiga pesan utama', 'Kekuatan|Kekuatan pemeliharaan|2 × 5|75|2 mnt|Tidak sampai lelah'],
      ['Tajam & singkat', 'Rabu', 'Inti — sprint|Sprint reaksi 10–15 m|6 repetisi|95|90 dtk|Cepat dan segar', 'Inti — game|Permainan kecil intens|3 × 4 mnt|88|2 mnt|Tempo pertandingan', 'Taktik|Bola mati|10 mnt|65|—|Ulangi yang akan dipakai'],
      ['Pertandingan / aktivasi', 'Sabtu', 'Inti|Pertandingan atau aktivasi ringan|20–30 mnt|75|—|Sesuaikan jadwal lomba', 'Pemulihan|Minum, makan, peregangan|15 mnt|30|—|Mulai segera setelah selesai']],
    TR: [
      ['Olahraga rekreasi', 'Senin', 'Inti|Olahraga lain yang disukai|30 mnt|50|—|Lepas dari rutinitas'],
      ['Main santai & evaluasi', 'Sabtu', 'Inti|Permainan bebas|25 mnt|50|—|Bersenang-senang', 'Evaluasi|Bahas catatan musim ini|15 mnt|20|—|Dengarkan masukan pemain']] },

  beladiri: { w: LAGA,
    PU: [
      ['Teknik dasar & kekuatan', 'Senin', 'Teknik|Kuda-kuda, langkah, pukulan & tendangan dasar|5 × 3 mnt|60|1 mnt|Bentuk benar sebelum cepat', 'Kekuatan|Squat, push-up, tarik beban|3 × 12|60|60 dtk|Gerak penuh', 'Core|Plank & rotasi badan|3 × 30 dtk|60|30 dtk|Badan stabil'],
      ['Aerobik & kelentukan', 'Rabu', 'Inti — aerobik|Lari atau lompat tali|20–25 mnt|65|—|Ritme stabil', 'Kelentukan|Peregangan panggul & hamstring|15 mnt|45|—|Tanpa memantul'],
      ['Pengulangan teknik', 'Sabtu', 'Teknik|Teknik ke target (pad)|5 × 2 mnt|68|1 mnt|Kembali ke posisi siap', 'Koordinasi|Langkah & perubahan arah|6 repetisi|60|45 dtk|Kaki ringan']],
    PK: [
      ['Kekuatan & kombinasi', 'Senin', 'Kekuatan|Squat, tarik, dorong|4 × 6|80|2–3 mnt|Naikkan beban bertahap', 'Teknik|Kombinasi 2–3 gerakan|5 × 2 mnt|78|1 mnt|Rangkaian mengalir'],
      ['Kecepatan gerak', 'Rabu', 'Inti — kecepatan|Serangan cepat ke pad|8 × 10 dtk|90|50 dtk|Cepat lalu rileks', 'Power|Lompat & lempar bola medicine|4 × 5|85|90 dtk|Tenaga dari kaki', 'Kelincahan|Masuk-keluar jarak|6 × 20 dtk|82|40 dtk|Jaga jarak aman'],
      ['Sparring terarah', 'Sabtu', 'Inti — sparring|Sparring dengan tugas tertentu|5 × 2 mnt|80|1 mnt|Satu fokus tiap ronde, pakai pelindung']],
    PRA: [
      ['Power eksplosif', 'Senin', 'Power|Squat jump & lempar bola medicine|4 × 4|90|2 mnt|Ledakan penuh', 'Teknik|Teknik andalan bertempo lomba|6 × 1 mnt|88|1 mnt|Masuk, poin, keluar'],
      ['Daya tahan ronde', 'Rabu', 'Inti — anaerobik|Pad work intens|4 × 2 mnt|93|1 mnt|Jaga teknik saat lelah', 'Reaksi|Respons aba-aba pelatih|6 × 20 dtk|88|40 dtk|Mata pada bahu lawan'],
      ['Simulasi pertandingan', 'Sabtu', 'Inti — sparring|Sparring aturan resmi|3 ronde|90|1 mnt|Kelola poin dan waktu, pakai pelindung', 'Taktik|Evaluasi video / catatan|10 mnt|30|—|Satu perbaikan utama']],
    KOM: [
      ['Kecepatan & taktik', 'Senin', 'Inti — kecepatan|Serangan andalan|6 × 8 dtk|95|60 dtk|Segar dan tajam', 'Taktik|Rencana melawan tipe lawan|15 mnt|65|—|Rencana A dan B'],
      ['Ronde pendek', 'Rabu', 'Inti — ronde|Pad work tempo lomba|3 × 90 dtk|92|90 dtk|Napas terkendali', 'Mental|Visualisasi pertandingan|5 mnt|30|—|Bayangkan masuk arena'],
      ['Aktivasi atau pertandingan', 'Sabtu', 'Inti|Shadow ringan + teknik andalan|15 mnt|70|—|Tanpa benturan berat']],
    TR: [
      ['Aktif rekreatif', 'Senin', 'Inti|Renang, sepeda, atau permainan|30 mnt|50|—|Pulihkan badan'],
      ['Kelentukan & evaluasi', 'Sabtu', 'Kelentukan|Peregangan menyeluruh|20 mnt|35|—|Tanpa memaksa', 'Evaluasi|Bahas catatan musim ini|15 mnt|20|—|Tentukan fokus berikutnya']] },

  raket: { w: RKT,
    PU: [
      ['Teknik pukulan & kekuatan', 'Senin', 'Teknik|Pukulan dasar dengan umpan|5 × 4 mnt|60|1 mnt|Titik kontak di depan badan', 'Kekuatan|Squat, lunge, push-up|3 × 12|60|60 dtk|Gerak terkontrol', 'Bahu|Rotasi bahu dengan band|3 × 15|50|45 dtk|Pelan dan stabil'],
      ['Footwork dasar', 'Rabu', 'Inti — footwork|Shadow 6 titik|6 × 40 dtk|68|40 dtk|Selalu kembali ke tengah', 'Inti — aerobik|Lari atau lompat tali|15–20 mnt|65|—|Ritme stabil'],
      ['Rally kontrol', 'Sabtu', 'Inti — rally|Rally panjang terkontrol|5 × 4 mnt|68|1 mnt|Kejar konsistensi', 'Teknik|Servis & pengembalian|40 bola|60|—|Arah sebelum kecepatan']],
    PK: [
      ['Kekuatan & pola pukulan', 'Senin', 'Kekuatan|Squat satu kaki & tarik beban|4 × 6|80|2 mnt|Seimbang kanan dan kiri', 'Teknik|Pola 2–3 pukulan|6 × 3 mnt|78|1 mnt|Bola berikutnya sudah direncanakan'],
      ['Footwork cepat', 'Rabu', 'Inti — footwork|Multi-shuttle / multi-ball|8 × 30 dtk|88|60 dtk|Langkah pertama meledak', 'Inti — interval|Lari ulang-alik|2 × 6 repetisi|85|2 mnt|Rem dengan kuat', 'Lompat|Split step & lompat samping|3 × 8|78|60 dtk|Mendarat lembut'],
      ['Permainan berkondisi', 'Sabtu', 'Inti — game|Game setengah lapangan / aturan khusus|5 × 5 mnt|80|2 mnt|Terapkan pola minggu ini']],
    PRA: [
      ['Power & serangan', 'Senin', 'Power|Lompat & lempar bola medicine|4 × 5|88|2 mnt|Rantai gerak dari kaki', 'Teknik|Serangan dan lanjutan bola|6 × 2 mnt|88|1 mnt|Siap untuk bola kembali'],
      ['Kelincahan reaktif', 'Rabu', 'Inti — reaksi|Footwork mengikuti tanda pelatih|8 × 20 dtk|93|60 dtk|Baca, lalu bergerak', 'Inti — rally|Rally intens|5 × 90 dtk|90|90 dtk|Jaga akurasi saat lelah'],
      ['Simulasi pertandingan', 'Sabtu', 'Inti — game|Pertandingan aturan resmi|2–3 set|88|3 mnt|Kelola tempo', 'Taktik|Evaluasi pola poin|10 mnt|30|—|Satu perbaikan utama']],
    KOM: [
      ['Pukulan tajam', 'Senin', 'Teknik|Pukulan andalan & servis|4 × 3 mnt|85|1 mnt|Kualitas tinggi', 'Kekuatan|Kekuatan pemeliharaan|2 × 5|72|2 mnt|Tidak sampai lelah'],
      ['Tempo pertandingan', 'Rabu', 'Inti — footwork|Footwork reaksi|5 × 15 dtk|95|60 dtk|Cepat dan segar', 'Inti — game|Game pendek|3 game|88|2 mnt|Mulai kuat sejak poin awal'],
      ['Aktivasi atau pertandingan', 'Sabtu', 'Inti|Pukulan ringan & servis|15–20 mnt|65|—|Rasakan lapangan', 'Taktik|Strategi melawan lawan|10 mnt|30|—|Dua pesan utama']],
    TR: [
      ['Aktif rekreatif', 'Senin', 'Inti|Olahraga lain tanpa raket|30 mnt|50|—|Istirahatkan bahu'],
      ['Main santai & evaluasi', 'Sabtu', 'Inti|Main ganda santai|25 mnt|50|—|Bersenang-senang', 'Evaluasi|Bahas catatan musim ini|15 mnt|20|—|Tentukan fokus berikutnya']] },

  umum: { w: UM,
    PU: [
      ['Teknik dasar & kekuatan', 'Senin', 'Teknik|Drill teknik dasar|4 × 5 mnt|60|1 mnt|Benar dulu, baru cepat', 'Kekuatan|Squat, push-up, tarik beban|3 × 12|60|60 dtk|Gerak terkontrol', 'Core|Plank depan & samping|3 × 30 dtk|60|30 dtk|Badan stabil'],
      ['Daya tahan & koordinasi', 'Rabu', 'Inti — aerobik|Lari, sepeda, atau sirkuit|25 mnt|65|—|Ritme stabil', 'Koordinasi|Agility ladder|6 repetisi|60|45 dtk|Kaki ringan'],
      ['Penerapan teknik', 'Sabtu', 'Inti|Teknik dalam permainan sederhana|4 × 5 mnt|68|2 mnt|Banyak pengulangan']],
    PK: [
      ['Teknik khusus & kekuatan', 'Senin', 'Teknik|Kombinasi teknik|5 × 4 mnt|78|1 mnt|Rangkaian mengalir', 'Kekuatan|Squat, dorong, tarik|4 × 6|80|2–3 mnt|Naikkan beban bertahap'],
      ['Kecepatan & kelincahan', 'Rabu', 'Inti — kecepatan|Sprint pendek|6 × 20 m|90|2 mnt|Langkah pertama kuat', 'Inti — interval|Interval sesuai cabang|4 × 3 mnt|85|2 mnt|Jaga kualitas'],
      ['Taktik dasar', 'Sabtu', 'Inti — taktik|Latihan situasi|4 × 6 mnt|80|2 mnt|Satu fokus tiap set']],
    PRA: [
      ['Power & teknik tempo lomba', 'Senin', 'Power|Lompat & lempar bola medicine|4 × 5|88|2 mnt|Gerak meledak', 'Teknik|Teknik andalan bertempo lomba|5 × 3 mnt|88|90 dtk|Tepat di bawah tekanan'],
      ['Daya tahan spesifik', 'Rabu', 'Inti|Interval menyerupai lomba|5 × 2 mnt|92|2 mnt|Pertahankan teknik', 'Reaksi|Respons aba-aba|6 × 10 dtk|90|50 dtk|Cepat dan tepat'],
      ['Simulasi lomba', 'Sabtu', 'Inti|Simulasi lomba penuh|1–2 kali|90|5–10 mnt|Ikuti urutan hari lomba', 'Taktik|Evaluasi simulasi|10 mnt|30|—|Satu perbaikan utama']],
    KOM: [
      ['Tajam & singkat', 'Senin', 'Teknik|Teknik andalan|4 × 2 mnt|90|2 mnt|Berhenti selagi segar', 'Kekuatan|Kekuatan pemeliharaan|2 × 5|72|2 mnt|Ringan'],
      ['Tempo lomba', 'Rabu', 'Inti|Set pendek tempo lomba|3 × 90 dtk|92|2 mnt|Kualitas, bukan jumlah', 'Taktik|Strategi lomba|10 mnt|40|—|Rencana A dan B'],
      ['Aktivasi atau lomba', 'Sabtu', 'Inti|Aktivasi ringan|15 mnt|65|—|Badan segar']],
    TR: [
      ['Aktif rekreatif', 'Senin', 'Inti|Olahraga lain yang disukai|30 mnt|50|—|Bersenang-senang'],
      ['Kebugaran ringan & evaluasi', 'Sabtu', 'Inti|Jalan cepat atau sepeda|25 mnt|45|—|Bisa sambil mengobrol', 'Evaluasi|Bahas catatan musim ini|15 mnt|20|—|Tentukan fokus berikutnya']] },
};

const item = s => { const [fase, latihan, dosis, int, rest, cue] = s.split('|'); return { fase, latihan, dosis, int: +int, rest, cue: cue || '' }; };
// {PU:[sesi], PK:[…], PRA, KOM, TR}; selalu objek baru
export function menuSet(sport) {
  const S = M[sport] || M.umum, out = {};
  for (const k of ['PU', 'PK', 'PRA', 'KOM', 'TR']) out[k] = S[k].map(([title, day, ...items]) => ({ title, day, items: [S.w[0], ...items, S.w[1]].map(item) }));
  return out;
}
