import { notFound, redirect } from 'next/navigation';
import { SavingManager } from '@/app/ui/saving-manager';
import { UserWorkspace } from '@/app/ui/user-workspace';
import { ambilSesiAktif } from '@/lib/auth-session';
import { fiturAktif } from '@/lib/feature-gate';

export default async function SavingPage() {
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran !== 'user') redirect('/admin/akses');
  if (!fiturAktif('target_tabungan', sesi.paket)) notFound();
  return <UserWorkspace nama={sesi.nama} paket={sesi.paket}><SavingManager /></UserWorkspace>;
}
