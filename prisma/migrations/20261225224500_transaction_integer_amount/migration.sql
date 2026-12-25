ALTER TABLE "transaksi"
ADD CONSTRAINT "transaksi_jumlah_integer_check"
CHECK ("jumlah" = trunc("jumlah"));
