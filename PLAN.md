# TINY PLANET DELIVERY: Rencana Gabungan

Dokumen ini menggabungkan Master Development Prompt dengan usulan yang sudah disetujui. Kalau keduanya berbeda, dokumen ini yang dipakai. Hal yang tidak disebut di sini tetap mengikuti prompt asli.

Tanda **[+]** berarti tambahan atau perubahan dari prompt asli.

---

## 1. Inti game

Pip, kurir luar angkasa kecil, berlari di planet mungil, mengantar paket aneh, dan membuka misteri jaringan pengiriman yang mati.

Urutan prioritas kalau ada yang harus dikorbankan:

1. Gerakan dan kamera di permukaan bola
2. Misi yang seru dan bisa diselesaikan
3. Perbedaan nyata antarplanet
4. Progres dan save
5. Efek visual dan polesan

Teks di dalam game berbahasa Inggris.

## 2. Cerita [+]

**Misterinya:** mesin sortir pusat di Eclipse, **The Sorter**, berhenti bekerja. Selama ratusan tahun ia mengirim jutaan surat dan tidak pernah menerima satu pun.

**Twist:** sebenarnya ada yang menulis untuknya. Semua *Lost Letters* yang tersebar di tiap planet dialamatkan ke The Sorter, tetapi jaringan tidak punya alamat untuk dirinya sendiri, jadi surat itu selalu hilang.

| Planet | Potongan cerita |
|---|---|
| Verdant | Stasiun hanya mencetak label kosong: "RETURN TO SORTER" |
| Dusty | Catatan depot tua: semua paket berhenti di jam yang sama |
| Glacia | Tumpukan surat beku, semuanya diproses oleh pihak yang sama, bertanda "S." |
| Vortex | Siaran rusak yang berulang: "Anything for me?" |
| Eclipse | The Sorter ditemukan, menunggu |

**Akhir cerita:** Pip mengantar satu surat yang ditandatangani warga semua planet. Jaringan menyala lagi.

**Akhir tambahan:** kalau semua 15 Lost Letters terkumpul, The Sorter juga membacanya. Ini opsional, tamat biasa tidak mensyaratkannya.

Setelah tamat, semua planet bebas dijelajahi dan misi bisa diulang.

## 3. Sifat paket [+]

Sifat paket mengubah cara bermain, supaya mengantar tidak sekadar jalan dari A ke B.

| Sifat | Efek | Kalau gagal dijaga |
|---|---|---|
| Normal | Tidak ada | - |
| Fragile | Punya 3 poin kondisi, berkurang saat mendarat keras | Paket tetap bisa diantar, bintang berkurang |
| Heavy | Lompatan -35%, sprint -25% | - |
| Melting | Meleleh seiring waktu | Paket tetap bisa diantar, bintang berkurang |
| Alive | Melompat sendiri tiap 6-10 detik, didahului goyangan 0,7 detik | - |

Paket tidak pernah membuat misi utama gagal. Hanya misi opsional "Overnight Delivery" yang punya batas waktu keras, dan misi itu bisa langsung diulang.

**Rating bintang**
- 1 bintang: paket sampai
- +1 bintang: kondisi atau waktu terjaga (untuk paket tanpa sifat: target waktu longgar)
- +1 bintang: bonus objective misi tercapai

## 4. Planet

Satu planet dimuat pada satu waktu. Pindah planet lewat stasiun pengiriman atau menu. **[+]** Perpindahan gravitasi langsung antarbenda hanya ada di Vortex, antar batu besar yang melayang.

| Planet | Radius | Mekanik pembeda | Syarat terbuka |
|---|---|---|---|
| Verdant | 24 m | Tutorial, bukit landai | Awal |
| Dusty | 32 m | Pasir licin, platform bergerak, rute panjang | 2 misi utama Verdant |
| Glacia | 28 m | Es dan momentum, lompatan presisi, platform es | 2 misi utama Dusty |
| Vortex | 22 m + pulau melayang | Zona gravitasi, rute alternatif | 2 misi utama Glacia |
| Eclipse | 30 m | Gelap, puzzle kristal, misi bertahap | 2 misi utama Vortex |

