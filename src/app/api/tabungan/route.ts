import { bacaJson, InputRequestError, jsonTanpaCache, originSesuai } from '@/lib/api-input';
import { adalahObjek } from '@/lib/auth-validation';
import { penggunaUntukApi } from '@/lib/api-user';
import { responsFiturNonaktif } from '@/lib/feature-gate';
import { prisma } from '@/lib/prisma';
import { validasiJumlah, validasiTanggal } from '@/lib/transaction-validation';

function serialisasi(target: {
  id: string; nama: string; nominalTarget: { toFixed: (digits?: number) => string };
  tenggat: Date | null;
  setoran: { id: string; tanggal: Date; nominal: { toFixed: (digits?: number) => string } }[];
}) {
  const terkumpul = target.setoran.reduce((total, item) => total + BigInt(item.nominal.toFixed(0)), 0n);
  return {
    id: target.id, nama: target.nama, nominalTarget: target.nominalTarget.toFixed(0),
    terkumpul: terkumpul.toString(), tenggat: target.tenggat?.toISOString().slice(0, 10) ?? null,
    setoran: target.setoran.map((item) => ({ id: item.id, tanggal: item.tanggal.toISOString().slice(0, 10), nominal: item.nominal.toFixed(0) })),
  };
}

export async function GET() {
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const ditolak = responsFiturNonaktif('target_tabungan', pengguna.paket);
  if (ditolak) return ditolak;
  const targets = await prisma.targetTabungan.findMany({
    where: { penggunaId: pengguna.id }, orderBy: [{ tenggat: 'asc' }, { dibuatPada: 'desc' }],
    select: { id: true, nama: true, nominalTarget: true, tenggat: true,
      setoran: { orderBy: [{ tanggal: 'desc' }, { id: 'desc' }], select: { id: true, tanggal: true, nominal: true } } },
  });
  return jsonTanpaCache({ target: targets.map(serialisasi) });
}

export async function POST(request: Request) {
  if (!originSesuai(request)) return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const ditolak = responsFiturNonaktif('target_tabungan', pengguna.paket);
  if (ditolak) return ditolak;
  let body: unknown;
  try { body = await bacaJson(request); } catch (error) {
    if (error instanceof InputRequestError) return jsonTanpaCache({ error: error.message }, { status: 400 });
    throw error;
  }
  if (!adalahObjek(body)) return jsonTanpaCache({ error: 'Body permintaan tidak valid.' }, { status: 400 });
  const nama = typeof body.nama === 'string' ? body.nama.trim() : '';
  const nominalTarget = validasiJumlah(body.nominalTarget);
  const tenggat = body.tenggat === '' || body.tenggat === null || body.tenggat === undefined ? null : validasiTanggal(body.tenggat);
  if (!nama || nama.length > 120 || !nominalTarget || (body.tenggat && !tenggat)) {
    return jsonTanpaCache({ error: 'Nama, nominal target, atau tenggat tidak valid.' }, { status: 400 });
  }
  const target = await prisma.targetTabungan.create({ data: { penggunaId: pengguna.id, nama, nominalTarget, tenggat }, select: { id: true } });
  return jsonTanpaCache({ id: target.id }, { status: 201 });
}

export async function DELETE(request: Request) {
  if (!originSesuai(request)) return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;
  const ditolak = responsFiturNonaktif('target_tabungan', pengguna.paket);
  if (ditolak) return ditolak;
  const id = new URL(request.url).searchParams.get('id')?.trim();
  if (!id) return jsonTanpaCache({ error: 'ID target wajib diisi.' }, { status: 400 });
  const result = await prisma.targetTabungan.deleteMany({ where: { id, penggunaId: pengguna.id } });
  if (!result.count) return jsonTanpaCache({ error: 'Target tidak ditemukan.' }, { status: 404 });
  return jsonTanpaCache({ berhasil: true });
}
