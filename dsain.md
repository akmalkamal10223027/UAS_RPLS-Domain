# Desain Antarmuka DompetKu

Dokumen acuan keputusan visual, tata letak, dan interaksi DompetKu. Berlaku untuk ketiga produk (`gratis`, `standar`, `platinum`) yang berbagi satu basis kode.

| | |
|---|---|
| Status | Perancangan, siap dipakai saat Fase 2–5 |
| Acuan | `README.md` (kebutuhan & aturan bisnis), `ROADMAP.md` (urutan implementasi) |
| Pembaca | Pengembang frontend, penguji UI, reviewer desain |
| Prinsip | Satu sistem desain, tiga konfigurasi fitur. Tidak ada tampilan khusus per paket selain ketersediaan menu. |

---

## 1. Arah desain

### Metafora: buku kas, bukan dompet digital

DompetKu dipakai untuk mencatat pemasukan dan pengeluaran dalam Rupiah, bukan untuk menampilkan saldo abstrak atau portofolio. Antarmukanya mengikuti logika buku kas: **baris transaksi adalah unit utama, nominal adalah informasi paling penting, dan saldo adalah ringkasan dari baris-baris itu**.

Konsekuensinya:

- Halaman tidak dibuka dengan "hero" pemasaran. Halaman pertama setelah login langsung menampilkan saldo dan transaksi terbaru.
- Angka lebih besar dari dekorasi. Kolom nominal selalu sejajar kanan, memakai angka tabular, dan diformat konsisten di seluruh layar.
- Grafik melengkapi daftar, bukan menggantikannya. Pengguna tetap bisa memeriksa setiap baris yang menyusun angka grafik.

### Tiga keputusan yang membedakan

1. **Nominal-first, bukan kartu metrik ber-ikon.** Ringkasan saldo, pemasukan, dan pengeluaran diletakkan dalam satu bilah ringkas di atas daftar transaksi, tanpa tiga kartu terpisah yang mengulang informasi yang sama.
2. **Grafik batang mendatar, bukan donut.** Fitur `grafik` (Standar/Platinum) menampilkan pengeluaran per kategori diurutkan dari terbesar ke terkecil. Membandingkan panjang batang lebih akurat daripada membandingkan sudut irisan, dan label nominal bisa dibaca langsung di ujung batang tanpa legenda terpisah.
3. **Pembatasan paket tanpa dark pattern.** Menu fitur nonaktif tidak dirender, bukan ditampilkan sebagai tombol terkunci yang memicu modal upsell. Paket Gratis adalah produk yang utuh untuk kebutuhan inti, bukan demo yang sengaja dirusak.

### Yang sengaja tidak dibuat

| Dihindari | Alasan |
|---|---|
| Gradien ungu/biru, glassmorphism, blob dekoratif | Tidak membantu membaca angka; membuat identitas visual bergantung pada tren |
| Ikon emoji sebagai ikon fungsional | Render berbeda antar sistem operasi dan tidak konsisten pada ukuran kecil |
| Donut / pie chart sebagai grafik utama | Sulit membandingkan kategori yang selisihnya kecil; butuh legenda tambahan |
| Kartu KPI 3 kolom + ikon + persentase kenaikan | Tidak ada kebutuhan analitik pertumbuhan di README; mengganggu fokus ke saldo |
| Toast peringatan anggaran yang hilang sendiri | Ambang 80% dan 100% perlu bisa dibaca ulang, jadi menjadi daftar persisting |
| Animasi masuk beruntun, confetti, skeleton berkedip | Menambah beban visual tanpa manfaat pada aplikasi pencatatan berulang |
| Tombol "Upgrade" / hitung mundur promosi | Penentuan paket adalah keputusan Admin lewat `akses_email`, bukan pembelian dalam aplikasi |
| Bilah samping penuh warna gelap dengan logo besar | Menghabiskan ruang horizontal yang lebih berguna untuk kolom tanggal dan nominal |

---

## 2. Sistem token

### Warna

Palet berbasis kertas kas: latar hangat, tinta gelap, aksen hijau tua. Kontras dihitung terhadap latar masing-masing dan wajib diverifikasi ulang dengan alat pengukur kontras sebelum rilis.

