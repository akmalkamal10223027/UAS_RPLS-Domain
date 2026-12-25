import { JenisTransaksi, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

function tanggalISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function hitungSaldo(
  totalPemasukan: Prisma.Decimal,
  totalPengeluaran: Prisma.Decimal,
): Prisma.Decimal {
  return totalPemasukan.minus(totalPengeluaran);
}

export async function ringkasanKeuangan(penggunaId: string) {
  type TotalPerJenis = {
    jenis: JenisTransaksi;
    _sum: { jumlah: Prisma.Decimal | null };
  };
  type TransaksiTerbaru = {
    id: string;
    jenis: JenisTransaksi;
    jumlah: Prisma.Decimal;
    tanggal: Date;
    catatan: string | null;
    kategori: { nama: string };
  };
  const [totalPerJenis, transaksiTerbaru]: [TotalPerJenis[], TransaksiTerbaru[]] =
    await Promise.all([
      prisma.transaksi.groupBy({
      by: ['jenis'],
      where: { penggunaId },
      _sum: { jumlah: true },
      }),
      prisma.transaksi.findMany({
      where: { penggunaId },
      orderBy: [{ tanggal: 'desc' }, { id: 'desc' }],
      take: 5,
      select: {
        id: true,
        jenis: true,
        jumlah: true,
        tanggal: true,
        catatan: true,
        kategori: { select: { nama: true } },
      },
      }),
    ]);

  const zero = new Prisma.Decimal(0);
  const pemasukan =
    totalPerJenis.find((item) => item.jenis === JenisTransaksi.PEMASUKAN)?._sum.jumlah ?? zero;
  const pengeluaran =
    totalPerJenis.find((item) => item.jenis === JenisTransaksi.PENGELUARAN)?._sum.jumlah ?? zero;

  return {
    totalPemasukan: pemasukan.toFixed(0),
    totalPengeluaran: pengeluaran.toFixed(0),
    saldo: hitungSaldo(pemasukan, pengeluaran).toFixed(0),
    transaksiTerbaru: transaksiTerbaru.map((item) => ({
      id: item.id,
      jenis: item.jenis.toLowerCase(),
      jumlah: item.jumlah.toFixed(0),
      tanggal: tanggalISO(item.tanggal),
      catatan: item.catatan,
      kategori: item.kategori.nama,
    })),
  };
}
