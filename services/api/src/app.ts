import express, { type Express } from 'express';

/** Build the Express app without listening, so tests can start it on a random port. */
export function createApp(): Express {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  return app;
}
