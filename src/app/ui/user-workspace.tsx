import { UserWorkspaceFrame } from '@/app/ui/user-workspace-frame';
import { apakahFiturAktif, konfigurasiUntukPaket } from '@/lib/product-config';

const TAUTAN_FITUR = [
  { fitur: 'kategori_kustom', href: '/kategori', label: 'Kategori', simbol: '▦' },
  { fitur: 'anggaran', href: '/anggaran', label: 'Anggaran', simbol: '◎' },
  { fitur: 'grafik', href: '/laporan', label: 'Laporan', simbol: '▥' },
] as const;

const PAKET: Record<string, string> = {
  gratis: 'Gratis',
  standar: 'Standar',
  platinum: 'Platinum',
};

type Props = {
  nama: string;
  paket: string;
  children: React.ReactNode;
};

export function UserWorkspace({ nama, paket, children }: Props) {
  const paketConfig = paket.toLowerCase();
  const config = konfigurasiUntukPaket(paketConfig);
  const tautan = [
    { href: '/dashboard', label: 'Ringkasan', simbol: '⌂' },
    { href: '/transaksi', label: 'Transaksi', simbol: '↕' },
    ...TAUTAN_FITUR.filter(({ fitur }) => apakahFiturAktif(config, fitur)),
  ];

  return (
    <UserWorkspaceFrame
      nama={nama}
      paket={PAKET[paketConfig] ?? paket}
      tautan={tautan}
    >
      {children}
    </UserWorkspaceFrame>
  );
}