| Token | Hex | Peran | Kontras |
|---|---|---|---|
| `--bg` | `#F7F5F0` | Latar halaman | — |
| `--surface` | `#FFFFFF` | Kartu, panel, baris tabel, input | — |
| `--surface-subtle` | `#F1EEE7` | Latar baris header tabel, segmen tidak aktif | — |
| `--ink` | `#1B1F1C` | Teks utama, nominal saldo | ≈ 15:1 pada `--bg` |
| `--ink-muted` | `#5C625D` | Tanggal, catatan, label sekunder | ≈ 5.8:1 pada `--surface` |
| `--border` | `#DEDAD2` | Garis pemisah baris, batas input | Non-teks |
| `--border-strong` | `#BDB7AB` | Fokus area, garis tabel yang ditekankan | Non-teks |
| `--accent` | `#0F5C52` | Aksi primer, tautan aktif, penanda navigasi | ≈ 7.8:1 pada `--surface` |
| `--accent-hover` | `#0B4840` | State hover aksi primer | ≈ 9.6:1 pada `--surface` |
| `--income` | `#1D6A4A` | Pemasukan, tanda `+` | ≈ 6.6:1 pada `--surface` |
| `--expense` | `#9A3B2B` | Pengeluaran, tanda `−`, ambang 100% | ≈ 7.0:1 pada `--surface` |
| `--warning` | `#8A5A00` | Ambang 80%, peringatan belum dibaca | ≈ 5.5:1 pada `--bg` |
| `--warning-bg` | `#FBF3E2` | Latar pita peringatan 80% | — |
| `--danger-bg` | `#FBEDE9` | Latar pita peringatan 100% | — |
| `--focus` | `#0F5C52` | Cincin fokus 2 px + offset 2 px | — |

Aturan warna: pemasukan dan pengeluaran **tidak pernah dibedakan hanya oleh warna**. Setiap nominal selalu membawa tanda `+` atau `−` dan label tekstual ("Pemasukan" / "Pengeluaran") pada detail transaksi. Ini menjaga keterbacaan untuk pengguna buta warna dan saat cetak PDF.

### Tipografi

Dua keluarga font, keduanya disimpan lokal di aplikasi (tidak bergantung pada CDN eksternal saat runtime):

| Peran | Font | Keterangan |
|---|---|---|
| Antarmuka, judul, tombol, angka besar | `Plus Jakarta Sans` | Bentuk huruf terbuka, nyaman pada ukuran 13–14 px untuk teks Indonesia |
| Kolom nominal padat, pratinjau CSV, kode referensi | `IBM Plex Mono` | `font-variant-numeric: tabular-nums`, mencegah kolom bergeser saat angka berubah |

Skala tipe (px / line-height / weight):

| Peran | Ukuran | Tinggi baris | Bobot |
|---|---|---|---|
| Saldo utama | 36 / 32 (mobile) | 1.15 | 600 |
| Judul halaman | 22 | 1.3 | 600 |
| Judul bagian | 15 | 1.4 | 600 |
| Nominal baris transaksi | 14 (mono) | 1.4 | 500 |
| Teks isi & input | 14 | 1.5 | 400 |
| Label & metadata | 12 | 1.4 | 500 |
| Pesan error | 12 | 1.4 | 500 |

### Spasi, grid, radius, elevasi

- **Dasar 4 px, ritme 8 px.** Token: `4, 8, 12, 16, 24, 32, 48`.
- **Konten maksimal 1120 px**, gutter `24 px` desktop dan `16 px` mobile.
- **Bilah samping 232 px** pada layar ≥ 1024 px; tinggi bilah atas 64 px.
- **Tinggi baris tabel 56 px**, tinggi input 40 px, tinggi sentuh minimum 44 px pada mobile.
- **Radius:** `4 px` input dan tombol, `6 px` panel dan kartu. Tidak ada `rounded-full` untuk tombol aksi utama.
- **Elevasi:** hanya satu level bayangan (`0 1px 2px rgba(27,31,28,.06)`) untuk menu melayang dan dialog. Panel memakai garis batas, bukan bayangan bertumpuk.

### Format angka Rupiah

