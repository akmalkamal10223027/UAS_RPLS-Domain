CREATE UNIQUE INDEX "kategori_pemilik_nama_jenis_lower_key"
ON "kategori" (COALESCE("pengguna_id", ''), lower("nama"), "jenis");
