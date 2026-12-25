import { redirect } from 'next/navigation';
import { TransactionManager } from '@/app/ui/transaction-manager';
import { ambilSesiAktif } from '@/lib/auth-session';

type Props = {
  searchParams: Promise<{
    jenis?: string | string[];
    bulan?: string | string[];
    q?: string | string[];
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
  const q = first(search.q).slice(0, 100);
  return (
    <TransactionManager
      hariIni={tanggalJakarta()}
      filterAwal={{
        jenis: jenis === 'pemasukan' || jenis === 'pengeluaran' ? jenis : '',
        bulan: /^\d{4}-(0[1-9]|1[0-2])$/u.test(bulan) ? bulan : '',
        q,
      }}
    />
  );
}
