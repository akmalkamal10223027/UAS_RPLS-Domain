# Roadmap Implementasi DompetKu

Roadmap ini menerjemahkan kebutuhan di [README.md](./README.md) menjadi fase implementasi berurutan. Selesaikan kriteria tiap fase sebelum melanjutkan ke fase berikutnya. Durasi dan pembagian tugas belum ditetapkan agar dapat disesuaikan dengan kapasitas tim.

## Fase 0 — Persiapan dan fondasi proyek

**Tujuan:** menyiapkan struktur kerja dan keputusan teknis sebelum membangun fitur.

- [ ] Buat aplikasi Next.js App Router dengan TypeScript sesuai usulan README.
- [ ] Siapkan dependensi Prisma, PostgreSQL, bcrypt, dan Vitest.
- [ ] Susun struktur awal `config/`, `prisma/`, `src/features/`, `src/lib/`, `tests/`, dan `docs/`.
- [ ] Tambahkan `.env.example`, `.gitignore`, dan skrip pengembangan, pengujian, serta build.
- [ ] Tetapkan validasi konfigurasi produk dan aturan dependensi fitur.

**Hasil:** proyek dapat dijalankan secara lokal, konfigurasi lingkungan terdokumentasi, dan tiga konfigurasi paket tersedia.

**Kriteria selesai:** konfigurasi `gratis`, `standar`, dan `platinum` divalidasi; fitur tiap User mengikuti paket aksesnya di database, bukan satu paket global deployment.

## Fase 1 — Skema data dan akses database

**Tujuan:** membangun penyimpanan bersama untuk ketiga produk.

- [x] Rancang model Prisma untuk admin, akses email, pengguna, kategori, transaksi, anggaran, peringatan, target tabungan, dan setoran.
- [x] Tambahkan relasi, batasan unik, tipe nominal/tanggal, serta indeks yang diperlukan.
- [x] Buat migrasi awal dan mekanisme seed kategori bawaan serta admin awal.
- [x] Pastikan akses ke PostgreSQL menggunakan konfigurasi lingkungan.

**Hasil:** skema database terversi dan data awal dapat dibuat ulang dengan seed.

**Kriteria selesai:** migrasi berhasil pada database kosong dan seed dapat dijalankan tanpa membuat data duplikat yang tidak diinginkan.

**Implementasi:** skema dan migrasi tersedia di `prisma/`; seed membaca `ADMIN_INITIAL_*`, meng-hash kata sandi admin, dan aman dijalankan berulang. Validasi schema dan pembuatan Prisma Client berhasil. Eksekusi migrasi pada PostgreSQL lokal belum terverifikasi karena schema engine gagal tersambung; seed juga menunggu konfigurasi admin awal di `.env`.

## Fase 2 — Autentikasi, sesi, dan administrasi akses

**Tujuan:** memberi Admin kendali atas persetujuan akun dan paket yang digunakan.

- [x] Implementasikan pengajuan pendaftaran, login, dan logout; simpan kata sandi sebagai hash bcrypt.
- [x] Terapkan sesi menggunakan cookie `httpOnly` dan `SESSION_SECRET`.
- [x] Implementasikan helper untuk membaca sesi dan memeriksa peran.
- [x] Buat antrean persetujuan pendaftaran dengan aksi setujui/tolak.
- [x] Buat API dan halaman admin untuk membuat akun langsung, mengubah paket, serta menonaktifkan akses email.
- [x] Validasi bahwa akun pending tidak dapat login dan satu email hanya memiliki satu akun/paket.
- [x] Terapkan pemeriksaan akses pada setiap permintaan agar penonaktifan berlaku segera.

**Hasil:** user dapat mengajukan pendaftaran, Admin meninjau permintaan atau membuat akun aktif langsung, dan hanya akun yang disetujui dapat login.

**Kriteria selesai:** pendaftaran pending tidak dapat login; user tidak dapat mengakses endpoint admin; admin tidak dapat membaca data keuangan user; kata sandi tersimpan sebagai hash.

**Implementasi:** Route Handlers autentikasi memakai bcrypt dan sesi token acak yang disimpan dalam bentuk HMAC di database. Pendaftaran baru disimpan di `pendaftaran_menunggu` dan hanya menjadi akun User setelah persetujuan Admin. Admin juga dapat membuat akun langsung dengan paket dan kata sandi awal. Cookie sesi `httpOnly`, `SameSite=Lax`, dan `Secure` di production; pemeriksaan sesi memvalidasi ulang status akses User. Setiap User dapat login bersamaan tanpa mencocokkan paket dengan `PRODUCT`; navigasi, halaman, dan API fitur memakai paket akses akun. Halaman `/login`, `/register`, `/dashboard`, dan `/admin/akses` tersedia.

