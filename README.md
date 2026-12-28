# DompetKu

Lini Produk Aplikasi Pencatat Keuangan Pribadi Berbasis Web dengan Paket Gratis, Standar, dan Platinum.

DompetKu membantu pengguna mencatat pemasukan dan pengeluaran serta memantau saldo. Satu aplikasi melayani paket Gratis, Standar, dan Platinum secara bersamaan; paket setiap akun disimpan pada akses akun di database.

> **Status:** Fase 0–4 telah diimplementasikan: fondasi produk, autentikasi, administrasi akses email, transaksi, anggaran, laporan, dan ekspor CSV. Migrasi database lokal dan deployment belum diverifikasi.

## Anggota Kelompok 3 (IF - VIII - A)

| Nama | NIM |
|---|---|
| Ahmad Fakih | 10223060 |
| Akmal Kamaludin | 10223027 |
| Mia Rosmiati | 10223015 |

## Link Produk

| Konfigurasi | File | Link |
|---|---|---|
| Gratis | `config/gratis.json` | Belum tersedia |
| Standar | `config/standar.json` | Belum tersedia |
| Platinum | `config/platinum.json` | Belum tersedia |

## Peran Pengguna

- **User:** mencatat dan memantau keuangan sendiri.
- **Admin:** menentukan email yang boleh masuk ke tiap paket. Admin tidak dapat melihat data keuangan User.

User dapat membuat permintaan akun melalui halaman daftar. Akun baru dapat digunakan setelah Admin menyetujui permintaan dan memilih paketnya. Admin juga dapat membuat akun aktif langsung. Satu email hanya dapat memiliki satu akun dan satu paket.

## Fitur per Paket

| Fitur | Gratis | Standar | Platinum |
|---|:---:|:---:|:---:|
| Daftar dan login | ✓ | ✓ | ✓ |
| Kelola akses email (Admin) | ✓ | ✓ | ✓ |
| Catat pemasukan dan pengeluaran | ✓ | ✓ | ✓ |
| Saldo dan riwayat | ✓ | ✓ | ✓ |
| Kategori bawaan | ✓ | ✓ | ✓ |
| Kategori buatan sendiri | - | ✓ | ✓ |
| Anggaran bulanan | - | ✓ | ✓ |
| Grafik pengeluaran | - | ✓ | ✓ |
| Ekspor CSV | - | ✓ | ✓ |
| Ekspor PDF | - | - | ✓ |
| Target tabungan | - | - | ✓ |
| Peringatan anggaran | - | - | ✓ |

## Teknologi (usulan)

| Bagian | Pilihan |
|---|---|
| Web dan API | Next.js (App Router) dengan TypeScript |
| Database | PostgreSQL di Railway |
| ORM | Prisma |
| Login | Email dan kata sandi (bcrypt), sesi dengan cookie httpOnly |
| Grafik | Recharts |
| Ekspor PDF | jsPDF |
| Pengujian | Vitest |
| Hosting aplikasi | Satu proyek Vercel untuk semua paket akun |

## Struktur Folder

```text
config/            gratis.json, standar.json, platinum.json
prisma/            schema.prisma, seed.ts
src/app/           halaman dan route API
src/features/      auth, akses, transaksi, kategori, anggaran,
                   grafik, ekspor, tabungan, peringatan
src/lib/           database, sesi, pemeriksaan fitur
tests/             pengujian, diberi nama sesuai ID kebutuhan
docs/              SRS dan dokumentasi
```

## Konfigurasi Produk

`config/standar.json`:

```json
{
  "paket": "standar",
  "fitur": ["kategori_kustom", "anggaran", "grafik", "ekspor_csv"]
}
```

- `gratis.json` berisi `"fitur": []`.
- `platinum.json` menambahkan `ekspor_pdf`, `target_tabungan`, dan `peringatan`.
- Fitur inti selalu aktif.
- `peringatan` membutuhkan `anggaran`; `ekspor_pdf` membutuhkan `grafik`. Aplikasi gagal dijalankan jika aturan ini dilanggar.
- Fitur yang nonaktif disembunyikan di tampilan **dan ditolak di API** (403).

## Kebutuhan Fungsional

