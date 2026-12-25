'use client';

import { type FormEvent, useEffect, useState } from 'react';

type Kategori = { id: string; nama: string };
type Anggaran = {
  id: string;
  kategoriId: string;
  kategori: string;
  batasNominal: string;
  terpakai: string;
  persen: string;
  lebihNominal: string;
  mencapai80Persen: boolean;
  mencapai100Persen: boolean;
};

function pesanError(value: unknown, fallback: string): string {
  return typeof value === 'object' && value !== null && 'error' in value
    ? String(value.error)
    : fallback;
}

function adalahDataAnggaran(value: unknown): value is { anggaran: Anggaran[]; kategori: Kategori[] } {
  if (typeof value !== 'object' || value === null || !('anggaran' in value) || !Array.isArray(value.anggaran) || !('kategori' in value) || !Array.isArray(value.kategori)) {
    return false;
  }
  return value.anggaran.every((item) =>
    typeof item === 'object' && item !== null &&
    'id' in item && typeof item.id === 'string' &&
    'kategoriId' in item && typeof item.kategoriId === 'string' &&
    'kategori' in item && typeof item.kategori === 'string' &&
    'batasNominal' in item && typeof item.batasNominal === 'string' &&
    'terpakai' in item && typeof item.terpakai === 'string' &&
    'persen' in item && typeof item.persen === 'string' &&
    'lebihNominal' in item && typeof item.lebihNominal === 'string' &&
    'mencapai80Persen' in item && typeof item.mencapai80Persen === 'boolean' &&
    'mencapai100Persen' in item && typeof item.mencapai100Persen === 'boolean',
  ) && value.kategori.every((item) =>
    typeof item === 'object' && item !== null &&
    'id' in item && typeof item.id === 'string' &&
    'nama' in item && typeof item.nama === 'string',
  );
}

