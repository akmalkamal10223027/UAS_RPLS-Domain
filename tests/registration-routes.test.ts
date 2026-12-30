import { Paket } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  ambilSesiAktif: vi.fn(),
  hash: vi.fn(),
  adminFindUnique: vi.fn(),
  penggunaFindUnique: vi.fn(),
  pendingFindUnique: vi.fn(),
  pendingCreate: vi.fn(),
  pendingDelete: vi.fn(),
  pendingDeleteMany: vi.fn(),
  accessUpsert: vi.fn(),
  penggunaCreate: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock('bcryptjs', () => ({ hash: mocks.hash }));
vi.mock('@/lib/auth-session', () => ({ ambilSesiAktif: mocks.ambilSesiAktif }));
vi.mock('@/lib/prisma', () => ({ prisma: {
  admin: { findUnique: mocks.adminFindUnique },
  pengguna: { findUnique: mocks.penggunaFindUnique },
  pendaftaranMenunggu: {
    findUnique: mocks.pendingFindUnique,
    create: mocks.pendingCreate,
    delete: mocks.pendingDelete,
    deleteMany: mocks.pendingDeleteMany,
  },
  $transaction: mocks.transaction,
} }));

import { POST as daftar } from '@/app/api/auth/register/route';
import { DELETE as tolak, POST as setujui } from '@/app/api/admin/pendaftaran/route';

function request(url: string, method: string, body: unknown) {
  return new Request(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.ambilSesiAktif.mockResolvedValue({ peran: 'admin', id: 'admin-saat-ini' });
  mocks.hash.mockResolvedValue('hash-kata-sandi');
  mocks.adminFindUnique.mockResolvedValue(null);
  mocks.penggunaFindUnique.mockResolvedValue(null);
  mocks.pendingFindUnique.mockResolvedValue(null);
  mocks.pendingCreate.mockResolvedValue({});
  mocks.pendingDelete.mockResolvedValue({});
  mocks.pendingDeleteMany.mockResolvedValue({ count: 1 });
  mocks.accessUpsert.mockResolvedValue({});
  mocks.penggunaCreate.mockResolvedValue({ id: 'user-baru' });
  mocks.transaction.mockImplementation(async (run) => run({
    aksesEmail: { upsert: mocks.accessUpsert },
    pengguna: { create: mocks.penggunaCreate },
    pendaftaranMenunggu: { delete: mocks.pendingDelete },
  }));
});

describe('alur pendaftaran User', () => {
  it('menerima pendaftaran valid sebagai menunggu dan menyimpan hash kata sandi', async () => {
    const response = await daftar(request('http://localhost/api/auth/register', 'POST', {
      nama: 'Pengguna Baru', email: 'baru@example.com', kataSandi: 'rahasia-aman', paket: 'platinum',
    }));
    expect(response.status).toBe(202);
    expect(mocks.pendingCreate).toHaveBeenCalledWith({
      data: { nama: 'Pengguna Baru', email: 'baru@example.com', passwordHash: 'hash-kata-sandi' },
    });
  });

  it('menolak input invalid dan akun yang sudah ada', async () => {
    const invalid = await daftar(request('http://localhost/api/auth/register', 'POST', {
      nama: 'A', email: 'bukan-email', kataSandi: '123',
    }));
    expect(invalid.status).toBe(400);

    mocks.penggunaFindUnique.mockResolvedValue({ id: 'user-lama' });
    const duplicate = await daftar(request('http://localhost/api/auth/register', 'POST', {
      nama: 'Pengguna Baru', email: 'baru@example.com', kataSandi: 'rahasia-aman',
    }));
    expect(duplicate.status).toBe(409);
    expect(mocks.pendingCreate).not.toHaveBeenCalled();
  });

  it('menyetujui pendaftaran dengan paket pilihan Admin melalui transaksi database', async () => {
    mocks.pendingFindUnique.mockResolvedValue({
      nama: 'Pengguna Baru', email: 'baru@example.com', passwordHash: 'hash-lama',
    });
    const response = await setujui(request('http://localhost/api/admin/pendaftaran', 'POST', {
      email: 'baru@example.com', paket: 'standar',
    }));
    expect(response.status).toBe(200);
    expect(mocks.accessUpsert).toHaveBeenCalledWith(expect.objectContaining({
      create: { email: 'baru@example.com', paket: Paket.STANDAR, aktif: true, adminId: 'admin-saat-ini' },
    }));
    expect(mocks.penggunaCreate).toHaveBeenCalledWith({ data: {
      nama: 'Pengguna Baru', email: 'baru@example.com', passwordHash: 'hash-lama',
    } });
    expect(mocks.pendingDelete).toHaveBeenCalledWith({ where: { email: 'baru@example.com' } });
  });

  it('menolak akses pendaftaran untuk sesi User dan menolak pendaftaran dari antrean', async () => {
    mocks.ambilSesiAktif.mockResolvedValue({ peran: 'user', id: 'user-saat-ini' });
    const forbidden = await setujui(request('http://localhost/api/admin/pendaftaran', 'POST', {
      email: 'baru@example.com', paket: 'gratis',
    }));
    expect(forbidden.status).toBe(403);

    mocks.ambilSesiAktif.mockResolvedValue({ peran: 'admin', id: 'admin-saat-ini' });
    const rejected = await tolak(request('http://localhost/api/admin/pendaftaran', 'DELETE', {
      email: 'baru@example.com',
    }));
    expect(rejected.status).toBe(200);
    expect(mocks.pendingDeleteMany).toHaveBeenCalledWith({ where: { email: 'baru@example.com' } });
  });
});