| ID | Kebutuhan | Paket |
|---|---|---|
| FR-AUT-01 | User mengajukan pendaftaran dan login setelah Admin menyetujui paketnya | Semua |
| FR-AKS-01 | Admin menyetujui/menolak pendaftaran, membuat akun, mengubah paket, dan menonaktifkan akses | Semua |
| FR-TRX-01 | User menambah, mengubah, dan menghapus transaksi | Semua |
| FR-SAL-01 | User melihat saldo dan riwayat | Semua |
| FR-KAT-01 | Sistem menyediakan kategori bawaan | Semua |
| FR-KAT-02 | User membuat kategori sendiri | Standar, Platinum |
| FR-ANG-01 | User menetapkan anggaran bulanan per kategori | Standar, Platinum |
| FR-GRF-01 | User melihat grafik pengeluaran | Standar, Platinum |
| FR-EKS-01 | User mengekspor transaksi ke CSV | Standar, Platinum |
| FR-EKS-02 | User mengekspor laporan ke PDF | Platinum |
| FR-TAB-01 | User membuat target dan mencatat setoran | Platinum |
| FR-PRG-01 | Sistem memberi peringatan pada 80% dan 100% anggaran | Platinum |

## Aturan Bisnis

- Saldo = total pemasukan - total pengeluaran.
- Nominal dalam Rupiah dan harus lebih dari 0.
- Jenis transaksi harus sama dengan jenis kategorinya.
- Satu anggaran per User, kategori, bulan, dan tahun.
- Setoran tabungan tidak mengubah saldo.
- User hanya dapat mengakses datanya sendiri.
- Admin tidak dapat melihat data keuangan User.
- Akses diperiksa di setiap permintaan, sehingga penonaktifan langsung berlaku.
- Pendaftaran yang menunggu persetujuan belum dapat login; kata sandinya disimpan sebagai hash.
- Saat Admin membuat akun langsung, kata sandi awal juga disimpan sebagai hash dan harus diberikan kepada User melalui saluran pribadi.

## Database

Ketiga produk memakai satu database.

| Tabel | Kolom utama |
|---|---|
| admin | id, nama, email, password_hash |
| akses_email | email (unik), paket, aktif, tanggal_diberikan, admin_id |
| pengguna | id, nama, email (unik), password_hash |
| pendaftaran_menunggu | nama, email (unik), password_hash, diajukan_pada |
| sesi | token_hash (unik), pengguna_id/admin_id, berakhir_pada |
| kategori | id, nama, jenis, pengguna_id (kosong = bawaan) |
| transaksi | id, pengguna_id, kategori_id, jenis, jumlah, tanggal, catatan |
| anggaran | id, pengguna_id, kategori_id, bulan, tahun, batas_nominal |
| peringatan | id, anggaran_id, ambang_persen, tanggal_muncul, sudah_dibaca |
| target_tabungan | id, pengguna_id, nama, nominal_target, tenggat |
| setoran_tabungan | id, target_id, tanggal, nominal |

## API

| Metode | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Akun dan sesi |
| GET, POST, PATCH | `/api/admin/akses` | Kelola akses email (Admin) |
| GET, POST, DELETE | `/api/admin/pendaftaran` | Tinjau pendaftaran (Admin) |
| POST | `/api/admin/pengguna` | Buat akun pengguna langsung (Admin) |
| GET, POST, PATCH, DELETE | `/api/transaksi` | Transaksi |
| GET | `/api/saldo` | Saldo |
| GET, POST, DELETE | `/api/kategori` | Kategori |
| GET, POST | `/api/anggaran` | Anggaran |
| GET | `/api/laporan` | Ringkasan dan agregasi grafik |
| GET | `/api/laporan/csv` | Ekspor laporan CSV |
| GET, POST | `/api/tabungan` | Target dan setoran |
| GET, PATCH | `/api/peringatan` | Peringatan |

Endpoint pendaftaran menerima JSON `nama`, `email`, dan `kataSandi`. Pendaftaran masuk ke antrean Admin dan belum dapat login sampai disetujui. Admin menyetujui dengan `email` dan `paket` (`gratis`, `standar`, atau `platinum`); DELETE menolak pendaftaran berdasarkan email. Admin dapat membuat akun langsung melalui JSON `nama`, `email`, `kataSandi`, dan `paket`. Kata sandi awal harus diberikan kepada User secara pribadi. Login menerima `email` dan `kataSandi`. Sesi memakai cookie `httpOnly`, dan sesi User diperiksa terhadap status serta paket akses pada setiap permintaan.

