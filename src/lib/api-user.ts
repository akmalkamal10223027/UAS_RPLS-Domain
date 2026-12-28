import { jsonTanpaCache } from '@/lib/api-input';
import { ambilSesiAktif } from '@/lib/auth-session';

export async function penggunaUntukApi(): Promise<{ id: string; paket: string } | Response> {
  const sesi = await ambilSesiAktif();
  if (!sesi) {
    return jsonTanpaCache(
      { error: 'Sesi tidak valid. Silakan masuk lagi.' },
      { status: 401 },
    );
  }
  if (sesi.peran !== 'user') {
    return jsonTanpaCache({ error: 'Endpoint ini hanya tersedia untuk User.' }, { status: 403 });
  }
  return { id: sesi.id, paket: sesi.paket };
}
