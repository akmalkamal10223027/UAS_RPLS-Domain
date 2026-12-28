import { Paket } from '@prisma/client';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const PAKET_DARI_INPUT: Record<string, Paket> = {
  gratis: Paket.GRATIS,
  standar: Paket.STANDAR,
  platinum: Paket.PLATINUM,
};

export function normalisasiEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length > 320 || !EMAIL_PATTERN.test(email)) return null;
  return email;
}

export function validasiNama(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const nama = value.trim();
  return nama.length >= 2 && nama.length <= 120 ? nama : null;
}

export function validasiKataSandi(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 8 &&
    Buffer.byteLength(value, 'utf8') <= 72
  );
}

export function paketDariInput(value: unknown): Paket | null {
  if (typeof value !== 'string') return null;
  return PAKET_DARI_INPUT[value.trim().toLowerCase()] ?? null;
}

/** Kompatibilitas untuk pemeriksaan konfigurasi deployment/fondasi. */
export function paketUntukProduk(product: string | undefined): Paket | null {
  return paketDariInput(product ?? 'gratis');
}

export function aksesAktif(akses: { aktif: boolean } | null | undefined): boolean {
  return Boolean(akses?.aktif);
}

/** Pemeriksaan kecocokan paket yang tetap dipakai utilitas konfigurasi lama. */
export function aksesSesuaiPaket(
  akses: { aktif: boolean; paket: Paket } | null | undefined,
  paketDiharapkan: Paket | null,
): boolean {
  return Boolean(akses?.aktif && paketDiharapkan && akses.paket === paketDiharapkan);
}

export function adalahObjek(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
