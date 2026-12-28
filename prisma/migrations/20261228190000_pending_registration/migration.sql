CREATE TABLE "pendaftaran_menunggu" (
    "id" TEXT NOT NULL,
    "nama" VARCHAR(120) NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "diajukan_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pendaftaran_menunggu_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "pendaftaran_menunggu_email_key" ON "pendaftaran_menunggu"("email");
