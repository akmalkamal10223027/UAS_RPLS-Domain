import { JenisTransaksi, Prisma } from '@prisma/client';
import { jsonTanpaCache } from '@/lib/api-input';
import { penggunaUntukApi } from '@/lib/api-user';
import { responsFiturNonaktif } from '@/lib/feature-gate';
import { rentangDariParameter } from '@/lib/report-period';
import { prisma } from '@/lib/prisma';

function amanUntukCsv(value: string): string {
  const aman = /^[\s\u0000-\u001f\u007f]*[=+\-@]/u.test(value) ? `'${value}` : value;
  return `"${aman.replace(/"/gu, '""')}"`;
}

function barisCsv(values: string[]): string {
  return values.map(amanUntukCsv).join(',');
}

export async function GET(request: Request) {
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const fiturDitolak = responsFiturNonaktif('ekspor_csv', pengguna.paket);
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
  type TransaksiTerpilih = {
    tanggal: Date;
    jenis: JenisTransaksi;
    jumlah: Prisma.Decimal;
    catatan: string | null;
    kategori: { nama: string };
  };
  const [pemasukan, pengeluaran, transaksi]: [Total, Total, TransaksiTerpilih[]] = await Promise.all([
    prisma.transaksi.aggregate({
      where: { ...wherePeriode, jenis: JenisTransaksi.PEMASUKAN },
      _sum: { jumlah: true },
    }),
    prisma.transaksi.aggregate({
      where: { ...wherePeriode, jenis: JenisTransaksi.PENGELUARAN },
      _sum: { jumlah: true },
    }),
    prisma.transaksi.findMany({
      where: wherePeriode,
      orderBy: [{ tanggal: 'asc' }, { id: 'asc' }],
      select: {
        tanggal: true,
        jenis: true,
        jumlah: true,
        catatan: true,
        kategori: { select: { nama: true } },
      },
    }),
  ]);
  const totalPemasukan = BigInt(pemasukan._sum.jumlah?.toFixed(0) ?? '0');
  const totalPengeluaran = BigInt(pengeluaran._sum.jumlah?.toFixed(0) ?? '0');
  const rows = [
    barisCsv(['Periode', rentang.kode]),
    barisCsv(['Total pemasukan', totalPemasukan.toString()]),
    barisCsv(['Total pengeluaran', totalPengeluaran.toString()]),
    barisCsv(['Saldo', (totalPemasukan - totalPengeluaran).toString()]),
    '',
    barisCsv(['Tanggal', 'Jenis', 'Kategori', 'Catatan', 'Nominal']),
    ...transaksi.map((item) =>
      barisCsv([
        item.tanggal.toISOString().slice(0, 10),
        item.jenis === JenisTransaksi.PEMASUKAN ? 'Pemasukan' : 'Pengeluaran',
        item.kategori.nama,
        item.catatan ?? '',
        item.jumlah.toFixed(0),
      ]),
    ),
  ];
  const isi = `\uFEFF${rows.join('\r\n')}`;
  const filename = `laporan-${rentang.kode}.csv`;
  return new Response(isi, {
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Type': 'text/csv; charset=utf-8',
    },
  });
}
