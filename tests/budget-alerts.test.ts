import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ anggaranFindMany: vi.fn(), transaksiGroupBy: vi.fn(), peringatanUpsert: vi.fn() }));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    anggaran: { findMany: mocks.anggaranFindMany },
    transaksi: { groupBy: mocks.transaksiGroupBy },
    peringatan: { upsert: mocks.peringatanUpsert },
  },
}));

import { sinkronkanPeringatanAnggaran } from '@/lib/budget-alerts';

const decimal = (value: string) => ({ toFixed: () => value });

describe('peringatan anggaran', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.anggaranFindMany.mockResolvedValue([
      { id: 'budget-bawah', kategoriId: 'kategori-bawah', batasNominal: decimal('100000') },
      { id: 'budget-80', kategoriId: 'kategori-80', batasNominal: decimal('100000') },
      { id: 'budget-100', kategoriId: 'kategori-100', batasNominal: decimal('100000') },
    ]);
    mocks.transaksiGroupBy.mockResolvedValue([
      { kategoriId: 'kategori-bawah', _sum: { jumlah: decimal('79999') } },
      { kategoriId: 'kategori-80', _sum: { jumlah: decimal('80000') } },
      { kategoriId: 'kategori-100', _sum: { jumlah: decimal('100000') } },
    ]);
    mocks.peringatanUpsert.mockResolvedValue({});
  });

  it('membuat ambang 80 dan 100 persen dengan data yang dibatasi ke pemilik', async () => {
    await sinkronkanPeringatanAnggaran('user-saat-ini', '2026-12');

    expect(mocks.anggaranFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { penggunaId: 'user-saat-ini', bulan: 12, tahun: 2026 } }));
    expect(mocks.transaksiGroupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ penggunaId: 'user-saat-ini' }),
    }));
    expect(mocks.peringatanUpsert).toHaveBeenCalledTimes(3);
    expect(mocks.peringatanUpsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { anggaranId_ambangPersen: { anggaranId: 'budget-80', ambangPersen: 80 } },
    }));
    expect(mocks.peringatanUpsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { anggaranId_ambangPersen: { anggaranId: 'budget-100', ambangPersen: 100 } },
    }));
  });

  it('mengabaikan periode tidak valid tanpa query database', async () => {
    await sinkronkanPeringatanAnggaran('user-saat-ini', '2026-13');
    expect(mocks.anggaranFindMany).not.toHaveBeenCalled();
    expect(mocks.transaksiGroupBy).not.toHaveBeenCalled();
  });
});
