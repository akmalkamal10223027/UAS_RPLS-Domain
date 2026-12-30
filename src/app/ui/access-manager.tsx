'use client';

import { type FormEvent, useEffect, useState } from 'react';

type PaketAkses = 'gratis' | 'standar' | 'platinum';
type AksesEmail = {
  email: string;
  paket: PaketAkses;
  aktif: boolean;
  tanggalDiberikan: string;
};
type Pendaftaran = {
  nama: string;
  email: string;
  diajukanPada: string;
};

const LABEL_PAKET: Record<PaketAkses, string> = {
  gratis: 'Gratis',
  standar: 'Standar',
  platinum: 'Platinum',
};

function adalahObjek(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function adalahDaftarAkses(value: unknown): value is AksesEmail[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown) => {
      if (!adalahObjek(item)) return false;
      return (
        typeof item.email === 'string' &&
        (item.paket === 'gratis' || item.paket === 'standar' || item.paket === 'platinum') &&
        typeof item.aktif === 'boolean' &&
        typeof item.tanggalDiberikan === 'string'
      );
    })
  );
}

function adalahDaftarPendaftaran(value: unknown): value is Pendaftaran[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown) => {
      if (!adalahObjek(item)) return false;
      return (
        typeof item.nama === 'string' &&
        typeof item.email === 'string' &&
        typeof item.diajukanPada === 'string'
      );
    })
  );
}

async function bacaJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function pesanError(value: unknown, fallback: string): string {
  return adalahObjek(value) && typeof value.error === 'string' ? value.error : fallback;
}

async function ambilDaftarAkses(): Promise<AksesEmail[]> {
  const response = await fetch('/api/admin/akses');
  const result = await bacaJson(response);
  if (!response.ok || !adalahDaftarAkses(result)) {
    throw new Error(pesanError(result, 'Daftar akses tidak dapat dimuat.'));
  }
  return result;
}

async function ambilPendaftaran(): Promise<Pendaftaran[]> {
  const response = await fetch('/api/admin/pendaftaran');
  const result = await bacaJson(response);
  if (!response.ok || !adalahDaftarPendaftaran(result)) {
    throw new Error(pesanError(result, 'Pendaftaran menunggu tidak dapat dimuat.'));
  }
  return result;
}

