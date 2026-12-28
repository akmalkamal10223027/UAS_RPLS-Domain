import { prismaErrorCode, jsonTanpaCache, originSesuai, bacaJson, InputRequestError } from '@/lib/api-input';
import { ambilSesiAktif } from '@/lib/auth-session';
import { adalahObjek, normalisasiEmail, paketDariInput } from '@/lib/auth-validation';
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

export async function GET() {
  const admin = await ambilAdmin();
  if (admin instanceof Response) return admin;

  const pendaftaran = await prisma.pendaftaranMenunggu.findMany({
    orderBy: { diajukanPada: 'asc' },
    select: { nama: true, email: true, diajukanPada: true },
  });
  return jsonTanpaCache(
    pendaftaran.map((item) => ({
      nama: item.nama,
      email: item.email,
      diajukanPada: item.diajukanPada.toISOString(),
    })),
  );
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

  const email = normalisasiEmail(body.email);
  const paket = paketDariInput(body.paket);
  if (!email || !paket) {
    return jsonTanpaCache({ error: 'Email dan paket yang valid wajib diisi.' }, { status: 400 });
  }

  const pendaftaran = await prisma.pendaftaranMenunggu.findUnique({ where: { email } });
  if (!pendaftaran) {
    return jsonTanpaCache({ error: 'Permintaan pendaftaran tidak ditemukan.' }, { status: 404 });
  }

  const [adminAda, penggunaAda] = await Promise.all([
    prisma.admin.findUnique({ where: { email }, select: { id: true } }),
    prisma.pengguna.findUnique({ where: { email }, select: { id: true } }),
  ]);
  if (adminAda || penggunaAda) {
    await prisma.pendaftaranMenunggu.delete({ where: { email } });
    return jsonTanpaCache({ error: 'Email tersebut sudah digunakan.' }, { status: 409 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.aksesEmail.upsert({
        where: { email },
        create: { email, paket, aktif: true, adminId: admin.id },
        update: { paket, aktif: true, adminId: admin.id, tanggalDiberikan: new Date() },
      });
      await tx.pengguna.create({
        data: {
          nama: pendaftaran.nama,
          email,
          passwordHash: pendaftaran.passwordHash,
        },
      });
      await tx.pendaftaranMenunggu.delete({ where: { email } });
    });
  } catch (error) {
    if (prismaErrorCode(error) === 'P2002') {
      return jsonTanpaCache({ error: 'Email tersebut sudah digunakan.' }, { status: 409 });
    }
    throw error;
  }

  return jsonTanpaCache({ status: 'disetujui' });
}

export async function DELETE(request: Request) {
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

  const email = normalisasiEmail(body.email);
  if (!email) return jsonTanpaCache({ error: 'Email tidak valid.' }, { status: 400 });

  const removed = await prisma.pendaftaranMenunggu.deleteMany({ where: { email } });
  if (removed.count === 0) {
    return jsonTanpaCache({ error: 'Permintaan pendaftaran tidak ditemukan.' }, { status: 404 });
  }
  return jsonTanpaCache({ status: 'ditolak' });
}
