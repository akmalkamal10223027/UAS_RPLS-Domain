import { JenisTransaksi } from '@prisma/client';

const BATAS_JUMLAH_RUPIAH = 999_999_999_999n;

export function validasiJumlah(value: unknown): string | null {
  const input = typeof value === 'number' ? String(value) : value;
  if (typeof input !== 'string' || input.length > 12 || !/^\d+$/u.test(input)) {
    return null;
  }

  const jumlah = BigInt(input);
  if (jumlah <= 0n || jumlah > BATAS_JUMLAH_RUPIAH) return null;
  return jumlah.toString();
}

export function jenisTransaksiDariInput(value: unknown): JenisTransaksi | null {
  if (value === 'pemasukan') return JenisTransaksi.PEMASUKAN;
  if (value === 'pengeluaran') return JenisTransaksi.PENGELUARAN;
  return null;
}

export function validasiTanggal(value: unknown): Date | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) {
    return null;
  }
  const year = Number(value.slice(0, 4));
  if (year < 1) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

export function validasiCatatan(value: unknown): {
  valid: boolean;
  catatan: string | null;
} {
  if (value === undefined || value === null) return { valid: true, catatan: null };
  if (typeof value !== 'string') return { valid: false, catatan: null };
  const catatan = value.trim();
  if (catatan.length > 500) return { valid: false, catatan: null };
  return { valid: true, catatan: catatan || null };
}

export function jenisCocokDenganKategori(
  jenis: JenisTransaksi,
  jenisKategori: JenisTransaksi,
): boolean {
  return jenis === jenisKategori;
}
