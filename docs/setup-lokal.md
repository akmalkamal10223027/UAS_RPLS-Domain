# Setup lokal

## Prasyarat

- Node.js 20.9 atau lebih baru dan npm.
- PostgreSQL lokal atau database PostgreSQL yang dapat dijangkau dari komputer pengembang.
- Git.

## Instalasi

```powershell
git clone <URL_REPOSITORI>
cd UAS_RPLS-Domain
npm ci
Copy-Item .env.example .env
```

Isi `.env` dengan koneksi PostgreSQL dan nilai rahasia. Buat `SESSION_SECRET` acak minimal 32 byte, misalnya `openssl rand -base64 32`. Pilih `PRODUCT` yang valid (`gratis`, `standar`, atau `platinum`). Isi `ADMIN_INITIAL_NAME`, `ADMIN_INITIAL_EMAIL`, dan `ADMIN_INITIAL_PASSWORD`; kata sandi seed minimal 12 karakter.

Jangan masukkan `.env`, URL database, kata sandi, atau token ke Git. Untuk deployment, isi rahasia di pengaturan environment Vercel, bukan di file proyek.

## Database dan seed

Pastikan database tersedia, lalu jalankan:

```powershell
npm run db:validate
npm run db:deploy
npm run db:seed
```

`db:deploy` menerapkan migrasi yang sudah ada pada database kosong atau yang sebelumnya dimigrasikan. Seed `tsx prisma/seed.ts` terdaftar pada `prisma.config.ts`. Saat mengubah `schema.prisma` selama pengembangan lokal, gunakan `npm run db:migrate` untuk membuat migrasi baru; jangan memakai perintah itu pada produksi.

Seed memakai tiga variabel `ADMIN_INITIAL_*`, membuat/memperbarui nama Admin awal tanpa menimpa kata sandi Admin yang sudah ada, dan menambahkan kategori bawaan tanpa duplikat. Jalankan seed lagi hanya bila perlu memulihkan kategori bawaan atau menyiapkan Admin awal.

## Menjalankan dan memeriksa

```powershell
npm run dev
```

Buka `http://localhost:3000`. Jalur masuk utama: `/login`, `/register`, `/dashboard`, `/transaksi`, `/anggaran`, `/laporan`, `/tabungan`, dan `/admin/akses`. Halaman fitur berbayar hanya muncul sesuai paket yang tersimpan pada akun.

Pemeriksaan lokal:

```powershell
npm run test
npm run typecheck
npm run lint
npm run build
```

Perintah `db:deploy` membutuhkan `DATABASE_URL` yang dapat dijangkau. Test suite Vitest memakai mock database untuk tes API dan aturan bisnis; tes ini tidak menggantikan smoke test dengan PostgreSQL nyata.
