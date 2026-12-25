'use client';

import Link from 'next/link';
import { type FormEvent, useEffect, useState } from 'react';

type Jenis = 'pemasukan' | 'pengeluaran';
type Filter = { jenis: string; bulan: string; dari: string; hingga: string; q: string; kategoriId: string };
type Kategori = { id: string; nama: string; jenis: Jenis };
type Transaksi = {
  id: string;
  jenis: Jenis;
  jumlah: string;
  tanggal: string;
  catatan: string | null;
  kategori: Kategori;
};
type FormTransaksi = {
  id: string | null;
  jenis: Jenis;
  jumlah: string;
  kategoriId: string;
  tanggal: string;
  catatan: string;
};

function adalahKategori(value: unknown): value is Kategori {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'nama' in value &&
    typeof value.nama === 'string' &&
    'jenis' in value &&
    (value.jenis === 'pemasukan' || value.jenis === 'pengeluaran')
  );
}

function adalahDaftarKategori(value: unknown): value is Kategori[] {
  return Array.isArray(value) && value.every(adalahKategori);
}

function adalahTransaksi(value: unknown): value is Transaksi {
  if (typeof value !== 'object' || value === null) return false;
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    'jenis' in value &&
    (value.jenis === 'pemasukan' || value.jenis === 'pengeluaran') &&
    'jumlah' in value &&
    typeof value.jumlah === 'string' &&
    'tanggal' in value &&
    typeof value.tanggal === 'string' &&
    'catatan' in value &&
    (typeof value.catatan === 'string' || value.catatan === null) &&
    'kategori' in value &&
    adalahKategori(value.kategori)
  );
}

function adalahDaftarTransaksi(value: unknown): value is Transaksi[] {
  return Array.isArray(value) && value.every(adalahTransaksi);
}

function pesanError(value: unknown, fallback: string): string {
  return typeof value === 'object' && value !== null && 'error' in value
    ? String(value.error)
    : fallback;
}

function parameterFilter(filter: Filter): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.jenis) params.set('jenis', filter.jenis);
  if (filter.bulan) params.set('bulan', filter.bulan);
  if (filter.dari && filter.hingga) {
    params.set('dari', filter.dari);
    params.set('hingga', filter.hingga);
  }
  if (filter.q.trim()) params.set('q', filter.q.trim());
  if (filter.kategoriId) params.set('kategoriId', filter.kategoriId);
  return params;
}

async function ambilTransaksi(filter: Filter, signal?: AbortSignal): Promise<Transaksi[]> {
  const params = parameterFilter(filter);
  const response = await fetch(`/api/transaksi?${params}`, { signal });
  const result: unknown = await response.json();
  if (!response.ok || !adalahDaftarTransaksi(result)) {
    throw new Error(pesanError(result, 'Daftar transaksi tidak dapat dimuat.'));
  }
  return result;
}

async function ambilKategori(signal?: AbortSignal): Promise<Kategori[]> {
  const response = await fetch('/api/kategori', { signal });
  const result: unknown = await response.json();
  if (!response.ok || !adalahDaftarKategori(result)) {
    throw new Error(pesanError(result, 'Kategori tidak dapat dimuat.'));
  }
  return result;
}

function rupiah(value: string): string {
  return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(value))}`;
}

function nominalInput(value: string): string {
  return value ? new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(value)) : '';
}

function tanggalTampil(value: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00.000Z`));
}

const labelJenis: Record<Jenis, string> = {
  pemasukan: 'Pemasukan',
  pengeluaran: 'Pengeluaran',
};

