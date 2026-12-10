-- Persetujuan FPA: satu baris per approver per FPA (maintenances)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.maintenance_fpa_approvals (
  id             uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  maintenance_id uuid NOT NULL REFERENCES public.maintenances(id),
  user_id        uuid NOT NULL REFERENCES public.users(id),
  opened_date    timestamp,            -- pertama kali membuka detail FPA
  action         varchar(10),          -- NULL, 'APPROVE', 'REJECT'
  action_date    timestamp,
  notes          text,                 -- catatan setuju / alasan tolak
  created_by     uuid,
  created_date   timestamp DEFAULT now(),
  modified_by    uuid,
  modified_date  timestamp,
  CONSTRAINT maintenance_fpa_approvals_uq UNIQUE (maintenance_id, user_id),
  CONSTRAINT maintenance_fpa_approvals_action_chk CHECK (action IN ('APPROVE', 'REJECT'))
);

CREATE INDEX IF NOT EXISTS maintenance_fpa_approvals_user_idx
  ON public.maintenance_fpa_approvals (user_id);

-- Status FPA dipisah dari maintenances.status_id (status alur maintenance)
ALTER TABLE public.maintenances
  ADD COLUMN IF NOT EXISTS fpa_status_id uuid REFERENCES public.status(id);

CREATE INDEX IF NOT EXISTS maintenances_fpa_status_idx
  ON public.maintenances (fpa_status_id) WHERE fpa_code IS NOT NULL;
