# Panduan pengguna

## User

1. Buka `/register`, isi nama, email, dan kata sandi. Permintaan akan menunggu persetujuan Admin.
2. Setelah Admin menentukan paket dan menyetujui akun, masuk melalui `/login`.
3. Catat pemasukan/pengeluaran pada **Transaksi**. Pilih kategori dengan jenis yang sesuai; transaksi hanya dapat dilihat akun pemilik.
4. **Ringkasan** memperlihatkan saldo dan transaksi terbaru. Saldo dihitung dari transaksi pemasukan dikurangi transaksi pengeluaran.
5. Standar dan Platinum dapat mengatur kategori, anggaran, laporan, serta CSV.
6. Platinum juga dapat mengunduh PDF, membuat target tabungan, dan melihat peringatan anggaran. Setoran tabungan dicatat terpisah dan tidak mengubah saldo.
7. Gunakan tombol **Keluar** untuk mengakhiri sesi.

## Admin

1. Masuk dengan akun Admin lalu buka `/admin/akses`.
2. Tinjau antrean pendaftaran; saat menyetujui, pilih paket Gratis, Standar, atau Platinum.
3. Admin dapat membuat akun aktif langsung, mengubah paket akses, dan menonaktifkan/mengaktifkan akses email.
4. Admin mengelola akses akun saja dan tidak mendapat halaman atau endpoint untuk membaca transaksi User.

## Perbedaan paket

| Fitur | Gratis | Standar | Platinum |
|---|---|---|---|
| Transaksi, saldo, riwayat | Ya | Ya | Ya |
| Kategori kustom, anggaran, laporan, CSV | Tidak | Ya | Ya |
| PDF, target tabungan, peringatan | Tidak | Tidak | Ya |

Paket disimpan pada akses email akun. Semua paket memakai aplikasi yang sama; Admin dapat mengganti paket tanpa memindahkan data ke deployment lain.
