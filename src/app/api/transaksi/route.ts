import { JenisTransaksi } from '@prisma/client';
import {
  InputRequestError,
  bacaJson,
  jsonTanpaCache,
  originSesuai,
} from '@/lib/api-input';
import { penggunaUntukApi } from '@/lib/api-user';
import {
  jenisCocokDenganKategori,
  jenisTransaksiDariInput,
  validasiCatatan,
  validasiJumlah,
  validasiTanggal,
} from '@/lib/transaction-validation';
import { adalahObjek } from '@/lib/auth-validation';
import { prisma } from '@/lib/prisma';
import { rentangDariBulan } from '@/lib/report-period';

function asTanggal(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function serialisasiTransaksi(item: {
  id: string;
  jenis: JenisTransaksi;
  jumlah: { toFixed: (fractionDigits?: number) => string };
  tanggal: Date;
  catatan: string | null;
  kategori: { id: string; nama: string; jenis: JenisTransaksi };
}) {
  return {
    id: item.id,
    jenis: item.jenis.toLowerCase(),
    jumlah: item.jumlah.toFixed(0),
    tanggal: asTanggal(item.tanggal),
    catatan: item.catatan,
    kategori: {
      id: item.kategori.id,
      nama: item.kategori.nama,
      jenis: item.kategori.jenis.toLowerCase(),
    },
  };
}

async function bacaJsonPermintaan(request: Request): Promise<unknown | Response> {
  try {
    return await bacaJson(request);
  } catch (error) {
    if (error instanceof InputRequestError) {
      return jsonTanpaCache({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}

async function kategoriUntukPengguna(
  kategoriId: unknown,
  penggunaId: string,
) {
  if (typeof kategoriId !== 'string' || !kategoriId.trim()) return null;
  return prisma.kategori.findFirst({
    where: {
      id: kategoriId,
      OR: [{ penggunaId: null }, { penggunaId }],
    },
    select: { id: true, jenis: true },
  });
}

export async function GET(request: Request) {
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;

  const url = new URL(request.url);
  const jenisInput = url.searchParams.get('jenis');
  const jenis = jenisInput ? jenisTransaksiDariInput(jenisInput) : null;
  if (jenisInput && !jenis) {
    return jsonTanpaCache({ error: 'Jenis transaksi tidak valid.' }, { status: 400 });
  }

  const adaBulan = url.searchParams.has('bulan');
  const bulan = url.searchParams.get('bulan');
  if (adaBulan && (!bulan || !rentangDariBulan(bulan))) {
    return jsonTanpaCache({ error: 'Filter bulan harus berformat YYYY-MM.' }, { status: 400 });
  }
  const adaDari = url.searchParams.has('dari');
  const adaHingga = url.searchParams.has('hingga');
  const dari = url.searchParams.get('dari');
  const hingga = url.searchParams.get('hingga');
  if ((adaDari || adaHingga) && adaBulan) {
    return jsonTanpaCache({ error: 'Pilih filter bulan atau rentang tanggal, jangan keduanya.' }, { status: 400 });
  }
  const tanggalDari = dari ? validasiTanggal(dari) : null;
  const tanggalHingga = hingga ? validasiTanggal(hingga) : null;
  if ((adaDari || adaHingga) && (!tanggalDari || !tanggalHingga || tanggalDari > tanggalHingga)) {
    return jsonTanpaCache({ error: 'Rentang tanggal tidak valid.' }, { status: 400 });
  }
  const pencarian = url.searchParams.get('q')?.trim() ?? '';
  if (pencarian.length > 100) {
    return jsonTanpaCache({ error: 'Pencarian maksimal 100 karakter.' }, { status: 400 });
  }
  const kategoriId = url.searchParams.get('kategoriId')?.trim() ?? '';
  if (kategoriId.length > 100) {
    return jsonTanpaCache({ error: 'Filter kategori tidak valid.' }, { status: 400 });
  }
  if (kategoriId) {
    const kategori = await prisma.kategori.findFirst({
      where: {
        id: kategoriId,
        OR: [{ penggunaId: null }, { penggunaId: pengguna.id }],
      },
      select: { id: true },
    });
    if (!kategori) {
      return jsonTanpaCache({ error: 'Filter kategori tidak ditemukan.' }, { status: 400 });
    }
  }

  let tanggalMulai: Date | undefined;
  let tanggalAkhir: Date | undefined;
  if (bulan) {
    const rentangBulan = rentangDariBulan(bulan);
    if (!rentangBulan) {
      return jsonTanpaCache({ error: 'Filter bulan harus berformat YYYY-MM.' }, { status: 400 });
    }
    tanggalMulai = rentangBulan.mulai;
    tanggalAkhir = rentangBulan.sebelumAkhir;
  } else if (tanggalDari && tanggalHingga) {
    tanggalMulai = tanggalDari;
    tanggalAkhir = new Date(tanggalHingga);
    tanggalAkhir.setUTCDate(tanggalAkhir.getUTCDate() + 1);
  }

  const transaksi = await prisma.transaksi.findMany({
    where: {
      penggunaId: pengguna.id,
      ...(kategoriId ? { kategoriId } : {}),
      ...(jenis ? { jenis } : {}),
      ...(tanggalMulai && tanggalAkhir
        ? { tanggal: { gte: tanggalMulai, lt: tanggalAkhir } }
        : {}),
      ...(pencarian
        ? {
            OR: [
              { catatan: { contains: pencarian, mode: 'insensitive' } },
              { kategori: { is: { nama: { contains: pencarian, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    },
    orderBy: [{ tanggal: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      jenis: true,
      jumlah: true,
      tanggal: true,
      catatan: true,
      kategori: { select: { id: true, nama: true, jenis: true } },
    },
  });
  return jsonTanpaCache(transaksi.map(serialisasiTransaksi));
}

export async function POST(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const body = await bacaJsonPermintaan(request);
  if (body instanceof Response) return body;
  if (!adalahObjek(body)) {
    return jsonTanpaCache({ error: 'Body permintaan tidak valid.' }, { status: 400 });
  }

  const jenis = jenisTransaksiDariInput(body.jenis);
  const jumlah = validasiJumlah(body.jumlah);
  const tanggal = validasiTanggal(body.tanggal);
  const catatan = validasiCatatan(body.catatan);
  const kategori = await kategoriUntukPengguna(body.kategoriId, pengguna.id);
  if (!jenis || !jumlah || !tanggal || !catatan.valid || !kategori) {
    return jsonTanpaCache(
      { error: 'Jenis, nominal bulat positif, tanggal, dan kategori yang valid wajib diisi.' },
      { status: 400 },
    );
  }
  if (!jenisCocokDenganKategori(jenis, kategori.jenis)) {
    return jsonTanpaCache({ error: 'Jenis transaksi harus sama dengan jenis kategori.' }, { status: 400 });
  }

  const transaksi = await prisma.transaksi.create({
    data: {
      penggunaId: pengguna.id,
      kategoriId: kategori.id,
      jenis,
      jumlah,
      tanggal,
      catatan: catatan.catatan,
    },
    select: {
      id: true,
      jenis: true,
      jumlah: true,
      tanggal: true,
      catatan: true,
      kategori: { select: { id: true, nama: true, jenis: true } },
    },
  });
  return jsonTanpaCache(serialisasiTransaksi(transaksi), { status: 201 });
}

export async function PATCH(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const body = await bacaJsonPermintaan(request);
  if (body instanceof Response) return body;
  if (!adalahObjek(body) || typeof body.id !== 'string' || !body.id.trim()) {
    return jsonTanpaCache({ error: 'ID transaksi dan body yang valid wajib diisi.' }, { status: 400 });
  }
  if (
    !['jenis', 'jumlah', 'kategoriId', 'tanggal', 'catatan'].some((key) => key in body)
  ) {
    return jsonTanpaCache({ error: 'Minimal satu kolom transaksi harus diubah.' }, { status: 400 });
  }

  const existing = await prisma.transaksi.findFirst({
    where: { id: body.id, penggunaId: pengguna.id },
    select: {
      id: true,
      jenis: true,
      jumlah: true,
      tanggal: true,
      catatan: true,
      kategoriId: true,
    },
  });
  if (!existing) {
    return jsonTanpaCache({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });
  }

  const jenis =
    body.jenis === undefined ? existing.jenis : jenisTransaksiDariInput(body.jenis);
  const jumlah =
    body.jumlah === undefined ? existing.jumlah.toFixed(0) : validasiJumlah(body.jumlah);
  const tanggal =
    body.tanggal === undefined
      ? existing.tanggal
      : validasiTanggal(body.tanggal);
  const catatan =
    body.catatan === undefined
      ? { valid: true, catatan: existing.catatan }
      : validasiCatatan(body.catatan);
  const kategori =
    body.kategoriId === undefined
      ? await kategoriUntukPengguna(existing.kategoriId, pengguna.id)
      : await kategoriUntukPengguna(body.kategoriId, pengguna.id);

  if (!jenis || !jumlah || !tanggal || !catatan.valid || !kategori) {
    return jsonTanpaCache({ error: 'Data transaksi tidak valid.' }, { status: 400 });
  }
  if (!jenisCocokDenganKategori(jenis, kategori.jenis)) {
    return jsonTanpaCache({ error: 'Jenis transaksi harus sama dengan jenis kategori.' }, { status: 400 });
  }

  const transaksi = await prisma.transaksi.update({
    where: { id: body.id, penggunaId: pengguna.id },
    data: {
      jenis,
      jumlah,
      tanggal,
      catatan: catatan.catatan,
      kategoriId: kategori.id,
    },
    select: {
      id: true,
      jenis: true,
      jumlah: true,
      tanggal: true,
      catatan: true,
      kategori: { select: { id: true, nama: true, jenis: true } },
    },
  });
  return jsonTanpaCache(serialisasiTransaksi(transaksi));
}

export async function DELETE(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;

  const id = new URL(request.url).searchParams.get('id')?.trim();
  if (!id) {
    return jsonTanpaCache({ error: 'ID transaksi wajib diisi.' }, { status: 400 });
  }
  const result = await prisma.transaksi.deleteMany({
    where: { id, penggunaId: pengguna.id },
  });
  if (result.count === 0) {
    return jsonTanpaCache({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });
  }
  return jsonTanpaCache({ berhasil: true });
}
