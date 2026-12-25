'use client';

import { type FormEvent, useCallback, useEffect, useState } from 'react';

type PaketAkses = 'gratis' | 'standar' | 'platinum';
type AksesEmail = {
  email: string;
  paket: PaketAkses;
  aktif: boolean;
  tanggalDiberikan: string;
};

function adalahDaftarAkses(value: unknown): value is AksesEmail[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown) => {
      if (typeof item !== 'object' || item === null) return false;
      return (
        'email' in item &&
        'paket' in item &&
        'aktif' in item &&
        'tanggalDiberikan' in item &&
        typeof item.email === 'string' &&
        (item.paket === 'gratis' || item.paket === 'standar' || item.paket === 'platinum') &&
        typeof item.aktif === 'boolean' &&
        typeof item.tanggalDiberikan === 'string'
      );
    })
  );
}

const LABEL_PAKET: Record<PaketAkses, string> = {
  gratis: 'Gratis',
  standar: 'Standar',
  platinum: 'Platinum',
};

async function ambilDaftarAkses(): Promise<AksesEmail[]> {
  const response = await fetch('/api/admin/akses');
  const result: unknown = await response.json();
  if (!response.ok || !adalahDaftarAkses(result)) {
    const message =
      typeof result === 'object' && result !== null && 'error' in result
        ? String(result.error)
        : 'Daftar akses tidak dapat dimuat.';
    throw new Error(message);
  }
  return result;
}

