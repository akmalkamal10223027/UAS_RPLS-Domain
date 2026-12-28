import { JenisTransaksi, Prisma } from '@prisma/client';
import { jsonTanpaCache } from '@/lib/api-input';
import { penggunaUntukApi } from '@/lib/api-user';
import { responsFiturNonaktif } from '@/lib/feature-gate';
import { rentangDariParameter } from '@/lib/report-period';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const fiturDitolak = responsFiturNonaktif('grafik', pengguna.paket);
  if (fiturDitolak) return fiturDitolak;

  const params = new URL(request.url).searchParams;
  const hasilRentang = rentangDariParameter(params);
  if (!hasilRentang.rentang || hasilRentang.error) {
    return jsonTanpaCache({ error: hasilRentang.error }, { status: 400 });
  }
  const rentang = hasilRentang.rentang;
  const wherePeriode = {
    penggunaId: pengguna.id,
    tanggal: { gte: rentang.mulai, lt: rentang.sebelumAkhir },
  };
  type Total = { _sum: { jumlah: Prisma.Decimal | null } };
  type TotalKategori = { kategoriId: string; _sum: { jumlah: Prisma.Decimal | null } };
  const [pemasukan, pengeluaran, agregatKategori]: [Total, Total, TotalKategori[]] = await Promise.all([
    prisma.transaksi.aggregate({
      where: { ...wherePeriode, jenis: JenisTransaksi.PEMASUKAN },
      _sum: { jumlah: true },
    }),
    prisma.transaksi.aggregate({
      where: { ...wherePeriode, jenis: JenisTransaksi.PENGELUARAN },
      _sum: { jumlah: true },
    }),
    prisma.transaksi.groupBy({
      by: ['kategoriId'],
      where: { ...wherePeriode, jenis: JenisTransaksi.PENGELUARAN },
      _sum: { jumlah: true },
    }),
  ]);
  const kategoriIds = agregatKategori.map((item) => item.kategoriId);
  const kategori: { id: string; nama: string }[] = kategoriIds.length
    ? await prisma.kategori.findMany({
        where: {
          id: { in: kategoriIds },
          OR: [{ penggunaId: null }, { penggunaId: pengguna.id }],
        },
        select: { id: true, nama: true },
      })
    : [];
  const namaKategori = new Map<string, string>(kategori.map((item): [string, string] => [item.id, item.nama]));
  const semuaKategori = agregatKategori
    .map((item) => ({
      id: item.kategoriId,
      nama: namaKategori.get(item.kategoriId) ?? 'Kategori',
      jumlah: BigInt(item._sum.jumlah?.toFixed(0) ?? '0'),
    }))
    .sort((a: { id: string; nama: string; jumlah: bigint }, b: { id: string; nama: string; jumlah: bigint }) =>
      a.jumlah === b.jumlah ? a.nama.localeCompare(b.nama, 'id') : a.jumlah > b.jumlah ? -1 : 1,
    );
  const teratas = semuaKategori.slice(0, 8);
  const lainnya = semuaKategori.slice(8);
  if (lainnya.length) {
    teratas.push({
      id: '',
      nama: 'Kategori lain',
      jumlah: lainnya.reduce((total, item) => total + item.jumlah, 0n),
    });
  }

  const totalPemasukan = BigInt(pemasukan._sum.jumlah?.toFixed(0) ?? '0');
  const totalPengeluaran = BigInt(pengeluaran._sum.jumlah?.toFixed(0) ?? '0');
  return jsonTanpaCache({
    periode: rentang.kode,
    totalPemasukan: totalPemasukan.toString(),
    totalPengeluaran: totalPengeluaran.toString(),
    saldo: (totalPemasukan - totalPengeluaran).toString(),
    kategori: teratas.map((item) => ({
      id: item.id,
      nama: item.nama,
      jumlah: item.jumlah.toString(),
    })),
  });
}