## Fase 3 — Fitur inti keuangan (semua paket)

**Tujuan:** menyediakan pencatatan transaksi dan ringkasan dasar.

- [x] Implementasikan kategori bawaan pemasukan dan pengeluaran.
- [x] Implementasikan tambah, ubah, hapus, dan daftar transaksi.
- [x] Validasi nominal lebih dari nol dan jenis transaksi harus cocok dengan jenis kategori.
- [x] Implementasikan saldo sebagai total pemasukan dikurangi total pengeluaran.
- [x] Buat dashboard dan halaman transaksi dengan riwayat milik user yang sedang login.
- [x] Terapkan pemeriksaan kepemilikan pada semua operasi data.

**Hasil:** alur utama mencatat dan memantau pemasukan/pengeluaran tersedia di seluruh paket.

**Kriteria selesai:** saldo dan riwayat sesuai transaksi; user tidak dapat membaca atau mengubah data user lain; seluruh validasi bisnis diuji.

**Implementasi:** API menyediakan daftar kategori bawaan, CRUD transaksi dengan filter jenis/bulan/pencarian, dan saldo kumulatif. Query transaksi dibatasi ke User aktif; kategori juga harus bawaan atau milik User dan jenisnya cocok. Dashboard menampilkan total pemasukan/pengeluaran, saldo, dan lima transaksi terbaru. Halaman transaksi menyediakan form tambah/ubah, filter yang disimpan di URL, serta konfirmasi penghapusan. Validasi nominal, tanggal, catatan, jenis kategori, dan isolasi pemilik diuji. Migrasi/seed pada PostgreSQL lokal tetap perlu dijalankan sebelum uji alur end-to-end.

## Fase 4 — Fitur paket Standar

**Tujuan:** membuka fitur tambahan untuk paket Standar dan Platinum.

- [x] Implementasikan kategori buatan user.
- [x] Implementasikan anggaran bulanan per kategori, dengan satu anggaran per user, kategori, bulan, dan tahun.
- [x] Implementasikan agregasi data grafik pengeluaran.
- [x] Implementasikan ekspor transaksi ke CSV.
- [x] Periksa fitur pada tampilan dan API berdasarkan konfigurasi paket; endpoint fitur nonaktif harus menolak permintaan dengan HTTP 403.

**Hasil:** seluruh fitur Standar tersedia bagi Standar dan Platinum, tetapi tidak bagi Gratis.

**Kriteria selesai:** pengguna Gratis tidak dapat membuka atau memanggil fitur berbayar; ekspor CSV dan angka grafik sesuai data yang dimiliki user.

**Implementasi:** halaman kategori, anggaran, dan laporan hanya ditampilkan pada paket yang mengaktifkan fiturnya. API kategori mendukung kategori buatan per User dan mencegah penghapusan jika masih digunakan transaksi atau anggaran. Anggaran bulanan di-upsert per User/kategori/bulan/tahun, hanya untuk kategori pengeluaran yang dapat diakses User, dan menampilkan pemakaian serta ambang 80%/100%. Laporan menghitung total per periode dan menampilkan delapan kategori pengeluaran teratas serta agregat kategori lain; klik kategori membuka daftar transaksi dengan filter periode. Ekspor CSV memuat ringkasan dan rincian transaksi, mengutip nilai dan mencegah formula injection. Filter transaksi mendukung kategori dan rentang tanggal. Endpoint kategori, anggaran, grafik, dan CSV mengembalikan HTTP 403 jika fitur nonaktif. Validasi periode, batas paket, isolasi User, agregasi, dan keamanan CSV diuji. Migrasi PostgreSQL dan uji end-to-end masih perlu dijalankan pada database terkonfigurasi.

## Fase 5 — Fitur paket Platinum

**Tujuan:** melengkapi fitur khusus Platinum.

- [x] Implementasikan ekspor laporan PDF untuk paket Platinum.
- [x] Implementasikan target tabungan dan pencatatan setoran.
- [x] Pastikan setoran tabungan tidak mengubah saldo transaksi.
- [x] Implementasikan peringatan anggaran saat pemakaian mencapai 80% dan 100%, termasuk daftar dan penandaan sudah dibaca.
- [x] Periksa bahwa fitur Platinum tersembunyi dan ditolak di API pada paket Gratis dan Standar.