Berlaku di seluruh tampilan, ekspor CSV, dan PDF:

- Format: `Rp 1.250.000` (spasi setelah `Rp`, titik sebagai pemisah ribuan, tanpa desimal).
- Nilai negatif pada baris pengeluaran ditulis `− Rp 75.000` dengan tanda minus tipografi (`U+2212`), bukan hyphen.
- Input nominal menerima angka saja; pemisah ribuan ditambahkan saat field kehilangan fokus. Validasi: bilangan bulat > 0.
- Semua kolom nominal dirata kanan dan memakai `tabular-nums`.
- Tanggal ditulis `25 Des 2026` pada daftar, `25 Desember 2026` pada detail dan laporan PDF.

---

## 3. Arsitektur informasi

### Navigasi berdasarkan paket

Menu dibangun dari daftar fitur aktif di `config/<paket>.json`, bukan dari percabangan `if (paket === 'platinum')` di komponen. Fitur inti selalu ada.

| Menu | Rute | Gratis | Standar | Platinum |
|---|---|:---:|:---:|:---:|
| Ringkasan | `/dashboard` | ✓ | ✓ | ✓ |
| Transaksi | `/transaksi` | ✓ | ✓ | ✓ |
| Kategori | `/kategori` | ✓ | ✓ | ✓ |
| Anggaran | `/anggaran` | — | ✓ | ✓ |
| Laporan | `/laporan` | — | ✓ | ✓ |
| Tabungan | `/tabungan` | — | — | ✓ |
| Akses email | `/admin/akses` | Admin saja | Admin saja | Admin saja |

Path yang tidak diaktifkan mengembalikan 404 di halaman dan 403 di API, sesuai README. Tidak ada halaman "fitur terkunci".

### Pemisahan peran

- **User** melihat hanya navigasi sesuai paketnya dan hanya datanya sendiri. Tidak ada tautan ke `/admin/akses`.
- **Admin** melihat hanya `/admin/akses`. Tidak ada menu keuangan, tidak ada angka saldo, tidak ada filter transaksi, dan tidak ada kolom yang menampilkan nama atau nominal milik User. Tabel admin berisi `email`, `paket`, `aktif`, `tanggal_diberikan`, dan aksi.
- Navigasi tidak menampilkan nama paket sebagai lencana promosi; cukup label teks kecil di bilah atas ("Paket Standar") supaya pengguna tahu cakupan layanannya.

---

## 4. Struktur halaman

### 4.1 Kerangka umum

**Desktop (≥ 1024 px):** bilah samping kiri 232 px berisi nama aplikasi, daftar menu, dan bagian bawah berisi nama akun + tombol Keluar. Di kanan, bilah atas 64 px berisi judul halaman dan satu aksi primer kontekstual (misalnya "Catat transaksi"). Konten dibatasi 1120 px.

**Mobile (< 1024 px):** bilah atas 56 px berisi nama aplikasi dan tombol menu; navigasi muncul sebagai drawer dari kiri. Aksi primer kontekstual menjadi tombol penuh lebar yang menempel di bawah layar hanya pada halaman daftar (`/transaksi`, `/kategori`), bukan di semua halaman.

### 4.2 `/dashboard` — Ringkasan

Tujuan: menjawab "berapa saldo saya dan apa yang baru saja terjadi" dalam satu layar tanpa perlu menggulir panjang.

```text
+---------------------------------------------------------------+
| Ringkasan                                    + Catat transaksi |
+---------------------------------------------------------------+
| Saldo saat ini                                                 |
| Rp 4.750.000                                                   |
| Pemasukan  + Rp 6.200.000     Pengeluaran  − Rp 1.450.000      |
| ------------------------------------------------------------- |
| Transaksi terbaru                        Lihat semua →         |
| 25 Des 2026  Makan siang    Pengeluaran        − Rp 35.000     |
| 24 Des 2026  Gaji           Pemasukan      + Rp 5.000.000     |
| 24 Des 2026  Transportasi   Pengeluaran        − Rp 20.000     |
| 23 Des 2026  Kopi           Pengeluaran        − Rp 18.000     |
| 22 Des 2026  Listrik        Pengeluaran       − Rp 180.000     |
+---------------------------------------------------------------+
```

