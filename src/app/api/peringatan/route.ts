import { bacaJson, InputRequestError, jsonTanpaCache, originSesuai } from '@/lib/api-input';
import { adalahObjek } from '@/lib/auth-validation';
import { penggunaUntukApi } from '@/lib/api-user';
import { responsFiturNonaktif } from '@/lib/feature-gate';
import { prisma } from '@/lib/prisma';
import { sinkronkanPeringatanAnggaran } from '@/lib/budget-alerts';

export async function GET() {
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const ditolak = responsFiturNonaktif('peringatan', pengguna.paket);
  if (ditolak) return ditolak;
  const now = new Date();
  const bulan = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  await sinkronkanPeringatanAnggaran(pengguna.id, bulan);
  const peringatan = await prisma.peringatan.findMany({
    where: { anggaran: { penggunaId: pengguna.id } },
    orderBy: [{ sudahDibaca: 'asc' }, { tanggalMuncul: 'desc' }],
    select: { id: true, ambangPersen: true, tanggalMuncul: true, sudahDibaca: true,
      anggaran: { select: { bulan: true, tahun: true, batasNominal: true, kategori: { select: { nama: true } } } } },
  });
  return jsonTanpaCache({ peringatan: peringatan.map((item) => ({
    id: item.id, ambangPersen: item.ambangPersen, tanggalMuncul: item.tanggalMuncul.toISOString(), sudahDibaca: item.sudahDibaca,
    bulan: item.anggaran.bulan, tahun: item.anggaran.tahun, kategori: item.anggaran.kategori.nama,
    batasNominal: item.anggaran.batasNominal.toFixed(0),
  })) });
}

export async function PATCH(request: Request) {
  if (!originSesuai(request)) return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const ditolak = responsFiturNonaktif('peringatan', pengguna.paket);
  if (ditolak) return ditolak;
  let body: unknown;
  try { body = await bacaJson(request); } catch (error) {
    if (error instanceof InputRequestError) return jsonTanpaCache({ error: error.message }, { status: 400 });
    throw error;
  }
  if (!adalahObjek(body) || typeof body.id !== 'string' || !body.id.trim()) {
    return jsonTanpaCache({ error: 'ID peringatan wajib diisi.' }, { status: 400 });
  }
  const result = await prisma.peringatan.updateMany({
    where: { id: body.id, anggaran: { penggunaId: pengguna.id } }, data: { sudahDibaca: true },
  });
  if (!result.count) return jsonTanpaCache({ error: 'Peringatan tidak ditemukan.' }, { status: 404 });
  return jsonTanpaCache({ berhasil: true });
}
