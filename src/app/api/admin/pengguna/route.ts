import { hash } from 'bcryptjs';
import {
  bacaJson,
  InputRequestError,
  jsonTanpaCache,
  originSesuai,
  prismaErrorCode,
} from '@/lib/api-input';
import { ambilSesiAktif } from '@/lib/auth-session';
import {
  adalahObjek,
  normalisasiEmail,
  paketDariInput,
  validasiKataSandi,
  validasiNama,
} from '@/lib/auth-validation';
import { prisma } from '@/lib/prisma';

async function ambilAdmin(): Promise<{ id: string } | Response> {
  const sesi = await ambilSesiAktif();
  if (!sesi) {
    return jsonTanpaCache({ error: 'Sesi tidak valid. Silakan masuk lagi.' }, { status: 401 });
  }
  if (sesi.peran !== 'admin') {
    return jsonTanpaCache({ error: 'Akses hanya untuk Admin.' }, { status: 403 });
  }
  return { id: sesi.id };
}

export async function POST(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  const admin = await ambilAdmin();
  if (admin instanceof Response) return admin;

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
  const paket = paketDariInput(body.paket);
  if (!nama || !email || !validasiKataSandi(kataSandi) || !paket) {
    return jsonTanpaCache(
      { error: 'Nama, email, kata sandi minimal 8 karakter, dan paket wajib valid.' },
      { status: 400 },
    );
  }

  const [adminAda, penggunaAda] = await Promise.all([
    prisma.admin.findUnique({ where: { email }, select: { id: true } }),
    prisma.pengguna.findUnique({ where: { email }, select: { id: true } }),
  ]);
  if (adminAda || penggunaAda) {
    return jsonTanpaCache({ error: 'Email tersebut sudah memiliki akun.' }, { status: 409 });
  }

  const passwordHash = await hash(kataSandi, 12);
  try {
    await prisma.$transaction(async (tx) => {
      await tx.aksesEmail.upsert({
        where: { email },
        create: { email, paket, aktif: true, adminId: admin.id },
        update: { paket, aktif: true, adminId: admin.id, tanggalDiberikan: new Date() },
      });
      await tx.pengguna.create({ data: { nama, email, passwordHash } });
      await tx.pendaftaranMenunggu.deleteMany({ where: { email } });
    });
  } catch (error) {
    if (prismaErrorCode(error) === 'P2002') {
      return jsonTanpaCache({ error: 'Email tersebut sudah memiliki akun.' }, { status: 409 });
    }
    throw error;
  }

  return jsonTanpaCache({ status: 'akun_dibuat' }, { status: 201 });
}