- Bilah ringkasan memakai `--surface`, garis bawah `--border`, tanpa ikon dan tanpa persentase.
- Daftar terbaru menampilkan 5 baris dengan kolom: Tanggal (92 px) · Kategori (fleksibel) · Jenis (110 px, mobile disembunyikan) · Nominal (160 px, kanan).
- Baris dapat diklik untuk membuka detail transaksi; tidak ada checkbox massal.
- Jika paket aktif `peringatan` dan ada peringatan belum dibaca, satu pita tipis muncul di atas bilah ringkasan: "Anggaran Makan siang telah mencapai 80% — Lihat peringatan". Pita ini tidak menutupi konten dan bisa ditutup lewat tombol teks "Tandai dibaca".
- Bulan dan tahun tidak dipakai sebagai filter saldo: saldo adalah akumulasi seluruh transaksi sesuai aturan bisnis. Label "Saldo saat ini" ditegaskan agar tidak disalahartikan sebagai saldo bulanan.

### 4.3 `/transaksi` — Daftar & pencatatan

Tujuan: mencatat satu transaksi dalam ≤ 3 interaksi dari halaman mana pun.

```text
+---------------------------------------------------------------+
| Transaksi                                    + Catat transaksi |
+---------------------------------------------------------------+
| [ Semua v ] [ Bulan: Des 2026 v ] [ Cari catatan...  ]         |
| ------------------------------------------------------------- |
| +-- Catat transaksi ----------------------------------------+  |
| | ( Pemasukan ) ( Pengeluaran )                             |  |
| | Nominal        Rp [                    ]                  |  |
| | Kategori       [ Pilih kategori v  ]   Tanggal [25 Des]   |  |
| | Catatan        [ opsional                             ]   |  |
| |                                        [ Batal ] [ Simpan] |  |
| +------------------------------------------------------------+ |
| Tanggal      Kategori        Jenis          Nominal            |
| 25 Des 2026  Makan siang     Pengeluaran      − Rp 35.000     |
| 24 Des 2026  Gaji            Pemasukan     + Rp 5.000.000     |
+---------------------------------------------------------------+
```

- Form tambah muncul **di atas daftar**, bukan modal penuh layar, supaya konteks riwayat tetap terlihat. Saat mengubah transaksi, baris yang bersangkutan berubah menjadi form inline yang sama.
- Filter: jenis (`Semua` / `Pemasukan` / `Pengeluaran`), bulan, dan pencarian bebas pada catatan & nama kategori. Filter disimpan di URL agar bisa di-bookmark dan kembali setelah refresh.
- Pilihan kategori otomatis tersaring oleh jenis yang dipilih; mengganti jenis mengosongkan kategori bila tidak cocok. Aturan "jenis transaksi sama dengan jenis kategori" dicegah di UI **dan** ditegakan di API.
- Tanggal bawaan adalah hari ini, dapat diubah tanpa membatasi ke masa depan (misalnya untuk pencatatan terjadwal), tetapi ditolak jika format tidak valid.
- Urutan bawaan: tanggal terbaru, lalu id terbesar untuk transaksi tanggal sama.
- Aksi hapus memakai dialog konfirmasi kecil yang menyebut tanggal, kategori, dan nominal yang akan dihapus. Tidak ada penghapusan satu klik.

### 4.4 `/kategori`

- Dua kolom terpisah: **Kategori bawaan** (tidak bisa diubah/dihapus, ditandai label "Bawaan") dan **Kategori saya** (milik User, hanya tampil pada Standar/Platinum).
- Setiap grup ditampilkan sebagai daftar dua lajur: Pemasukan dan Pengeluaran.
- Form tambah kategori: nama (wajib, maksimal 40 karakter, unik per User dan jenis) + jenis. Warna kategori tidak diberikan pilihan bebas; warna batang pada grafik diambil dari palet tetap berurutan agar laporan tetap konsisten.
- Menghapus kategori buatan yang sudah dipakai transaksi tidak diizinkan; pesan menjelaskan jumlah transaksi yang terhubung dan menyarankan memindahkannya terlebih dahulu.

### 4.5 `/anggaran` — Standar, Platinum

