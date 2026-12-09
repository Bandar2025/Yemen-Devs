// ==============================================================================
// Yemen Developers Community — Vercel Serverless Function Entrypoint (/api/*)
// Bundled by esbuild into api/index.js so Vercel runs pure ESM JavaScript without
// needing to compile TypeScript files or resolve extensionless src/* imports.
// ==============================================================================

import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createApiApp } from './apiApp';

dotenv.config();

let app: express.Express;

try {
  app = createApiApp();
} catch (bootErr) {
  console.error('[Vercel Serverless Boot Failure]', bootErr);

  // Failsafe express instance to return structured JSON errors instead of 500 crash
  app = express();
  app.use((req: Request, res: Response) => {
    res.status(500).json({
      ok: false,
      error: 'تعذر تهيئة خادم API على Vercel. يرجى التحقق من متغيرات البيئة.',
      details: bootErr instanceof Error ? bootErr.message : String(bootErr),
      path: req.originalUrl || req.url,
      timestamp: new Date().toISOString(),
    });
  });
}

// Global serverless error boundary
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : 'خطأ غير متوقع في الخادم';
  console.error('[Vercel Global Error]', message);
  if (!res.headersSent) {
    res.status(500).json({
      ok: false,
      error: message,
      path: req.originalUrl || req.url,
      timestamp: new Date().toISOString(),
    });
  }
});

// Export default Express app for Vercel Serverless Functions
export default app;
