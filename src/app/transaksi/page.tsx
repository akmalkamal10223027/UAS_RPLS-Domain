import { redirect } from 'next/navigation';
import { TransactionManager } from '@/app/ui/transaction-manager';
import { ProductNavigation } from '@/app/ui/product-navigation';
import { ambilSesiAktif } from '@/lib/auth-session';

type Props = {
  searchParams: Promise<{
    jenis?: string | string[];
    bulan?: string | string[];
    dari?: string | string[];
    hingga?: string | string[];
    q?: string | string[];
    kategoriId?: string | string[];
  }>;
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function tanggalJakarta(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export default async function TransactionPage({ searchParams }: Props) {
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran !== 'user') redirect('/admin/akses');

  const search = await searchParams;
  const jenis = first(search.jenis);
  const bulan = first(search.bulan);
  const dari = first(search.dari);
  const hingga = first(search.hingga);
  const q = first(search.q).slice(0, 100);
  const kategoriId = first(search.kategoriId).slice(0, 100);
  return (
    <>
      <div className="mx-auto max-w-ledger px-4 sm:px-6">
        <ProductNavigation />
      </div>
      <TransactionManager
        hariIni={tanggalJakarta()}
        filterAwal={{
          jenis: jenis === 'pemasukan' || jenis === 'pengeluaran' ? jenis : '',
          bulan: /^\d{4}-(0[1-9]|1[0-2])$/u.test(bulan) ? bulan : '',
          dari: /^\d{4}-\d{2}-\d{2}$/u.test(dari) ? dari : '',
          hingga: /^\d{4}-\d{2}-\d{2}$/u.test(hingga) ? hingga : '',
          q,
          kategoriId,
        }}
      />
    </>
  );
}