- Satu halaman per bulan dengan pemilih bulan/tahun di judul. Satu anggaran per User, kategori, bulan, dan tahun.
- Daftar berisi hanya kategori pengeluaran, masing-masing dengan: nama kategori, meter linear, teks `Rp 640.000 dari Rp 800.000 (80%)`, dan tombol "Atur".
- Meter linear 6 px tinggi dengan tanda potong kecil pada 80% dan 100%. Warna: `--income` di bawah 80%, `--warning` pada 80–99%, `--expense` pada ≥ 100%. Teks persentase selalu hadir, sehingga warna bukan satu-satunya penanda.
- Tombol "Tambah anggaran" membuka form inline: kategori pengeluaran yang belum punya anggaran di bulan itu, batas nominal > 0.
- Jika anggaran melewati batas, angka pemakaian ditulis `Rp 920.000 dari Rp 800.000 (115%, lebih Rp 120.000)`. Tidak ada pembulatan yang menyembunyikan selisih.

### 4.6 `/laporan` — Standar, Platinum

- Bagian atas: pemilih rentang (bulan ini / bulan sebelumnya / rentang khusus) dan tombol ekspor. Tombol `Ekspor CSV` tampil pada Standar & Platinum; `Ekspor PDF` hanya pada Platinum.
- **Grafik pengeluaran per kategori** berupa batang mendatar, diurutkan dari terbesar:
  - Label kategori di kiri (160 px), batang di tengah, nominal + persentase kanan.
  - Sumbu tidak digambar; garis panduan vertikal halus pada 25%, 50%, 75%, 100% dari nilai terbesar.
  - Jumlah kategori > 8 ditampilkan 8 teratas dengan satu baris ringkasan "Kategori lain − Rp …" yang bisa dibuka.
  - Klik batang mengarah ke `/transaksi` dengan filter kategori dan rentang yang sama.
- **Ringkasan CSV/PDF**: periode, total pemasukan, total pengeluaran, saldo, dan rincian transaksi sesuai filter aktif. File diunduh dengan nama `dompetku-transaksi-YYYY-MM.csv` / `dompetku-laporan-YYYY-MM.pdf`.
- Tidak ada tab analitik tambahan atau prediksi arus kas.

### 4.7 `/tabungan` — Platinum

- Judul bagian memberi batasan eksplisit: **"Tabungan — tidak memengaruhi saldo transaksi"**, disertai catatan satu kalimat: "Setoran dicatat terpisah dari pemasukan dan pengeluaran." Ini mencegah kesalahpahaman paling umum pada aturan bisnis `setoran_tabungan`.
- Daftar target menampilkan: nama target, progres linear, `Rp 3.500.000 dari Rp 5.000.000 (70%)`, tenggat, dan tombol "Catat setoran".
- Form setoran: nominal > 0 dan tanggal. Setelah tersimpan, daftar ini tidak mengubah angka di `/dashboard`.
- Tidak ada penghapusan target yang sudah memiliki setoran; target dapat diubah nama/nominal/tenggatnya saja.

### 4.8 `/login` dan `/register`

- Tata letak satu kolom, lebar maksimal 400 px, terpusat secara vertikal di atas `--bg`, tanpa ilustrasi, tanpa foto, tanpa panel split-screen.
- Header: nama "DompetKu" dalam teks tebal 22 px dan satu kalimat deskriptif: "Pencatatan pemasukan dan pengeluaran pribadi."
- Field: Email dan Kata sandi (`min 8 karakter` pada pendaftaran). Tombol primer penuh lebar. Tautan berpindah ke halaman pasangan di bawah form.
- Pesan kegagalan yang spesifik namun tidak membocorkan keberadaan email: "Email belum terdaftar untuk paket ini atau aksesnya dinonaktifkan. Hubungi Admin." Berlaku sama untuk register dan login.
- Setelah login, pengguna diarahkan ke `/dashboard`. Sesi kedaluwarsa mengarah ke `/login` dengan pita netral: "Sesi berakhir. Silakan masuk lagi." tanpa menghapus input yang sudah diketik pengguna bila memungkinkan.

### 4.9 `/admin/akses` — Admin

Tujuan: mengelola daftar email yang diizinkan masuk beserta paketnya, dengan jejak perubahan yang jelas.

