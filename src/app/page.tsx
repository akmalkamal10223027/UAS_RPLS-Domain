import {
  FITUR_OPSIONAL,
  LABEL_FITUR,
  LABEL_PAKET,
  apakahFiturAktif,
  konfigurasiAktif,
} from '@/lib/product-config';

/**
 * Halaman verifikasi Fase 0: membuktikan PRODUCT membentuk konfigurasi aktif.
 * Tampilan final mengikuti dsain.md dan dibangun pada Fase 2–5.
 */
export default function BerandaFondasi() {
  const konfigurasi = konfigurasiAktif();

  return (
    <main className="mx-auto max-w-ledger px-4 py-12 sm:px-6">
      <h1 className="text-[22px] font-semibold leading-tight">DompetKu</h1>
      <p className="mt-1 text-ink-muted">Fondasi Fase 0 — verifikasi konfigurasi produk.</p>

      <dl className="mt-8 grid gap-4 border-y border-line py-4 sm:grid-cols-3">
        <div>
          <dt className="text-xs font-medium text-ink-muted">Paket aktif</dt>
          <dd className="mt-1 text-base font-semibold">{LABEL_PAKET[konfigurasi.paket]}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-ink-muted">PRODUCT</dt>
          <dd className="amount-mono mt-1 text-base">{process.env.PRODUCT ?? 'gratis'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-ink-muted">Fitur opsional aktif</dt>
          <dd className="num mt-1 text-base">
            {konfigurasi.fitur.length} dari {FITUR_OPSIONAL.length}
          </dd>
        </div>
      </dl>

      <h2 className="mt-8 text-[15px] font-semibold">Daftar fitur</h2>
      <table className="mt-3 w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-surface-subtle">
            <th scope="col" className="px-3 py-2 text-xs font-medium text-ink-muted">
              Fitur
            </th>
            <th scope="col" className="px-3 py-2 text-xs font-medium text-ink-muted">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {FITUR_OPSIONAL.map((fitur) => {
            const aktif = apakahFiturAktif(konfigurasi, fitur);
            return (
              <tr key={fitur} className="border-b border-line bg-surface">
                <td className="px-3 py-2">{LABEL_FITUR[fitur]}</td>
                <td className="px-3 py-2 text-xs font-medium">
                  {aktif ? (
                    <span className="text-income">Aktif</span>
                  ) : (
                    <span className="text-ink-muted">Tidak aktif</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="mt-6 text-xs text-ink-muted">
        Halaman ini hanya penanda fondasi. Alur aplikasi dibangun sesuai ROADMAP.md dan
        dsain.md mulai Fase 2.
      </p>
    </main>
  );
}
