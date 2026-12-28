import { readFileSync } from 'node:fs';
import path from 'node:path';

export const PAKET = ['gratis', 'standar', 'platinum'] as const;
export type Paket = (typeof PAKET)[number];

/** Fitur yang selalu aktif di semua paket (README, "Fitur inti selalu aktif"). */
export const FITUR_INTI = [
  'autentikasi',
  'akses_email',
  'transaksi',
  'saldo_riwayat',
  'kategori_bawaan',
] as const;

/** Fitur opsional yang boleh ditulis di config/<paket>.json. */
export const FITUR_OPSIONAL = [
  'kategori_kustom',
  'anggaran',
  'grafik',
  'ekspor_csv',
  'ekspor_pdf',
  'target_tabungan',
  'peringatan',
] as const;

export type FiturInti = (typeof FITUR_INTI)[number];
export type FiturOpsional = (typeof FITUR_OPSIONAL)[number];
export type Fitur = FiturInti | FiturOpsional;

/** Aturan dependensi fitur dari README. Dilanggar => aplikasi gagal dijalankan. */
export const ATURAN_DEPENDENSI: Readonly<
  Partial<Record<FiturOpsional, readonly FiturOpsional[]>>
> = {
  peringatan: ['anggaran'],
  ekspor_pdf: ['grafik'],
};

export const LABEL_PAKET: Record<Paket, string> = {
  gratis: 'Gratis',
  standar: 'Standar',
  platinum: 'Platinum',
};

export const LABEL_FITUR: Record<FiturOpsional, string> = {
  kategori_kustom: 'Kategori buatan sendiri',
  anggaran: 'Anggaran bulanan',
  grafik: 'Grafik pengeluaran',
  ekspor_csv: 'Ekspor CSV',
  ekspor_pdf: 'Ekspor PDF',
  target_tabungan: 'Target tabungan',
  peringatan: 'Peringatan anggaran',
};

export interface KonfigurasiProduk {
  paket: Paket;
  fitur: readonly FiturOpsional[];
}

export class KonfigurasiProdukError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'KonfigurasiProdukError';
  }
}

function adalahPaket(nilai: unknown): nilai is Paket {
  return typeof nilai === 'string' && (PAKET as readonly string[]).includes(nilai);
}

function adalahFiturOpsional(nilai: unknown): nilai is FiturOpsional {
  return (
    typeof nilai === 'string' &&
    (FITUR_OPSIONAL as readonly string[]).includes(nilai)
  );
}

/** Memvalidasi isi konfigurasi tanpa menyentuh filesystem. */
export function validasiKonfigurasi(
  data: unknown,
  paketDiharapkan?: Paket,
): KonfigurasiProduk {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new KonfigurasiProdukError('Konfigurasi produk harus berupa objek JSON.');
  }

  const kandidat = data as Record<string, unknown>;

  if (!adalahPaket(kandidat.paket)) {
    throw new KonfigurasiProdukError(
      `Nilai "paket" tidak dikenal: ${String(kandidat.paket)}. Pilihan: ${PAKET.join(', ')}.`,
    );
  }

  if (paketDiharapkan !== undefined && kandidat.paket !== paketDiharapkan) {
    throw new KonfigurasiProdukError(
      `Berkas konfigurasi ${paketDiharapkan}.json memiliki nilai "paket": "${kandidat.paket}".`,
    );
  }

  if (!Array.isArray(kandidat.fitur)) {
    throw new KonfigurasiProdukError('Nilai "fitur" harus berupa array.');
  }

  const fitur: FiturOpsional[] = [];
  for (const item of kandidat.fitur) {
    if (!adalahFiturOpsional(item)) {
      throw new KonfigurasiProdukError(`Fitur tidak dikenal: ${String(item)}.`);
    }
    if (fitur.includes(item)) {
      throw new KonfigurasiProdukError(`Fitur ditulis lebih dari sekali: ${item}.`);
    }
    fitur.push(item);
  }

  for (const nama of fitur) {
    const syarat = ATURAN_DEPENDENSI[nama] ?? [];
    for (const dibutuhkan of syarat) {
      if (!fitur.includes(dibutuhkan)) {
        throw new KonfigurasiProdukError(
          `Fitur "${nama}" membutuhkan "${dibutuhkan}", tetapi tidak ada di daftar fitur.`,
        );
      }
    }
  }

  return { paket: kandidat.paket, fitur };
}

/** Membaca config/<paket>.json lalu memvalidasinya. */
export function bacaKonfigurasi(
  paket: string,
  direktoriConfig: string = path.join(process.cwd(), 'config'),
): KonfigurasiProduk {
  if (!adalahPaket(paket)) {
    throw new KonfigurasiProdukError(
      `PRODUCT tidak dikenal: "${paket}". Pilihan: ${PAKET.join(', ')}.`,
    );
  }

  const berkas = path.join(direktoriConfig, `${paket}.json`);
  let isi: string;
  try {
    isi = readFileSync(berkas, 'utf8');
  } catch {
    throw new KonfigurasiProdukError(`Berkas konfigurasi tidak dapat dibaca: ${berkas}`);
  }

  let terurai: unknown;
  try {
    terurai = JSON.parse(isi);
  } catch {
    throw new KonfigurasiProdukError(`Berkas konfigurasi bukan JSON valid: ${berkas}`);
  }

  return validasiKonfigurasi(terurai, paket);
}

/** Konfigurasi produk aktif berdasarkan environment PRODUCT. */
export function konfigurasiAktif(): KonfigurasiProduk {
  return bacaKonfigurasi(process.env.PRODUCT ?? 'gratis');
}

/** Konfigurasi fitur untuk paket yang dimiliki akun, tanpa bergantung pada PRODUCT deployment. */
export function konfigurasiUntukPaket(paket: string): KonfigurasiProduk {
  return bacaKonfigurasi(paket.toLowerCase());
}

/** Satu sumber kebenaran untuk pengecekan fitur di tampilan maupun API. */
export function apakahFiturAktif(
  konfigurasi: KonfigurasiProduk,
  fitur: Fitur,
): boolean {
  if ((FITUR_INTI as readonly string[]).includes(fitur)) return true;
  return konfigurasi.fitur.includes(fitur as FiturOpsional);
}