**Hasil:** fitur Platinum lengkap tanpa mengubah perhitungan saldo dan transaksi inti.

**Kriteria selesai:** PDF memuat laporan yang benar; target dan setoran terisolasi per user; peringatan muncul pada ambang yang ditentukan dan tidak bocor lintas user.

**Implementasi:** halaman /tabungan dan API target/setoran membatasi seluruh data ke User aktif dan hanya mengizinkan paket Platinum. Setoran disimpan terpisah dari transaksi sehingga saldo inti tidak berubah. Peringatan 80%/100% dibuat idempoten saat daftar dibuka, terikat pada anggaran milik User, dan dapat ditandai sudah dibaca; fitur Platinum disembunyikan melalui konfigurasi paket dan Route Handlers mengembalikan 403 untuk paket lain.

## Fase 6 — Integrasi, pengujian, dan keamanan aplikasi

**Tujuan:** memvalidasi sistem secara menyeluruh sebelum deployment.

- [x] Tambahkan pengujian unit untuk aturan bisnis, konfigurasi paket, validasi, dan perhitungan saldo.
- [x] Tambahkan pengujian API untuk autentikasi, otorisasi peran, kepemilikan data, serta respons 403.
- [x] Uji alur utama user dan admin untuk masing-masing paket.
- [x] Periksa penanganan input tidak valid, sesi kedaluwarsa, akses nonaktif, dan data kosong.
- [x] Jalankan lint, pemeriksaan tipe, seluruh tes, serta build produksi; selesaikan kegagalan sebelum rilis.

**Hasil:** perilaku inti dan perbedaan paket terverifikasi secara otomatis.

**Kriteria selesai:** semua pemeriksaan CI lokal lulus dan tidak ada jalur API yang melewati pemeriksaan sesi, kepemilikan, atau fitur paket.

**Implementasi:** 64 tes pada 13 file mencakup validasi dan saldo, konfigurasi paket, login serta pendaftaran/approval, sesi kedaluwarsa/nonaktif, akses Admin, isolasi data, gate fitur Platinum, dan ambang peringatan. `npm run typecheck`, `npm run lint`, dan `npm run build` lulus; lint masih mengeluarkan empat warning unused di skrip `.github/modernize`.

## Fase 7 — Dokumentasi dan deployment

**Tujuan:** merilis tiga produk dari satu repositori dengan database bersama.

- [x] Lengkapi panduan setup lokal, variabel lingkungan, migrasi, seed, dan pilihan `PRODUCT`.
- [x] Dokumentasikan API, arsitektur, dan panduan penggunaan; siapkan isi `docs/` sesuai README.
- [ ] Buat PostgreSQL di Railway dan siapkan `DATABASE_URL` yang dapat diakses aplikasi Vercel.
- [ ] Terapkan migrasi dan seed awal pada database produksi dengan prosedur yang aman.
- [ ] Deploy satu proyek Vercel yang melayani akun Gratis, Standar, dan Platinum berdasarkan paket akses masing-masing.
- [ ] Atur `SESSION_SECRET` terpisah/kuat dan rahasia lain melalui pengaturan environment platform; jangan commit `.env`.
- [ ] Jalankan smoke test untuk login, akses paket, transaksi, serta endpoint fitur berbayar pada setiap deployment.

**Hasil:** satu deployment aktif melayani akun Gratis, Standar, dan Platinum dengan satu database bersama.

**Kriteria selesai:** URL aplikasi dapat diakses; smoke test tiap paket lulus dan fitur mengikuti akses akun; tidak ada rahasia di repositori.

**Implementasi lokal:** panduan setup, API, arsitektur, deployment Vercel/Railway, panduan pengguna, dan template catatan penggunaan AI tersedia di `docs/`. Konfigurasi Prisma sekarang mendaftarkan seed `tsx prisma/seed.ts`; README sudah mengikuti rancangan satu aplikasi Vercel dengan paket yang diperiksa per akun. Resource Railway/Vercel, migrasi dan seed produksi, serta smoke test deployment belum dilakukan karena kredensial dan environment produksi belum tersedia.

## Urutan dependensi

`Fase 0 → Fase 1 → Fase 2 → Fase 3 → Fase 4 → Fase 5 → Fase 6 → Fase 7`

Pengujian dapat ditambahkan bersamaan dengan setiap fase, lalu Fase 6 menjadi gerbang verifikasi integrasi sebelum rilis. Perubahan skema atau fitur yang belum direncanakan perlu diperbarui pada README dan roadmap agar kebutuhan tetap konsisten.
