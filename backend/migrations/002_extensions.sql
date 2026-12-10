-- Extension yang dipakai trigger log transaksi (tf_transaction_log_other_db memakai dblink
-- untuk menulis ke database balrich_logs). Dipasang hanya jika belum ada.
-- Butuh hak superuser; jika tidak punya, migrasi tetap lanjut dan menampilkan NOTICE.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'dblink') THEN
    BEGIN
      CREATE EXTENSION dblink;
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE NOTICE 'Tidak punya hak memasang extension dblink. Jalankan sebagai superuser: CREATE EXTENSION dblink;';
    END;
  END IF;
END
$$;
