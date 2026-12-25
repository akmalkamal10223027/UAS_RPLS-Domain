import { notFound, redirect } from 'next/navigation';
import { BudgetManager } from '@/app/ui/budget-manager';
import { ProductNavigation } from '@/app/ui/product-navigation';
import { ambilSesiAktif } from '@/lib/auth-session';
import { fiturAktif } from '@/lib/feature-gate';
import { rentangDariParameter } from '@/lib/report-period';

export default async function BudgetPage() {
  if (!fiturAktif('anggaran')) notFound();
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran !== 'user') redirect('/admin/akses');
  const rentang = rentangDariParameter(new URLSearchParams());
  if (!rentang.rentang || rentang.error) throw new Error('Bulan lokal tidak dapat ditentukan.');
  return (
    <>
      <div className="mx-auto max-w-ledger px-4 sm:px-6">
        <ProductNavigation />
      </div>
      <BudgetManager bulanAwal={rentang.rentang.kode} />
    </>
  );
}
