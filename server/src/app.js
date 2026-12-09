import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { router } from './routes/index.js';
import { errorHandler, notFound } from './middleware/error.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // Render sits behind a proxy; needed for rate limiting by IP
  app.use(helmet()); // safe default security headers
  app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',') }));
  app.use(express.json({ limit: '100kb' }));
  app.use((req, res, next) => { req.body ??= {}; next(); });

  app.get('/api/health', (req, res) => res.json({ data: { status: 'ok' } }));
  app.use('/api', router);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
