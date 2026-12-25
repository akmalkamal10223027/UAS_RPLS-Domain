'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

type BarisKategori = { id: string; nama: string; jumlah: string };
type Laporan = {
  periode: string;
  totalPemasukan: string;
  totalPengeluaran: string;
  saldo: string;
  kategori: BarisKategori[];
};
type ModePeriode = 'bulan' | 'rentang';

function pesanError(value: unknown, fallback: string): string {
  return typeof value === 'object' && value !== null && 'error' in value
    ? String(value.error)
    : fallback;
}

function adalahLaporan(value: unknown): value is Laporan {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('periode' in value) ||
    typeof value.periode !== 'string' ||
    !('totalPemasukan' in value) ||
    typeof value.totalPemasukan !== 'string' ||
    !('totalPengeluaran' in value) ||
    typeof value.totalPengeluaran !== 'string' ||
    !('saldo' in value) ||
    typeof value.saldo !== 'string' ||
    !('kategori' in value) ||
    !Array.isArray(value.kategori)
  ) return false;
  return value.kategori.every((item) =>
    typeof item === 'object' && item !== null &&
    'id' in item && typeof item.id === 'string' &&
    'nama' in item && typeof item.nama === 'string' &&
    'jumlah' in item && typeof item.jumlah === 'string',
  );
}

