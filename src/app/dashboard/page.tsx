import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Paket } from '@prisma/client';
import { LogoutButton } from '@/app/ui/logout-button';
import { ProductNavigation } from '@/app/ui/product-navigation';
import { ambilSesiAktif } from '@/lib/auth-session';
import { ringkasanKeuangan } from '@/lib/transaction-summary';

const LABEL_PAKET_DB: Record<Paket, string> = {
  [Paket.GRATIS]: 'Gratis',
  [Paket.STANDAR]: 'Standar',
  [Paket.PLATINUM]: 'Platinum',
};

export default async function DashboardPage() {
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran === 'admin') redirect('/admin/akses');
  const ringkasan = await ringkasanKeuangan(sesi.id);

  return (
    <main className="mx-auto max-w-ledger px-4 py-10 sm:px-6">
      <header className="flex items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-[22px] font-semibold">DompetKu</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {sesi.nama} · Paket {LABEL_PAKET_DB[sesi.paket]}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            className="rounded-md bg-accent px-3 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            href="/transaksi"
          >
            + Catat transaksi
          </Link>
          <LogoutButton />
        </div>
      </header>

      <ProductNavigation />

      <section aria-label="Ringkasan keuangan" className="mt-6 border-b border-line bg-surface px-4 py-5 sm:px-6">
        <h2 className="text-xs font-medium text-ink-muted">Saldo saat ini</h2>
        <p className="amount-mono mt-1 text-3xl font-semibold sm:text-4xl">
          {rupiah(ringkasan.saldo)}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-3">
          <p>
            <span className="mr-2 text-sm text-ink-muted">Pemasukan</span>
            <span className="amount-mono text-income">+ {rupiah(ringkasan.totalPemasukan)}</span>
          </p>
          <p>
            <span className="mr-2 text-sm text-ink-muted">Pengeluaran</span>
            <span className="amount-mono text-expense">− {rupiah(ringkasan.totalPengeluaran)}</span>
          </p>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Transaksi terbaru</h2>
          <Link className="text-sm font-medium text-accent underline underline-offset-2" href="/transaksi">
            Lihat semua
          </Link>
        </div>
        {ringkasan.transaksiTerbaru.length === 0 ? (
          <p className="mt-3 rounded-md border border-line bg-surface p-4 text-sm text-ink-muted">
            Belum ada transaksi. Catat pemasukan atau pengeluaran pertama Anda.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-md border border-line bg-surface">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-surface-subtle text-xs text-ink-muted">
                <tr>
                  <th className="whitespace-nowrap px-3 py-3 font-medium">Tanggal</th>
                  <th className="px-3 py-3 font-medium">Kategori / Catatan</th>
                  <th className="hidden px-3 py-3 font-medium sm:table-cell">Jenis</th>
                  <th className="px-3 py-3 text-right font-medium">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {ringkasan.transaksiTerbaru.map((item) => (
                  <tr className="border-t border-line" key={item.id}>
                    <td className="whitespace-nowrap px-3 py-3">{tanggalTampil(item.tanggal)}</td>
                    <td className="px-3 py-3">
                      <span className="font-medium">{item.kategori}</span>
                      {item.catatan && <span className="block text-xs text-ink-muted">{item.catatan}</span>}
                    </td>
                    <td className="hidden px-3 py-3 sm:table-cell">
                      {item.jenis === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
                    </td>
                    <td className={`amount-mono whitespace-nowrap px-3 py-3 text-right ${item.jenis === 'pemasukan' ? 'text-income' : 'text-expense'}`}>
                      {item.jenis === 'pemasukan' ? '+ ' : '− '}{rupiah(item.jumlah)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

function rupiah(value: string): string {
  return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(value))}`;
}

function tanggalTampil(value: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00.000Z`));
}
