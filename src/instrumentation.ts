/**
 * Dijalankan sekali saat server Next.js mulai.
 * Menolak PRODUCT atau isi config/<paket>.json yang tidak valid sejak startup,
 * sesuai kriteria selesai Fase 0 di ROADMAP.md.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { konfigurasiAktif } = await import('@/lib/product-config');
    konfigurasiAktif();
  }
}
