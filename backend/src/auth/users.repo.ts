import { config } from '../config.js';
import { pool } from '../db.js';

export interface UserRow {
  id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  job: string | null;
}

export function initials(first: string, last: string): string {
  return `${first.trim().charAt(0)}${last.trim().charAt(0)}`.toUpperCase();
}

export function publicUser(u: UserRow) {
  return {
    id: u.id,
    name: `${u.first_name} ${u.last_name}`.trim(),
    initials: initials(u.first_name, u.last_name),
    job: u.job,
    email: u.email,
    phone: u.phone,
  };
}

/**
 * Cari user aktif (end_date kosong / belum lewat) dengan email yang sama
 * dengan akun Supabase. Dibandingkan tanpa beda huruf besar/kecil dan spasi.
 */
export async function findActiveUsersByEmail(email: string): Promise<UserRow[]> {
  const r = await pool.query<UserRow>(
    `SELECT u.id, u.first_name, u.last_name, u.phone, u.email, j.name AS job
       FROM users u
       LEFT JOIN jobs j ON j.id = u.job_id
      WHERE lower(trim(u.email)) = lower(trim($1))
        AND (u.end_date IS NULL OR u.end_date >= CURRENT_DATE)
      LIMIT 2`,
    [email],
  );
  return r.rows;
}

/**
 * User boleh memakai aplikasi persetujuan jika salah satu role-nya punya akses
 * ke page "Persetujuan Spare Part" dengan permission "Approve".
 */
export async function isFpaApprover(userId: string): Promise<boolean> {
  const r = await pool.query(
    `SELECT 1
       FROM user_roles ur
       JOIN role_page_permissions rpp ON rpp.role_id = ur.role_id AND rpp.is_access
       JOIN page_permissions pp ON pp.id = rpp.page_permission_id
       JOIN pages pg ON pg.id = pp.page_id AND pg.name = $2
       JOIN permissions pm ON pm.id = pp.permission_id AND pm.name = $3
      WHERE ur.user_id = $1
      LIMIT 1`,
    [userId, config.names.approvalPage, config.names.approvalPermission],
  );
  return (r.rowCount ?? 0) > 0;
}