```text
+---------------------------------------------------------------+
| Akses email                                 + Tambah email     |
+---------------------------------------------------------------+
| [ Cari email... ] [ Paket: Semua v ] [ Status: Semua v ]        |
| ------------------------------------------------------------- |
| Email                   Paket     Status   Diberikan     Aksi  |
| gratis@dompetku.test    Gratis    Aktif    12 Des 2026   Ubah  |
| standar@dompetku.test   Standar   Aktif    12 Des 2026   Ubah  |
| lama@dompetku.test      Platinum  Nonaktif 01 Okt 2026   Ubah  |
+---------------------------------------------------------------+
```

- Form tambah/ubah: email, pilihan paket (`Gratis`/`Standar`/`Platinum`), status aktif/nonaktif. Satu email hanya satu paket; email duplikat ditolak dengan pesan inline pada field email.
- Kolom "Diberikan" mencatat tanggal pemberian akses; perubahan paket memperbarui entri ini.
- Menonaktifkan akses langsung berlaku pada permintaan berikutnya sesuai README. Konfirmasi singkat menyebut email yang akan dinonaktifkan.
- Tidak ada kolom saldo, transaksi, atau aktivitas User. Tidak ada tombol "Lihat data pengguna".

---

## 5. Komponen inti

### Baris transaksi

`Tanggal (92 px) · Kategori (fleksibel) · [Jenis, desktop] · Nominal (160 px, kanan)`

Kategori ditampilkan sebagai teks biasa dengan titik warna kecil 6 px yang diambil dari palet kategori; tidak memakai pil bulat ber-ikon. Nominal memakai `--income` untuk `+` dan `--expense` untuk `−`, `IBM Plex Mono` 14 px. Baris hover memberi latar `--surface-subtle`, bukan pergeseran atau bayangan.

### Input nominal

Satu field dengan prefiks `Rp` yang tidak bisa dihapus, rata kanan, font mono 16 px. Saat fokus, hanya angka yang diterima; pemisah ribuan muncul saat blur. Error ditampilkan di bawah field: "Nominal harus lebih dari Rp 0" atau "Masukkan angka tanpa desimal".

### Meter anggaran & target

Batang 6 px, latar `--surface-subtle`, isi sesuai status, tanda potong 1 px pada 80% dan 100% untuk anggaran. Teks ringkasan selalu menyertakan nominal tersisa/terlampaui dan persentase.

### Daftar peringatan

Peringatan 80% dan 100% disimpan per `anggaran_id` dan `ambang_persen`. Setiap item menampilkan: nama kategori, bulan/tahun, kalimat "Pengeluaran mencapai 80% dari Rp 800.000", tanggal muncul, dan tombol "Tandai dibaca". Item belum dibaca diberi garis kiri 3 px `--warning` atau `--expense`, bukan latar penuh menyala. Tidak ada modal dan tidak ada toast otomatis.

### Status kosong, muat, gagal

Setiap daftar memiliki tiga state yang berbeda:

| State | Isi | Aksi |
|---|---|---|
| Kosong sebenarnya | "Belum ada transaksi" + satu kalimat "Catat pemasukan atau pengeluaran pertama Anda." | Satu tombol primer "Catat transaksi" |
| Kosong karena filter | "Tidak ada transaksi yang cocok dengan filter ini." | Tombol teks "Hapus filter" |
| Gagal memuat | "Data tidak dapat dimuat." + kode referensi bila tersedia | Tombol sekunder "Coba lagi" |

Saat memuat, tampilkan blok abu-abu statis berukuran sama dengan baris akhir, tanpa animasi kilau. Jangan pernah menampilkan "Belum ada data" saat request masih berjalan.

### Dialog konfirmasi

Lebar 400 px, latar `--surface`, bayangan satu level, judul kalimat perintah ("Hapus transaksi ini?"), isi yang menyebut objek secara lengkap ("Makan siang · 25 Des 2026 · − Rp 35.000"), dua tombol: "Batal" (sekunder, fokus awal) dan "Hapus" (`--expense`). Escape menutup dialog tanpa aksi.

---

## 6. Interaksi, state, dan aksesibilitas

