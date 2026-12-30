import { JenisTransaksi } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  pengguna: vi.fn(),
  kategoriFindFirst: vi.fn(),
  kategoriFindMany: vi.fn(),
  kategoriCreate: vi.fn(),
  kategoriDelete: vi.fn(),
  transaksiAggregate: vi.fn(),
  transaksiGroupBy: vi.fn(),
  transaksiFindMany: vi.fn(),
  transaksiCount: vi.fn(),
  anggaranFindMany: vi.fn(),
  anggaranUpsert: vi.fn(),
  anggaranCount: vi.fn(),
}));

vi.mock('@/lib/budget-alerts', () => ({
  sinkronkanPeringatanAnggaran: vi.fn(),
}));

vi.mock('@/lib/api-user', () => ({
  penggunaUntukApi: mocks.pengguna,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    kategori: {
      findFirst: mocks.kategoriFindFirst,
      findMany: mocks.kategoriFindMany,
      create: mocks.kategoriCreate,
      delete: mocks.kategoriDelete,
    },
    transaksi: {
      aggregate: mocks.transaksiAggregate,
      groupBy: mocks.transaksiGroupBy,
      findMany: mocks.transaksiFindMany,
      count: mocks.transaksiCount,
    },
    anggaran: {
      findMany: mocks.anggaranFindMany,
      upsert: mocks.anggaranUpsert,
      count: mocks.anggaranCount,
    },
  },
}));

import { POST as tambahKategori, DELETE as hapusKategori } from '@/app/api/kategori/route';
import { GET as bacaAnggaran, POST as simpanAnggaran } from '@/app/api/anggaran/route';
import { GET as bacaLaporan } from '@/app/api/laporan/route';
import { GET as eksporCsv } from '@/app/api/laporan/csv/route';

const productAwal = process.env.PRODUCT;

