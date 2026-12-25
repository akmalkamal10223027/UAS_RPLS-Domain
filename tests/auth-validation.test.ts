import { describe, expect, it } from 'vitest';
import {
  aksesSesuaiPaket,
  normalisasiEmail,
  paketDariInput,
  paketUntukProduk,
  validasiKataSandi,
  validasiNama,
} from '@/lib/auth-validation';
import { Paket } from '@prisma/client';

describe('validasi input autentikasi', () => {
  it('menormalkan email dan menolak bentuk yang tidak valid', () => {
    expect(normalisasiEmail('  MIA@Example.COM  ')).toBe('mia@example.com');
    expect(normalisasiEmail('bukan-email')).toBeNull();
    expect(normalisasiEmail('a'.repeat(321) + '@example.com')).toBeNull();
    expect(normalisasiEmail(null)).toBeNull();
  });

  it('menerima nama dan kata sandi sesuai batas aplikasi', () => {
    expect(validasiNama('  Mia Rosmiati  ')).toBe('Mia Rosmiati');
    expect(validasiNama('A')).toBeNull();
    expect(validasiKataSandi('12345678')).toBe(true);
    expect(validasiKataSandi('1234567')).toBe(false);
    expect(validasiKataSandi('é'.repeat(37))).toBe(false);
  });

  it('mengonversi paket input secara eksplisit', () => {
    expect(paketDariInput('Standar')).toBe(Paket.STANDAR);
    expect(paketUntukProduk(undefined)).toBe(Paket.GRATIS);
    expect(paketUntukProduk('enterprise')).toBeNull();
    expect(paketDariInput('')).toBeNull();
  });

  it('hanya mengizinkan akses aktif pada paket deployment yang sama', () => {
    expect(aksesSesuaiPaket({ aktif: true, paket: Paket.STANDAR }, Paket.STANDAR)).toBe(true);
    expect(aksesSesuaiPaket({ aktif: false, paket: Paket.STANDAR }, Paket.STANDAR)).toBe(false);
    expect(aksesSesuaiPaket({ aktif: true, paket: Paket.PLATINUM }, Paket.STANDAR)).toBe(false);
    expect(aksesSesuaiPaket(undefined, Paket.STANDAR)).toBe(false);
  });
});