function rupiah(value: string): string {
  return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(BigInt(value))}`;
}

export function ReportManager({
  bulanAwal,
  csvAktif,
}: {
  bulanAwal: string;
  csvAktif: boolean;
}) {
  const [mode, setMode] = useState<ModePeriode>('bulan');
  const [bulan, setBulan] = useState(bulanAwal);
  const [dari, setDari] = useState('');
  const [hingga, setHingga] = useState('');
  const [laporan, setLaporan] = useState<Laporan | null>(null);
  const [error, setError] = useState('');
  const [memuat, setMemuat] = useState(true);

  const params = useMemo(() => {
    const query = new URLSearchParams();
    if (mode === 'bulan') {
      if (bulan) query.set('bulan', bulan);
    } else {
      if (dari) query.set('dari', dari);
      if (hingga) query.set('hingga', hingga);
    }
    return query;
  }, [bulan, dari, hingga, mode]);
  const query = params.toString();
  const rentangValid = mode === 'bulan'
    ? /^\d{4}-(0[1-9]|1[0-2])$/u.test(bulan)
    : /^\d{4}-\d{2}-\d{2}$/u.test(dari) &&
      /^\d{4}-\d{2}-\d{2}$/u.test(hingga) &&
      dari <= hingga;
  const errorRentang = mode === 'rentang' && (dari || hingga) && !rentangValid
    ? 'Isi tanggal awal dan akhir yang valid.'
    : '';

  useEffect(() => {
    if (!rentangValid) return;
    const controller = new AbortController();
    let aktif = true;
    void fetch(`/api/laporan?${query}`, { signal: controller.signal })
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok || !adalahLaporan(result)) {
          throw new Error(pesanError(result, 'Laporan tidak dapat dimuat.'));
        }
        if (aktif) {
          setLaporan(result);
          setError('');
        }
      })
      .catch((loadError: unknown) => {
        if (aktif && !(loadError instanceof DOMException && loadError.name === 'AbortError')) {
          setLaporan(null);
          setError(loadError instanceof Error ? loadError.message : 'Laporan tidak dapat dimuat.');
        }
      })
      .finally(() => {
        if (aktif) setMemuat(false);
      });
    return () => {
      aktif = false;
      controller.abort();
    };
  }, [dari, hingga, mode, query, rentangValid]);

  function ubahMode(value: ModePeriode) {
    setMemuat(true);
    setError('');
    setMode(value);
  }

  function ubahBulan(value: string) {
    setMemuat(true);
    setBulan(value);
  }

  function ubahTanggalAwal(value: string) {
    setMemuat(true);
    setDari(value);
  }

  function ubahTanggalAkhir(value: string) {
    setMemuat(true);
    setHingga(value);
  }

  const linkPeriode = useMemo(() => {
    const linkParams = new URLSearchParams();
    if (mode === 'bulan') linkParams.set('bulan', bulan);
    else {
      linkParams.set('dari', dari);
      linkParams.set('hingga', hingga);
    }
    return linkParams;
  }, [bulan, dari, hingga, mode]);
  const linkCsv = `/api/laporan/csv?${linkPeriode.toString()}`;
  const nilaiMaksimum = laporan?.kategori.reduce(
    (maksimum, item) => BigInt(item.jumlah) > maksimum ? BigInt(item.jumlah) : maksimum,
    1n,
  ) ?? 1n;

  return (
    <main className="mx-auto max-w-ledger px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-[22px] font-semibold">Laporan pengeluaran</h1>
          <p className="mt-1 text-sm text-ink-muted">Ringkasan dan grafik pengeluaran berdasarkan kategori.</p>
        </div>
        {csvAktif && rentangValid && (
          <a className="rounded-md border border-line px-3 py-2 text-sm font-medium hover:bg-surface-subtle" href={linkCsv}>
            Unduh CSV
          </a>
        )}
      </header>
      <section aria-label="Periode laporan" className="mt-6 rounded-md border border-line bg-surface p-4">
        <fieldset>
          <legend className="text-sm font-medium">Periode laporan</legend>
          <div className="mt-2 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input checked={mode === 'bulan'} name="mode-periode" onChange={() => ubahMode('bulan')} type="radio" />
              Pilih bulan
            </label>
            <label className="flex items-center gap-2">
              <input checked={mode === 'rentang'} name="mode-periode" onChange={() => ubahMode('rentang')} type="radio" />
              Rentang tanggal
            </label>
          </div>
        </fieldset>
        {mode === 'bulan' ? (
          <label className="mt-3 block max-w-xs text-sm">
            <span className="mb-1 block">Bulan</span>
            <input className="w-full rounded-md border border-line bg-white px-3 py-2" onChange={(event) => ubahBulan(event.target.value)} type="month" value={bulan} />
          </label>
        ) : (
          <div className="mt-3 grid max-w-xl gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1 block">Dari tanggal</span>
              <input className="w-full rounded-md border border-line bg-white px-3 py-2" onChange={(event) => ubahTanggalAwal(event.target.value)} type="date" value={dari} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block">Hingga tanggal</span>
              <input className="w-full rounded-md border border-line bg-white px-3 py-2" onChange={(event) => ubahTanggalAkhir(event.target.value)} type="date" value={hingga} />
            </label>
          </div>
        )}
      </section>

      {(errorRentang || error) && <p aria-live="polite" className="mt-4 rounded-md bg-danger-bg px-3 py-2 text-sm text-expense">{errorRentang || error}</p>}
      {rentangValid && memuat ? (
        <p className="mt-6 text-sm text-ink-muted">Memuat laporan…</p>
      ) : rentangValid && laporan ? (
        <>
          <section aria-label="Ringkasan periode" className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Total pemasukan', amount: laporan.totalPemasukan, color: 'text-income' },
              { label: 'Total pengeluaran', amount: laporan.totalPengeluaran, color: 'text-expense' },
              { label: 'Saldo bersih', amount: laporan.saldo, color: '' },
            ].map((item) => (
              <article className="rounded-md border border-line bg-surface p-4" key={item.label}>
                <h2 className="text-sm text-ink-muted">{item.label}</h2>
                <p className={`amount-mono mt-2 text-xl font-semibold ${item.color}`}>{rupiah(item.amount)}</p>
              </article>
            ))}
          </section>

          <section className="mt-8">
            <h2 className="text-base font-semibold">Pengeluaran per kategori</h2>
            {laporan.kategori.length === 0 ? (
              <p className="mt-3 rounded-md border border-line bg-surface p-4 text-sm text-ink-muted">Belum ada pengeluaran pada periode ini.</p>
            ) : (
              <ul aria-label="Grafik pengeluaran per kategori" className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
                {laporan.kategori.map((item) => {
                  const paramsTransaksi = new URLSearchParams(linkPeriode);
                  paramsTransaksi.set('jenis', 'pengeluaran');
                  if (item.id) paramsTransaksi.set('kategoriId', item.id);
                  const lebar = Math.max(
                    2,
                    Number((BigInt(item.jumlah) * 10000n) / nilaiMaksimum) / 100,
                  );
                  return (
                    <li key={`${item.id}-${item.nama}`}>
                      <Link
                        aria-label={`Lihat transaksi ${item.nama}: ${rupiah(item.jumlah)}`}
                        className="block px-4 py-3 hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                        href={`/transaksi?${paramsTransaksi.toString()}`}
                      >
                        <div className="flex flex-wrap justify-between gap-2 text-sm">
                          <span className="font-medium">{item.nama}</span>
                          <span className="amount-mono">{rupiah(item.jumlah)}</span>
                        </div>
                        <div aria-hidden="true" className="mt-2 h-2 rounded bg-surface-subtle">
                          <div className="h-full rounded bg-accent" style={{ width: `${lebar}%` }} />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
