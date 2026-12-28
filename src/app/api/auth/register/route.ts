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
  normalisasiEmail,
  validasiKataSandi,
  validasiNama,
} from '@/lib/auth-validation';
import { prisma } from '@/lib/prisma';

const PESAN_DUPLIKAT = 'Email ini sudah memiliki akun atau pendaftaran yang sedang ditinjau.';

function responsMenunggu() {
  return jsonTanpaCache(
    { status: 'menunggu_persetujuan' },
    { status: 202 },
  );
}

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
  if (!nama || !email || !validasiKataSandi(kataSandi)) {
    return jsonTanpaCache(
      { error: 'Nama, email valid, dan kata sandi minimal 8 karakter wajib diisi.' },
      { status: 400 },
    );
  }

  const [admin, pengguna, pendaftaran] = await Promise.all([
    prisma.admin.findUnique({ where: { email }, select: { id: true } }),
    prisma.pengguna.findUnique({ where: { email }, select: { id: true } }),
    prisma.pendaftaranMenunggu.findUnique({ where: { email }, select: { id: true } }),
  ]);

  if (admin || pengguna) {
    return jsonTanpaCache({ error: PESAN_DUPLIKAT }, { status: 409 });
  }
  if (pendaftaran) return responsMenunggu();

  const passwordHash = await hash(kataSandi, 12);
  try {
    await prisma.pendaftaranMenunggu.create({
      data: { nama, email, passwordHash },
    });
  } catch (error) {
    if (prismaErrorCode(error) === 'P2002') return responsMenunggu();
    throw error;
  }

  return NextResponse.json(
    { status: 'menunggu_persetujuan' },
    { status: 202, headers: { 'Cache-Control': 'no-store' } },
  );
}
