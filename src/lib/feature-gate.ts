import { FiturOpsional, LABEL_FITUR, apakahFiturAktif, konfigurasiAktif } from '@/lib/product-config';
import { jsonTanpaCache } from '@/lib/api-input';

export function responsFiturNonaktif(fitur: FiturOpsional): Response | null {
  const config = konfigurasiAktif();
  if (apakahFiturAktif(config, fitur)) return null;
  return jsonTanpaCache(
    { error: `Fitur ${LABEL_FITUR[fitur]} tidak aktif pada paket ini.` },
    { status: 403 },
  );
}

export function fiturAktif(fitur: FiturOpsional): boolean {
  return apakahFiturAktif(konfigurasiAktif(), fitur);
}
