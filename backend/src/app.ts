import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { authRouter } from './auth/auth.routes.js';
import { config } from './config.js';
import { pool } from './db.js';
import { fpaRouter } from './fpa/fpa.routes.js';
import { errorHandler, notFound } from './lib/http.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',') }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  });

  app.use('/auth', authRouter);
  app.use('/fpa', fpaRouter);

  app.use((_req, _res, next) => next(notFound('Endpoint tidak ditemukan')));
  app.use(errorHandler);
  return app;
}
