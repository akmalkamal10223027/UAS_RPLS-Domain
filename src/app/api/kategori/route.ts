import { type Kategori as ModelKategori } from '@prisma/client';
import {
  InputRequestError,
  bacaJson,
  jsonTanpaCache,
  originSesuai,
  prismaErrorCode,
} from '@/lib/api-input';
import { adalahObjek } from '@/lib/auth-validation';
import { penggunaUntukApi } from '@/lib/api-user';
import { responsFiturNonaktif } from '@/lib/feature-gate';
import { validasiNamaKategori } from '@/lib/category-validation';
import { jenisTransaksiDariInput } from '@/lib/transaction-validation';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;

  const kategori = await prisma.kategori.findMany({
    where: {
      OR: [{ penggunaId: null }, { penggunaId: pengguna.id }],
    },
    orderBy: [{ jenis: 'asc' }, { nama: 'asc' }],
    select: { id: true, nama: true, jenis: true, penggunaId: true },
  });
  return jsonTanpaCache(
    kategori.map((item: ModelKategori) => ({
      id: item.id,
      nama: item.nama,
      jenis: item.jenis.toLowerCase(),
      bawaan: item.penggunaId === null,
    })),
  );
}

export async function POST(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const fiturDitolak = responsFiturNonaktif('kategori_kustom', pengguna.paket);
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

  const nama = validasiNamaKategori(body.nama);
  const jenis = jenisTransaksiDariInput(body.jenis);
  if (!nama || !jenis) {
    return jsonTanpaCache({ error: 'Nama kategori (maksimal 40 karakter) dan jenis wajib valid.' }, { status: 400 });
  }
  const existing = await prisma.kategori.findFirst({
    where: {
      nama: { equals: nama, mode: 'insensitive' },
      jenis,
      OR: [{ penggunaId: null }, { penggunaId: pengguna.id }],
    },
    select: { id: true },
  });
  if (existing) {
    return jsonTanpaCache({ error: 'Nama kategori sudah digunakan untuk jenis ini.' }, { status: 409 });
  }

  try {
    const kategori = await prisma.kategori.create({
      data: { nama, jenis, penggunaId: pengguna.id },
      select: { id: true, nama: true, jenis: true },
    });
    return jsonTanpaCache(
      { id: kategori.id, nama: kategori.nama, jenis: kategori.jenis.toLowerCase(), bawaan: false },
      { status: 201 },
    );
  } catch (error) {
    if (prismaErrorCode(error) === 'P2002') {
      return jsonTanpaCache({ error: 'Nama kategori sudah digunakan untuk jenis ini.' }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const fiturDitolak = responsFiturNonaktif('kategori_kustom', pengguna.paket);
  if (fiturDitolak) return fiturDitolak;

  const id = new URL(request.url).searchParams.get('id')?.trim();
  if (!id) {
    return jsonTanpaCache({ error: 'ID kategori wajib diisi.' }, { status: 400 });
  }
  const kategori = await prisma.kategori.findFirst({
    where: { id, penggunaId: pengguna.id },
    select: { id: true },
  });
  if (!kategori) {
    return jsonTanpaCache({ error: 'Kategori buatan tidak ditemukan.' }, { status: 404 });
  }

  const [jumlahTransaksi, jumlahAnggaran] = await Promise.all([
    prisma.transaksi.count({ where: { kategoriId: id, penggunaId: pengguna.id } }),
    prisma.anggaran.count({ where: { kategoriId: id, penggunaId: pengguna.id } }),
  ]);
  if (jumlahTransaksi || jumlahAnggaran) {
    return jsonTanpaCache(
      {
        error: `Kategori masih dipakai oleh ${jumlahTransaksi} transaksi dan ${jumlahAnggaran} anggaran.`,
        jumlahTransaksi,
        jumlahAnggaran,
      },
      { status: 409 },
    );
  }

  try {
    await prisma.kategori.delete({ where: { id } });
  } catch (error) {
    if (prismaErrorCode(error) === 'P2003') {
      return jsonTanpaCache({ error: 'Kategori masih dipakai oleh data lain.' }, { status: 409 });
    }
    throw error;
  }
  return jsonTanpaCache({ berhasil: true });
}
