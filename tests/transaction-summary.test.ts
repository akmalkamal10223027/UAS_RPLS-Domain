import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { hitungSaldo } from '@/lib/transaction-summary';

describe('saldo transaksi', () => {
  it('menghitung total pemasukan dikurangi total pengeluaran dengan presisi', () => {
    expect(
      hitungSaldo(new Prisma.Decimal('6200000'), new Prisma.Decimal('1450000')).toFixed(0),
    ).toBe('4750000');
    expect(hitungSaldo(new Prisma.Decimal(0), new Prisma.Decimal(0)).toFixed(0)).toBe('0');
    expect(
      hitungSaldo(new Prisma.Decimal('100000'), new Prisma.Decimal('150000')).toFixed(0),
    ).toBe('-50000');
  });
});