function request(method: string, url: string, body?: unknown): Request {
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

afterEach(() => {
  if (productAwal === undefined) delete process.env.PRODUCT;
  else process.env.PRODUCT = productAwal;
});

beforeEach(() => {
  vi.clearAllMocks();
  process.env.PRODUCT = 'standar';
  mocks.pengguna.mockResolvedValue({ id: 'user-saat-ini', paket: 'STANDAR' });
});

describe('isolasi dan paket fase 4', () => {
  it('menolak semua API berbayar dengan HTTP 403 pada paket Gratis', async () => {
    process.env.PRODUCT = 'gratis';
    mocks.pengguna.mockResolvedValue({ id: 'user-saat-ini', paket: 'GRATIS' });
    const responses = await Promise.all([
      tambahKategori(request('POST', 'http://localhost/api/kategori', { nama: 'Lainnya', jenis: 'pengeluaran' })),
      bacaAnggaran(request('GET', 'http://localhost/api/anggaran')),
      bacaLaporan(request('GET', 'http://localhost/api/laporan')),
      eksporCsv(request('GET', 'http://localhost/api/laporan/csv')),
    ]);

    expect(responses.map((response) => response.status)).toEqual([403, 403, 403, 403]);
    expect(mocks.pengguna).toHaveBeenCalledTimes(4);
  });

  it('membuat kategori dengan ID pemilik dari sesi dan menolak penghapusan milik pengguna lain', async () => {
    mocks.kategoriFindFirst.mockResolvedValue(null);
    mocks.kategoriCreate.mockResolvedValue({
      id: 'kategori-baru',
      nama: 'Kesehatan',
      jenis: JenisTransaksi.PENGELUARAN,
    });
    const created = await tambahKategori(
      request('POST', 'http://localhost/api/kategori', {
        nama: ' Kesehatan ',
        jenis: 'pengeluaran',
        penggunaId: 'user-lain',
      }),
    );
    expect(created.status).toBe(201);
    expect(mocks.kategoriCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          nama: 'Kesehatan',
          jenis: JenisTransaksi.PENGELUARAN,
          penggunaId: 'user-saat-ini',
        },
      }),
    );

    mocks.kategoriFindFirst.mockResolvedValue(null);
    const deleted = await hapusKategori(
      request('DELETE', 'http://localhost/api/kategori?id=kategori-user-lain'),
    );
    expect(deleted.status).toBe(404);
    expect(mocks.kategoriDelete).not.toHaveBeenCalled();
  });

  it('menolak penghapusan kategori yang masih dipakai', async () => {
    mocks.kategoriFindFirst.mockResolvedValue({ id: 'kategori-saya' });
    mocks.transaksiCount.mockResolvedValue(1);
    mocks.anggaranCount.mockResolvedValue(0);

    const response = await hapusKategori(
      request('DELETE', 'http://localhost/api/kategori?id=kategori-saya'),
    );

    expect(response.status).toBe(409);
    expect(mocks.kategoriDelete).not.toHaveBeenCalled();
  });

  it('membuat anggaran hanya untuk kategori pengeluaran yang dapat diakses sesi', async () => {
    mocks.kategoriFindFirst.mockResolvedValue({ id: 'kategori-bawaan' });
    mocks.anggaranUpsert.mockResolvedValue({
      id: 'anggaran-baru',
      kategoriId: 'kategori-bawaan',
      bulan: 3,
      tahun: 2026,
      batasNominal: { toFixed: () => '500000' },
    });
    const response = await simpanAnggaran(
      request('POST', 'http://localhost/api/anggaran', {
        kategoriId: 'kategori-bawaan',
        bulan: 3,
        tahun: 2026,
        batasNominal: '500000',
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.kategoriFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'kategori-bawaan',
          jenis: JenisTransaksi.PENGELUARAN,
          OR: [{ penggunaId: null }, { penggunaId: 'user-saat-ini' }],
        },
      }),
    );
    expect(mocks.anggaranUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          penggunaId_kategoriId_bulan_tahun: {
            penggunaId: 'user-saat-ini',
            kategoriId: 'kategori-bawaan',
            bulan: 3,
            tahun: 2026,
          },
        },
      }),
    );

    mocks.kategoriFindFirst.mockResolvedValue(null);
    const otherOwnerCategory = await simpanAnggaran(
      request('POST', 'http://localhost/api/anggaran', {
        kategoriId: 'kategori-user-lain',
        bulan: 3,
        tahun: 2026,
        batasNominal: '500000',
      }),
    );
    expect(otherOwnerCategory.status).toBe(400);
    expect(mocks.anggaranUpsert).toHaveBeenCalledTimes(1);
  });

  it('menghitung ambang anggaran dari nilai tepat, bukan persentase yang dibulatkan', async () => {
    const decimal = (value: string) => ({ toFixed: () => value });
    mocks.anggaranFindMany.mockResolvedValue([
      {
        id: 'anggaran-di-bawah',
        kategoriId: 'kategori-di-bawah',
        bulan: 3,
        tahun: 2026,
        batasNominal: decimal('1000000'),
        kategori: { id: 'kategori-di-bawah', nama: 'Di bawah' },
      },
      {
        id: 'anggaran-ambang',
        kategoriId: 'kategori-ambang',
        bulan: 3,
        tahun: 2026,
        batasNominal: decimal('1000000'),
        kategori: { id: 'kategori-ambang', nama: 'Ambang' },
      },
    ]);
    mocks.transaksiGroupBy.mockResolvedValue([
      { kategoriId: 'kategori-di-bawah', _sum: { jumlah: decimal('799999') } },
      { kategoriId: 'kategori-ambang', _sum: { jumlah: decimal('800000') } },
    ]);
    mocks.kategoriFindMany.mockResolvedValue([]);

    const response = await bacaAnggaran(
      request('GET', 'http://localhost/api/anggaran?bulan=2026-03'),
    );
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.anggaran[0]).toMatchObject({ persen: '80.00', mencapai80Persen: false });
    expect(data.anggaran[1]).toMatchObject({ persen: '80.00', mencapai80Persen: true });
  });

  it('menghasilkan delapan kategori teratas dan baris kategori lain hanya dari pemilik sesi', async () => {
    const decimal = (value: string) => ({ toFixed: () => value });
    mocks.transaksiAggregate.mockResolvedValue({ _sum: { jumlah: decimal('1000') } });
    mocks.transaksiGroupBy.mockResolvedValue(
      Array.from({ length: 9 }, (_, index) => ({
        kategoriId: `kategori-${index}`,
        _sum: { jumlah: decimal(String(900 - index * 100)) },
      })),
    );
    mocks.kategoriFindMany.mockResolvedValue(
      Array.from({ length: 9 }, (_, index) => ({
        id: `kategori-${index}`,
        nama: `Nama ${index}`,
      })),
    );

    const response = await bacaLaporan(
      request('GET', 'http://localhost/api/laporan?bulan=2026-03'),
    );
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.kategori).toHaveLength(9);
    expect(data.kategori[8]).toMatchObject({ id: '', nama: 'Kategori lain', jumlah: '100' });
    for (const [where] of mocks.transaksiAggregate.mock.calls.map(([args]) => [args.where])) {
      expect(where.penggunaId).toBe('user-saat-ini');
    }
    expect(mocks.transaksiGroupBy).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ penggunaId: 'user-saat-ini' }) }),
    );
  });

  it('meloloskan teks CSV dari formula spreadsheet dan membatasi ekspor ke pemilik', async () => {
    const decimal = (value: string) => ({ toFixed: () => value });
    mocks.transaksiAggregate.mockResolvedValue({ _sum: { jumlah: decimal('1000') } });
    mocks.transaksiFindMany.mockResolvedValue([{
      tanggal: new Date('2026-03-04T00:00:00.000Z'),
      jenis: JenisTransaksi.PENGELUARAN,
      jumlah: decimal('1000'),
      catatan: ' \t=HYPERLINK("https://example.invalid")',
      kategori: { nama: 'Makan' },
    }]);

    const response = await eksporCsv(
      request('GET', 'http://localhost/api/laporan/csv?bulan=2026-03'),
    );
    const csv = await response.text();

    expect(response.status).toBe(200);
    expect(csv).toContain(`"' \t=HYPERLINK(""https://example.invalid"")"`);
    expect(mocks.transaksiFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ penggunaId: 'user-saat-ini' }) }),
    );
  });
});
