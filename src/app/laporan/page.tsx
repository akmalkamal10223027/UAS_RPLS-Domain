import { notFound, redirect } from 'next/navigation';
import { ReportManager } from '@/app/ui/report-manager';
import { ProductNavigation } from '@/app/ui/product-navigation';
import { ambilSesiAktif } from '@/lib/auth-session';
import { fiturAktif } from '@/lib/feature-gate';
import { rentangDariParameter } from '@/lib/report-period';

export default async function ReportPage() {
  if (!fiturAktif('grafik')) notFound();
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
      <ReportManager
        bulanAwal={rentang.rentang.kode}
        csvAktif={fiturAktif('ekspor_csv')}
      />
    </>
  );
}
