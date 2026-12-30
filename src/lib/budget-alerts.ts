import { JenisTransaksi, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { rentangDariBulan } from '@/lib/report-period';

/** Simpan peringatan ambang secara idempoten untuk anggaran pada bulan berjalan. */
export async function sinkronkanPeringatanAnggaran(penggunaId: string, bulan: string) {
  const rentang = rentangDariBulan(bulan);
  if (!rentang) return;
  const [tahun, nomorBulan] = bulan.split('-').map(Number);
  const [anggaran, total] = await Promise.all([
    prisma.anggaran.findMany({
      where: { penggunaId, bulan: nomorBulan, tahun },
      select: { id: true, kategoriId: true, batasNominal: true },
    }),
    prisma.transaksi.groupBy({
      by: ['kategoriId'],
      where: {
        penggunaId,
        jenis: JenisTransaksi.PENGELUARAN,
        tanggal: { gte: rentang.mulai, lt: rentang.sebelumAkhir },
      },
      _sum: { jumlah: true },
    }),
  ]);
  const terpakai = new Map<string, Prisma.Decimal | null>(
    total.map((item) => [item.kategoriId, item._sum.jumlah]),
  );
  for (const item of anggaran) {
    const jumlah = BigInt(terpakai.get(item.kategoriId)?.toFixed(0) ?? '0');
    const batas = BigInt(item.batasNominal.toFixed(0));
    for (const ambangPersen of [80, 100]) {
      if (jumlah * 100n < batas * BigInt(ambangPersen)) continue;
      await prisma.peringatan.upsert({
        where: { anggaranId_ambangPersen: { anggaranId: item.id, ambangPersen } },
        create: { anggaranId: item.id, ambangPersen },
        update: {},
      });
    }
  }
}