export function TransactionManager({
  hariIni,
  filterAwal,
}: {
  hariIni: string;
  filterAwal: Filter;
}) {
  const [filter, setFilter] = useState(filterAwal);
  const [transaksi, setTransaksi] = useState<Transaksi[]>([]);
  const [kategori, setKategori] = useState<Kategori[]>([]);
  const [form, setForm] = useState<FormTransaksi>({
    id: null,
    jenis: 'pengeluaran',
    jumlah: '',
    kategoriId: '',
    tanggal: hariIni,
    catatan: '',
  });
  const [errorDaftar, setErrorDaftar] = useState('');
  const [errorForm, setErrorForm] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [pending, setPending] = useState(false);
  const [jumlahFokus, setJumlahFokus] = useState(false);

  useEffect(() => {
    const params = parameterFilter(filter);
    const query = params.toString();
    window.history.replaceState(null, '', query ? `/transaksi?${query}` : '/transaksi');

    const controller = new AbortController();
    let masihTerpasang = true;
    void ambilTransaksi(filter, controller.signal)
      .then((items) => {
        if (masihTerpasang) {
          setTransaksi(items);
          setErrorDaftar('');
        }
      })
      .catch((loadError: unknown) => {
        if (masihTerpasang && !(loadError instanceof DOMException && loadError.name === 'AbortError')) {
          setErrorDaftar(
            loadError instanceof Error ? loadError.message : 'Daftar transaksi tidak dapat dimuat.',
          );
        }
      })
      .finally(() => {
        if (masihTerpasang) setMemuat(false);
      });

    return () => {
      masihTerpasang = false;
      controller.abort();
    };
  }, [filter]);

  useEffect(() => {
    const controller = new AbortController();
    let masihTerpasang = true;
    void ambilKategori(controller.signal)
      .then((items) => {
        if (masihTerpasang) setKategori(items);
      })
      .catch((loadError: unknown) => {
        if (masihTerpasang && !(loadError instanceof DOMException && loadError.name === 'AbortError')) {
          setErrorForm(
            loadError instanceof Error ? loadError.message : 'Kategori tidak dapat dimuat.',
          );
        }
      });
    return () => {
      masihTerpasang = false;
      controller.abort();
    };
  }, []);

  const kategoriTersedia = kategori.filter((item) => item.jenis === form.jenis);

  function ubahJenis(jenis: Jenis) {
    setForm((current) => ({ ...current, jenis, kategoriId: '' }));
  }

  function mulaiEdit(item: Transaksi) {
    setErrorForm('');
    setForm({
      id: item.id,
      jenis: item.jenis,
      jumlah: item.jumlah,
      kategoriId: item.kategori.id,
      tanggal: item.tanggal,
      catatan: item.catatan ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function batalEdit() {
    setErrorForm('');
    setForm({
      id: null,
      jenis: 'pengeluaran',
      jumlah: '',
      kategoriId: '',
      tanggal: hariIni,
      catatan: '',
    });
  }

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorForm('');
    try {
      const response = await fetch('/api/transaksi', {
        method: form.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(form.id ? { id: form.id } : {}),
          jenis: form.jenis,
          jumlah: form.jumlah,
          kategoriId: form.kategoriId,
          tanggal: form.tanggal,
          catatan: form.catatan,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setErrorForm(pesanError(result, 'Transaksi tidak dapat disimpan.'));
        return;
      }
      batalEdit();
      setTransaksi(await ambilTransaksi(filter));
      setErrorDaftar('');
    } catch (saveError) {
      setErrorForm(saveError instanceof Error ? saveError.message : 'Transaksi tidak dapat disimpan.');
    } finally {
      setPending(false);
    }
  }

  async function hapus(item: Transaksi) {
    const aksi = `Hapus transaksi ${tanggalTampil(item.tanggal)}, ${item.kategori.nama}, ${rupiah(item.jumlah)}?`;
    if (!window.confirm(aksi)) return;
    setPending(true);
    setErrorDaftar('');
    try {
      const response = await fetch(`/api/transaksi?id=${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setErrorDaftar(pesanError(result, 'Transaksi tidak dapat dihapus.'));
        return;
      }
      if (form.id === item.id) batalEdit();
      setTransaksi(await ambilTransaksi(filter));
    } catch (deleteError) {
      setErrorDaftar(deleteError instanceof Error ? deleteError.message : 'Transaksi tidak dapat dihapus.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-ledger px-4 py-8 sm:px-6">
      <header className="flex items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-[22px] font-semibold">Transaksi</h1>
          <p className="mt-1 text-sm text-ink-muted">Catat dan tinjau pemasukan serta pengeluaran.</p>
        </div>
        <Link className="rounded-md border border-line px-3 py-2 text-sm font-medium hover:bg-surface-subtle" href="/dashboard">
          Dashboard
        </Link>
      </header>

      <section className="mt-6 rounded-md border border-line bg-surface p-4 sm:p-5">
        <h2 className="font-semibold">{form.id ? 'Ubah transaksi' : 'Catat transaksi'}</h2>
        <form className="mt-4 space-y-4" onSubmit={simpan}>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Jenis transaksi</legend>
            <div className="flex gap-2">
              {(['pemasukan', 'pengeluaran'] as const).map((jenis) => (
                <button
                  aria-pressed={form.jenis === jenis}
                  className={`rounded-md border px-3 py-2 text-sm font-medium ${form.jenis === jenis ? 'border-accent bg-accent text-white' : 'border-line hover:bg-surface-subtle'}`}
                  key={jenis}
                  onClick={() => ubahJenis(jenis)}
                  type="button"
                >
                  {labelJenis[jenis]}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="jumlah">
                Nominal
              </label>
              <div className="flex items-center rounded-md border border-line bg-white focus-within:ring-2 focus-within:ring-accent">
                <span aria-hidden="true" className="pl-3 text-sm text-ink-muted">Rp</span>
                <input
                  aria-describedby="jumlah-bantuan"
                  className="amount-mono w-full bg-transparent px-3 py-2 outline-none"
                  id="jumlah"
                  inputMode="numeric"
                  maxLength={12}
                  onBlur={() => setJumlahFokus(false)}
                  onChange={(event) => {
                    const input = event.target.value;
                    if (/^\d*$/u.test(input)) {
                      setForm((current) => ({ ...current, jumlah: input }));
                    }
                  }}
                  onFocus={() => setJumlahFokus(true)}
                  required
                  type="text"
                  value={jumlahFokus ? form.jumlah : nominalInput(form.jumlah)}
                />
              </div>
              <p className="mt-1 text-xs text-ink-muted" id="jumlah-bantuan">Masukkan angka bulat, lebih dari Rp 0.</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="kategori">
                Kategori
              </label>
              <select
                className="w-full rounded-md border border-line bg-white px-3 py-2"
                id="kategori"
                onChange={(event) => setForm((current) => ({ ...current, kategoriId: event.target.value }))}
                required
                value={form.kategoriId}
              >
                <option value="">Pilih kategori</option>
                {kategoriTersedia.map((item) => (
                  <option key={item.id} value={item.id}>{item.nama}</option>
                ))}
              </select>
              {kategoriTersedia.length === 0 && (
                <p className="mt-1 text-xs text-ink-muted">Kategori belum tersedia. Jalankan seed database.</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="tanggal">Tanggal</label>
              <input
                className="w-full rounded-md border border-line bg-white px-3 py-2"
                id="tanggal"
                onChange={(event) => setForm((current) => ({ ...current, tanggal: event.target.value }))}
                required
                type="date"
                value={form.tanggal}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="catatan">Catatan (opsional)</label>
              <input
                className="w-full rounded-md border border-line bg-white px-3 py-2"
                id="catatan"
                maxLength={500}
                onChange={(event) => setForm((current) => ({ ...current, catatan: event.target.value }))}
                value={form.catatan}
              />
            </div>
          </div>

          {errorForm && (
            <p aria-live="polite" className="rounded-md bg-danger-bg px-3 py-2 text-sm text-expense">{errorForm}</p>
          )}
          <div className="flex justify-end gap-2">
            {form.id && (
              <button
                className="rounded-md border border-line px-4 py-2 text-sm font-medium hover:bg-surface-subtle"
                onClick={batalEdit}
                type="button"
              >
                Batal
              </button>
            )}
            <button
              className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
              disabled={pending || kategoriTersedia.length === 0}
              type="submit"
            >
              {pending ? 'Menyimpan…' : form.id ? 'Simpan perubahan' : 'Simpan transaksi'}
            </button>
          </div>
        </form>
      </section>

      <section className="mt-8">
        <h2 className="text-base font-semibold">Riwayat transaksi</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="sr-only" htmlFor="filter-jenis">Filter jenis</label>
            <select
              className="w-full rounded-md border border-line bg-surface px-3 py-2"
              id="filter-jenis"
              onChange={(event) => setFilter((current) => ({ ...current, jenis: event.target.value }))}
              value={filter.jenis}
            >
              <option value="">Semua jenis</option>
              <option value="pemasukan">Pemasukan</option>
              <option value="pengeluaran">Pengeluaran</option>
            </select>
          </div>
          <div>
            <label className="sr-only" htmlFor="filter-bulan">Filter bulan</label>
            <input
              className="w-full rounded-md border border-line bg-surface px-3 py-2"
              id="filter-bulan"
              onChange={(event) => setFilter((current) => ({ ...current, bulan: event.target.value, dari: '', hingga: '' }))}
              type="month"
              value={filter.bulan}
            />
          </div>
          <div>
            <label className="sr-only" htmlFor="filter-dari">Tanggal awal</label>
            <input
              className="w-full rounded-md border border-line bg-surface px-3 py-2"
              id="filter-dari"
              onChange={(event) => setFilter((current) => ({ ...current, bulan: '', dari: event.target.value }))}
              type="date"
              value={filter.dari}
            />
          </div>
          <div>
            <label className="sr-only" htmlFor="filter-hingga">Tanggal akhir</label>
            <input
              className="w-full rounded-md border border-line bg-surface px-3 py-2"
              id="filter-hingga"
              onChange={(event) => setFilter((current) => ({ ...current, bulan: '', hingga: event.target.value }))}
              type="date"
              value={filter.hingga}
            />
          </div>
          <div>
            <label className="sr-only" htmlFor="filter-kategori">Filter kategori</label>
            <select
              className="w-full rounded-md border border-line bg-surface px-3 py-2"
              id="filter-kategori"
              onChange={(event) => setFilter((current) => ({ ...current, kategoriId: event.target.value }))}
              value={filter.kategoriId}
            >
              <option value="">Semua kategori</option>
              {kategori.map((item) => (
                <option key={item.id} value={item.id}>{item.nama}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="sr-only" htmlFor="filter-cari">Cari catatan atau kategori</label>
            <input
              className="w-full rounded-md border border-line bg-surface px-3 py-2"
              id="filter-cari"
              maxLength={100}
              onChange={(event) => setFilter((current) => ({ ...current, q: event.target.value }))}
              placeholder="Cari catatan atau kategori..."
              type="search"
              value={filter.q}
            />
          </div>
        </div>

        {errorDaftar && (
          <p aria-live="polite" className="mt-4 rounded-md bg-danger-bg px-3 py-2 text-sm text-expense">{errorDaftar}</p>
        )}
        <div className="mt-4 overflow-x-auto rounded-md border border-line bg-surface">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-surface-subtle text-xs text-ink-muted">
              <tr>
                <th className="whitespace-nowrap px-3 py-3 font-medium">Tanggal</th>
                <th className="px-3 py-3 font-medium">Kategori / Catatan</th>
                <th className="hidden px-3 py-3 font-medium sm:table-cell">Jenis</th>
                <th className="px-3 py-3 text-right font-medium">Nominal</th>
                <th className="px-3 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {memuat ? (
                <tr><td className="px-3 py-4 text-ink-muted" colSpan={5}>Memuat transaksi…</td></tr>
              ) : transaksi.length === 0 ? (
                <tr><td className="px-3 py-4 text-ink-muted" colSpan={5}>Belum ada transaksi yang cocok.</td></tr>
              ) : transaksi.map((item) => (
                <tr className="border-t border-line" key={item.id}>
                  <td className="whitespace-nowrap px-3 py-3">{tanggalTampil(item.tanggal)}</td>
                  <td className="px-3 py-3">
                    <span className="font-medium">{item.kategori.nama}</span>
                    {item.catatan && <span className="block text-xs text-ink-muted">{item.catatan}</span>}
                  </td>
                  <td className="hidden px-3 py-3 sm:table-cell">{labelJenis[item.jenis]}</td>
                  <td className={`amount-mono whitespace-nowrap px-3 py-3 ${item.jenis === 'pemasukan' ? 'text-income' : 'text-expense'}`}>
                    {item.jenis === 'pemasukan' ? '+ ' : '− '}{rupiah(item.jumlah)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <button className="mr-3 font-medium text-accent underline underline-offset-2" onClick={() => mulaiEdit(item)} type="button">Ubah</button>
                    <button className="font-medium text-expense underline underline-offset-2 disabled:opacity-50" disabled={pending} onClick={() => void hapus(item)} type="button">Hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
