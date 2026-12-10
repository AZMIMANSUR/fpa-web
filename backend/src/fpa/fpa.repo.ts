import { config } from '../config.js';
import { pool, withTx } from '../db.js';
import { conflict, forbidden, notFound } from '../lib/http.js';

export type FpaStatus = 'pending' | 'approved' | 'rejected';
export type PoStatus = 'below' | 'above' | 'equal' | 'none';

const N = config.names;

/** Hanya spare part non-gudang yang ditampilkan dan dihitung di FPA. */
const NON_INTERNAL = 'COALESCE(d.is_internal_item, false) = false';

/** Ubah nama status (tabel status) menjadi kunci pending / approved / rejected. */
function statusCase(p: number, a: number, r: number) {
  return `CASE s.name WHEN $${p} THEN 'pending' WHEN $${a} THEN 'approved' WHEN $${r} THEN 'rejected' END`;
}

/** Total spare part (non-internal) dan biaya tambahan per FPA. */
const TOTALS_LATERAL = `
  CROSS JOIN LATERAL (
    SELECT COUNT(*)::int AS item_count,
           COALESCE(SUM(d.quantity), 0)::float8 AS pcs,
           COALESCE(SUM(d.quantity * d.price), 0)::float8 AS spare_parts
      FROM maintenance_details d
     WHERE d.maintenance_id = m.id AND ${NON_INTERNAL}) sp
  CROSS JOIN LATERAL (
    SELECT COUNT(*)::int AS fee_count, COALESCE(SUM(fe.amount), 0)::float8 AS fees
      FROM maintenance_fees fe
     WHERE fe.maintenance_id = m.id) f`;

/** Approver yang sudah membuka atau sudah bertindak, urut dari yang paling awal. */
const PEOPLE_LATERAL = `
  CROSS JOIN LATERAL (
    SELECT COALESCE(json_agg(json_build_object(
             'userId', u.id,
             'name', trim(u.first_name || ' ' || u.last_name),
             'initials', upper(left(u.first_name, 1) || left(u.last_name, 1)),
             'job', j.name,
             'action', ap.action,
             'openedAt', ap.opened_date,
             'actionAt', ap.action_date,
             'notes', ap.notes)
           ORDER BY ap.action_date NULLS LAST, ap.opened_date NULLS LAST), '[]'::json) AS people
      FROM maintenance_fpa_approvals ap
      JOIN users u ON u.id = ap.user_id
      LEFT JOIN jobs j ON j.id = u.job_id
     WHERE ap.maintenance_id = m.id
       AND (ap.action IS NOT NULL OR ap.opened_date IS NOT NULL)) pp`;

export interface ListParams {
  userId: string;
  status?: FpaStatus;
  q?: string;
  limit: number;
  offset: number;
}

export async function listFpa(p: ListParams) {
  const sql = `
    WITH base AS (
      SELECT m.id, m.fpa_code AS code, m.created_date AS "createdAt",
             ${statusCase(2, 3, 4)} AS status,
             a.police_no AS "policeNo", a.name AS "assetName",
             sp.item_count AS "itemCount", sp.pcs, sp.spare_parts AS "spareParts",
             f.fee_count AS "feeCount", f.fees,
             sp.spare_parts + f.fees AS "grandTotal",
             pp.people
        FROM maintenances m
        JOIN maintenance_fpa_approvals me ON me.maintenance_id = m.id AND me.user_id = $1
        LEFT JOIN status s ON s.id = m.fpa_status_id
        LEFT JOIN assets a ON a.id = m.asset_id
        ${TOTALS_LATERAL}
        ${PEOPLE_LATERAL}
       WHERE m.fpa_code IS NOT NULL
         AND sp.item_count > 0
         AND s.name IN ($2, $3, $4)
         AND ($5::text IS NULL
              OR m.fpa_code ILIKE '%' || $5 || '%'
              OR a.police_no ILIKE '%' || $5 || '%'
              OR EXISTS (SELECT 1 FROM maintenance_details d
                           JOIN items i ON i.id = d.item_id
                          WHERE d.maintenance_id = m.id AND ${NON_INTERNAL}
                            AND (i.name ILIKE '%' || $5 || '%' OR i.part_number ILIKE '%' || $5 || '%')))
    )
    SELECT
      (SELECT json_build_object(
                'all', COUNT(*),
                'pending', COUNT(*) FILTER (WHERE status = 'pending'),
                'approved', COUNT(*) FILTER (WHERE status = 'approved'),
                'rejected', COUNT(*) FILTER (WHERE status = 'rejected'))
         FROM base) AS counts,
      COALESCE((SELECT json_agg(b ORDER BY b."createdAt" DESC)
                  FROM (SELECT * FROM base
                         WHERE $6::text IS NULL OR status = $6
                         ORDER BY "createdAt" DESC
                         LIMIT $7 OFFSET $8) b), '[]'::json) AS rows`;
  const r = await pool.query(sql, [
    p.userId,
    N.statusPending,
    N.statusApproved,
    N.statusRejected,
    p.q?.trim() || null,
    p.status ?? null,
    p.limit,
    p.offset,
  ]);
  return { counts: r.rows[0].counts, items: r.rows[0].rows };
}

