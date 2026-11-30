// ==============================================================================
// Yemen Developers Community — Express BFF & Vite Server (Port 3000)
// Mounts the shared Express API app plus Vite dev middleware (dev) or dist/ (prod).
// ==============================================================================

import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createApiApp } from './src/apiApp';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

export async function createAppServer() {
  const app = createApiApp();

  // ── Vite dev middleware vs static production dist/ ──
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      try {
        const templatePath = path.resolve(import.meta.dirname, 'index.html');
        const rawHtml = fs.readFileSync(templatePath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  }

  return app;
}

const isEntryModule =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isEntryModule) {
  createAppServer()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(
          `[Yemen Devs] Server running on http://0.0.0.0:${PORT} (mode: ${process.env.VITE_APP_MODE === 'production' ? 'production' : 'demo'})`,
        );
      });
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
