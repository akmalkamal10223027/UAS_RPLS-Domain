import { redirect } from 'next/navigation';
import { AccessManager } from '@/app/ui/access-manager';
import { LogoutButton } from '@/app/ui/logout-button';
import { ambilSesiAktif } from '@/lib/auth-session';

export default async function AdminAccessPage() {
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran !== 'admin') redirect('/dashboard');

  return (
    <main className="mx-auto max-w-ledger px-4 py-10 sm:px-6">
      <header className="flex items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-[22px] font-semibold">Akses email</h1>
          <p className="mt-1 text-sm text-ink-muted">Kelola email yang diizinkan masuk.</p>
        </div>
        <LogoutButton />
      </header>
      <AccessManager />
    </main>
  );
}
