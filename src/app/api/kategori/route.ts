import { type Kategori as ModelKategori } from '@prisma/client';
import { penggunaUntukApi } from '@/lib/api-user';
import { jsonTanpaCache } from '@/lib/api-input';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;

  const kategori = await prisma.kategori.findMany({
    where: {
      OR: [{ penggunaId: null }, { penggunaId: pengguna.id }],
    },
    orderBy: [{ jenis: 'asc' }, { nama: 'asc' }],
    select: { id: true, nama: true, jenis: true },
  });
  return jsonTanpaCache(
    kategori.map((item: ModelKategori) => ({
      id: item.id,
      nama: item.nama,
      jenis: item.jenis.toLowerCase(),
    })),
  );
}
