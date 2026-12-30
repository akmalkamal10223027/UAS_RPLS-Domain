import { Paket } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ cookieGet: vi.fn(), sesiFindUnique: vi.fn(), sesiDelete: vi.fn() }));

vi.mock('next/headers', () => ({ cookies: async () => ({ get: mocks.cookieGet }) }));
vi.mock('@/lib/prisma', () => ({ prisma: { sesi: { findUnique: mocks.sesiFindUnique, delete: mocks.sesiDelete } } }));

import { ambilSesiAktif, NAMA_COOKIE_SESI } from '@/lib/auth-session';

const rahasiaAwal = process.env.SESSION_SECRET;
const token = 'a'.repeat(43);

afterEach(() => {
  if (rahasiaAwal === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = rahasiaAwal;
});

beforeEach(() => {
  vi.clearAllMocks();
  process.env.SESSION_SECRET = 'rahasia-pengujian-sesi-minimal-32-byte';
  mocks.cookieGet.mockReturnValue({ value: token });
  mocks.sesiDelete.mockResolvedValue({ id: 'sesi-lama' });
});

describe('sesi autentikasi', () => {
  it('menolak token cookie dengan bentuk tidak valid sebelum membaca database', async () => {
    mocks.cookieGet.mockReturnValue({ value: 'invalid' });
    expect(await ambilSesiAktif()).toBeNull();
    expect(mocks.sesiFindUnique).not.toHaveBeenCalled();
  });

  it('menolak sesi kedaluwarsa', async () => {
    mocks.sesiFindUnique.mockResolvedValue({ id: 'sesi-lama', berakhirPada: new Date(Date.now() - 1), admin: null, pengguna: null });
    expect(await ambilSesiAktif()).toBeNull();
    expect(mocks.sesiDelete).not.toHaveBeenCalled();
  });

  it('menolak akun User yang sudah dinonaktifkan dan menghapus sesi database', async () => {
    mocks.sesiFindUnique.mockResolvedValue({
      id: 'sesi-nonaktif', berakhirPada: new Date(Date.now() + 60_000), admin: null,
      pengguna: { id: 'user-nonaktif', nama: 'Nia', email: 'nia@example.com', aksesEmail: { aktif: false, paket: Paket.PLATINUM } },
    });
    expect(await ambilSesiAktif()).toBeNull();
    expect(mocks.sesiDelete).toHaveBeenCalledWith({ where: { id: 'sesi-nonaktif' } });
  });

  it('mengembalikan paket dari akses aktif User', async () => {
    mocks.sesiFindUnique.mockResolvedValue({
      id: 'sesi-user', berakhirPada: new Date(Date.now() + 60_000), admin: null,
      pengguna: { id: 'user-aktif', nama: 'Nia', email: 'nia@example.com', aksesEmail: { aktif: true, paket: Paket.PLATINUM } },
    });
    expect(await ambilSesiAktif()).toMatchObject({ peran: 'user', id: 'user-aktif', paket: Paket.PLATINUM });
    expect(mocks.sesiFindUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { tokenHash: expect.any(String) } }));
    expect(mocks.sesiDelete).not.toHaveBeenCalled();
    expect(NAMA_COOKIE_SESI).toBe('dompetku_session');
  });
});
