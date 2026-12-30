import { Paket } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  ambilSesiAktif: vi.fn(),
  adminFindUnique: vi.fn(),
  penggunaFindUnique: vi.fn(),
  accessUpsert: vi.fn(),
  penggunaCreate: vi.fn(),
  pendingDeleteMany: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock('bcryptjs', () => ({ hash: vi.fn(async () => 'password-hash') }));
vi.mock('@/lib/auth-session', () => ({ ambilSesiAktif: mocks.ambilSesiAktif }));
vi.mock('@/lib/prisma', () => ({ prisma: {
  admin: { findUnique: mocks.adminFindUnique },
  pengguna: { findUnique: mocks.penggunaFindUnique },
  $transaction: mocks.transaction,
} }));

import { POST as buatPenggunaAdmin } from '@/app/api/admin/pengguna/route';

function request(body: unknown) {
  return new Request('http://localhost/api/admin/pengguna', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.ambilSesiAktif.mockResolvedValue({ peran: 'admin', id: 'admin-saat-ini', nama: 'Admin', email: 'admin@example.com' });
  mocks.adminFindUnique.mockResolvedValue(null);
  mocks.penggunaFindUnique.mockResolvedValue(null);
  mocks.accessUpsert.mockResolvedValue({});
  mocks.penggunaCreate.mockResolvedValue({ id: 'user-baru' });
  mocks.pendingDeleteMany.mockResolvedValue({ count: 0 });
  mocks.transaction.mockImplementation(async (run) => run({
    aksesEmail: { upsert: mocks.accessUpsert },
    pengguna: { create: mocks.penggunaCreate },
    pendaftaranMenunggu: { deleteMany: mocks.pendingDeleteMany },
  }));
});

describe('alur Admin membuat User', () => {
  it.each([
    { paketInput: 'gratis', paketDb: Paket.GRATIS },
    { paketInput: 'standar', paketDb: Paket.STANDAR },
    { paketInput: 'platinum', paketDb: Paket.PLATINUM },
  ])('membuat akses dan akun untuk paket $paketInput', async ({ paketInput, paketDb }) => {
    const response = await buatPenggunaAdmin(request({
      nama: 'Pengguna Baru', email: 'baru@example.com', kataSandi: 'password-awal', paket: paketInput,
    }));
    expect(response.status).toBe(201);
    expect(mocks.accessUpsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { email: 'baru@example.com' },
      create: expect.objectContaining({ email: 'baru@example.com', paket: paketDb, adminId: 'admin-saat-ini' }),
    }));
    expect(mocks.penggunaCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ email: 'baru@example.com', nama: 'Pengguna Baru', passwordHash: 'password-hash' }),
    }));
    expect(mocks.pendingDeleteMany).toHaveBeenCalledWith({ where: { email: 'baru@example.com' } });
  });

  it('menolak User tanpa sesi Admin sebelum mengubah database', async () => {
    mocks.ambilSesiAktif.mockResolvedValue({ peran: 'user', id: 'user-saat-ini' });
    const response = await buatPenggunaAdmin(request({
      nama: 'Pengguna Baru', email: 'baru@example.com', kataSandi: 'password-awal', paket: 'gratis',
    }));
    expect(response.status).toBe(403);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('menolak input invalid sebelum transaksi database', async () => {
    const response = await buatPenggunaAdmin(request({
      nama: 'A', email: 'bukan-email', kataSandi: '123', paket: 'pro',
    }));
    expect(response.status).toBe(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
