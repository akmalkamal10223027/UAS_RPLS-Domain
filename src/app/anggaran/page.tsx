import { notFound, redirect } from 'next/navigation';
import { BudgetManager } from '@/app/ui/budget-manager';
import { UserWorkspace } from '@/app/ui/user-workspace';
import { ambilSesiAktif } from '@/lib/auth-session';
import { fiturAktif } from '@/lib/feature-gate';
import { rentangDariParameter } from '@/lib/report-period';

export default async function BudgetPage() {
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran !== 'user') redirect('/admin/akses');
  if (!fiturAktif('anggaran', sesi.paket)) notFound();
  const rentang = rentangDariParameter(new URLSearchParams());
  if (!rentang.rentang || rentang.error) throw new Error('Bulan lokal tidak dapat ditentukan.');
  return (
    <UserWorkspace nama={sesi.nama} paket={sesi.paket}>
      <BudgetManager bulanAwal={rentang.rentang.kode} />
    </UserWorkspace>
  );
}
