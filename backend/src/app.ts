import express from 'express';
import cors from 'cors';
import { apiRouter } from './routes';
import { manejarErrores } from './middleware/error';

export function crearApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
  app.get('/api/health', (_req, res) => res.json({ estado: 'ok', sistema: 'SITBI' }));
  app.use('/api/v1', apiRouter);
  app.use(manejarErrores);
  return app;
}
