import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Build the Express app (no listen), so tests can start it on a random port. */
export function createApp({ staticDir = path.join(root, 'dist') } = {}) {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Serve the built frontend (production / Docker). In dev, Vite serves it.
  app.use(express.static(staticDir));

  return app;
}
