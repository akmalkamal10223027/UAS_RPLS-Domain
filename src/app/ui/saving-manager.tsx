'use client';

import { type FormEvent, useEffect, useState } from 'react';

type Setoran = { id: string; tanggal: string; nominal: string };
type Target = { id: string; nama: string; nominalTarget: string; terkumpul: string; tenggat: string | null; setoran: Setoran[] };
function pesanError(value: unknown, fallback: string) {
  return typeof value === 'object' && value !== null && 'error' in value ? String(value.error) : fallback;
}
function rupiah(value: string) { return `Rp ${new Intl.NumberFormat('id-ID').format(BigInt(value))}`; }
function tanggalHariIni() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function SavingManager() {
  const [target, setTarget] = useState<Target[]>([]);
  const [nama, setNama] = useState('');
  const [nominalTarget, setNominalTarget] = useState('');
  const [tenggat, setTenggat] = useState('');
  const [nominalSetoran, setNominalSetoran] = useState<Record<string, string>>({});
  const [tanggalSetoran, setTanggalSetoran] = useState(tanggalHariIni);
  const [error, setError] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [pending, setPending] = useState(false);

  async function muat() {
    const response = await fetch('/api/tabungan');
    const data: unknown = await response.json();
    if (!response.ok || typeof data !== 'object' || data === null || !('target' in data) || !Array.isArray(data.target)) throw new Error(pesanError(data, 'Target tabungan tidak dapat dimuat.'));
    setTarget(data.target as Target[]);
  }
  useEffect(() => {
    let active = true;
    void fetch('/api/tabungan').then(async (response) => {
      const data: unknown = await response.json();
      if (!response.ok || typeof data !== 'object' || data === null || !('target' in data) || !Array.isArray(data.target)) throw new Error(pesanError(data, 'Target tabungan tidak dapat dimuat.'));
      if (active) setTarget(data.target as Target[]);
    }).catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : 'Target tabungan tidak dapat dimuat.'); })
      .finally(() => { if (active) setMemuat(false); });
    return () => { active = false; };
  }, []);

  async function buatTarget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError('');
    try {
      const response = await fetch('/api/tabungan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nama, nominalTarget, tenggat }) });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(pesanError(data, 'Target tidak dapat disimpan.'));
      setNama(''); setNominalTarget(''); setTenggat(''); await muat();
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Target tidak dapat disimpan.'); }
    finally { setPending(false); }
  }

  async function tambahSetoran(event: FormEvent<HTMLFormElement>, targetId: string) {
    event.preventDefault(); setPending(true); setError('');
    try {
      const response = await fetch(`/api/tabungan/${encodeURIComponent(targetId)}/setoran`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nominal: nominalSetoran[targetId], tanggal: tanggalSetoran }) });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(pesanError(data, 'Setoran tidak dapat disimpan.'));
      setNominalSetoran((current) => ({ ...current, [targetId]: '' })); await muat();
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Setoran tidak dapat disimpan.'); }
    finally { setPending(false); }
  }

  async function hapusTarget(item: Target) {
    if (!window.confirm(`Hapus target “${item.nama}” beserta seluruh setoran?`)) return;
    setPending(true); setError('');
    try {
      const response = await fetch(`/api/tabungan?id=${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      const data: unknown = await response.json();
      if (!response.ok) throw new Error(pesanError(data, 'Target tidak dapat dihapus.'));
      await muat();
    } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : 'Target tidak dapat dihapus.'); }
    finally { setPending(false); }
  }

  return <main className="mx-auto max-w-ledger px-4 py-8 sm:px-6">
    <header className="border-b border-line pb-5">
      <h1 className="text-[22px] font-semibold">Target tabungan</h1>
      <p className="mt-1 text-sm text-ink-muted">Buat tujuan dan catat setoran untuk memantau progres.</p>
      <p className="mt-2 text-sm font-medium">Setoran tabungan tidak mengubah saldo maupun riwayat transaksi.</p>
    </header>
    <form className="mt-5 grid gap-3 rounded-md border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_auto]" onSubmit={buatTarget}>
      <label className="text-sm font-medium">Nama target<input className="mt-1 min-h-11 w-full rounded-md border border-line bg-white px-3" maxLength={120} onChange={(event) => setNama(event.target.value)} required value={nama} /></label>
      <label className="text-sm font-medium">Nominal tujuan (Rp)<input className="mt-1 min-h-11 w-full rounded-md border border-line bg-white px-3" inputMode="numeric" maxLength={12} onChange={(event) => { if (/^\d*$/u.test(event.target.value)) setNominalTarget(event.target.value); }} required value={nominalTarget} /></label>
      <label className="text-sm font-medium">Tenggat (opsional)<input className="mt-1 min-h-11 w-full rounded-md border border-line bg-white px-3" onChange={(event) => setTenggat(event.target.value)} type="date" value={tenggat} /></label>
      <button className="min-h-11 self-end rounded-md bg-accent px-4 text-sm font-semibold text-white disabled:opacity-60" disabled={pending} type="submit">Buat target</button>
    </form>
    {error && <p aria-live="polite" className="mt-4 rounded-md bg-danger-bg px-3 py-2 text-sm text-expense">{error}</p>}
    <section className="mt-8">
      <h2 className="text-base font-semibold">Target dan setoran</h2>
      {memuat ? <p className="mt-3 text-sm text-ink-muted">Memuat target…</p> : target.length === 0 ? <p className="mt-3 rounded-md border border-line bg-surface p-4 text-sm text-ink-muted">Belum ada target tabungan.</p> : <ul className="mt-3 space-y-3">{target.map((item) => {
        const terkumpul = BigInt(item.terkumpul);
        const tujuan = BigInt(item.nominalTarget);
        const persen = Math.min(100, Number((terkumpul * 10000n) / tujuan) / 100);
        return <li className="rounded-md border border-line bg-surface p-4" key={item.id}>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{item.nama}</h3><p className="mt-1 text-sm text-ink-muted">{rupiah(item.terkumpul)} dari {rupiah(item.nominalTarget)}{item.tenggat ? ` · tenggat ${item.tenggat}` : ''}</p></div>
            <button className="min-h-11 rounded-md px-3 text-sm font-medium text-expense hover:bg-danger-bg" disabled={pending} onClick={() => void hapusTarget(item)} type="button">Hapus target</button>
          </div>
          <div aria-label={`Progres target ${persen}%`} aria-valuemax={100} aria-valuemin={0} aria-valuenow={persen} className="mt-3 h-2 overflow-hidden rounded bg-surface-subtle" role="meter"><div className="h-full rounded bg-accent" style={{ width: `${persen}%` }} /></div>
          <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => void tambahSetoran(event, item.id)}>
            <label className="text-sm">Setoran baru (Rp)<input className="mt-1 min-h-11 w-full rounded-md border border-line bg-white px-3" inputMode="numeric" maxLength={12} onChange={(event) => { if (/^\d*$/u.test(event.target.value)) setNominalSetoran((current) => ({ ...current, [item.id]: event.target.value })); }} required value={nominalSetoran[item.id] ?? ''} /></label>
            <label className="text-sm">Tanggal<input className="mt-1 min-h-11 w-full rounded-md border border-line bg-white px-3" onChange={(event) => setTanggalSetoran(event.target.value)} required type="date" value={tanggalSetoran} /></label>
            <button className="min-h-11 self-end rounded-md border border-line px-4 text-sm font-semibold disabled:opacity-60" disabled={pending} type="submit">Catat setoran</button>
          </form>
          {item.setoran.length > 0 && <ul className="mt-4 divide-y divide-line border-t border-line">{item.setoran.map((setoran) => <li className="flex justify-between gap-3 py-2 text-sm" key={setoran.id}><time dateTime={setoran.tanggal}>{setoran.tanggal}</time><span className="amount-mono">+ {rupiah(setoran.nominal)}</span></li>)}</ul>}
        </li>;
      })}</ul>}
    </section>
  </main>;
}
