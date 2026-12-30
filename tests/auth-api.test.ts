import { Paket } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  compare: vi.fn(),
  adminFindUnique: vi.fn(),
  penggunaFindUnique: vi.fn(),
  buatSesi: vi.fn(),
  ambilSesiAktif: vi.fn(),
  aksesFindMany: vi.fn(),
}));

vi.mock('bcryptjs', () => ({ hash: vi.fn(async () => 'dummy-hash'), compare: mocks.compare }));
vi.mock('@/lib/auth-session', () => ({ buatSesi: mocks.buatSesi, ambilSesiAktif: mocks.ambilSesiAktif }));
vi.mock('@/lib/prisma', () => ({ prisma: {
  admin: { findUnique: mocks.adminFindUnique },
  pengguna: { findUnique: mocks.penggunaFindUnique },
  aksesEmail: { findMany: mocks.aksesFindMany },
} }));

import { POST as login } from '@/app/api/auth/login/route';
import { GET as daftarAksesAdmin } from '@/app/api/admin/akses/route';

function request(method: string, url: string, body?: unknown) {
  return new Request(url, {
    method,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.adminFindUnique.mockResolvedValue(null);
  mocks.penggunaFindUnique.mockResolvedValue(null);
  mocks.compare.mockResolvedValue(true);
  mocks.buatSesi.mockResolvedValue(undefined);
  mocks.ambilSesiAktif.mockResolvedValue(null);
  mocks.aksesFindMany.mockResolvedValue([]);
});

describe('autentikasi dan peran API', () => {
  it('menolak login bila akun tidak ada atau tidak aktif tanpa membuat sesi', async () => {
    mocks.penggunaFindUnique.mockResolvedValue({
      id: 'user-nonaktif', passwordHash: 'hash', aksesEmail: { aktif: false, paket: Paket.STANDAR },
    });
    const response = await login(request('POST', 'http://localhost/api/auth/login', {
      email: 'user@example.com', kataSandi: 'password-aman',
    }));
    expect(response.status).toBe(401);
    expect(mocks.buatSesi).not.toHaveBeenCalled();
  });

  it.each([Paket.GRATIS, Paket.STANDAR, Paket.PLATINUM])('membuat sesi User untuk akses aktif paket %s', async (paket) => {
    mocks.penggunaFindUnique.mockResolvedValue({
      id: 'user-aktif', passwordHash: 'hash', aksesEmail: { aktif: true, paket },
    });
    const response = await login(request('POST', 'http://localhost/api/auth/login', {
      email: 'user@example.com', kataSandi: 'password-aman',
    }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ peran: 'user' });
    expect(mocks.buatSesi).toHaveBeenCalledWith({ peran: 'user', id: 'user-aktif' });
  });

  it('menolak endpoint admin untuk sesi kosong dan sesi User, lalu menerima sesi Admin', async () => {
    const tanpaSesi = await daftarAksesAdmin();
    expect(tanpaSesi.status).toBe(401);

    mocks.ambilSesiAktif.mockResolvedValue({ peran: 'user', id: 'user-aktif', nama: 'Nia', email: 'nia@example.com', paket: Paket.PLATINUM });
    const sesiUser = await daftarAksesAdmin();
    expect(sesiUser.status).toBe(403);
    expect(mocks.aksesFindMany).not.toHaveBeenCalled();

    mocks.ambilSesiAktif.mockResolvedValue({ peran: 'admin', id: 'admin-aktif', nama: 'Admin', email: 'admin@example.com' });
    const sesiAdmin = await daftarAksesAdmin();
    expect(sesiAdmin.status).toBe(200);
    expect(mocks.aksesFindMany).toHaveBeenCalledTimes(1);
  });
});
