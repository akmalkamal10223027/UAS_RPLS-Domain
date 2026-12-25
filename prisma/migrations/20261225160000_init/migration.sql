-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "paket" AS ENUM ('GRATIS', 'STANDAR', 'PLATINUM');

-- CreateEnum
CREATE TYPE "jenis_transaksi" AS ENUM ('PEMASUKAN', 'PENGELUARAN');

-- CreateTable
CREATE TABLE "admin" (
    "id" TEXT NOT NULL,
    "nama" VARCHAR(120) NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "akses_email" (
    "id" TEXT NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "paket" "paket" NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "tanggal_diberikan" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "admin_id" TEXT NOT NULL,

    CONSTRAINT "akses_email_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengguna" (
    "id" TEXT NOT NULL,
    "nama" VARCHAR(120) NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengguna_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kategori" (
    "id" TEXT NOT NULL,
    "nama" VARCHAR(80) NOT NULL,
    "jenis" "jenis_transaksi" NOT NULL,
    "pengguna_id" TEXT,

    CONSTRAINT "kategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaksi" (
    "id" TEXT NOT NULL,
    "pengguna_id" TEXT NOT NULL,
    "kategori_id" TEXT NOT NULL,
    "jenis" "jenis_transaksi" NOT NULL,
    "jumlah" DECIMAL(14,2) NOT NULL,
    "tanggal" DATE NOT NULL,
    "catatan" VARCHAR(500),
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "transaksi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anggaran" (
    "id" TEXT NOT NULL,
    "pengguna_id" TEXT NOT NULL,
    "kategori_id" TEXT NOT NULL,
    "bulan" SMALLINT NOT NULL,
    "tahun" SMALLINT NOT NULL,
    "batas_nominal" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "anggaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "peringatan" (
    "id" TEXT NOT NULL,
    "anggaran_id" TEXT NOT NULL,
    "ambang_persen" SMALLINT NOT NULL,
    "tanggal_muncul" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sudah_dibaca" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "peringatan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "target_tabungan" (
    "id" TEXT NOT NULL,
    "pengguna_id" TEXT NOT NULL,
    "nama" VARCHAR(120) NOT NULL,
    "nominal_target" DECIMAL(14,2) NOT NULL,
    "tenggat" DATE,
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "target_tabungan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "setoran_tabungan" (
    "id" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "tanggal" DATE NOT NULL,
    "nominal" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "setoran_tabungan_pkey" PRIMARY KEY ("id")
);

-- Batasan nominal dan periode ikut ditegakkan oleh PostgreSQL agar selalu
-- berlaku untuk seluruh writer, termasuk seed atau akses di luar aplikasi.
ALTER TABLE "transaksi" ADD CONSTRAINT "transaksi_jumlah_positive_check" CHECK ("jumlah" > 0);
ALTER TABLE "anggaran" ADD CONSTRAINT "anggaran_bulan_valid_check" CHECK ("bulan" BETWEEN 1 AND 12);
ALTER TABLE "anggaran" ADD CONSTRAINT "anggaran_batas_nominal_positive_check" CHECK ("batas_nominal" > 0);
ALTER TABLE "peringatan" ADD CONSTRAINT "peringatan_ambang_valid_check" CHECK ("ambang_persen" IN (80, 100));
ALTER TABLE "target_tabungan" ADD CONSTRAINT "target_tabungan_nominal_positive_check" CHECK ("nominal_target" > 0);
ALTER TABLE "setoran_tabungan" ADD CONSTRAINT "setoran_tabungan_nominal_positive_check" CHECK ("nominal" > 0);

-- CreateIndex
CREATE UNIQUE INDEX "admin_email_key" ON "admin"("email");

-- CreateIndex
CREATE UNIQUE INDEX "akses_email_email_key" ON "akses_email"("email");

-- CreateIndex
CREATE INDEX "akses_email_admin_id_idx" ON "akses_email"("admin_id");

-- CreateIndex
CREATE INDEX "akses_email_aktif_paket_idx" ON "akses_email"("aktif", "paket");

-- CreateIndex
CREATE UNIQUE INDEX "pengguna_email_key" ON "pengguna"("email");

-- CreateIndex
CREATE INDEX "kategori_jenis_idx" ON "kategori"("jenis");

-- CreateIndex
CREATE UNIQUE INDEX "kategori_pengguna_id_nama_jenis_key" ON "kategori"("pengguna_id", "nama", "jenis");

-- PostgreSQL menganggap NULL berbeda pada indeks unik biasa. Indeks parsial ini
-- memastikan setiap kategori bawaan hanya dimasukkan sekali per nama dan jenis.
CREATE UNIQUE INDEX "kategori_bawaan_nama_jenis_key" ON "kategori"("nama", "jenis") WHERE "pengguna_id" IS NULL;

-- CreateIndex
CREATE INDEX "transaksi_pengguna_id_tanggal_idx" ON "transaksi"("pengguna_id", "tanggal" DESC);

-- CreateIndex
CREATE INDEX "transaksi_pengguna_id_kategori_id_tanggal_idx" ON "transaksi"("pengguna_id", "kategori_id", "tanggal");

-- CreateIndex
CREATE INDEX "anggaran_pengguna_id_tahun_bulan_idx" ON "anggaran"("pengguna_id", "tahun", "bulan");

-- CreateIndex
CREATE UNIQUE INDEX "anggaran_pengguna_id_kategori_id_bulan_tahun_key" ON "anggaran"("pengguna_id", "kategori_id", "bulan", "tahun");

-- CreateIndex
CREATE INDEX "peringatan_sudah_dibaca_tanggal_muncul_idx" ON "peringatan"("sudah_dibaca", "tanggal_muncul" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "peringatan_anggaran_id_ambang_persen_key" ON "peringatan"("anggaran_id", "ambang_persen");

-- CreateIndex
CREATE INDEX "target_tabungan_pengguna_id_tenggat_idx" ON "target_tabungan"("pengguna_id", "tenggat");

-- CreateIndex
CREATE INDEX "setoran_tabungan_target_id_tanggal_idx" ON "setoran_tabungan"("target_id", "tanggal" DESC);

-- AddForeignKey
ALTER TABLE "akses_email" ADD CONSTRAINT "akses_email_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengguna" ADD CONSTRAINT "pengguna_email_fkey" FOREIGN KEY ("email") REFERENCES "akses_email"("email") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kategori" ADD CONSTRAINT "kategori_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaksi" ADD CONSTRAINT "transaksi_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaksi" ADD CONSTRAINT "transaksi_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "kategori"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anggaran" ADD CONSTRAINT "anggaran_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anggaran" ADD CONSTRAINT "anggaran_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "kategori"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "peringatan" ADD CONSTRAINT "peringatan_anggaran_id_fkey" FOREIGN KEY ("anggaran_id") REFERENCES "anggaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "target_tabungan" ADD CONSTRAINT "target_tabungan_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setoran_tabungan" ADD CONSTRAINT "setoran_tabungan_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "target_tabungan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