Kecepatan jalan sekitar 5 m/s dan sprint 8 m/s, jadi mengelilingi Verdant butuh kira-kira 30 detik berjalan. Semua angka ini titik awal dan disetel setelah dicoba.

## 5. Warga (14 NPC)

| Planet | NPC | Ciri |
|---|---|---|
| Verdant | Bram | Kepala stasiun, siput tua yang bangga dengan kecepatannya |
| Verdant | Momo | Tukang kebun, memperlakukan sandwich seperti pusaka |
| Verdant | Tilda | Peternak lebah tanpa lebah |
| Dusty | Carl | Bersikeras bahwa ia bukan kaktus |
| Dusty | Nana Dune | Nenek pembalap gurun |
| Dusty | Rusty | Robot penjaga depot yang sudah lupa apa yang dijaga |
| Glacia | Professor Brrt | Ilmuwan yang meneliti dingin, benci dingin |
| Glacia | Ollie | Manusia salju yang ingin melihat musim panas |
| Vortex | Zib | Kembaran yang merasa Zob terbalik |
| Vortex | Zob | Kembaran yang merasa Zib terbalik |
| Vortex | Madame Orbit | Peramal yang hanya bisa meramal masa lalu |
| Eclipse | Umbra | Penjaga gerbang, sangat ingin diajak bicara |
| Eclipse | Echo | Mengulang ucapan orang, tetapi sedikit salah |
| Eclipse | The Sorter | Mesin sortir pusat |

Dialog maksimal sekitar 4 baris sebelum pemain kembali bergerak.

## 6. Misi (15)

U = utama, O = opsional.

| ID | Judul | Tipe | Paket | Alur | |
|---|---|---|---|---|---|
| V1 | Extremely Fragile | Standard | Fragile | Bram ke Momo | U |
| V2 | Three Doors Down | Multi-stop | Normal | Bram ke 3 kotak surat | U |
| V3 | Some Bees Required | Collect-and-deliver | Normal | Kumpulkan 5 lebah, kembali ke Tilda | O |
| D1 | Ice Cream, Allegedly | Timed (lunak) | Melting | Nana Dune ke Rusty | U |
| D2 | The Depot Nobody Locked | Exploration | Normal | Rusty, cari depot tersembunyi | U |
| D3 | Anvil Express | Standard | Heavy | Carl ke Nana Dune lewat platform | O |
| G1 | Handle With Mittens | Standard | Fragile | Brrt ke Ollie melewati danau es | U |
| G2 | Cold Case | Collect-and-deliver | Normal | 4 bundel surat beku ke Brrt | U |
| G3 | Overnight Delivery | Timed (keras) | Normal | Ollie ke kotak surat di puncak es | O |
| X1 | This Side Up | Multi-stop | Alive | Zib, Zob, Madame Orbit | U |
| X2 | Signal From Nowhere | Puzzle | Normal | Arahkan 3 antena, antar rekaman ke Orbit | U |
| X3 | Return To Sender | Exploration | Heavy | Orbit ke pulau melayang rahasia | O |
| E1 | Lights On | Puzzle | Normal | Nyalakan kristal berurutan, buka gerbang Umbra | U |
| E2 | Parts and Labor | Multi-stage | Heavy | Cari 3 suku cadang, pasang di 3 tempat | U |
| E3 | One Letter | Final | Surat | Antar ke The Sorter (butuh E1 dan E2) | U |

**Status misi:** Locked, Available, Accepted (diterima, paket belum diambil), In Progress (paket dibawa), Completed.

**Aturan**
- Pengantaran selalu butuh tombol E, tidak pernah otomatis karena masuk area.
- Semua misi utama harus bisa selesai tanpa upgrade apa pun.
- Satu misi aktif pada satu waktu, bisa dibatalkan dari menu misi.
- Mengulang misi hanya membayar selisih bintang baru, supaya koin tidak bisa dipanen terus.

