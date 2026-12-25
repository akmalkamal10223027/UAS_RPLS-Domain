import { hash } from 'bcryptjs';
import { NextResponse } from 'next/server';
import {
  InputRequestError,
  bacaJson,
  jsonTanpaCache,
  originSesuai,
  prismaErrorCode,
} from '@/lib/api-input';
import {
  adalahObjek,
  aksesSesuaiPaket,
  normalisasiEmail,
  paketUntukProduk,
  validasiKataSandi,
  validasiNama,
} from '@/lib/auth-validation';
import { buatSesi } from '@/lib/auth-session';
import { prisma } from '@/lib/prisma';

const PESAN_AKSES =
  'Email belum terdaftar untuk paket ini atau aksesnya dinonaktifkan. Hubungi Admin.';

export async function POST(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }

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

  const nama = validasiNama(body.nama);
  const email = normalisasiEmail(body.email);
  const kataSandi = body.kataSandi;
  const kataSandiValid = validasiKataSandi(kataSandi);
  if (!nama || !email || !kataSandiValid) {
    return jsonTanpaCache(
      {
        error: 'Nama (2–120 karakter), email valid, dan kata sandi (8–72 byte) wajib diisi.',
      },
      { status: 400 },
    );
  }

  const paket = paketUntukProduk(process.env.PRODUCT);
  if (!paket) throw new Error('PRODUCT tidak memiliki paket yang valid.');

  const admin = await prisma.admin.findUnique({ where: { email }, select: { id: true } });
  if (admin) {
    return jsonTanpaCache({ error: PESAN_AKSES }, { status: 403 });
  }

  const passwordHash = await hash(kataSandi, 12);
  const akses = await prisma.aksesEmail.findUnique({
    where: { email },
    select: { aktif: true, paket: true },
  });
  if (!aksesSesuaiPaket(akses, paket)) {
    return jsonTanpaCache({ error: PESAN_AKSES }, { status: 403 });
  }

  let penggunaId: string;
  try {
    const pengguna = await prisma.pengguna.create({
      data: { nama, email, passwordHash },
      select: { id: true },
    });
    penggunaId = pengguna.id;
  } catch (error) {
    if (prismaErrorCode(error) === 'P2002') {
      return jsonTanpaCache({ error: PESAN_AKSES }, { status: 403 });
    }
    throw error;
  }

  await buatSesi({ peran: 'user', id: penggunaId });
  return NextResponse.json(
    { peran: 'user' },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
