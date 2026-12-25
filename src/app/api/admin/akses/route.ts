import { type AksesEmail } from '@prisma/client';
import {
  InputRequestError,
  bacaJson,
  jsonTanpaCache,
  originSesuai,
  prismaErrorCode,
} from '@/lib/api-input';
import { ambilSesiAktif } from '@/lib/auth-session';
import {
  adalahObjek,
  normalisasiEmail,
  paketDariInput,
} from '@/lib/auth-validation';
import { prisma } from '@/lib/prisma';

async function ambilSesiAdmin(): Promise<{ id: string } | Response> {
  const sesi = await ambilSesiAktif();
  if (!sesi) {
    return jsonTanpaCache(
      { error: 'Sesi tidak valid. Silakan masuk lagi.' },
      { status: 401 },
    );
  }
  if (sesi.peran !== 'admin') {
    return jsonTanpaCache({ error: 'Akses hanya untuk Admin.' }, { status: 403 });
  }
  return { id: sesi.id };
}

export async function GET() {
  const sesiAdmin = await ambilSesiAdmin();
  if (sesiAdmin instanceof Response) return sesiAdmin;

  const akses = await prisma.aksesEmail.findMany({
    orderBy: { email: 'asc' },
    select: { email: true, paket: true, aktif: true, tanggalDiberikan: true },
  });
  return jsonTanpaCache(
    akses.map((item: AksesEmail) => ({
      email: item.email,
      paket: item.paket.toLowerCase(),
      aktif: item.aktif,
      tanggalDiberikan: item.tanggalDiberikan.toISOString(),
    })),
  );
}

export async function POST(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  const sesiAdmin = await ambilSesiAdmin();
  if (sesiAdmin instanceof Response) return sesiAdmin;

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
    return jsonTanpaCache({ error: 'Email atau paket tidak valid.' }, { status: 400 });
  }
  const adminEmail = await prisma.admin.findUnique({
    where: { email },
    select: { id: true },
  });
  if (adminEmail) {
    return jsonTanpaCache({ error: 'Email Admin tidak dapat didaftarkan sebagai akses User.' }, { status: 400 });
  }

  try {
    const akses = await prisma.aksesEmail.create({
      data: { email, paket, adminId: sesiAdmin.id },
      select: { email: true, paket: true, aktif: true, tanggalDiberikan: true },
    });
    return jsonTanpaCache(
      {
        email: akses.email,
        paket: akses.paket.toLowerCase(),
        aktif: akses.aktif,
        tanggalDiberikan: akses.tanggalDiberikan.toISOString(),
      },
      { status: 201 },
    );
  } catch (error) {
    if (prismaErrorCode(error) === 'P2002') {
      return jsonTanpaCache({ error: 'Akses untuk email ini sudah ada.' }, { status: 409 });
    }
    throw error;
  }
}

export async function PATCH(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  const sesiAdmin = await ambilSesiAdmin();
  if (sesiAdmin instanceof Response) return sesiAdmin;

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
  const paket = body.paket === undefined ? undefined : paketDariInput(body.paket);
  const aktif = body.aktif;
  if (
    !email ||
    (body.paket !== undefined && !paket) ||
    (aktif !== undefined && typeof aktif !== 'boolean') ||
    (paket === undefined && aktif === undefined)
  ) {
    return jsonTanpaCache({ error: 'Email dan perubahan paket atau status aktif wajib valid.' }, { status: 400 });
  }

  const update: { paket?: NonNullable<typeof paket>; aktif?: boolean } = {};
  if (paket !== undefined && paket !== null) update.paket = paket;
  if (aktif !== undefined) update.aktif = aktif;

  const existing = await prisma.aksesEmail.findUnique({
    where: { email },
    select: { paket: true },
  });
  if (!existing) {
    return jsonTanpaCache({ error: 'Akses email tidak ditemukan.' }, { status: 404 });
  }

  try {
    const akses = await prisma.aksesEmail.update({
      where: { email },
      data: {
        ...update,
        ...(paket !== undefined && paket !== existing.paket
          ? { tanggalDiberikan: new Date() }
          : {}),
      },
      select: { email: true, paket: true, aktif: true, tanggalDiberikan: true },
    });
    return jsonTanpaCache({
      email: akses.email,
      paket: akses.paket.toLowerCase(),
      aktif: akses.aktif,
      tanggalDiberikan: akses.tanggalDiberikan.toISOString(),
    });
  } catch (error) {
    if (prismaErrorCode(error) === 'P2025') {
      return jsonTanpaCache({ error: 'Akses email tidak ditemukan.' }, { status: 404 });
    }
    throw error;
  }
}
