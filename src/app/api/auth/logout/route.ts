import { jsonTanpaCache, originSesuai } from '@/lib/api-input';
import { hapusSesiSaatIni } from '@/lib/auth-session';

export async function POST(request: Request) {
  if (!originSesuai(request)) {
    return jsonTanpaCache({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }
  await hapusSesiSaatIni();
  return jsonTanpaCache({ berhasil: true });
}