API transaksi menerima `jenis` (`pemasukan`/`pengeluaran`), nominal Rupiah bulat positif, `kategoriId`, tanggal `YYYY-MM-DD`, dan `catatan` opsional. PATCH memerlukan `id`; DELETE menerima `id` pada query string. GET dapat difilter dengan `jenis`, `bulan=YYYY-MM`, `dari` dan `hingga` (`YYYY-MM-DD`), `kategoriId`, serta `q`. API saldo menghitung semua transaksi milik User, tidak hanya bulan berjalan.

Kategori buatan menerima `nama` (maksimal 40 karakter) dan `jenis`; kategori yang dipakai transaksi atau anggaran tidak dapat dihapus. Anggaran menerima `kategoriId`, `bulan` (1–12), `tahun`, dan `batasNominal` bulat positif; mengirim ulang kategori/periode yang sama memperbarui batasnya. Laporan menerima `bulan=YYYY-MM` atau pasangan `dari`/`hingga`; unduhan CSV memakai filter periode yang sama. Semua fitur berbayar diperiksa dari konfigurasi paket, dan API fitur nonaktif membalas HTTP 403.

## Halaman

`/login`, `/register`, `/dashboard`, `/transaksi`, `/kategori`, `/anggaran`, `/laporan`, `/tabungan`, `/admin/akses`

## Menjalankan Secara Lokal

Kebutuhan: Node.js versi LTS dan PostgreSQL. Perintah ini berlaku setelah kode dibuat.

```bash
git clone URL_REPOSITORI
cd dompetku
npm install
cp .env.example .env
npm run db:validate
npm run db:migrate
npm run db:seed
npm run dev
```

Isi `.env`:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/dompetku
SESSION_SECRET=ganti_dengan_teks_acak
PRODUCT=gratis
ADMIN_INITIAL_NAME=Admin DompetKu
ADMIN_INITIAL_EMAIL=admin@dompetku.test
ADMIN_INITIAL_PASSWORD=ganti_dengan_kata_sandi_acak_minimal_12_karakter
```

Seed membuat admin awal dari tiga variabel `ADMIN_INITIAL_*` dan kategori bawaan pemasukan/pengeluaran. Kata sandi admin di-hash dengan bcrypt. Seed dapat diulang; kata sandi admin yang sudah ada tidak ditimpa. Gunakan kredensial awal yang hanya diketahui tim.

`PRODUCT` memvalidasi konfigurasi dasar dan menampilkan halaman fondasi `/`; fitur akun yang sudah login mengikuti paket pada akses akun masing-masing. Karena itu pengguna dengan paket berbeda dapat memakai aplikasi yang sama tanpa mengganti `PRODUCT`. Jangan commit file `.env`.

## Deployment (rencana)

**Railway (database)**

1. Buat proyek baru dan tambahkan PostgreSQL.
2. Salin URL koneksi publik (`DATABASE_PUBLIC_URL`). URL internal tidak bisa diakses dari Vercel.
3. Dari komputer lokal, pakai URL itu sebagai `DATABASE_URL`, lalu jalankan `npx prisma migrate deploy` dan `npx prisma db seed`.

**Vercel (aplikasi)**

Impor repositori sebagai satu proyek aplikasi dan gunakan satu PostgreSQL bersama. Admin memilih paket tiap pengguna dari dashboard; konfigurasi fiturnya dimuat dari `config/<paket>.json` berdasarkan akses akun.

Proyek memerlukan `DATABASE_URL` (URL publik Railway), `SESSION_SECRET`, dan `PRODUCT` yang valid untuk halaman fondasi.

## Akun Demo (rencana)

Akun ini belum aktif. Kata sandi akan dicantumkan setelah deployment.

| Peran | Email | Paket |
|---|---|---|
| Admin | admin@dompetku.test | Semua |
| User | gratis@dompetku.test | Gratis |
| User | standar@dompetku.test | Standar |
| User | platinum@dompetku.test | Platinum |

## Isi Folder `docs/` (rencana)

| Path | Isi |
|---|---|
| `docs/SRS.pdf` | Spesifikasi kebutuhan perangkat lunak |
| `docs/arsitektur/` | Diagram komponen atau deployment dan teknologi |
| `docs/planning/` | Rencana iterasi, pembagian tugas, dan progres |
| `docs/api/` | Dokumentasi API atau modul utama |
| `docs/penggunaan-ai/` | Model, tools, prompt, verifikasi, dan refleksi |
