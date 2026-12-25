# Deployment — Vercel + Railway

Satu repositori menghasilkan tiga deployment Vercel (`gratis`, `standar`, `platinum`) yang berbagi satu PostgreSQL di Railway. Panduan ini menyiapkan fondasi pada Fase 0; langkah migrasi, seed, dan smoke test fitur menyusul pada Fase 7.

## 1. Railway — PostgreSQL

1. Buat proyek baru, tambahkan layanan **PostgreSQL**.
2. Di tab **Connect**, salin **Public Network URL** (`DATABASE_PUBLIC_URL`). URL `*.railway.internal` hanya bisa diakses dari dalam Railway dan **tidak bisa** dipakai Vercel.
3. Simpan URL publik itu sebagai `DATABASE_URL` di tiap proyek Vercel. Jika koneksi menuntut TLS, pastikan parameter `sslmode=require` ada pada URL.
4. Migrasi dan seed dijalankan dari komputer lokal dengan URL publik yang sama (`DATABASE_URL=... npm run db:deploy`), bukan dari build Vercel.

## 2. Vercel — tiga proyek dari satu repositori

Impor repositori yang sama tiga kali dengan nama proyek berbeda:

| Proyek | `PRODUCT` |
|---|---|
| `dompetku-gratis` | `gratis` |
| `dompetku-standar` | `standar` |
| `dompetku-platinum` | `platinum` |

Pengaturan build (terdeteksi otomatis, tetap diperiksa):

| Pengaturan | Nilai | Alasan |
|---|---|---|
| Framework Preset | Next.js | App Router |
| Install Command | `npm install` | Menjalankan `postinstall` → `prisma generate` agar klien Prisma tersedia di serverless |
| Build Command | `npm run build` | Memvalidasi `PRODUCT` lewat `src/instrumentation.ts` saat server mulai |
| Root Directory | `.` | Satu basis kode untuk semua paket |

Variabel lingkungan per proyek:

| Nama | Nilai |
|---|---|
| `DATABASE_URL` | `DATABASE_PUBLIC_URL` dari Railway |
| `SESSION_SECRET` | String acak ≥ 32 karakter, **berbeda** di tiap proyek |
| `PRODUCT` | `gratis` / `standar` / `platinum` sesuai tabel di atas |

Buat `SESSION_SECRET` dengan `openssl rand -base64 32`. Jangan commit `.env`; gunakan `.env.example` sebagai templat.

## 3. Invarians yang harus dijaga

- **`PRODUCT` mengatur fitur yang diekspos deployment, `akses_email.paket` menentukan paket User.** Keduanya harus cocok: email yang diberi paket `platinum` oleh Admin hanya boleh masuk ke deployment `dompetku-platinum`. Pengecekan ini diterapkan penuh pada Fase 2 (`FR-AUT-01`).
- Satu database bersama berarti satu email hanya memiliki satu entri `akses_email`; tidak ada duplikasi akun lintas paket.
- `src/instrumentation.ts` memanggil `konfigurasiAktif()` saat startup. Jika `PRODUCT` salah atau konfigurasi melanggar aturan dependensi (`peringatan` butuh `anggaran`, `ekspor_pdf` butuh `grafik`), proses gagal lebih awal daripada melayani halaman yang setengah aktif.
- Hash kata sandi memakai `bcryptjs` (implementasi bcrypt murni JavaScript) agar tidak bergantung pada biner native saat build serverless Vercel. Fase 2 memakai paket ini untuk `password_hash`.

## 4. Smoke check Fase 0

Setelah ketiga proyek terdeploy, buka `/` pada tiap URL dan pastikan:

| URL | Paket aktif | Fitur opsional aktif |
|---|---|---|
| `dompetku-gratis` | Gratis | 0 dari 7 |
| `dompetku-standar` | Standar | 4 dari 7 |
| `dompetku-platinum` | Platinum | 7 dari 7 |

Halaman `/` pada Fase 0 adalah penanda konfigurasi, bukan antarmuka final.
