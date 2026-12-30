# Deployment Vercel + Railway

DompetKu memakai satu proyek Vercel dan satu PostgreSQL Railway untuk akun Gratis, Standar, dan Platinum. Paket fitur diambil dari akses setiap akun (`akses_email.paket`), jadi tidak perlu tiga proyek Vercel atau tiga environment `PRODUCT`.

## 1. Siapkan PostgreSQL Railway

1. Buat proyek Railway dan tambahkan layanan PostgreSQL.
2. Database Railway privat secara default. Aktifkan **Public Access/TCP Proxy** pada layanan database agar komputer lokal dan Vercel di luar proyek Railway dapat terhubung.
3. Salin `DATABASE_PUBLIC_URL` yang dibuat Railway. Pakai URL ini sebagai `DATABASE_URL` di Vercel dan pada shell lokal ketika menjalankan migrasi/seed produksi. Jangan gunakan URL internal `*.railway.internal` dari Vercel.
4. Simpan URL dengan aman. Public TCP Proxy membuka database ke jaringan publik dan dapat menimbulkan biaya egress; batasi penggunaan kredensial dan rotasi jika pernah terpapar.

## 2. Terapkan schema dan seed dengan urutan aman

Sebelum migrasi pertama, periksa project/environment Railway dan buat backup/snapshot database. Di komputer operator, gunakan `.env` lokal yang tidak di-commit:

```env
DATABASE_URL=<DATABASE_PUBLIC_URL dari Railway>
ADMIN_INITIAL_NAME=<nama admin awal>
ADMIN_INITIAL_EMAIL=<email admin tim>
ADMIN_INITIAL_PASSWORD=<kata sandi unik minimal 12 karakter>
```

Jalankan dari root repository:

```powershell
npm ci
npm run db:validate
npm run db:deploy
npm run db:seed
npx prisma migrate status
```

`db:deploy` hanya menerapkan migrasi yang sudah dicatat. Jangan menjalankan `db:migrate` terhadap database produksi. Seed membuat Admin awal dan kategori bawaan secara idempoten; seed tidak mereset kata sandi Admin yang telah ada. Verifikasi Admin dapat masuk, lalu hapus nilai `ADMIN_INITIAL_*` dari environment operator. Jangan pernah menaruh ketiga variabel itu di Vercel.

## 3. Impor ke Vercel

1. Impor repository GitHub sebagai **satu** proyek Vercel. Framework Next.js terdeteksi otomatis; gunakan root directory repository dan perintah build default `npm run build`.
2. Atur environment variables untuk Production dan Preview sesuai kebutuhan:

| Variable | Nilai |
|---|---|
| `DATABASE_URL` | URL publik Railway yang disalin di langkah 1 |
| `SESSION_SECRET` | Rahasia acak sekurangnya 32 byte; buat nilai berbeda untuk Production dan Preview |
| `PRODUCT` | Salah satu konfigurasi valid, misalnya `gratis`; ini memvalidasi konfigurasi awal aplikasi, bukan paket akses akun |

Jangan gunakan prefix `NEXT_PUBLIC_` pada rahasia. Environment variables dikelola di pengaturan proyek Vercel; deployment baru diperlukan setelah nilainya diubah. Vercel mendeteksi Next.js dan mengatur build Next.js tanpa `vercel.json` khusus.

## 4. Buat akses Admin dan akun paket

Setelah deploy, masuk sebagai Admin yang dibuat oleh seed. Admin dapat menyetujui pendaftaran dengan paket yang dipilih atau membuat akun langsung dari `/admin/akses`. Buat satu User uji untuk setiap paket. Ketiga paket mengakses URL aplikasi yang sama; navigasi dan API mengecek paket dari database.

## 5. Smoke test produksi

Catat hasil dan tanggal pemeriksaan sebelum menyatakan deployment siap:

- [ ] URL Production membuka halaman login dan aset aplikasi.
- [ ] Admin dapat masuk, membaca antrean, membuat User, mengubah paket, dan menonaktifkan akses.
- [ ] User Gratis dapat masuk, mencatat transaksi, dan melihat saldo.
- [ ] User Standar juga dapat memakai kategori, anggaran, laporan, dan CSV.
- [ ] User Platinum juga dapat memakai PDF, tabungan, setoran, dan peringatan anggaran.
- [ ] Dengan akun Gratis/Standar, URL halaman Platinum tidak tersedia dan API fitur Platinum membalas `403`.
- [ ] Data satu User tidak muncul untuk User lain; menonaktifkan akses membuat sesi User ditolak.
- [ ] Log Vercel tidak berisi kredensial; `.env` tidak terlacak oleh Git.

## Batasan status saat ini

Dokumen ini menjelaskan langkah deployment, tetapi belum ada URL produksi, database Railway, environment Vercel, backup produksi, atau smoke test deployment di repository. Jangan menandai layanan aktif sebelum pemilik akun membuat resource, menaruh rahasia, menjalankan migrasi/seed, dan mencatat hasil checklist.

## Rujukan provider

- [Railway PostgreSQL dan koneksi eksternal](https://docs.railway.com/databases/postgresql)
- [Vercel: deploy Next.js](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Vercel: environment variables](https://vercel.com/docs/environment-variables)
