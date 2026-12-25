import { JenisTransaksi } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  kategoriFindFirst: vi.fn(),
  transaksiFindMany: vi.fn(),
  transaksiCreate: vi.fn(),
  transaksiFindFirst: vi.fn(),
  transaksiUpdate: vi.fn(),
  transaksiDeleteMany: vi.fn(),
}));

vi.mock('@/lib/api-user', () => ({
  penggunaUntukApi: async () => ({ id: 'user-saat-ini' }),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    kategori: { findFirst: mocks.kategoriFindFirst },
    transaksi: {
      findMany: mocks.transaksiFindMany,
      create: mocks.transaksiCreate,
      findFirst: mocks.transaksiFindFirst,
      update: mocks.transaksiUpdate,
      deleteMany: mocks.transaksiDeleteMany,
    },
  },
}));

import { DELETE, GET, PATCH, POST } from '@/app/api/transaksi/route';

function request(
  method: string,
  url: string,
  body?: unknown,
): Request {
  return new Request(url, {
    method,
    ...(body === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  });
}

describe('isolasi API transaksi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('membatasi daftar transaksi ke pemilik sesi', async () => {
    mocks.transaksiFindMany.mockResolvedValue([]);

    const response = await GET(request('GET', 'http://localhost/api/transaksi'));

    expect(response.status).toBe(200);
    expect(mocks.transaksiFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { penggunaId: 'user-saat-ini' } }),
    );
  });

  it('menolak kategori dengan jenis berbeda sebelum membuat transaksi', async () => {
    mocks.kategoriFindFirst.mockResolvedValue({
      id: 'kategori-pengeluaran',
      jenis: JenisTransaksi.PENGELUARAN,
    });

    const response = await POST(
      request('POST', 'http://localhost/api/transaksi', {
        jenis: 'pemasukan',
        jumlah: '15000',
        kategoriId: 'kategori-pengeluaran',
        tanggal: '2026-12-25',
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.transaksiCreate).not.toHaveBeenCalled();
  });

  it('membuat transaksi dengan ID User dari sesi, bukan dari body', async () => {
    mocks.kategoriFindFirst.mockResolvedValue({
      id: 'kategori-pengeluaran',
      jenis: JenisTransaksi.PENGELUARAN,
    });
    mocks.transaksiCreate.mockResolvedValue({
      id: 'transaksi-baru',
      jenis: JenisTransaksi.PENGELUARAN,
      jumlah: { toFixed: () => '15000' },
      tanggal: new Date('2026-12-25T00:00:00.000Z'),
      catatan: 'Makan',
      kategori: {
        id: 'kategori-pengeluaran',
        nama: 'Makanan',
        jenis: JenisTransaksi.PENGELUARAN,
      },
    });

    const response = await POST(
      request('POST', 'http://localhost/api/transaksi', {
        penggunaId: 'user-lain',
        jenis: 'pengeluaran',
        jumlah: '15000',
        kategoriId: 'kategori-pengeluaran',
        tanggal: '2026-12-25',
        catatan: 'Makan',
      }),
    );

    expect(response.status).toBe(201);
    expect(mocks.kategoriFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'kategori-pengeluaran',
          OR: [{ penggunaId: null }, { penggunaId: 'user-saat-ini' }],
        },
      }),
    );
    expect(mocks.transaksiCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ penggunaId: 'user-saat-ini' }),
      }),
    );
  });

  it('tidak mengubah transaksi yang tidak dimiliki sesi', async () => {
    mocks.transaksiFindFirst.mockResolvedValue(null);

    const response = await PATCH(
      request('PATCH', 'http://localhost/api/transaksi', {
        id: 'transaksi-user-lain',
        jumlah: '50000',
      }),
    );

    expect(response.status).toBe(404);
    expect(mocks.transaksiFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'transaksi-user-lain', penggunaId: 'user-saat-ini' },
      }),
    );
    expect(mocks.transaksiUpdate).not.toHaveBeenCalled();
  });

  it('mengubah transaksi hanya dengan filter pemilik sesi', async () => {
    mocks.transaksiFindFirst.mockResolvedValue({
      id: 'transaksi-milik-user',
      jenis: JenisTransaksi.PENGELUARAN,
      jumlah: { toFixed: () => '10000' },
      tanggal: new Date('2026-12-24T00:00:00.000Z'),
      catatan: null,
      kategoriId: 'kategori-pengeluaran',
    });
    mocks.kategoriFindFirst.mockResolvedValue({
      id: 'kategori-pengeluaran',
      jenis: JenisTransaksi.PENGELUARAN,
    });
    mocks.transaksiUpdate.mockResolvedValue({
      id: 'transaksi-milik-user',
      jenis: JenisTransaksi.PENGELUARAN,
      jumlah: { toFixed: () => '25000' },
      tanggal: new Date('2026-12-24T00:00:00.000Z'),
      catatan: null,
      kategori: {
        id: 'kategori-pengeluaran',
        nama: 'Makanan',
        jenis: JenisTransaksi.PENGELUARAN,
      },
    });

    const response = await PATCH(
      request('PATCH', 'http://localhost/api/transaksi', {
        id: 'transaksi-milik-user',
        jumlah: '25000',
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.transaksiUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'transaksi-milik-user', penggunaId: 'user-saat-ini' },
        data: expect.objectContaining({ jumlah: '25000' }),
      }),
    );
  });

  it('tidak menghapus transaksi yang bukan milik sesi', async () => {
    mocks.transaksiDeleteMany.mockResolvedValue({ count: 0 });

    const response = await DELETE(
      request('DELETE', 'http://localhost/api/transaksi?id=transaksi-user-lain'),
    );

    expect(response.status).toBe(404);
    expect(mocks.transaksiDeleteMany).toHaveBeenCalledWith({
      where: { id: 'transaksi-user-lain', penggunaId: 'user-saat-ini' },
    });
  });
});
