import { afterEach, describe, expect, it } from 'vitest';
import { validasiNamaKategori } from '@/lib/category-validation';
import { fiturAktif, responsFiturNonaktif } from '@/lib/feature-gate';
import { rentangDariBulan, rentangDariParameter } from '@/lib/report-period';

const productAwal = process.env.PRODUCT;

afterEach(() => {
  if (productAwal === undefined) delete process.env.PRODUCT;
  else process.env.PRODUCT = productAwal;
});

describe('validasi fase 4', () => {
  it('menormalkan nama kategori dan membatasi panjang serta karakter kontrol', () => {
    expect(validasiNamaKategori('  Makan di luar  ')).toBe('Makan di luar');
    expect(validasiNamaKategori('')).toBeNull();
    expect(validasiNamaKategori('x'.repeat(41))).toBeNull();
    expect(validasiNamaKategori('Belanja\n')).toBeNull();
    expect(validasiNamaKategori(42)).toBeNull();
  });

  it('membentuk rentang bulan UTC yang benar termasuk tahun kurang dari 100', () => {
    expect(rentangDariBulan('0004-02')).toEqual({
      mulai: new Date('0004-02-01T00:00:00.000Z'),
      sebelumAkhir: new Date('0004-03-01T00:00:00.000Z'),
      kode: '0004-02',
    });
    expect(rentangDariBulan('2026-13')).toBeNull();
    expect(rentangDariBulan('0000-01')).toBeNull();
  });

  it('memvalidasi bulan dan rentang tanggal laporan', () => {
    const bulan = rentangDariParameter(new URLSearchParams('bulan=2024-02'));
    expect(bulan.rentang?.sebelumAkhir.toISOString()).toBe('2024-03-01T00:00:00.000Z');
    expect(rentangDariParameter(new URLSearchParams('bulan=2024-13')).error).toBeTruthy();
    expect(rentangDariParameter(new URLSearchParams('bulan=')).error).toBeTruthy();

    const rentang = rentangDariParameter(
      new URLSearchParams('dari=2026-02-28&hingga=2026-03-01'),
    );
    expect(rentang.rentang?.sebelumAkhir.toISOString()).toBe('2026-03-02T00:00:00.000Z');
    expect(rentangDariParameter(new URLSearchParams('dari=2026-03-02&hingga=2026-03-01')).error).toBeTruthy();
    expect(rentangDariParameter(new URLSearchParams('dari=')).error).toBeTruthy();
    expect(rentangDariParameter(new URLSearchParams('bulan=2026-03&dari=2026-03-01&hingga=2026-03-02')).error).toBeTruthy();
  });

  it('mengembalikan HTTP 403 untuk fitur Gratis dan mengaktifkan fitur Standar', async () => {
    process.env.PRODUCT = 'gratis';
    const ditolak = responsFiturNonaktif('anggaran');
    expect(ditolak?.status).toBe(403);
    expect(await ditolak?.json()).toMatchObject({ error: expect.any(String) });
    expect(fiturAktif('grafik')).toBe(false);

    process.env.PRODUCT = 'standar';
    expect(responsFiturNonaktif('anggaran')).toBeNull();
    expect(fiturAktif('grafik')).toBe(true);
  });
});
