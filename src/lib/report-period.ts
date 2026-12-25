import { validasiTanggal } from '@/lib/transaction-validation';

export type RentangLaporan = {
  mulai: Date;
  sebelumAkhir: Date;
  kode: string;
};

type HasilRentang =
  | { rentang: RentangLaporan; error: null }
  | { rentang: null; error: string };

function bulanJakarta(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}`;
}

export function rentangDariBulan(value: string): RentangLaporan | null {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/u.test(value)) return null;
  const [year, month] = value.split('-').map(Number);
  if (year < 1) return null;
  const mulai = new Date(0);
  mulai.setUTCHours(0, 0, 0, 0);
  mulai.setUTCFullYear(year, month - 1, 1);
  const sebelumAkhir = new Date(mulai);
  sebelumAkhir.setUTCMonth(sebelumAkhir.getUTCMonth() + 1);
  return {
    mulai,
    sebelumAkhir,
    kode: value,
  };
}

export function rentangDariParameter(params: URLSearchParams): HasilRentang {
  const adaBulan = params.has('bulan');
  const adaDari = params.has('dari');
  const adaHingga = params.has('hingga');
  const bulan = params.get('bulan');
  const dari = params.get('dari');
  const hingga = params.get('hingga');

  if (adaBulan && (adaDari || adaHingga)) {
    return { rentang: null, error: 'Pilih bulan atau rentang tanggal, jangan keduanya.' };
  }
  if (adaBulan) {
    const rentang = rentangDariBulan(bulan ?? '');
    return rentang
      ? { rentang, error: null }
      : { rentang: null, error: 'Bulan harus berformat YYYY-MM.' };
  }
  if (adaDari || adaHingga) {
    const mulai = validasiTanggal(dari);
    const tanggalAkhir = validasiTanggal(hingga);
    if (!mulai || !tanggalAkhir || mulai > tanggalAkhir) {
      return { rentang: null, error: 'Rentang tanggal tidak valid.' };
    }
    const sebelumAkhir = new Date(tanggalAkhir);
    sebelumAkhir.setUTCDate(sebelumAkhir.getUTCDate() + 1);
    return {
      rentang: {
        mulai,
        sebelumAkhir,
        kode: `${dari}_${hingga}`,
      },
      error: null,
    };
  }

  const rentang = rentangDariBulan(bulanJakarta());
  if (!rentang) throw new Error('Bulan lokal tidak dapat ditentukan.');
  return { rentang, error: null };
}
