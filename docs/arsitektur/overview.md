# Ringkasan arsitektur

DompetKu adalah satu aplikasi Next.js App Router dengan Route Handlers, TypeScript, Prisma, dan PostgreSQL. Data seluruh paket berada pada database yang sama.

## Batas akun dan paket

- Cookie sesi `httpOnly` berisi token acak; database menyimpan HMAC token, bukan token mentah.
- `ambilSesiAktif()` memeriksa masa berlaku, peran, serta status akses akun. API User memakai `penggunaUntukApi()`; route Admin memeriksa sesi Admin.
- `akses_email.paket` menentukan fitur akun. `feature-gate.ts` menerapkan aturan yang sama di halaman dan API, termasuk `403` untuk API berbayar yang tidak aktif.
- Semua query transaksi, target, setoran, anggaran, dan peringatan dibatasi berdasarkan ID User sesi atau relasi anggaran milik User.

## Data

Prisma schema dan migrasi berada di `prisma/`. Akun mengacu pada satu email akses unik. Setoran berelasi ke target tabungan, bukan ke transaksi; karena itu setoran tidak memengaruhi perhitungan saldo inti.

## Pengujian

Vitest menguji fungsi validasi dan aturan bisnis langsung, serta Route Handler dengan mock Prisma untuk autentikasi, paket, input, dan kepemilikan. `npm run typecheck`, `npm run lint`, dan `npm run build` menjadi pemeriksaan lokal. Untuk verifikasi deployment tetap lakukan smoke test terhadap PostgreSQL nyata.
