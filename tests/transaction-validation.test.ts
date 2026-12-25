import { JenisTransaksi } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  jenisCocokDenganKategori,
  jenisTransaksiDariInput,
  validasiCatatan,
  validasiJumlah,
  validasiTanggal,
} from '@/lib/transaction-validation';

describe('validasi transaksi', () => {
  it('menerima nominal Rupiah bulat positif dalam batas database', () => {
    expect(validasiJumlah('1')).toBe('1');
    expect(validasiJumlah('00002500')).toBe('2500');
    expect(validasiJumlah('999999999999')).toBe('999999999999');
  });

  it('menolak nominal kosong, nol, negatif, desimal, dan di luar batas', () => {
    expect(validasiJumlah('0')).toBeNull();
    expect(validasiJumlah('-1')).toBeNull();
    expect(validasiJumlah('1.50')).toBeNull();
    expect(validasiJumlah('1000000000000')).toBeNull();
    expect(validasiJumlah('')).toBeNull();
    expect(validasiJumlah(Number.NaN)).toBeNull();
  });

  it('menerima tanggal kalender yang valid dan menolak tanggal yang tidak nyata', () => {
    expect(validasiTanggal('2024-02-29')?.toISOString()).toBe('2024-02-29T00:00:00.000Z');
    expect(validasiTanggal('2025-02-29')).toBeNull();
    expect(validasiTanggal('2025-13-01')).toBeNull();
    expect(validasiTanggal('0000-01-01')).toBeNull();
    expect(validasiTanggal('25-12-2026')).toBeNull();
  });

  it('membatasi catatan dan menormalkan input kosong', () => {
    expect(validasiCatatan('  Belanja  ')).toEqual({ valid: true, catatan: 'Belanja' });
    expect(validasiCatatan('   ')).toEqual({ valid: true, catatan: null });
    expect(validasiCatatan('x'.repeat(501)).valid).toBe(false);
    expect(validasiCatatan(42).valid).toBe(false);
  });

  it('menerima jenis transaksi hanya saat cocok dengan kategori', () => {
    expect(jenisTransaksiDariInput('pemasukan')).toBe(JenisTransaksi.PEMASUKAN);
    expect(jenisTransaksiDariInput('expense')).toBeNull();
    expect(
      jenisCocokDenganKategori(JenisTransaksi.PENGELUARAN, JenisTransaksi.PENGELUARAN),
    ).toBe(true);
    expect(
      jenisCocokDenganKategori(JenisTransaksi.PEMASUKAN, JenisTransaksi.PENGELUARAN),
    ).toBe(false);
  });
});
