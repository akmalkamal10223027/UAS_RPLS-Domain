import { createHmac, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { Paket } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { aksesSesuaiPaket, paketDariInput } from '@/lib/auth-validation';

export const NAMA_COOKIE_SESI = 'dompetku_session';
const UMUR_SESI_DETIK = 60 * 60 * 24 * 7;

export type SesiAktif =
  | { peran: 'admin'; id: string; nama: string; email: string }
  | { peran: 'user'; id: string; nama: string; email: string; paket: Paket };

function rahasiaSesi(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('SESSION_SECRET wajib diisi dengan minimal 32 byte.');
  }
  return secret;
}

function hashToken(token: string): string {
  return createHmac('sha256', rahasiaSesi()).update(token).digest('hex');
}

function opsiCookie(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

export async function buatSesi(input: {
  peran: 'admin';
  id: string;
} | {
  peran: 'user';
  id: string;
}): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const berakhirPada = new Date(Date.now() + UMUR_SESI_DETIK * 1000);
  const tokenHash = hashToken(token);

  await prisma.sesi.create({
    data: {
      tokenHash,
      berakhirPada,
      adminId: input.peran === 'admin' ? input.id : null,
      penggunaId: input.peran === 'user' ? input.id : null,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(NAMA_COOKIE_SESI, token, {
    ...opsiCookie(UMUR_SESI_DETIK),
    expires: berakhirPada,
  });
}

export async function hapusSesiSaatIni(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(NAMA_COOKIE_SESI)?.value;
  if (token && /^[A-Za-z0-9_-]{43}$/u.test(token)) {
    await prisma.sesi.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  cookieStore.set(NAMA_COOKIE_SESI, '', opsiCookie(0));
}

export async function ambilSesiAktif(): Promise<SesiAktif | null> {
  const token = (await cookies()).get(NAMA_COOKIE_SESI)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/u.test(token)) return null;

  const sesi = await prisma.sesi.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      admin: { select: { id: true, nama: true, email: true } },
      pengguna: {
        select: {
          id: true,
          nama: true,
          email: true,
          aksesEmail: { select: { aktif: true, paket: true } },
        },
      },
    },
  });

  if (!sesi || sesi.berakhirPada.getTime() <= Date.now()) return null;
  if (sesi.admin && !sesi.pengguna) {
    return { peran: 'admin', ...sesi.admin };
  }
  if (sesi.pengguna && !sesi.admin) {
    const paketProduk = process.env.PRODUCT ?? 'gratis';
    const paketPengguna = sesi.pengguna.aksesEmail.paket;
    const paketAktif = paketDariInput(paketProduk);
    if (aksesSesuaiPaket(sesi.pengguna.aksesEmail, paketAktif)) {
      return {
        peran: 'user',
        id: sesi.pengguna.id,
        nama: sesi.pengguna.nama,
        email: sesi.pengguna.email,
        paket: paketPengguna,
      };
    }
  }

  await prisma.sesi.delete({ where: { id: sesi.id } });
  return null;
}