## 7. Ekonomi dan progres

**Koin yang tersedia**

| Sumber | Total |
|---|---|
| Misi: 50 / 80 / 110 / 140 / 170 per misi menurut planet, 3 misi tiap planet | 1.650 |
| Bonus bintang: +25% untuk tiap bintang di atas satu | sampai 825 |
| 100 Space Coins di lapangan, nilai 5 | 500 |
| 5 Hidden Delivery Tokens, nilai 60 | 300 |
| **Maksimum** | **3.275** |

**Upgrade:** 4 jenis, 3 level, harga 100 / 220 / 400. Semuanya berjumlah 2.880, jadi bisa dibeli penuh tanpa harus sempurna.

| Upgrade | Dasar | Lv 1 | Lv 2 | Lv 3 |
|---|---|---|---|---|
| Rocket Boots (tinggi lompat) | 2,0 m | 2,5 m | 3,0 m | 3,6 m |
| Magnet Backpack (jangkauan) | 1,5 m | 3 m | 5 m | 8 m |
| Gravity Stabilizer (kendali di zona anomali) | 30% | 50% | 70% | 90% |
| Speed Module | - | +8% | +16% | +25% |

**XP:** 100 / 140 / 180 / 220 / 260 per misi menurut planet, ditambah 20 untuk tiap Lost Letter, Stamp, dan Token. Level maksimum 8. Tiap level memberi gelar kurir baru.

**Koleksi per planet:** 20 Space Coins, 3 Lost Letters, 2 Cosmic Stamps, 1 Hidden Delivery Token. Semuanya tercatat di jurnal.

## 8. Arsitektur

Stack sesuai prompt: React, TypeScript, Vite, Three.js, React Three Fiber, drei, Zustand, Rapier, Howler, npm.

**Pembagian state [+]**
- Data yang berubah tiap frame (posisi, kecepatan, kamera) ada di objek biasa di luar React.
- Zustand hanya untuk kejadian: koin, misi, dialog, menu, pengaturan.
- Sistem berkomunikasi lewat event bertipe. Contohnya, audio dan partikel mendengarkan `package:delivered`, dan sistem misi tidak perlu tahu keduanya ada.

**Tanah [+]**
- Satu fungsi `surfaceHeight(arah)` per planet dipakai untuk mesh dan pijakan, jadi keduanya selalu cocok.
- Fungsi yang sama memberi jenis permukaan (rumput, pasir, es) dan kemiringan.

**Fisika**
- Gravitasi bawaan Rapier dimatikan. Arah gravitasi dihitung dari pusat planet atau zona gravitasi yang aktif.
- Pip memakai kinematic character controller Rapier dengan arah atas yang mengikuti permukaan.
- Rapier menangani rumah, batu, dan platform. Gerak platform ditambahkan sendiri ke Pip saat ia berdiri di atasnya.
- Langkah simulasi tetap 60 Hz dengan interpolasi, supaya sama di monitor 60 dan 144 Hz.
- Ada coyote time dan jump buffer singkat supaya lompatan terasa adil.

**Kamera**
- Arah depan kamera ikut dibawa bergeser sepanjang permukaan, bukan dihitung dari sumbu dunia. Ini mencegah kamera berputar mendadak di kutub planet.
- Kamera mendekat saat terhalang benda atau bukit.

**Penunjuk arah [+]**
- Panah mengikuti lengkung permukaan ke tujuan, karena tujuan sering ada di balik planet.
- Marker di atas tujuan muncul saat tujuan sudah di sisi yang terlihat.

**Struktur folder** mengikuti bagian 19 prompt. File yang hanya berisi satu fungsi kecil digabung ke tetangganya.

## 9. Kontrol dan menu

Kontrol sesuai prompt: WASD, Space, Shift, E, Tab, Esc, mouse.

