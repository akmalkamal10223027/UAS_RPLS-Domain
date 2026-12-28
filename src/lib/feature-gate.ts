import { FiturOpsional, LABEL_FITUR, apakahFiturAktif, konfigurasiAktif, konfigurasiUntukPaket } from '@/lib/product-config';
import { jsonTanpaCache } from '@/lib/api-input';

export function responsFiturNonaktif(fitur: FiturOpsional, paket?: string): Response | null {
  const config = paket ? konfigurasiUntukPaket(paket) : konfigurasiAktif();
  if (apakahFiturAktif(config, fitur)) return null;
  return jsonTanpaCache(
    { error: `Fitur ${LABEL_FITUR[fitur]} tidak aktif pada paket ini.` },
    { status: 403 },
  );
}

export function fiturAktif(fitur: FiturOpsional, paket?: string): boolean {
  return apakahFiturAktif(paket ? konfigurasiUntukPaket(paket) : konfigurasiAktif(), fitur);
}