interface ItemRow {
  id: string;
  name: string;
  partNumber: string | null;
  quantity: number;
  uom: string | null;
  price: number;
  poPrice: number | null;
}

function poStatus(price: number, poPrice: number | null): PoStatus {
  if (poPrice === null) return 'none';
  if (price < poPrice) return 'below';
  if (price > poPrice) return 'above';
  return 'equal';
}

/** Harga PO: dari PO terbaru item tsb (default) atau dari maintenance_details.reference_price. */
const PO_PRICE_FROM_REFERENCE = (process.env.FPA_PO_PRICE_SOURCE ?? '').trim().toLowerCase() === 'reference';

async function getItems(maintenanceId: string) {
  const poPriceSql = PO_PRICE_FROM_REFERENCE
    ? `NULLIF(d.reference_price, 0)::float8`
    : `(SELECT pd.price::float8
          FROM po_details pd JOIN po p ON p.id = pd.po_id
         WHERE pd.item_id = d.item_id
         ORDER BY p.po_date DESC
         LIMIT 1)`;
  const r = await pool.query<ItemRow>(
    `SELECT d.id, i.name, i.part_number AS "partNumber",
            COALESCE(d.quantity, 0)::float8 AS quantity, u.code AS uom,
            COALESCE(d.price, 0)::float8 AS price,
            ${poPriceSql} AS "poPrice"
       FROM maintenance_details d
       JOIN items i ON i.id = d.item_id
       LEFT JOIN uoms u ON u.id = d.uom_id
      WHERE d.maintenance_id = $1 AND ${NON_INTERNAL}
      ORDER BY d.created_date, i.name`,
    [maintenanceId],
  );
  return r.rows.map((it) => ({
    ...it,
    total: it.quantity * it.price,
    poTotal: it.poPrice === null ? null : it.quantity * it.poPrice,
    diffPerUnit: it.poPrice === null ? null : it.price - it.poPrice,
    poStatus: poStatus(it.price, it.poPrice),
  }));
}

type Item = Awaited<ReturnType<typeof getItems>>[number];

/** Ringkasan perbandingan PO: selisih hanya dari item yang punya harga PO. */
function poSummary(items: Item[]) {
  const withPo = items.filter((i) => i.poPrice !== null);
  const maintenanceWithPo = withPo.reduce((s, i) => s + i.total, 0);
  const poTotal = withPo.reduce((s, i) => s + (i.poTotal ?? 0), 0);
  const count = (st: PoStatus) => items.filter((i) => i.poStatus === st).length;
  return {
    maintenanceWithPo,
    poTotal,
    diff: maintenanceWithPo - poTotal,
    below: count('below'),
    above: count('above'),
    equal: count('equal'),
    none: count('none'),
  };
}

interface Person {
  userId: string;
  name: string;
  initials: string;
  job: string | null;
  action: 'APPROVE' | 'REJECT' | null;
  openedAt: string | null;
  actionAt: string | null;
  notes: string | null;
}

/** Satu approver yang ditampilkan: yang memutuskan, atau yang terakhir membuka FPA. */
function displayedApprover(people: Person[]) {
  const decider = people.find((p) => p.action !== null);
  if (decider) {
    return { ...decider, state: decider.action === 'APPROVE' ? 'approved' : 'rejected' } as const;
  }
  const opened = people
    .filter((p) => p.openedAt)
    .sort((a, b) => String(b.openedAt).localeCompare(String(a.openedAt)))[0];
  return opened ? ({ ...opened, state: 'reviewing' } as const) : null;
}

export async function getFpaDetail(maintenanceId: string, userId: string) {
  const head = await pool.query(
    `SELECT m.id, m.fpa_code AS code, ${statusCase(3, 4, 5)} AS status,
            a.police_no AS "policeNo", a.name AS "assetName",
            pl.name AS "poolName", m.in_date AS "inDate",
            sp.item_count AS "itemCount", sp.pcs, sp.spare_parts AS "spareParts",
            f.fee_count AS "feeCount", f.fees AS "feesTotal", sp.spare_parts + f.fees AS "grandTotal",
            me.action AS "myAction",
            pp.people
       FROM maintenances m
       JOIN maintenance_fpa_approvals me ON me.maintenance_id = m.id AND me.user_id = $2
       LEFT JOIN status s ON s.id = m.fpa_status_id
       LEFT JOIN assets a ON a.id = m.asset_id
       LEFT JOIN pools pl ON pl.id = COALESCE(m.pool_id, m.location_id)
       ${TOTALS_LATERAL}
       ${PEOPLE_LATERAL}
      WHERE m.id = $1 AND m.fpa_code IS NOT NULL`,
    [maintenanceId, userId, N.statusPending, N.statusApproved, N.statusRejected],
  );
  const h = head.rows[0];
  if (!h) throw notFound('FPA tidak ditemukan atau Anda bukan approver FPA ini');

  const [items, fees] = await Promise.all([
    getItems(maintenanceId),
    pool.query<{ id: string; description: string | null; amount: number }>(
      `SELECT id, description, COALESCE(amount, 0)::float8 AS amount
         FROM maintenance_fees WHERE maintenance_id = $1
        ORDER BY created_date`,
      [maintenanceId],
    ),
  ]);

  const { people, myAction, ...rest } = h;
  return {
    ...rest,
    approver: displayedApprover(people as Person[]),
    canAct: h.status === 'pending' && myAction === null,
    poSummary: poSummary(items),
    items,
    fees: fees.rows,
  };
}

