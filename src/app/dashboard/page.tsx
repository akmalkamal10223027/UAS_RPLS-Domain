import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Paket } from '@prisma/client';
import { UserWorkspace } from '@/app/ui/user-workspace';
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
    <UserWorkspace nama={sesi.nama} paket={LABEL_PAKET_DB[sesi.paket]}>
      <main className="mx-auto w-full max-w-[1240px] px-4 pb-10 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <section aria-labelledby="sapaan-dashboard" className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-accent">Ringkasan keuangan</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl" id="sapaan-dashboard">
            Halo, {sesi.nama.split(/\s+/u)[0]}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">Pantau uang masuk dan keluar dalam satu tempat.</p>
        </div>
        <Link
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:w-auto"
          href="/transaksi"
        >
          <span aria-hidden="true" className="text-lg leading-none">+</span>
          Catat transaksi
        </Link>
      </section>

      <section aria-label="Ringkasan keuangan" className="mt-6 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <article className="relative isolate overflow-hidden rounded-2xl bg-accent p-5 text-white shadow-float sm:p-7">
          <div aria-hidden="true" className="absolute -right-12 -top-20 -z-10 size-64 rounded-full border border-white/10" />
          <div aria-hidden="true" className="absolute -right-3 -top-11 -z-10 size-44 rounded-full border border-white/10" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-white/75">Saldo saat ini</p>
              <p className="amount-mono mt-3 break-all text-3xl font-medium tracking-tight sm:text-4xl">
                {rupiah(ringkasan.saldo)}
              </p>
            </div>
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/10 text-xl">↗</span>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/15 pt-4">
            <div className="min-w-0">
              <p className="text-xs text-white/70">Total pemasukan</p>
              <p className="amount-mono mt-1 break-all text-sm font-medium sm:text-base">+ {rupiah(ringkasan.totalPemasukan)}</p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-white/70">Total pengeluaran</p>
              <p className="amount-mono mt-1 break-all text-sm font-medium sm:text-base">− {rupiah(ringkasan.totalPengeluaran)}</p>
            </div>
          </div>
        </article>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <article className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-float sm:p-6">
            <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e8f3ed] text-xl text-income">↗</span>
            <div className="min-w-0">
              <p className="text-sm text-ink-muted">Pemasukan tercatat</p>
              <p className="amount-mono mt-1 break-all text-lg font-medium text-income">{rupiah(ringkasan.totalPemasukan)}</p>
            </div>
          </article>
          <article className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-float sm:p-6">
            <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#f8ece8] text-xl text-expense">↘</span>
            <div className="min-w-0">
              <p className="text-sm text-ink-muted">Pengeluaran tercatat</p>
              <p className="amount-mono mt-1 break-all text-lg font-medium text-expense">{rupiah(ringkasan.totalPengeluaran)}</p>
            </div>
          </article>
        </div>
      </section>

      <section aria-labelledby="transaksi-terbaru" className="mt-8 rounded-2xl border border-line bg-surface shadow-float sm:mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold tracking-tight" id="transaksi-terbaru">Transaksi terbaru</h2>
            <p className="mt-0.5 text-xs text-ink-muted">Lima aktivitas keuangan terakhir</p>
          </div>
          <Link className="rounded-lg px-3 py-2 text-sm font-semibold text-accent hover:bg-surface-subtle" href="/transaksi">
            Lihat semua <span aria-hidden="true">→</span>
          </Link>
        </div>
        {ringkasan.transaksiTerbaru.length === 0 ? (
          <div className="px-5 py-10 text-center sm:py-14">
            <span aria-hidden="true" className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-subtle text-xl">＋</span>
            <p className="mt-3 font-semibold">Belum ada transaksi</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">Catat pemasukan atau pengeluaran pertama untuk mulai melihat ringkasan keuangan Anda.</p>
            <Link className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover" href="/transaksi">Tambah transaksi</Link>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {ringkasan.transaksiTerbaru.map((item) => {
              const pemasukan = item.jenis === 'pemasukan';
              return (
                <li className="flex min-w-0 items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6" key={item.id}>
                  <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold ${pemasukan ? 'bg-[#e8f3ed] text-income' : 'bg-[#f8ece8] text-expense'}`}>
                    {pemasukan ? '↙' : '↗'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.kategori}</p>
                    <p className="mt-0.5 truncate text-xs text-ink-muted">
                      {tanggalTampil(item.tanggal)}{item.catatan ? ` · ${item.catatan}` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`amount-mono text-sm font-medium sm:text-base ${pemasukan ? 'text-income' : 'text-expense'}`}>
                      {pemasukan ? '+ ' : '− '}{rupiah(item.jumlah)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">{pemasukan ? 'Pemasukan' : 'Pengeluaran'}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      </main>
    </UserWorkspace>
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
