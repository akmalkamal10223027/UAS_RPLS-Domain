import { compare, hash } from 'bcryptjs';
import { NextResponse } from 'next/server';
import {
  InputRequestError,
  bacaJson,
  jsonTanpaCache,
  originSesuai,
} from '@/lib/api-input';
import {
  adalahObjek,
  aksesSesuaiPaket,
  normalisasiEmail,
  paketUntukProduk,
  validasiKataSandi,
} from '@/lib/auth-validation';
import { buatSesi } from '@/lib/auth-session';
import { prisma } from '@/lib/prisma';

const PESAN_LOGIN =
  'Email belum terdaftar untuk paket ini atau aksesnya dinonaktifkan. Hubungi Admin.';
const HASH_DUMMY = hash('kata-sandi-dummy-tidak-dapat-digunakan', 12);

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

  const email = normalisasiEmail(body.email);
  const kataSandi = body.kataSandi;
  if (!email || !validasiKataSandi(kataSandi)) {
    return jsonTanpaCache({ error: PESAN_LOGIN }, { status: 401 });
  }

  const admin = await prisma.admin.findUnique({ where: { email } });
  if (admin) {
    if (!(await compare(kataSandi, admin.passwordHash))) {
      return jsonTanpaCache({ error: PESAN_LOGIN }, { status: 401 });
    }
    await buatSesi({ peran: 'admin', id: admin.id });
    return NextResponse.json(
      { peran: 'admin' },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const pengguna = await prisma.pengguna.findUnique({
    where: { email },
    include: { aksesEmail: { select: { aktif: true, paket: true } } },
  });
  const passwordCocok = await compare(
    kataSandi,
    pengguna?.passwordHash ?? (await HASH_DUMMY),
  );
  const paket = paketUntukProduk(process.env.PRODUCT);
  if (
    !pengguna ||
    !passwordCocok ||
    !paket ||
    !aksesSesuaiPaket(pengguna.aksesEmail, paket)
  ) {
    return jsonTanpaCache({ error: PESAN_LOGIN }, { status: 401 });
  }

  await buatSesi({ peran: 'user', id: pengguna.id });
  return NextResponse.json(
    { peran: 'user' },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