export async function markOpened(maintenanceId: string, userId: string) {
  await pool.query(
    `UPDATE maintenance_fpa_approvals
        SET opened_date = now(), modified_by = $2, modified_date = now()
      WHERE maintenance_id = $1 AND user_id = $2 AND opened_date IS NULL`,
    [maintenanceId, userId],
  );
}

/**
 * Setujui / tolak. Cukup satu approver: status FPA hanya berubah jika masih Pending,
 * jadi jika dua approver menekan bersamaan, yang kedua mendapat 409.
 */
export async function decide(maintenanceId: string, userId: string, action: 'APPROVE' | 'REJECT', notes: string | null) {
  return withTx(async (db) => {
    const mine = await db.query(
      'SELECT id FROM maintenance_fpa_approvals WHERE maintenance_id = $1 AND user_id = $2',
      [maintenanceId, userId],
    );
    if (!mine.rowCount) throw forbidden('Anda bukan approver FPA ini');

    const updated = await db.query(
      `UPDATE maintenances
          SET fpa_status_id = (SELECT id FROM status WHERE name = $3 ORDER BY id LIMIT 1),
              modified_by = $2, modified_date = now()
        WHERE id = $1
          AND fpa_status_id = (SELECT id FROM status WHERE name = $4 ORDER BY id LIMIT 1)
        RETURNING id`,
      [maintenanceId, userId, action === 'APPROVE' ? N.statusApproved : N.statusRejected, N.statusPending],
    );
    if (!updated.rowCount) throw conflict('already_decided', 'FPA ini sudah diproses oleh approver lain');

    await db.query(
      `UPDATE maintenance_fpa_approvals
          SET action = $3, action_date = now(), notes = $4,
              opened_date = COALESCE(opened_date, now()),
              modified_by = $2, modified_date = now()
        WHERE maintenance_id = $1 AND user_id = $2`,
      [maintenanceId, userId, action, notes],
    );
  });
}

/**
 * Ajukan (atau ajukan ulang) FPA: status menjadi Pending dan daftar approver
 * diisi semua user yang punya akses persetujuan. Dipanggil oleh sistem back-office.
 */
export async function submitFpa(maintenanceId: string) {
  return withTx(async (db) => {
    const m = await db.query<{ status: string | null }>(
      `SELECT s.name AS status FROM maintenances m
         LEFT JOIN status s ON s.id = m.fpa_status_id
        WHERE m.id = $1 AND m.fpa_code IS NOT NULL
        FOR UPDATE OF m`,
      [maintenanceId],
    );
    if (!m.rowCount) throw notFound('FPA tidak ditemukan (fpa_code kosong?)');
    const current = m.rows[0].status;
    if (current === N.statusPending) throw conflict('already_pending', 'FPA sudah dalam status Pending');
    if (current === N.statusApproved) throw conflict('already_approved', 'FPA sudah disetujui');

    await db.query(
      `UPDATE maintenances
          SET fpa_status_id = (SELECT id FROM status WHERE name = $2 ORDER BY id LIMIT 1), modified_date = now()
        WHERE id = $1`,
      [maintenanceId, N.statusPending],
    );
    // Ajukan ulang setelah ditolak: keputusan sebelumnya dikosongkan
    const r = await db.query(
      `INSERT INTO maintenance_fpa_approvals (maintenance_id, user_id)
       SELECT DISTINCT $1::uuid, ur.user_id
         FROM user_roles ur
         JOIN users u ON u.id = ur.user_id AND (u.end_date IS NULL OR u.end_date >= CURRENT_DATE)
         JOIN role_page_permissions rpp ON rpp.role_id = ur.role_id AND rpp.is_access
         JOIN page_permissions pp ON pp.id = rpp.page_permission_id
         JOIN pages pg ON pg.id = pp.page_id AND pg.name = $2
         JOIN permissions pm ON pm.id = pp.permission_id AND pm.name = $3
       ON CONFLICT (maintenance_id, user_id) DO UPDATE
          SET opened_date = NULL, action = NULL, action_date = NULL, notes = NULL, modified_date = now()
       RETURNING user_id`,
      [maintenanceId, N.approvalPage, N.approvalPermission],
    );
    if (!r.rowCount) throw conflict('no_approver', 'Belum ada user dengan akses persetujuan FPA');
    return { approverCount: r.rowCount };
  });
}
