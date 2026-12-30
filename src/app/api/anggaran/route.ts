import { JenisTransaksi, Prisma, type Anggaran as ModelAnggaran } from '@prisma/client';
import {
  InputRequestError,
  bacaJson,
  jsonTanpaCache,
  originSesuai,
} from '@/lib/api-input';
import { penggunaUntukApi } from '@/lib/api-user';
import { adalahObjek } from '@/lib/auth-validation';
import { responsFiturNonaktif } from '@/lib/feature-gate';
import { rentangDariParameter } from '@/lib/report-period';
import { rentangDariBulan } from '@/lib/report-period';
import { validasiJumlah } from '@/lib/transaction-validation';
import { prisma } from '@/lib/prisma';
import { sinkronkanPeringatanAnggaran } from '@/lib/budget-alerts';

function periodeDariInput(bulan: unknown, tahun: unknown): {
  bulan: number;
  tahun: number;
  mulai: Date;
  sebelumAkhir: Date;
} | null {
  if (
    typeof bulan !== 'number' ||
    !Number.isInteger(bulan) ||
    bulan < 1 ||
    bulan > 12 ||
    typeof tahun !== 'number' ||
    !Number.isInteger(tahun) ||
    tahun < 1 ||
    tahun > 9999
  ) {
    return null;
  }
  const rentang = rentangDariBulan(`${String(tahun).padStart(4, '0')}-${String(bulan).padStart(2, '0')}`);
  if (!rentang) return null;
  return {
    bulan,
    tahun,
    mulai: rentang.mulai,
    sebelumAkhir: rentang.sebelumAkhir,
  };
}

function perhitunganAnggaran(
  anggaran: Pick<ModelAnggaran, 'id' | 'bulan' | 'tahun' | 'batasNominal'>,
  kategori: { id: string; nama: string },
  terpakaiValue: string,
) {
  const batas = BigInt(anggaran.batasNominal.toFixed(0));
  const terpakai = BigInt(terpakaiValue);
  const persentaseRatusan = (terpakai * 10000n + batas / 2n) / batas;
  const persen = `${persentaseRatusan / 100n}.${String(persentaseRatusan % 100n).padStart(2, '0')}`;
  return {
    id: anggaran.id,
    kategoriId: kategori.id,
    kategori: kategori.nama,
    bulan: anggaran.bulan,
    tahun: anggaran.tahun,
    batasNominal: batas.toString(),
    terpakai: terpakai.toString(),
    persen,
    lebihNominal: terpakai > batas ? (terpakai - batas).toString() : '0',
    mencapai80Persen: terpakai * 100n >= batas * 80n,
    mencapai100Persen: terpakai >= batas,
  };
}

