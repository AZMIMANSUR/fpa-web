import crypto from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { currentUserId, requireAuth } from '../auth/middleware.js';
import { forbidden } from '../lib/http.js';
import { decide, getFpaDetail, listFpa, markOpened, submitFpa } from './fpa.repo.js';

export const fpaRouter = Router();

// Format UUID umum (tidak membatasi versi, karena data lama bisa berasal dari generator lain)
const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'ID FPA tidak valid');

const listQuery = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  q: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).default(0),
});

/** Daftar FPA milik approver yang login, plus jumlah per status untuk tab filter. */
fpaRouter.get('/', requireAuth, async (req, res) => {
  const q = listQuery.parse(req.query);
  res.json(await listFpa({ userId: currentUserId(req), ...q }));
});

fpaRouter.get('/:id', requireAuth, async (req, res) => {
  const id = uuid.parse(req.params.id);
  res.json(await getFpaDetail(id, currentUserId(req)));
});

/** Dipanggil saat layar detail dibuka: approver tercatat "Sedang review". */
fpaRouter.post('/:id/open', requireAuth, async (req, res) => {
  const id = uuid.parse(req.params.id);
  await markOpened(id, currentUserId(req));
  res.status(204).end();
});

const approveBody = z.object({ notes: z.string().trim().max(1000).optional() });
const rejectBody = z.object({ notes: z.string().trim().min(1, 'Alasan penolakan wajib diisi').max(1000) });

fpaRouter.post('/:id/approve', requireAuth, async (req, res) => {
  const id = uuid.parse(req.params.id);
  const { notes } = approveBody.parse(req.body ?? {});
  await decide(id, currentUserId(req), 'APPROVE', notes || null);
  res.json(await getFpaDetail(id, currentUserId(req)));
});

fpaRouter.post('/:id/reject', requireAuth, async (req, res) => {
  const id = uuid.parse(req.params.id);
  const { notes } = rejectBody.parse(req.body ?? {});
  await decide(id, currentUserId(req), 'REJECT', notes);
  res.json(await getFpaDetail(id, currentUserId(req)));
});

/** Untuk sistem back-office: header X-Internal-Key harus sama dengan INTERNAL_API_KEY. */
function requireInternalKey(req: Request, _res: Response, next: NextFunction) {
  const expected = process.env.INTERNAL_API_KEY?.trim().replace(/^(['"])(.*)\1$/, '$2');
  const given = req.header('x-internal-key') ?? '';
  const ok =
    !!expected &&
    given.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!ok) return next(forbidden('Kunci internal tidak valid'));
  next();
}

/** Ajukan FPA ke approver (dipanggil saat FPA dibuat/diajukan ulang di back-office). */
fpaRouter.post('/:id/submit', requireInternalKey, async (req, res) => {
  const id = uuid.parse(req.params.id);
  res.json(await submitFpa(id));
});