- **[+]** Esc dipakai browser untuk melepas kunci mouse, jadi pause dipicu oleh lepasnya kunci mouse. Membuka dialog atau Tab juga melepas mouse, dan itu tidak dihitung sebagai pause.
- **[+]** Browser menolak mengunci mouse lagi sesaat setelah Esc. Kalau Resume ditolak, muncul "Click to continue".
- **[+]** "Start Game" dan "New Game" di prompt adalah tombol yang sama. Kalau sudah ada save, New Game meminta konfirmasi.
- "Continue" nonaktif kalau belum ada save.

## 10. Visual

- Render target resolusi rendah dengan pembesaran nearest-neighbor. Pilihan tinggi 240, 360, 480, atau penuh, bawaan 360.
- Vertex snapping, dithering, pengurangan warna, dan fog, bisa dimatikan lewat satu pengaturan.
- **[+]** Distorsi tekstur gaya PS1 hanya di benda kecil. Di tanah, efeknya membuat pusing.
- **[+]** Ambient occlusion dipanggang ke warna vertex, jadi hampir tidak ada biaya performa.
- UI dan teks digambar di resolusi penuh supaya tetap terbaca.
- Semua model dan tekstur dibuat lewat kode.
- Anggaran per planet: di bawah 150 draw call dan 60 ribu segitiga.

## 11. Audio

- **[+]** Semua suara disintesis oleh skrip menjadi file lokal di `public/assets/audio`, lalu diputar lewat Howler. Tidak ada masalah lisensi atau link mati.
- Musik dan ambience berbeda untuk tiap planet.
- Volume master, musik, dan SFX terpisah.
- Browser baru mengizinkan suara setelah klik pertama, jadi audio dimulai dari menu utama.

## 12. Save

- Progres dan pengaturan disimpan di dua kunci localStorage terpisah, jadi New Game tidak menghapus pengaturan.
- Setiap save punya `version`, divalidasi saat dimuat. Save rusak dicadangkan lalu diganti save baru, tanpa crash.
- **[+]** Misi yang sedang berjalan disimpan sebagai "Accepted". Setelah refresh, Pip muncul di stasiun dan mengambil paketnya lagi.

## 13. Milestone dan pengujian

Git lokal dengan satu commit per milestone. Setiap milestone lolos cek TypeScript dan build produksi sebelum lanjut.

| Milestone | Isi | Bukti selesai |
|---|---|---|
| 1. Fondasi | Verdant, Pip, kamera, gravitasi, tabrakan | Pip mengelilingi planet ke berbagai arah, termasuk kutub, tanpa tembus tanah atau kamera terbalik |
| **Jeda [+]** | **Anda mencoba kontrolnya** | **Rasa gerak, lompat, dan kamera disetujui** |
| 2. Pengantaran | NPC, dialog, sifat paket, 3 misi Verdant, penunjuk arah | V1-V3 selesai dari awal sampai hadiah |
| 3. Dunia | 4 planet lain, mekanik, semua misi, pemilihan planet | 15 misi selesai tanpa upgrade, urutan buka planet benar |
| 4. Progres | XP, toko, koleksi, jurnal, save | Progres bertahan setelah refresh, save rusak tertangani, upgrade terasa di game |
| 5. Presentasi | Efek PS1, menu, audio, partikel, intro, ending | Semua tombol dan pengaturan bekerja |
| 6. QA | Uji penuh, performa, README | Main dari New Game sampai ending tanpa error konsol |

Mode development punya alat bantu uji (teleport, status misi, penghitung FPS) yang tidak ikut ke build produksi.

## 14. Risiko

| Risiko | Penanganan |
|---|---|
| Kontrol di bola terasa aneh | Jeda setelah Milestone 1 |
| Zona gravitasi Vortex membingungkan | Zona diberi tanda visual, perubahan arah diperhalus, dan kalau tetap buruk jumlahnya dikurangi |
| Cakrawala planet kecil terlalu dekat | Radius dan jarak kamera disetel di Milestone 1 |
| Musik sintetis terdengar monoton | Lagu pendek berlapis. Format file biasa, jadi mudah diganti dengan musik asli |

## 15. Di luar cakupan

Mobile, gamepad, multiplayer, dan save online.
