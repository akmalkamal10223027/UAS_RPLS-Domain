import Link from 'next/link';
import {
  apakahFiturAktif,
  konfigurasiAktif,
} from '@/lib/product-config';

const TAUTAN_FITUR = [
  { fitur: 'kategori_kustom', href: '/kategori', label: 'Kategori' },
  { fitur: 'anggaran', href: '/anggaran', label: 'Anggaran' },
  { fitur: 'grafik', href: '/laporan', label: 'Laporan' },
] as const;

export function ProductNavigation() {
  const config = konfigurasiAktif();
  return (
    <nav aria-label="Navigasi utama" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-line py-3 text-sm">
      <Link className="font-medium text-accent underline underline-offset-2" href="/dashboard">Dashboard</Link>
      <Link className="font-medium text-accent underline underline-offset-2" href="/transaksi">Transaksi</Link>
      {TAUTAN_FITUR.filter(({ fitur }) => apakahFiturAktif(config, fitur)).map((item) => (
        <Link
          className="font-medium text-accent underline underline-offset-2"
          href={item.href}
          key={item.fitur}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