export function AccessManager() {
  const [akses, setAkses] = useState<AksesEmail[]>([]);
  const [pendaftaran, setPendaftaran] = useState<Pendaftaran[]>([]);
  const [namaBaru, setNamaBaru] = useState('');
  const [emailBaru, setEmailBaru] = useState('');
  const [kataSandiBaru, setKataSandiBaru] = useState('');
  const [paketBaru, setPaketBaru] = useState<PaketAkses>('gratis');
  const [paketPersetujuan, setPaketPersetujuan] = useState<Record<string, PaketAkses>>({});
  const [cari, setCari] = useState('');
  const [filterPaket, setFilterPaket] = useState('');
  const [filterAktif, setFilterAktif] = useState('');
  const [error, setError] = useState('');
  const [sukses, setSukses] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [pending, setPending] = useState(false);

  async function muatSemua() {
    try {
      const [daftarAkses, daftarPendaftaran] = await Promise.all([
        ambilDaftarAkses(),
        ambilPendaftaran(),
      ]);
      setAkses(daftarAkses);
      setPendaftaran(daftarPendaftaran);
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Data admin tidak dapat dimuat.');
    } finally {
      setMemuat(false);
    }
  }

  useEffect(() => {
    let aktif = true;
    void Promise.all([ambilDaftarAkses(), ambilPendaftaran()])
      .then(([daftarAkses, daftarPendaftaran]) => {
        if (!aktif) return;
        setAkses(daftarAkses);
        setPendaftaran(daftarPendaftaran);
        setError('');
      })
      .catch((loadError: unknown) => {
        if (aktif) setError(loadError instanceof Error ? loadError.message : 'Data admin tidak dapat dimuat.');
      })
      .finally(() => {
        if (aktif) setMemuat(false);
      });
    return () => { aktif = false; };
  }, []);

  async function kirimPerubahanAkses(body: Record<string, unknown>) {
    setPending(true);
    setError('');
    setSukses('');
    try {
      const response = await fetch('/api/admin/akses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await bacaJson(response);
      if (!response.ok) {
        setError(pesanError(result, 'Perubahan akses tidak berhasil.'));
        return false;
      }
      await muatSemua();
      return true;
    } catch {
      setError('Tidak dapat terhubung. Coba lagi.');
      return false;
    } finally {
      setPending(false);
    }
  }

  async function kirimPendaftaran(
    emailPendaftar: string,
    method: 'POST' | 'DELETE',
    paketDipilih?: PaketAkses,
  ) {
    setPending(true);
    setError('');
    setSukses('');
    try {
      const response = await fetch('/api/admin/pendaftaran', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailPendaftar, ...(paketDipilih ? { paket: paketDipilih } : {}) }),
      });
      const result = await bacaJson(response);
      if (!response.ok) {
        setError(pesanError(result, 'Pendaftaran tidak berhasil diproses.'));
        return;
      }
      setSukses(method === 'POST' ? 'Pendaftaran disetujui dan akun sudah aktif.' : 'Pendaftaran ditolak.');
      await muatSemua();
    } catch {
      setError('Tidak dapat terhubung. Coba lagi.');
    } finally {
      setPending(false);
    }
  }

  async function tambahPengguna(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    setSukses('');
    try {
      const response = await fetch('/api/admin/pengguna', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: namaBaru,
          email: emailBaru,
          kataSandi: kataSandiBaru,
          paket: paketBaru,
        }),
      });
      const result = await bacaJson(response);
      if (!response.ok) {
        setError(pesanError(result, 'Akun tidak berhasil dibuat.'));
        return;
      }
      setNamaBaru('');
      setEmailBaru('');
      setKataSandiBaru('');
      setPaketBaru('gratis');
      setSukses('Akun berhasil dibuat dan dapat langsung digunakan.');
      await muatSemua();
    } catch {
      setError('Tidak dapat terhubung. Coba lagi.');
    } finally {
      setPending(false);
    }
  }

  async function ubahStatus(item: AksesEmail) {
    if (
      item.aktif &&
      !window.confirm(`Nonaktifkan akses untuk ${item.email}? Perubahan langsung berlaku.`)
    ) {
      return;
    }
    await kirimPerubahanAkses({ email: item.email, aktif: !item.aktif });
  }

  async function ubahPaket(item: AksesEmail, nextPackage: PaketAkses) {
    if (nextPackage !== item.paket) {
      await kirimPerubahanAkses({ email: item.email, paket: nextPackage });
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
    <section className="mt-7 space-y-8">
      {error && (
        <p
          aria-live="polite"
          className="rounded-control border border-line bg-danger-bg px-3 py-2.5 text-sm text-expense"
          role="alert"
        >
          {error}
        </p>
      )}
      {sukses && (
        <p
          aria-live="polite"
          className="rounded-control border border-line bg-surface px-3 py-2.5 text-sm text-income"
          role="status"
        >
          {sukses}
        </p>
      )}

      <section aria-labelledby="pendaftaran-heading" className="rounded-panel border border-line bg-surface p-5 shadow-float sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold" id="pendaftaran-heading">Menunggu persetujuan</h2>
            <p className="mt-1 text-sm text-ink-muted">Tinjau pendaftaran sebelum akun dapat digunakan.</p>
          </div>
          <span className="rounded-control bg-warning-bg px-2.5 py-1 text-xs font-semibold text-warning">
            {pendaftaran.length} menunggu
          </span>
        </div>

        {memuat ? (
          <p className="rounded-control border border-line bg-canvas px-4 py-4 text-sm text-ink-muted">
            Memuat pendaftaran...
          </p>
        ) : pendaftaran.length === 0 ? (
          <p className="rounded-control border border-line bg-canvas px-4 py-4 text-sm text-ink-muted">
            Belum ada pendaftaran yang menunggu.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-control border border-line">
            {pendaftaran.map((item) => (
              <li className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between" key={item.email}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{item.nama}</p>
                  <p className="mt-0.5 truncate text-sm text-ink-muted">{item.email}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Diajukan {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(item.diajukanPada))}
                  </p>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted" htmlFor={`paket-permintaan-${item.email}`}>
                      Paket
                    </label>
                    <select
                      className="min-h-10 rounded-control border border-line bg-surface px-3 text-sm"
                      disabled={pending}
                      id={`paket-permintaan-${item.email}`}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (value === 'gratis' || value === 'standar' || value === 'platinum') {
                          setPaketPersetujuan((current) => ({ ...current, [item.email]: value }));
                        }
                      }}
                      value={paketPersetujuan[item.email] ?? 'gratis'}
                    >
                      {Object.entries(LABEL_PAKET).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    className="min-h-10 rounded-control bg-accent px-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                    disabled={pending}
                    onClick={() => void kirimPendaftaran(item.email, 'POST', paketPersetujuan[item.email] ?? 'gratis')}
                    type="button"
                  >
                    Setujui
                  </button>
                  <button
                    className="min-h-10 rounded-control border border-line px-3 text-sm font-medium text-ink-muted hover:bg-surface-subtle disabled:opacity-60"
                    disabled={pending}
                    onClick={() => {
                      if (window.confirm(`Tolak pendaftaran ${item.email}?`)) {
                        void kirimPendaftaran(item.email, 'DELETE');
                      }
                    }}
                    type="button"
                  >
                    Tolak
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="buat-pengguna-heading" className="rounded-panel border border-line bg-surface p-5 shadow-float sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold" id="buat-pengguna-heading">Tambahkan pengguna langsung</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Akun langsung aktif. Berikan kata sandi awal kepada pengguna secara pribadi.
          </p>
        </div>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={tambahPengguna}>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="pengguna-nama">Nama</label>
            <input
              autoComplete="name"
              className="min-h-11 w-full rounded-control border border-line bg-surface px-3"
              id="pengguna-nama"
              maxLength={120}
              minLength={2}
              onChange={(event) => setNamaBaru(event.target.value)}
              required
              value={namaBaru}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="pengguna-email">Email</label>
            <input
              autoComplete="email"
              autoCapitalize="none"
              className="min-h-11 w-full rounded-control border border-line bg-surface px-3"
              id="pengguna-email"
              maxLength={320}
              onChange={(event) => setEmailBaru(event.target.value)}
              required
              type="email"
              value={emailBaru}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="pengguna-kata-sandi">Kata sandi awal</label>
            <input
              autoComplete="new-password"
              className="min-h-11 w-full rounded-control border border-line bg-surface px-3"
              id="pengguna-kata-sandi"
              minLength={8}
              onChange={(event) => setKataSandiBaru(event.target.value)}
              required
              type="password"
              value={kataSandiBaru}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="pengguna-paket">Paket</label>
            <select
              className="min-h-11 w-full rounded-control border border-line bg-surface px-3"
              id="pengguna-paket"
              onChange={(event) => {
                const value = event.target.value;
                if (value === 'gratis' || value === 'standar' || value === 'platinum') {
                  setPaketBaru(value);
                }
              }}
              value={paketBaru}
            >
              {Object.entries(LABEL_PAKET).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 sm:flex sm:justify-end">
            <button
              className="min-h-11 w-full rounded-control bg-accent px-5 font-semibold text-white hover:bg-accent-hover disabled:cursor-wait disabled:opacity-60 sm:w-auto"
              disabled={pending}
              type="submit"
            >
              Buat akun pengguna
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="akses-heading">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-base font-semibold" id="akses-heading">Daftar akses</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {memuat ? 'Memuat daftar...' : `${akses.length} email terdaftar`}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex-1">
              <label className="sr-only" htmlFor="cari-akses">Cari email</label>
              <input
                className="min-h-11 w-full rounded-control border border-line bg-surface px-3 sm:w-56"
                id="cari-akses"
                onChange={(event) => setCari(event.target.value.toLowerCase())}
                placeholder="Cari email..."
                type="search"
                value={cari}
              />
            </div>
            <label className="sr-only" htmlFor="filter-paket">Filter paket</label>
            <select
              className="min-h-11 rounded-control border border-line bg-surface px-3"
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
              className="min-h-11 rounded-control border border-line bg-surface px-3"
              id="filter-status"
              onChange={(event) => setFilterAktif(event.target.value)}
              value={filterAktif}
            >
              <option value="">Semua status</option>
              <option value="true">Aktif</option>
              <option value="false">Nonaktif</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-panel border border-line bg-surface shadow-float">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-surface-subtle text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Paket</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Diberikan</th>
                <th className="px-4 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {memuat ? (
                <tr><td className="px-4 py-5 text-ink-muted" colSpan={5}>Memuat akses...</td></tr>
              ) : hasil.length === 0 ? (
                <tr><td className="px-4 py-5 text-ink-muted" colSpan={5}>Tidak ada akses yang cocok.</td></tr>
              ) : hasil.map((item) => (
                <tr className="border-t border-line" key={item.email}>
                  <td className="px-4 py-3.5">{item.email}</td>
                  <td className="px-4 py-3.5">
                    <label className="sr-only" htmlFor={`paket-${item.email}`}>Paket {item.email}</label>
                    <select
                      className="min-h-9 rounded-control border border-line bg-surface px-2"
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
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center gap-2 rounded-control bg-surface-subtle px-2.5 py-1 text-xs font-medium ${item.aktif ? 'text-income' : 'text-ink-muted'}`}>
                      <span aria-hidden="true" className={`size-1.5 rounded-full ${item.aktif ? 'bg-income' : 'bg-ink-muted'}`} />
                      {item.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(item.tanggalDiberikan))}
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      className="min-h-9 whitespace-nowrap rounded-control px-2 font-medium text-accent underline decoration-accent underline-offset-2 hover:bg-surface-subtle disabled:opacity-60"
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
    </section>
  );
}
