'use client';

import { type FormEvent, useEffect, useState } from 'react';

type Jenis = 'pemasukan' | 'pengeluaran';
type Kategori = { id: string; nama: string; jenis: Jenis; bawaan: boolean };

function pesanError(value: unknown, fallback: string): string {
  return typeof value === 'object' && value !== null && 'error' in value
    ? String(value.error)
    : fallback;
}

function daftarKategori(value: unknown): value is Kategori[] {
  return Array.isArray(value) && value.every((item) =>
    typeof item === 'object' &&
    item !== null &&
    'id' in item && typeof item.id === 'string' &&
    'nama' in item && typeof item.nama === 'string' &&
    'jenis' in item && (item.jenis === 'pemasukan' || item.jenis === 'pengeluaran') &&
    'bawaan' in item && typeof item.bawaan === 'boolean',
  );
}

export function CategoryManager() {
  const [kategori, setKategori] = useState<Kategori[]>([]);
  const [nama, setNama] = useState('');
  const [jenis, setJenis] = useState<Jenis>('pengeluaran');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function muatKategori(signal?: AbortSignal) {
    const response = await fetch('/api/kategori', { signal });
    const result: unknown = await response.json();
    if (!response.ok || !daftarKategori(result)) {
      throw new Error(pesanError(result, 'Kategori tidak dapat dimuat.'));
    }
    setKategori(result);
  }

  useEffect(() => {
    const controller = new AbortController();
    let aktif = true;
    void fetch('/api/kategori', { signal: controller.signal })
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok || !daftarKategori(result)) {
          throw new Error(pesanError(result, 'Kategori tidak dapat dimuat.'));
        }
        if (aktif) setKategori(result);
      })
      .catch((loadError: unknown) => {
        if (aktif && !(loadError instanceof DOMException && loadError.name === 'AbortError')) {
          setError(loadError instanceof Error ? loadError.message : 'Kategori tidak dapat dimuat.');
        }
      });
    return () => {
      aktif = false;
      controller.abort();
    };
  }, []);

  async function tambah(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/kategori', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama, jenis }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(pesanError(result, 'Kategori tidak dapat disimpan.'));
        return;
      }
      setNama('');
      await muatKategori();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Kategori tidak dapat disimpan.');
    } finally {
      setPending(false);
    }
  }

  async function hapus(item: Kategori) {
    if (!window.confirm(`Hapus kategori "${item.nama}"?`)) return;
    setPending(true);
    setError('');
    try {
      const response = await fetch(`/api/kategori?id=${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(pesanError(result, 'Kategori tidak dapat dihapus.'));
        return;
      }
      await muatKategori();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Kategori tidak dapat dihapus.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-ledger px-4 py-8 sm:px-6">
      <header className="border-b border-line pb-5">
        <h1 className="text-[22px] font-semibold">Kategori</h1>
        <p className="mt-1 text-sm text-ink-muted">Kelola kategori buatan sendiri untuk transaksi Anda.</p>
      </header>
      <form className="mt-6 grid gap-3 rounded-md border border-line bg-surface p-4 sm:grid-cols-[1fr_180px_auto]" onSubmit={tambah}>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="nama-kategori">Nama kategori</label>
          <input
            className="w-full rounded-md border border-line bg-white px-3 py-2"
            id="nama-kategori"
            maxLength={40}
            onChange={(event) => setNama(event.target.value)}
            required
            value={nama}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="jenis-kategori">Jenis</label>
          <select
            className="w-full rounded-md border border-line bg-white px-3 py-2"
            id="jenis-kategori"
            onChange={(event) => {
              const value = event.target.value;
              if (value === 'pemasukan' || value === 'pengeluaran') setJenis(value);
            }}
            value={jenis}
          >
            <option value="pengeluaran">Pengeluaran</option>
            <option value="pemasukan">Pemasukan</option>
          </select>
        </div>
        <button className="self-end rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" disabled={pending} type="submit">
          Tambah kategori
        </button>
      </form>

      {error && <p aria-live="polite" className="mt-4 rounded-md bg-danger-bg px-3 py-2 text-sm text-expense">{error}</p>}

      <section className="mt-8 space-y-6">
        {(['pengeluaran', 'pemasukan'] as const).map((tipe) => (
          <div key={tipe}>
            <h2 className="text-base font-semibold">{tipe === 'pengeluaran' ? 'Pengeluaran' : 'Pemasukan'}</h2>
            <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
              {kategori.filter((item) => item.jenis === tipe).map((item) => (
                <li className="flex items-center justify-between gap-3 px-4 py-3" key={item.id}>
                  <span>{item.nama}{item.bawaan && <span className="ml-2 text-xs text-ink-muted">Bawaan</span>}</span>
                  {!item.bawaan && (
                    <button className="text-sm font-medium text-expense underline underline-offset-2 disabled:opacity-50" disabled={pending} onClick={() => void hapus(item)} type="button">
                      Hapus
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
