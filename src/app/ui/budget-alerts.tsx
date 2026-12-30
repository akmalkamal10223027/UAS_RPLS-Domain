'use client';

import { useEffect, useState } from 'react';

type Peringatan = { id: string; ambangPersen: number; tanggalMuncul: string; sudahDibaca: boolean; bulan: number; tahun: number; kategori: string; batasNominal: string };
function rupiah(value: string) { return `Rp ${new Intl.NumberFormat('id-ID').format(BigInt(value))}`; }

export function BudgetAlerts() {
  const [items, setItems] = useState<Peringatan[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void fetch('/api/peringatan').then(async (response) => {
      const data: unknown = await response.json();
      if (!response.ok || typeof data !== 'object' || data === null || !('peringatan' in data) || !Array.isArray(data.peringatan)) throw new Error('Daftar peringatan tidak dapat dimuat.');
      if (active) setItems(data.peringatan as Peringatan[]);
    }).catch(() => { if (active) setError('Peringatan anggaran tidak dapat dimuat.'); });
    return () => { active = false; };
  }, []);
  async function tandaiDibaca(id: string) {
    const response = await fetch('/api/peringatan', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (!response.ok) { setError('Status peringatan tidak dapat diperbarui.'); return; }
    setItems((current) => current.map((item) => item.id === id ? { ...item, sudahDibaca: true } : item));
  }
  if (!items.length && !error) return null;
  return <section aria-label="Peringatan anggaran" className="mx-auto mt-5 max-w-ledger px-4 sm:px-6">
    <div className="rounded-md border border-line bg-surface p-4">
      <h2 className="font-semibold">Peringatan anggaran</h2>
      {error && <p aria-live="polite" className="mt-2 text-sm text-expense">{error}</p>}
      {!error && !items.length && <p className="mt-2 text-sm text-ink-muted">Belum ada peringatan anggaran.</p>}
      <ul className="mt-2 divide-y divide-line">{items.map((item) => <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={item.id}>
        <p className={`text-sm ${item.sudahDibaca ? 'text-ink-muted' : 'font-medium'}`}>
          {item.kategori} mencapai {item.ambangPersen}% dari batas {rupiah(item.batasNominal)} pada {String(item.bulan).padStart(2, '0')}/{item.tahun}.
        </p>
        {!item.sudahDibaca && <button className="min-h-11 rounded-md border border-line px-3 text-sm font-medium" onClick={() => void tandaiDibaca(item.id)} type="button">Tandai sudah dibaca</button>}
      </li>)}</ul>
    </div>
  </section>;
}
