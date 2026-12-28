import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AccessManager } from '@/app/ui/access-manager';
import { LogoutButton } from '@/app/ui/logout-button';
import { ambilSesiAktif } from '@/lib/auth-session';

export default async function AdminAccessPage() {
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran !== 'admin') redirect('/dashboard');

  return (
    <div className="min-h-screen bg-canvas lg:flex">
      <aside className="flex w-full flex-col border-b border-line bg-surface px-4 py-4 sm:px-6 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
        <Link aria-label="DompetKu Admin, halaman akses email" className="flex items-center gap-3" href="/admin/akses">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-panel bg-accent text-sm font-semibold text-white"
          >
            D
          </span>
          <span>
            <span className="block text-base font-semibold leading-tight tracking-[-0.02em]">
              DompetKu
            </span>
            <span className="mt-0.5 block text-xs text-ink-muted">Panel admin</span>
          </span>
        </Link>

        <nav aria-label="Navigasi admin" className="mt-5 lg:mt-12">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Menu
          </p>
          <Link
            aria-current="page"
            className="flex min-h-11 items-center gap-3 rounded-control border-l-2 border-accent bg-surface-subtle px-3 text-sm font-semibold text-ink"
            href="/admin/akses"
          >
            <span aria-hidden="true" className="grid size-6 place-items-center rounded-control bg-surface text-xs font-semibold text-accent">
              A
            </span>
            Akses pengguna
          </Link>
        </nav>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 lg:mt-auto lg:block">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface-subtle text-sm font-semibold text-ink-muted"
            >
              {sesi.nama.trim().charAt(0).toUpperCase() || 'A'}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{sesi.nama}</span>
              <span className="block text-xs text-ink-muted">Administrator</span>
            </span>
          </div>
          <div className="shrink-0 lg:mt-4">
            <LogoutButton />
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center justify-between border-b border-line px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-medium text-ink-muted">Administrasi</p>
          <span className="rounded-control border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted">
            Admin
          </span>
        </header>

        <main className="mx-auto w-full max-w-ledger px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          <header className="border-b border-line pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">
              Pengelolaan akun
            </p>
            <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.03em]">Akses pengguna</h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-muted">
              Atur email yang boleh mendaftar dan paket yang dapat digunakan.
            </p>
          </header>
          <AccessManager />
        </main>
      </div>
    </div>
  );
}