export async function GET(request: Request) {
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const fiturDitolak = responsFiturNonaktif('anggaran', pengguna.paket);
  if (fiturDitolak) return fiturDitolak;

  const params = new URL(request.url).searchParams;
  const bulanParam = params.get('bulan');
  const rentang = rentangDariParameter(params);
  if (rentang.error || !rentang.rentang) {
    return jsonTanpaCache({ error: rentang.error }, { status: 400 });
  }
  if (bulanParam && !/^\d{4}-(0[1-9]|1[0-2])$/u.test(bulanParam)) {
    return jsonTanpaCache({ error: 'Bulan harus berformat YYYY-MM.' }, { status: 400 });
  }
  if (params.has('dari') || params.has('hingga')) {
    return jsonTanpaCache({ error: 'Anggaran hanya dapat dimuat untuk satu bulan.' }, { status: 400 });
  }

  const [tahun, bulan] = rentang.rentang.kode.split('-').map(Number);
  await sinkronkanPeringatanAnggaran(pengguna.id, rentang.rentang.kode);
  type AnggaranTerpilih = Pick<ModelAnggaran, 'id' | 'kategoriId' | 'bulan' | 'tahun' | 'batasNominal'> & {
    kategori: { id: string; nama: string };
  };
  type TotalPengeluaran = { kategoriId: string; _sum: { jumlah: Prisma.Decimal | null } };
  type KategoriTerpilih = { id: string; nama: string };
  const [anggaran, pengeluaran, kategori]: [
    AnggaranTerpilih[],
    TotalPengeluaran[],
    KategoriTerpilih[],
  ] = await Promise.all([
    prisma.anggaran.findMany({
      where: { penggunaId: pengguna.id, bulan, tahun },
      orderBy: [{ kategori: { nama: 'asc' } }],
      select: {
        id: true,
        kategoriId: true,
        bulan: true,
        tahun: true,
        batasNominal: true,
        kategori: { select: { id: true, nama: true } },
      },
    }),
    prisma.transaksi.groupBy({
      by: ['kategoriId'],
      where: {
        penggunaId: pengguna.id,
        jenis: JenisTransaksi.PENGELUARAN,
        tanggal: { gte: rentang.rentang.mulai, lt: rentang.rentang.sebelumAkhir },
      },
      _sum: { jumlah: true },
    }),
    prisma.kategori.findMany({
      where: {
        jenis: JenisTransaksi.PENGELUARAN,
        OR: [{ penggunaId: null }, { penggunaId: pengguna.id }],
      },
      orderBy: { nama: 'asc' },
      select: { id: true, nama: true },
    }),
  ]);
  const totalPerKategori = new Map<string, string>(
    pengeluaran.map((item): [string, string] => [
      item.kategoriId,
      item._sum.jumlah?.toFixed(0) ?? '0',
    ]),
  );
  return jsonTanpaCache({
    bulan,
    tahun,
    anggaran: anggaran.map((item) =>
      perhitunganAnggaran(
        item,
        { id: item.kategori.id, nama: item.kategori.nama },
        totalPerKategori.get(item.kategoriId) ?? '0',
      ),
    ),
    kategori: kategori.map((item) => ({ id: item.id, nama: item.nama })),
  });
}

export async function POST(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const fiturDitolak = responsFiturNonaktif('anggaran', pengguna.paket);
  if (fiturDitolak) return fiturDitolak;

  let body: unknown;
  try {
    body = await bacaJson(request);
  } catch (error) {
    if (error instanceof InputRequestError) {
      return jsonTanpaCache({ error: error.message }, { status: 400 });
    }
    throw error;
  }
  if (!adalahObjek(body)) {
    return jsonTanpaCache({ error: 'Body permintaan tidak valid.' }, { status: 400 });
  }
  const kategoriId =
    typeof body.kategoriId === 'string' ? body.kategoriId.trim() : '';
  const periode = periodeDariInput(body.bulan, body.tahun);
  const batasNominal = validasiJumlah(body.batasNominal);
  if (!kategoriId || !periode || !batasNominal) {
    return jsonTanpaCache(
      { error: 'Kategori, periode, dan batas anggaran bulat positif wajib valid.' },
      { status: 400 },
    );
  }

  const kategori = await prisma.kategori.findFirst({
    where: {
      id: kategoriId,
      jenis: JenisTransaksi.PENGELUARAN,
      OR: [{ penggunaId: null }, { penggunaId: pengguna.id }],
    },
    select: { id: true },
  });
  if (!kategori) {
    return jsonTanpaCache(
      { error: 'Kategori pengeluaran tidak ditemukan atau bukan milik User.' },
      { status: 400 },
    );
  }

  const anggaran = await prisma.anggaran.upsert({
    where: {
      penggunaId_kategoriId_bulan_tahun: {
        penggunaId: pengguna.id,
        kategoriId: kategori.id,
        bulan: periode.bulan,
        tahun: periode.tahun,
      },
    },
    create: {
      penggunaId: pengguna.id,
      kategoriId: kategori.id,
      bulan: periode.bulan,
      tahun: periode.tahun,
      batasNominal,
    },
    update: { batasNominal },
    select: {
      id: true,
      kategoriId: true,
      bulan: true,
      tahun: true,
      batasNominal: true,
    },
  });
  return jsonTanpaCache(
    {
      id: anggaran.id,
      kategoriId: anggaran.kategoriId,
      bulan: anggaran.bulan,
      tahun: anggaran.tahun,
      batasNominal: anggaran.batasNominal.toFixed(0),
    },
    { status: 200 },
  );
}
