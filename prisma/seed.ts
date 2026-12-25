import { hash } from 'bcryptjs';
import { PrismaClient, JenisTransaksi } from '@prisma/client';

const prisma = new PrismaClient();

const kategoriBawaan = [
  { nama: 'Gaji', jenis: JenisTransaksi.PEMASUKAN },
  { nama: 'Usaha', jenis: JenisTransaksi.PEMASUKAN },
  { nama: 'Hadiah', jenis: JenisTransaksi.PEMASUKAN },
  { nama: 'Pemasukan lain', jenis: JenisTransaksi.PEMASUKAN },
  { nama: 'Makanan', jenis: JenisTransaksi.PENGELUARAN },
  { nama: 'Transportasi', jenis: JenisTransaksi.PENGELUARAN },
  { nama: 'Tagihan', jenis: JenisTransaksi.PENGELUARAN },
  { nama: 'Belanja', jenis: JenisTransaksi.PENGELUARAN },
  { nama: 'Kesehatan', jenis: JenisTransaksi.PENGELUARAN },
  { nama: 'Pendidikan', jenis: JenisTransaksi.PENGELUARAN },
  { nama: 'Pengeluaran lain', jenis: JenisTransaksi.PENGELUARAN },
];

async function main() {
  const nama = process.env.ADMIN_INITIAL_NAME?.trim();
  const email = process.env.ADMIN_INITIAL_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_INITIAL_PASSWORD;

  if (!nama || !email || !password) {
    throw new Error(
      'ADMIN_INITIAL_NAME, ADMIN_INITIAL_EMAIL, dan ADMIN_INITIAL_PASSWORD wajib diisi untuk menjalankan seed.',
    );
  }
  if (password.length < 12) {
    throw new Error('ADMIN_INITIAL_PASSWORD harus memiliki minimal 12 karakter.');
  }

  const passwordHash = await hash(password, 12);

  await prisma.$transaction(async (tx) => {
    await tx.admin.upsert({
      where: { email },
      create: { nama, email, passwordHash },
      // Seed berulang tidak mereset kata sandi admin yang telah diubah.
      update: { nama },
    });

    await tx.kategori.createMany({
      data: kategoriBawaan,
      skipDuplicates: true,
    });
  });

  console.info(`Seed selesai: admin ${email} dan ${kategoriBawaan.length} kategori bawaan tersedia.`);
}

main()
  .catch((error: unknown) => {
    console.error('Seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
