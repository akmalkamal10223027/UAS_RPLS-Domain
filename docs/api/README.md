# Referensi API

Semua endpoint menerima dan mengembalikan JSON kecuali ekspor CSV. Perubahan data memerlukan origin yang sama. Endpoint User membaca sesi cookie `httpOnly`; identitas pemilik diambil dari sesi, bukan dari body. Endpoint Admin hanya menerima sesi Admin. API fitur yang tidak termasuk paket akun mengembalikan `403`.

## Autentikasi dan Admin

| Metode | Endpoint | Akses | Ringkasan |
|---|---|---|---|
| POST | `/api/auth/register` | Publik | `{ nama, email, kataSandi }`; mengantrekan pendaftaran (`202`). |
| POST | `/api/auth/login` | Publik | `{ email, kataSandi }`; membuat cookie sesi jika kredensial dan akses aktif benar. |
| POST | `/api/auth/logout` | Sesi | Menghapus sesi saat ini. |
| GET, POST, PATCH | `/api/admin/akses` | Admin | Membaca, memberi, mengubah paket/status akses email. |
| GET, POST, DELETE | `/api/admin/pendaftaran` | Admin | Membaca antrean, menyetujui dengan `{ email, paket }`, atau menolak dengan `{ email }`. |
| POST | `/api/admin/pengguna` | Admin | Membuat akun langsung dengan `{ nama, email, kataSandi, paket }`. |

Respons umum autentikasi: `400` input tidak valid, `401` sesi/login tidak valid, `403` peran tidak cukup, dan `409` email sudah digunakan.

## Data User

| Metode | Endpoint | Paket | Ringkasan |
|---|---|---|---|
| GET, POST, PATCH, DELETE | `/api/transaksi` | Semua | CRUD transaksi; `GET` mendukung filter `jenis`, `bulan`, `dari`, `hingga`, `kategoriId`, `q`. `PATCH` memerlukan `id`; `DELETE` menerima `?id=`. |
| GET | `/api/saldo` | Semua | Ringkasan pemasukan, pengeluaran, dan saldo dari seluruh transaksi User. |
| GET | `/api/kategori` | Semua | Kategori bawaan dan milik User. |
| POST, DELETE | `/api/kategori` | Standar, Platinum | Membuat kategori; hapus dengan `?id=` jika belum dipakai. |
| GET, POST | `/api/anggaran` | Standar, Platinum | Baca/simpan anggaran bulanan per kategori. `GET` memakai `?bulan=YYYY-MM`. |
| GET | `/api/laporan` | Standar, Platinum | Ringkasan dan agregat laporan memakai `?bulan=YYYY-MM` atau `?dari=YYYY-MM-DD&hingga=YYYY-MM-DD`. |
| GET | `/api/laporan/csv` | Standar, Platinum | Unduh rincian dan ringkasan CSV dengan filter periode laporan. |
| GET, POST, DELETE | `/api/tabungan` | Platinum | Daftar/buat target; hapus dengan `?id=`. Input buat: `{ nama, nominalTarget, tenggat? }`. |
| POST | `/api/tabungan/[targetId]/setoran` | Platinum | Catat `{ nominal, tanggal }` untuk target milik User. Setoran tidak mengubah transaksi atau saldo. |
| GET, PATCH | `/api/peringatan` | Platinum | Baca peringatan; tandai dibaca dengan `{ id }`. Peringatan anggaran dibuat saat daftar dibaca atau endpoint anggaran dimuat. |

## Bentuk data dan validasi

- Nominal dikirim sebagai bilangan Rupiah bulat positif, biasanya string desimal agar tidak kehilangan presisi.
- Tanggal memakai `YYYY-MM-DD`; periode bulanan memakai `YYYY-MM`.
- Tanggal/periode, kepemilikan kategori/target, panjang teks, dan jenis transaksi divalidasi server.
- Status sesi kedaluwarsa atau akses User nonaktif menghasilkan `401` pada permintaan User berikutnya.
- Jangan mengirim `penggunaId` dari klien sebagai dasar hak akses; server mengabaikannya dan memakai ID sesi.
