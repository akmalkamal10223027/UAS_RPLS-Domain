import { redirect } from 'next/navigation';
import { Paket } from '@prisma/client';
import { LogoutButton } from '@/app/ui/logout-button';
import { ambilSesiAktif } from '@/lib/auth-session';

const LABEL_PAKET_DB: Record<Paket, string> = {
  [Paket.GRATIS]: 'Gratis',
  [Paket.STANDAR]: 'Standar',
  [Paket.PLATINUM]: 'Platinum',
};

export default async function DashboardPage() {
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran === 'admin') redirect('/admin/akses');

  return (
    <main className="mx-auto max-w-ledger px-4 py-10 sm:px-6">
      <header className="flex items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-[22px] font-semibold">DompetKu</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {sesi.nama} · Paket {LABEL_PAKET_DB[sesi.paket]}
          </p>
        </div>
        <LogoutButton />
      </header>
      <section className="mt-8 rounded-md border border-line bg-surface p-5">
        <h2 className="font-semibold">Akun siap digunakan</h2>
        <p className="mt-2 text-sm text-ink-muted">
          Pencatatan transaksi dan ringkasan keuangan akan tersedia pada fase berikutnya.
        </p>
      </section>
    </main>
  );
}