function rupiah(value: string): string {
  return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(BigInt(value))}`;
}

export function BudgetManager({ bulanAwal }: { bulanAwal: string }) {
  const [bulan, setBulan] = useState(bulanAwal);
  const [anggaran, setAnggaran] = useState<Anggaran[]>([]);
  const [kategori, setKategori] = useState<Kategori[]>([]);
  const [kategoriId, setKategoriId] = useState('');
  const [batasNominal, setBatasNominal] = useState('');
  const [error, setError] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [pending, setPending] = useState(false);
  const persenAngka = (value: string) => Number(value);

  function ubahBulan(value: string) {
    setMemuat(true);
    setBulan(value);
  }

  useEffect(() => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/u.test(bulan)) return;
    const controller = new AbortController();
    let aktif = true;
    void fetch(`/api/anggaran?bulan=${encodeURIComponent(bulan)}`, { signal: controller.signal })
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok || !adalahDataAnggaran(result)) {
          throw new Error(pesanError(result, 'Anggaran tidak dapat dimuat.'));
        }
        if (aktif) {
          setAnggaran(result.anggaran);
          setKategori(result.kategori);
          setError('');
        }
      })
      .catch((loadError: unknown) => {
        if (aktif && !(loadError instanceof DOMException && loadError.name === 'AbortError')) {
          setError(loadError instanceof Error ? loadError.message : 'Anggaran tidak dapat dimuat.');
        }
      })
      .finally(() => {
        if (aktif) setMemuat(false);
      });
    return () => {
      aktif = false;
      controller.abort();
    };
  }, [bulan]);

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [tahun, nomorBulan] = bulan.split('-').map(Number);
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/anggaran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kategoriId,
          bulan: nomorBulan,
          tahun,
          batasNominal,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(pesanError(result, 'Anggaran tidak dapat disimpan.'));
        return;
      }
      setBatasNominal('');
      const refreshed = await fetch(`/api/anggaran?bulan=${encodeURIComponent(bulan)}`);
      const data: unknown = await refreshed.json();
      if (!refreshed.ok || !adalahDataAnggaran(data)) {
        throw new Error(pesanError(data, 'Anggaran tersimpan, tetapi daftar tidak dapat dimuat.'));
      }
      setAnggaran(data.anggaran);
      setKategori(data.kategori);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Anggaran tidak dapat disimpan.');
    } finally {
      setPending(false);
    }
  }

  function edit(item: Anggaran) {
    setKategoriId(item.kategoriId);
    setBatasNominal(item.batasNominal);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <main className="mx-auto max-w-ledger px-4 py-8 sm:px-6">
      <header className="border-b border-line pb-5">
        <h1 className="text-[22px] font-semibold">Anggaran bulanan</h1>
        <p className="mt-1 text-sm text-ink-muted">Tetapkan batas pengeluaran per kategori dan pantau pemakaiannya.</p>
      </header>
      <div className="mt-6 max-w-xs">
        <label className="mb-1 block text-sm font-medium" htmlFor="bulan-anggaran">Bulan</label>
        <input
          className="w-full rounded-md border border-line bg-surface px-3 py-2"
          id="bulan-anggaran"
          onChange={(event) => ubahBulan(event.target.value)}
          type="month"
          value={bulan}
        />
      </div>

      <form className="mt-5 grid gap-3 rounded-md border border-line bg-surface p-4 sm:grid-cols-[1fr_1fr_auto]" onSubmit={simpan}>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="kategori-anggaran">Kategori pengeluaran</label>
          <select
            className="w-full rounded-md border border-line bg-white px-3 py-2"
            id="kategori-anggaran"
            onChange={(event) => setKategoriId(event.target.value)}
            required
            value={kategoriId}
          >
            <option value="">Pilih kategori</option>
            {kategori.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="batas-anggaran">Batas nominal (Rp)</label>
          <input
            className="w-full rounded-md border border-line bg-white px-3 py-2"
            id="batas-anggaran"
            inputMode="numeric"
            maxLength={12}
            onChange={(event) => {
              if (/^\d*$/u.test(event.target.value)) setBatasNominal(event.target.value);
            }}
            required
            value={batasNominal}
          />
        </div>
        <button className="self-end rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" disabled={pending || !bulan} type="submit">
          Simpan anggaran
        </button>
      </form>

      {error && <p aria-live="polite" className="mt-4 rounded-md bg-danger-bg px-3 py-2 text-sm text-expense">{error}</p>}

      <section className="mt-8">
        <h2 className="text-base font-semibold">Pemakaian periode terpilih</h2>
        {memuat ? (
          <p className="mt-3 text-sm text-ink-muted">Memuat anggaran…</p>
        ) : anggaran.length === 0 ? (
          <p className="mt-3 rounded-md border border-line bg-surface p-4 text-sm text-ink-muted">Belum ada anggaran untuk bulan ini.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
            {anggaran.map((item) => (
              <li className="px-4 py-4" key={item.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">{item.kategori}</h3>
                    <p className="mt-1 text-sm text-ink-muted">
                      {rupiah(item.terpakai)} dari {rupiah(item.batasNominal)} · {item.persen}%
                    </p>
                    {item.mencapai100Persen ? (
                      <p className="mt-1 text-sm font-medium text-expense">
                        Anggaran terlampaui sebesar {rupiah(item.lebihNominal)}.
                      </p>
                    ) : item.mencapai80Persen ? (
                      <p className="mt-1 text-sm font-medium text-expense">Mendekati batas anggaran (80%).</p>
                    ) : null}
                  </div>
                  <button className="text-sm font-medium text-accent underline underline-offset-2" onClick={() => edit(item)} type="button">Ubah</button>
                </div>
                <div
                  aria-label={`Pemakaian anggaran ${item.persen}%`}
                  aria-valuemax={100}
                  aria-valuemin={0}
                  aria-valuenow={Math.min(100, persenAngka(item.persen))}
                  className="mt-3 h-2 overflow-hidden rounded bg-surface-subtle"
                  role="meter"
                >
                  <div
                    className={`h-full rounded ${item.mencapai80Persen ? 'bg-expense' : 'bg-accent'}`}
                    style={{ width: `${Math.min(100, persenAngka(item.persen))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
