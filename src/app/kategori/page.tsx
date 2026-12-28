import { notFound, redirect } from 'next/navigation';
import { CategoryManager } from '@/app/ui/category-manager';
import { UserWorkspace } from '@/app/ui/user-workspace';
import { ambilSesiAktif } from '@/lib/auth-session';
import { fiturAktif } from '@/lib/feature-gate';

export default async function CategoryPage() {
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran !== 'user') redirect('/admin/akses');
  if (!fiturAktif('kategori_kustom', sesi.paket)) notFound();
  return (
    <UserWorkspace nama={sesi.nama} paket={sesi.paket}>
      <CategoryManager />
    </UserWorkspace>
  );
}
