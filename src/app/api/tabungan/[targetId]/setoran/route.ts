import { bacaJson, InputRequestError, jsonTanpaCache, originSesuai } from '@/lib/api-input';
import { adalahObjek } from '@/lib/auth-validation';
import { penggunaUntukApi } from '@/lib/api-user';
import { responsFiturNonaktif } from '@/lib/feature-gate';
import { prisma } from '@/lib/prisma';
import { validasiJumlah, validasiTanggal } from '@/lib/transaction-validation';

export async function POST(request: Request, context: RouteContext<'/api/tabungan/[targetId]/setoran'>) {
  if (!originSesuai(request)) return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const ditolak = responsFiturNonaktif('target_tabungan', pengguna.paket);
  if (ditolak) return ditolak;
  const { targetId } = await context.params;
  let body: unknown;
  try { body = await bacaJson(request); } catch (error) {
    if (error instanceof InputRequestError) return jsonTanpaCache({ error: error.message }, { status: 400 });
    throw error;
  }
  if (!adalahObjek(body)) return jsonTanpaCache({ error: 'Body permintaan tidak valid.' }, { status: 400 });
  const nominal = validasiJumlah(body.nominal);
  const tanggal = validasiTanggal(body.tanggal);
  if (!nominal || !tanggal) return jsonTanpaCache({ error: 'Nominal dan tanggal setoran harus valid.' }, { status: 400 });
  const target = await prisma.targetTabungan.findFirst({ where: { id: targetId, penggunaId: pengguna.id }, select: { id: true } });
  if (!target) return jsonTanpaCache({ error: 'Target tidak ditemukan.' }, { status: 404 });
  const setoran = await prisma.setoranTabungan.create({ data: { targetId, nominal, tanggal }, select: { id: true } });
  return jsonTanpaCache({ id: setoran.id }, { status: 201 });
}
