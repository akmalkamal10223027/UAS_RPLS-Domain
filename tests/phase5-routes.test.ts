import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  pengguna: vi.fn(),
  targetFindMany: vi.fn(),
  targetCreate: vi.fn(),
  targetDeleteMany: vi.fn(),
  targetFindFirst: vi.fn(),
  setoranCreate: vi.fn(),
  peringatanFindMany: vi.fn(),
  peringatanUpdateMany: vi.fn(),
  sinkronkan: vi.fn(),
}));

vi.mock('@/lib/api-user', () => ({ penggunaUntukApi: mocks.pengguna }));
vi.mock('@/lib/budget-alerts', () => ({ sinkronkanPeringatanAnggaran: mocks.sinkronkan }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    targetTabungan: {
      findMany: mocks.targetFindMany,
      create: mocks.targetCreate,
      deleteMany: mocks.targetDeleteMany,
      findFirst: mocks.targetFindFirst,
    },
    setoranTabungan: { create: mocks.setoranCreate },
    peringatan: { findMany: mocks.peringatanFindMany, updateMany: mocks.peringatanUpdateMany },
  },
}));

import { DELETE as hapusTarget, GET as bacaTarget, POST as buatTarget } from '@/app/api/tabungan/route';
import { POST as buatSetoran } from '@/app/api/tabungan/[targetId]/setoran/route';
import { GET as bacaPeringatan, PATCH as bacaSatuPeringatan } from '@/app/api/peringatan/route';

function request(method: string, url: string, body?: unknown) {
  return new Request(url, {
    method,
    ...(body === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.pengguna.mockResolvedValue({ id: 'user-saat-ini', paket: 'PLATINUM' });
  mocks.targetFindMany.mockResolvedValue([]);
  mocks.targetCreate.mockResolvedValue({ id: 'target-baru' });
  mocks.targetDeleteMany.mockResolvedValue({ count: 1 });
  mocks.targetFindFirst.mockResolvedValue({ id: 'target-saya' });
  mocks.setoranCreate.mockResolvedValue({ id: 'setoran-baru' });
  mocks.peringatanFindMany.mockResolvedValue([]);
  mocks.peringatanUpdateMany.mockResolvedValue({ count: 1 });
  mocks.sinkronkan.mockResolvedValue(undefined);
});

describe('API fitur Platinum fase 5', () => {
  it.each(['GRATIS', 'STANDAR'])('menolak fitur tabungan dan peringatan untuk paket %s', async (paket) => {
    mocks.pengguna.mockResolvedValue({ id: 'user-saat-ini', paket });
    const responses = await Promise.all([
      bacaTarget(),
      bacaPeringatan(),
      buatTarget(request('POST', 'http://localhost/api/tabungan', { nama: 'Dana darurat', nominalTarget: '1000000' })),
      buatSetoran(
        request('POST', 'http://localhost/api/tabungan/target-saya/setoran', { nominal: '10000', tanggal: '2026-12-30' }),
        { params: Promise.resolve({ targetId: 'target-saya' }) },
      ),
    ]);

    expect(responses.map((response) => response.status)).toEqual([403, 403, 403, 403]);
    expect(mocks.targetFindMany).not.toHaveBeenCalled();
    expect(mocks.targetCreate).not.toHaveBeenCalled();
    expect(mocks.setoranCreate).not.toHaveBeenCalled();
  });

  it('memiliki target berdasarkan sesi dan tidak menerima ID pemilik dari body', async () => {
    const response = await buatTarget(request('POST', 'http://localhost/api/tabungan', {
      nama: 'Dana darurat', nominalTarget: '5000000', tenggat: '2027-06-30', penggunaId: 'user-lain',
    }));

    expect(response.status).toBe(201);
    expect(mocks.targetCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ penggunaId: 'user-saat-ini', nama: 'Dana darurat', nominalTarget: '5000000' }),
    }));
  });

  it('menolak input target tidak valid dan setoran ke target pengguna lain', async () => {
    const invalidTarget = await buatTarget(request('POST', 'http://localhost/api/tabungan', {
      nama: '   ', nominalTarget: '0', tenggat: '2026-02-31',
    }));
    expect(invalidTarget.status).toBe(400);
    expect(mocks.targetCreate).not.toHaveBeenCalled();

    mocks.targetFindFirst.mockResolvedValue(null);
    const invalidOwner = await buatSetoran(
      request('POST', 'http://localhost/api/tabungan/target-user-lain/setoran', { nominal: '10000', tanggal: '2026-12-30' }),
      { params: Promise.resolve({ targetId: 'target-user-lain' }) },
    );
    expect(invalidOwner.status).toBe(404);
    expect(mocks.targetFindFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'target-user-lain', penggunaId: 'user-saat-ini' } }));
    expect(mocks.setoranCreate).not.toHaveBeenCalled();
  });

  it('menghapus target hanya pada kepemilikan sesi', async () => {
    const response = await hapusTarget(request('DELETE', 'http://localhost/api/tabungan?id=target-saya'));
    expect(response.status).toBe(200);
    expect(mocks.targetDeleteMany).toHaveBeenCalledWith({ where: { id: 'target-saya', penggunaId: 'user-saat-ini' } });
  });

  it('mengembalikan daftar kosong dan menyinkronkan peringatan tanpa data', async () => {
    const targets = await bacaTarget();
    const targetData = await targets.json();
    const warnings = await bacaPeringatan();
    const warningData = await warnings.json();

    expect(targetData).toEqual({ target: [] });
    expect(warningData).toEqual({ peringatan: [] });
    expect(mocks.sinkronkan).toHaveBeenCalledTimes(1);
    expect(mocks.targetFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { penggunaId: 'user-saat-ini' } }));
    expect(mocks.peringatanFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { anggaran: { penggunaId: 'user-saat-ini' } } }));
  });

  it('menandai peringatan hanya jika peringatan terhubung ke anggaran milik sesi', async () => {
    const response = await bacaSatuPeringatan(request('PATCH', 'http://localhost/api/peringatan', { id: 'peringatan-user-lain' }));
    expect(response.status).toBe(200);
    expect(mocks.peringatanUpdateMany).toHaveBeenCalledWith({
      where: { id: 'peringatan-user-lain', anggaran: { penggunaId: 'user-saat-ini' } },
      data: { sudahDibaca: true },
    });
  });
});
