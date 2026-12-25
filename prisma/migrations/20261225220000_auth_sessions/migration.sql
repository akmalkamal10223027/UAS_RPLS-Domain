-- CreateTable
CREATE TABLE "sesi" (
    "id" TEXT NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "pengguna_id" TEXT,
    "admin_id" TEXT,
    "berakhir_pada" TIMESTAMPTZ(3) NOT NULL,
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesi_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "sesi_satu_pemilik_check" CHECK (("pengguna_id" IS NULL) <> ("admin_id" IS NULL))
);

-- CreateIndex
CREATE UNIQUE INDEX "sesi_token_hash_key" ON "sesi"("token_hash");
CREATE INDEX "sesi_pengguna_id_idx" ON "sesi"("pengguna_id");
CREATE INDEX "sesi_admin_id_idx" ON "sesi"("admin_id");
CREATE INDEX "sesi_berakhir_pada_idx" ON "sesi"("berakhir_pada");

-- AddForeignKey
ALTER TABLE "sesi" ADD CONSTRAINT "sesi_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sesi" ADD CONSTRAINT "sesi_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;