| Aspek | Aturan |
|---|---|
| Hover | 120 ms, perubahan latar/batas saja |
| Fokus | Cincin 2 px `--focus`, offset 2 px; urutan fokus mengikuti urutan baca |
| Panel & dialog masuk | 160 ms opacity + 4 px translate; dimatikan seluruhnya pada `prefers-reduced-motion: reduce` |
| Keyboard | Semua aksi reachable via Tab/Enter; dialog menjebak fokus dan mengembalikan fokus ke pemicu saat ditutup |
| Validasi | Inline di bawah field yang bersalahan, dikaitkan lewat `aria-describedby`; ringkasan error di atas form hanya jika > 1 field gagal |
| Tabel responsif | < 640 px: kolom berubah menjadi kartu 2 baris (tanggal + kategori di baris atas, nominal rata kanan di baris bawah); kolom "Jenis" diganti label teks di dalam kartu |
| Sentuhan | Target minimum 44 × 44 px pada mobile; tidak ada aksi hanya pada hover |
| Kontras & teks | Minimum 4.5:1 untuk teks isi, 3:1 untuk komponen interaktif; zoom 200% tanpa scroll horizontal |
| Pembaca layar | Judul halaman satu `<h1>`; tabel memakai `<th scope="col">`; perubahan status disampaikan lewat `aria-live="polite"` |

---

## 7. Transfer ke implementasi

### Pemetaan token

Ekspor token pada Bagian 2 sebagai CSS custom properties di `src/app/globals.css`, lalu petakan di `tailwind.config.ts` (misalnya `bg-canvas`, `text-ink`, `border-line`, `text-income`, `text-expense`). Jangan menuliskan hex langsung di komponen. Dua kelas utilitas wajib: `.num` (`font-variant-numeric: tabular-nums; text-align: right`) dan `.amount-mono` (`font-family: 'IBM Plex Mono', monospace`).

### Hubungan dengan roadmap

| Fase | Output desain yang dipakai |
|---|---|
| Fase 2 | `/login`, `/register`, `/admin/akses`, kerangka navigasi berbasis config |
| Fase 3 | Token, bilah ringkasan, baris transaksi, form inline, status kosong |
| Fase 4 | Meter anggaran, grafik batang, ekspor CSV, kategori buatan |
| Fase 5 | Pita & daftar peringatan, halaman tabungan dengan batasan saldo, ekspor PDF |
| Fase 6 | Pemeriksaan kontras, keyboard, state kosong/gagal, dan gerbang review di bawah |

### Gerbang review anti-slop

Sebelum sebuah halaman dianggap selesai, periksa semua poin berikut. Satu kegagalan berarti belum siap, bukan "nanti diperbaiki".

- [ ] Tidak ada gradien, glassmorphism, ilustrasi stok, atau emoji pada elemen fungsional.
- [ ] Tidak ada kartu KPI ber-ikon yang mengulang angka yang sudah ada di halaman yang sama.
- [ ] Semua nominal memakai format `Rp 1.250.000`, `tabular-nums`, dan rata kanan.
- [ ] Pemasukan/pengeluaran dibedakan oleh tanda `+`/`−` **dan** warna, bukan warna saja.
- [ ] Grafik pengeluaran berupa batang mendatar berurutan, bukan donut/pie.
- [ ] Fitur nonaktif benar-benar tidak muncul di navigasi; tidak ada tombol terkunci atau modal upsell.
- [ ] Halaman tabungan menyatakan eksplisit bahwa setoran tidak mengubah saldo.
- [ ] Setiap daftar punya tiga state: kosong sebenarnya, kosong karena filter, gagal memuat.
- [ ] Setiap aksi hapus menyebut objek yang akan dihapus sebelum eksekusi.
- [ ] Peringatan anggaran dapat dibaca ulang, bukan toast yang menghilang.
- [ ] Layar Admin tidak memuat satu pun angka atau identitas transaksi User.
- [ ] Ukuran sentuh ≥ 44 px pada mobile, fokus terlihat, dan `prefers-reduced-motion` dihormati.
- [ ] Teks dan kontrol lulus kontras 4.5:1 / 3:1 serta dapat dibaca pada zoom 200%.
