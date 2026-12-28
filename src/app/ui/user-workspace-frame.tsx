'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { LogoutButton } from '@/app/ui/logout-button';

type Tautan = { href: string; label: string; simbol: string };

type Props = {
  nama: string;
  paket: string;
  tautan: Tautan[];
  children: ReactNode;
};

export function UserWorkspaceFrame({ nama, paket, tautan, children }: Props) {
  const pathname = usePathname();
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  function navigasi() {
    setMenuTerbuka(false);
  }

  function isiNavigasi(mobile = false) {
    return (
      <nav aria-label="Navigasi utama" className="space-y-1">
        {tautan.map((item) => {
          const aktif = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));
          return (
            <Link
              aria-current={aktif ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${aktif ? 'bg-accent text-white' : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'}`}
              href={item.href}
              key={item.href}
              onClick={mobile ? navigasi : undefined}
            >
              <span aria-hidden="true" className={`grid size-7 place-items-center rounded-lg text-base ${aktif ? 'bg-white/15 text-white' : 'bg-surface-subtle text-accent'}`}>
                {item.simbol}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  function identitas() {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e7f0ed] text-sm font-bold text-accent">
          {nama.slice(0, 1).toLocaleUpperCase('id-ID')}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{nama}</span>
          <span className="mt-0.5 block text-xs text-ink-muted">Paket {paket}</span>
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-surface px-5 py-6 lg:flex">
        <Link aria-label="DompetKu, ringkasan" className="flex items-center gap-3 px-2" href="/dashboard">
          <span aria-hidden="true" className="grid size-11 place-items-center rounded-2xl bg-accent text-lg font-bold text-white">D</span>
          <span>
            <span className="block text-lg font-bold tracking-tight">DompetKu</span>
            <span className="block text-xs text-ink-muted">Keuangan lebih teratur</span>
          </span>
        </Link>

        <div className="mb-2 mt-10 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">Menu utama</div>
        {isiNavigasi()}

        <div className="mt-auto rounded-2xl border border-line bg-surface-subtle/70 p-3">
          {identitas()}
          <div className="mt-3 border-t border-line pt-3">
            <LogoutButton />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-canvas/95 px-4 backdrop-blur sm:px-6 lg:hidden">
          <Link aria-label="DompetKu, ringkasan" className="flex items-center gap-2.5" href="/dashboard">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-accent text-sm font-bold text-white">D</span>
            <span className="text-base font-bold tracking-tight">DompetKu</span>
          </Link>
          <button
            aria-expanded={menuTerbuka}
            aria-label={menuTerbuka ? 'Tutup menu' : 'Buka menu'}
            className="grid size-10 place-items-center rounded-xl border border-line bg-surface text-xl hover:bg-surface-subtle"
            onClick={() => setMenuTerbuka((terbuka) => !terbuka)}
            type="button"
          >
            {menuTerbuka ? '×' : '☰'}
          </button>
        </header>

        {menuTerbuka && (
          <div className="fixed inset-0 z-40 bg-ink/35 lg:hidden" onClick={navigasi}>
            <aside
              aria-label="Menu navigasi"
              className="flex h-full w-[min(84vw,320px)] flex-col border-r border-line bg-surface px-5 py-5 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-7 flex items-center justify-between">
                <Link className="flex items-center gap-3" href="/dashboard" onClick={navigasi}>
                  <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-accent font-bold text-white">D</span>
                  <span className="text-lg font-bold">DompetKu</span>
                </Link>
                <button aria-label="Tutup menu" className="grid size-9 place-items-center rounded-lg text-xl text-ink-muted hover:bg-surface-subtle" onClick={navigasi} type="button">×</button>
              </div>
              <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">Menu utama</p>
              {isiNavigasi(true)}
              <div className="mt-auto space-y-3 rounded-2xl border border-line bg-surface-subtle/70 p-3">
                {identitas()}
                <div className="border-t border-line pt-3"><LogoutButton /></div>
              </div>
            </aside>
          </div>
        )}

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
