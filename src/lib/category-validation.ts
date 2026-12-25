export function validasiNamaKategori(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (/[\u0000-\u001f\u007f]/u.test(value)) return null;
  const nama = value.trim();
  if (
    nama.length < 1 ||
    nama.length > 40
  ) {
    return null;
  }
  return nama;
}
