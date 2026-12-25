import { notFound, redirect } from 'next/navigation';
import { CategoryManager } from '@/app/ui/category-manager';
import { ProductNavigation } from '@/app/ui/product-navigation';
import { ambilSesiAktif } from '@/lib/auth-session';
import { fiturAktif } from '@/lib/feature-gate';

export default async function CategoryPage() {
  if (!fiturAktif('kategori_kustom')) notFound();
  const sesi = await ambilSesiAktif();
  if (!sesi) redirect('/login');
  if (sesi.peran !== 'user') redirect('/admin/akses');
  return (
    <>
      <div className="mx-auto max-w-ledger px-4 sm:px-6">
        <ProductNavigation />
      </div>
      <CategoryManager />
    </>
  );
}
