import { penggunaUntukApi } from '@/lib/api-user';
import { jsonTanpaCache } from '@/lib/api-input';
import { ringkasanKeuangan } from '@/lib/transaction-summary';

export async function GET() {
  const pengguna = await penggunaUntukApi();
  if (pengguna instanceof Response) return pengguna;

  const { saldo, totalPemasukan, totalPengeluaran } = await ringkasanKeuangan(pengguna.id);
  return jsonTanpaCache({ saldo, totalPemasukan, totalPengeluaran });
}
