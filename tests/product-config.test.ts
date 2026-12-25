import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  KonfigurasiProdukError,
  apakahFiturAktif,
  bacaKonfigurasi,
  konfigurasiAktif,
  validasiKonfigurasi,
} from '@/lib/product-config';

const direktoriSementara: string[] = [];
const PRODUCT_awal = process.env.PRODUCT;

afterEach(() => {
  if (PRODUCT_awal === undefined) delete process.env.PRODUCT;
  else process.env.PRODUCT = PRODUCT_awal;

  for (const dir of direktoriSementara.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function buatDirektoriConfig(isiBerkas: Record<string, string>): string {
  const dasar = mkdtempSync(path.join(tmpdir(), 'dompetku-config-'));
  const configDir = path.join(dasar, 'config');
  mkdirSync(configDir);
  for (const [nama, isi] of Object.entries(isiBerkas)) {
    writeFileSync(path.join(configDir, nama), isi, 'utf8');
  }
  direktoriSementara.push(dasar);
  return configDir;
}

describe('konfigurasi produk bawaan', () => {
  it('memuat ketiga paket sesuai README', () => {
    expect(bacaKonfigurasi('gratis')).toEqual({ paket: 'gratis', fitur: [] });
    expect(bacaKonfigurasi('standar')).toEqual({
      paket: 'standar',
      fitur: ['kategori_kustom', 'anggaran', 'grafik', 'ekspor_csv'],
    });
    expect(bacaKonfigurasi('platinum')).toEqual({
      paket: 'platinum',
      fitur: [
        'kategori_kustom',
        'anggaran',
        'grafik',
        'ekspor_csv',
        'ekspor_pdf',
        'target_tabungan',
        'peringatan',
      ],
    });
  });

  it('memilih konfigurasi melalui PRODUCT', () => {
    process.env.PRODUCT = 'standar';
    expect(konfigurasiAktif().paket).toBe('standar');

    process.env.PRODUCT = 'platinum';
    expect(konfigurasiAktif().paket).toBe('platinum');

    delete process.env.PRODUCT;
    expect(konfigurasiAktif().paket).toBe('gratis');
  });

  it('menolak nilai PRODUCT yang tidak dikenal', () => {
    process.env.PRODUCT = 'enterprise';
    expect(() => konfigurasiAktif()).toThrow(KonfigurasiProdukError);
  });

  it('menganggap fitur inti selalu aktif di semua paket', () => {
    for (const paket of ['gratis', 'standar', 'platinum'] as const) {
      const config = bacaKonfigurasi(paket);
      expect(apakahFiturAktif(config, 'transaksi')).toBe(true);
      expect(apakahFiturAktif(config, 'saldo_riwayat')).toBe(true);
      expect(apakahFiturAktif(config, 'autentikasi')).toBe(true);
    }
    expect(apakahFiturAktif(bacaKonfigurasi('gratis'), 'anggaran')).toBe(false);
    expect(apakahFiturAktif(bacaKonfigurasi('platinum'), 'peringatan')).toBe(true);
  });
});

describe('validasi aturan dependensi dan bentuk konfigurasi', () => {
  it('menolak peringatan tanpa anggaran', () => {
    expect(() =>
      validasiKonfigurasi({ paket: 'platinum', fitur: ['peringatan'] }),
    ).toThrow(/peringatan.*membutuhkan.*anggaran/);
  });

  it('menolak ekspor_pdf tanpa grafik', () => {
    expect(() =>
      validasiKonfigurasi({ paket: 'platinum', fitur: ['ekspor_pdf'] }),
    ).toThrow(/ekspor_pdf.*membutuhkan.*grafik/);
  });

  it('menerima konfigurasi yang memenuhi dependensi', () => {
    const hasil = validasiKonfigurasi({
      paket: 'platinum',
      fitur: ['anggaran', 'grafik', 'peringatan', 'ekspor_pdf'],
    });
    expect(hasil.fitur).toHaveLength(4);
  });

  it('menolak paket tidak dikenal, fitur tidak dikenal, dan duplikat', () => {
    expect(() => validasiKonfigurasi({ paket: 'pro', fitur: [] })).toThrow(
      /"paket" tidak dikenal/,
    );
    expect(() =>
      validasiKonfigurasi({ paket: 'gratis', fitur: ['laporan_cerdas'] }),
    ).toThrow(/Fitur tidak dikenal/);
    expect(() =>
      validasiKonfigurasi({ paket: 'standar', fitur: ['grafik', 'grafik'] }),
    ).toThrow(/lebih dari sekali/);
  });

  it('menolak bentuk JSON yang keliru dan ketidaksesuaian nama berkas', () => {
    expect(() => validasiKonfigurasi(null)).toThrow(/objek JSON/);
    expect(() => validasiKonfigurasi({ paket: 'gratis', fitur: 'grafik' })).toThrow(
      /harus berupa array/,
    );
    expect(() =>
      validasiKonfigurasi({ paket: 'standar', fitur: [] }, 'gratis'),
    ).toThrow(/gratis\.json/);
  });

  it('menolak berkas konfigurasi yang hilang atau rusak', () => {
    const kosong = buatDirektoriConfig({});
    expect(() => bacaKonfigurasi('gratis', kosong)).toThrow(/tidak dapat dibaca/);

    const rusak = buatDirektoriConfig({ 'gratis.json': '{ paket:' });
    expect(() => bacaKonfigurasi('gratis', rusak)).toThrow(/bukan JSON valid/);
  });
});