export function AccessManager() {
  const [akses, setAkses] = useState<AksesEmail[]>([]);
  const [email, setEmail] = useState('');
  const [paket, setPaket] = useState<PaketAkses>('gratis');
  const [cari, setCari] = useState('');
  const [filterPaket, setFilterPaket] = useState('');
  const [filterAktif, setFilterAktif] = useState('');
  const [error, setError] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [pending, setPending] = useState(false);

  const muatAkses = useCallback(async () => {
    try {
      setAkses(await ambilDaftarAkses());
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Daftar akses tidak dapat dimuat.');
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    let masihTerpasang = true;
    void ambilDaftarAkses()
      .then((items) => {
        if (masihTerpasang) setAkses(items);
      })
      .catch((loadError: unknown) => {
        if (masihTerpasang) {
          setError(loadError instanceof Error ? loadError.message : 'Daftar akses tidak dapat dimuat.');
        }
      })
      .finally(() => {
        if (masihTerpasang) setMemuat(false);
      });
    return () => {
      masihTerpasang = false;
    };
  }, []);

  async function kirimPerubahan(body: Record<string, unknown>, method: 'POST' | 'PATCH') {
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/admin/akses', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(
          typeof result === 'object' && result !== null && 'error' in result
            ? String(result.error)
            : 'Perubahan tidak berhasil.',
        );
        return false;
      }
      await muatAkses();
      return true;
    } catch {
      setError('Tidak dapat terhubung. Coba lagi.');
      return false;
    } finally {
      setPending(false);
    }
  }

  async function tambah(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await kirimPerubahan({ email, paket }, 'POST')) {
      setEmail('');
      setPaket('gratis');
    }
  }

  async function ubahStatus(item: AksesEmail) {
    if (
      item.aktif &&
      !window.confirm(`Nonaktifkan akses untuk ${item.email}? Perubahan langsung berlaku.`)
    ) {
      return;
    }
    await kirimPerubahan({ email: item.email, aktif: !item.aktif }, 'PATCH');
  }

  async function ubahPaket(item: AksesEmail, nextPackage: PaketAkses) {
    if (nextPackage !== item.paket) {
      await kirimPerubahan({ email: item.email, paket: nextPackage }, 'PATCH');
    }
  }

  const hasil = akses.filter((item) => {
    return (
      item.email.includes(cari.trim().toLowerCase()) &&
      (!filterPaket || item.paket === filterPaket) &&
      (filterAktif === '' || String(item.aktif) === filterAktif)
    );
  });

  return (
    <section className="mt-7">
      <h2 className="text-base font-semibold">Tambah email</h2>
      <form className="mt-3 grid gap-3 rounded-md border border-line bg-surface p-4 sm:grid-cols-[1fr_180px_auto] sm:items-end" onSubmit={tambah}>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="akses-email">
            Email
          </label>
          <input
            autoComplete="off"
            className="w-full rounded-md border border-line bg-surface px-3 py-2"
            id="akses-email"
            maxLength={320}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="akses-paket">
            Paket
          </label>
          <select
            className="w-full rounded-md border border-line bg-surface px-3 py-2"
            id="akses-paket"
            onChange={(event) => {
              const value = event.target.value;
              if (value === 'gratis' || value === 'standar' || value === 'platinum') {
                setPaket(value);
              }
            }}
            value={paket}
          >
            {Object.entries(LABEL_PAKET).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <button
          className="rounded-md bg-accent px-4 py-2 font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          Tambah akses
        </button>
      </form>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <label className="sr-only" htmlFor="cari-akses">Cari email</label>
          <input
            className="w-full rounded-md border border-line bg-surface px-3 py-2"
            id="cari-akses"
            onChange={(event) => setCari(event.target.value.toLowerCase())}
            placeholder="Cari email..."
            type="search"
            value={cari}
          />
        </div>
        <label className="sr-only" htmlFor="filter-paket">Filter paket</label>
        <select
          className="rounded-md border border-line bg-surface px-3 py-2"
          id="filter-paket"
          onChange={(event) => setFilterPaket(event.target.value)}
          value={filterPaket}
        >
          <option value="">Semua paket</option>
          {Object.entries(LABEL_PAKET).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="filter-status">Filter status</label>
        <select
          className="rounded-md border border-line bg-surface px-3 py-2"
          id="filter-status"
          onChange={(event) => setFilterAktif(event.target.value)}
          value={filterAktif}
        >
          <option value="">Semua status</option>
          <option value="true">Aktif</option>
          <option value="false">Nonaktif</option>
        </select>
      </div>

      {error && (
        <p aria-live="polite" className="mt-4 rounded-md bg-danger-bg px-3 py-2 text-sm text-expense">
          {error}
        </p>
      )}
      <div className="mt-4 overflow-x-auto rounded-md border border-line bg-surface">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-surface-subtle text-xs text-ink-muted">
            <tr>
              <th className="px-3 py-3 font-medium">Email</th>
              <th className="px-3 py-3 font-medium">Paket</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-3 py-3 font-medium">Diberikan</th>
              <th className="px-3 py-3 font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {memuat ? (
              <tr><td className="px-3 py-4 text-ink-muted" colSpan={5}>Memuat akses…</td></tr>
            ) : hasil.length === 0 ? (
              <tr><td className="px-3 py-4 text-ink-muted" colSpan={5}>Tidak ada akses yang cocok.</td></tr>
            ) : hasil.map((item) => (
              <tr className="border-t border-line" key={item.email}>
                <td className="px-3 py-3">{item.email}</td>
                <td className="px-3 py-3">
                  <label className="sr-only" htmlFor={`paket-${item.email}`}>Paket {item.email}</label>
                  <select
                    className="rounded border border-line bg-surface px-2 py-1"
                    disabled={pending}
                    id={`paket-${item.email}`}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === 'gratis' || value === 'standar' || value === 'platinum') {
                        void ubahPaket(item, value);
                      }
                    }}
                    value={item.paket}
                  >
                    {Object.entries(LABEL_PAKET).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-3">{item.aktif ? 'Aktif' : 'Nonaktif'}</td>
                <td className="whitespace-nowrap px-3 py-3">
                  {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(item.tanggalDiberikan))}
                </td>
                <td className="px-3 py-3">
                  <button
                    className="whitespace-nowrap font-medium text-accent underline underline-offset-2 disabled:opacity-60"
                    disabled={pending}
                    onClick={() => void ubahStatus(item)}
                    type="button"
                  >
                    {item.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
