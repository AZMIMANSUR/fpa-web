-- Data master untuk persetujuan FPA. Nama harus sama dengan config (FPA_STATUS_*, FPA_APPROVAL_*).
INSERT INTO public.status (name, color)
SELECT v.name, v.color
  FROM (VALUES ('FPA Pending', 'orange'), ('FPA Disetujui', 'blue'), ('FPA Ditolak', 'red')) AS v(name, color)
 WHERE NOT EXISTS (SELECT 1 FROM public.status s WHERE s.name = v.name);

INSERT INTO public.pages (name) VALUES ('Persetujuan Spare Part') ON CONFLICT (name) DO NOTHING;
INSERT INTO public.permissions (name) VALUES ('Approve') ON CONFLICT (name) DO NOTHING;

INSERT INTO public.page_permissions (page_id, permission_id)
SELECT pg.id, pm.id
  FROM public.pages pg, public.permissions pm
 WHERE pg.name = 'Persetujuan Spare Part' AND pm.name = 'Approve'
   AND NOT EXISTS (SELECT 1 FROM public.page_permissions pp
                    WHERE pp.page_id = pg.id AND pp.permission_id = pm.id);

-- Langkah manual: beri akses ke role approver, contoh:
-- INSERT INTO public.role_page_permissions (role_id, page_permission_id, is_access)
-- SELECT r.id, pp.id, true
--   FROM public.roles r
--   JOIN public.page_permissions pp ON true
--   JOIN public.pages pg ON pg.id = pp.page_id AND pg.name = 'Persetujuan Spare Part'
--   JOIN public.permissions pm ON pm.id = pp.permission_id AND pm.name = 'Approve'
--  WHERE r.name = 'Kepala Bengkel';
