// ==============================================================================
// Yemen Developers Community — Express BFF & Vite Server (Port 3000)
// Handles Supabase Auth & Storage server-side, issues HttpOnly cookies, enforces
// rate limits, validates magic bytes + sharp EXIF-stripped WebP avatars,
// and serves the React SPA.
// ==============================================================================

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { createServer as createViteServer } from 'vite';
import {
  changeEmailSchema,
  changePasswordSchema,
  detectImageMimeFromMagicBytes,
  loginSchema,
  MAX_AVATAR_BYTES,
  profileUpdateSchema,
  registerSchema,
  resetConfirmSchema,
  resetRequestSchema,
  verifyEmailSchema,
} from './src/layers/10-validation';
import { createServerContainer } from './src/serverCompositionRoot';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const SESSION_COOKIE = 'yd_session';
const REFRESH_COOKIE = 'yd_refresh';
const IP_HASH_SALT =
  process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || 'ydc_local_salt_v2';

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function hashIp(ip: string | undefined): string {
  return crypto
    .createHash('sha256')
    .update(`${IP_HASH_SALT}:${ip || 'unknown'}`)
    .digest('hex')
    .slice(0, 32);
}

function setSessionCookies(
  req: Request,
  res: Response,
  accessToken: string,
  refreshToken: string,
): void {
  const secure = isHttpsRequest(req);
  res.cookie(SESSION_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 3600 * 1000,
    secure,
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    sameSite: 'strict',
    path: '/api/auth/refresh',
    maxAge: 604800 * 1000,
    secure,
  });
}

function clearSessionCookies(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  res.clearCookie(SESSION_COOKIE, { path: '/', httpOnly: true, sameSite: 'lax', secure });
  res.clearCookie(REFRESH_COOKIE, {
    path: '/api/auth/refresh',
    httpOnly: true,
    sameSite: 'strict',
    secure,
  });
}

interface RateBucket {
  count: number;
  resetAt: number;
}

class MemoryRateLimiter {
  private readonly buckets = new Map<string, RateBucket>();

  consume(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();
    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }
    if (existing.count >= limit) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }
    existing.count += 1;
    return { allowed: true, retryAfterSec: 0 };
  }
}

export async function createAppServer() {
  const container = createServerContainer();
  const app = express();
  const rateLimiter = new MemoryRateLimiter();

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_AVATAR_BYTES },
  });

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  function enforceAuthIpAndEmailRateLimit(
    scope: string,
    req: Request,
    res: Response,
  ): boolean {
    const ipKey = `${scope}:ip:${hashIp(req.ip)}`;
    const ipCheck = rateLimiter.consume(ipKey, 5, 60_000);
    if (!ipCheck.allowed) {
      res.setHeader('Retry-After', String(ipCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'تم تجاوز الحد المسموح من المحاولات. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
      });
      return false;
    }

    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (email) {
      const emailKey = `${scope}:email:${email}`;
      const emailCheck = rateLimiter.consume(emailKey, 20, 3_600_000);
      if (!emailCheck.allowed) {
        res.setHeader('Retry-After', String(emailCheck.retryAfterSec));
        res.status(429).json({
          ok: false,
          error: 'تم تجاوز الحد الأقصى للمحاولات لهذا البريد الإلكتروني خلال الساعة.',
        });
        return false;
      }
    }
    return true;
  }

  // ── Health check ──
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: container.mode });
  });

  // ── Auth endpoints ──
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    if (!enforceAuthIpAndEmailRateLimit('register', req, res)) return;
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات التسجيل غير صالحة',
      });
      return;
    }

    try {
      const result = await container.authUseCases.register(parsed.data);
      await container.auditLogger.recordEvent({
        actorId: result.user.id,
        action: 'auth.register.http',
        ipHash: hashIp(req.ip),
        userAgent: req.get('user-agent'),
      });
      res.status(201).json({
        ok: true,
        data: {
          user: result.user,
          requiresEmailVerification: result.requiresEmailVerification,
          ...(container.mode === 'demo' && result.demoVerificationToken
            ? { demoVerificationToken: result.demoVerificationToken }
            : {}),
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذر إتمام التسجيل';
      const status = message.includes('مستخدم بالفعل') ? 409 : 400;
      res.status(status).json({ ok: false, error: message });
    }
  });

  app.post('/api/auth/verify-email', async (req: Request, res: Response) => {
    const parsed = verifyEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'رمز التحقق مطلوب' });
      return;
    }

    try {
      const result = await container.authUseCases.verifyEmail(parsed.data.token);
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر التحقق من البريد الإلكتروني',
      });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    if (!enforceAuthIpAndEmailRateLimit('login', req, res)) return;
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(401).json({ ok: false, error: 'بيانات الدخول غير صحيحة' });
      return;
    }

    try {
      const session = await container.authUseCases.login(parsed.data);
      if (session.accessToken && session.refreshToken) {
        setSessionCookies(req, res, session.accessToken, session.refreshToken);
      }
      await container.auditLogger.recordEvent({
        actorId: session.user.id,
        action: 'auth.login.http',
        ipHash: hashIp(req.ip),
        userAgent: req.get('user-agent'),
      });
      // NEVER return accessToken or refreshToken in JSON body
      res.json({
        ok: true,
        data: { user: session.user },
      });
    } catch {
      res.status(401).json({ ok: false, error: 'بيانات الدخول غير صحيحة' });
    }
  });

  app.post('/api/auth/logout', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      await container.authUseCases.logout(accessToken);
    } finally {
      clearSessionCookies(req, res);
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/refresh', async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (!refreshToken) {
      clearSessionCookies(req, res);
      res.status(401).json({ ok: false, error: 'جلسة التحديث مفقودة' });
      return;
    }

    const result = await container.authUseCases.refreshSession(refreshToken);
    if (!result.refreshed || !result.accessToken || !result.refreshToken) {
      clearSessionCookies(req, res);
      res.status(401).json({ ok: false, error: 'انتهت صلاحية الجلسة' });
      return;
    }

    setSessionCookies(req, res, result.accessToken, result.refreshToken);
    res.json({ ok: true, data: { refreshed: true } });
  });

  app.get('/api/auth/me', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    if (!accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }
    res.json({ ok: true, data: user });
  });

  app.post('/api/auth/reset-request', async (req: Request, res: Response) => {
    if (!enforceAuthIpAndEmailRateLimit('reset', req, res)) return;
    const parsed = resetRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'البريد الإلكتروني غير صالح' });
      return;
    }

    const result = await container.authUseCases.requestPasswordReset(parsed.data.email);
    res.json({
      ok: true,
      data: {
        message: result.message,
        ...(container.mode === 'demo' && result.demoResetToken
          ? { demoResetToken: result.demoResetToken }
          : {}),
      },
    });
  });

  app.post('/api/auth/reset-confirm', async (req: Request, res: Response) => {
    const parsed = resetConfirmSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات إعادة التعيين غير صالحة',
      });
      return;
    }

    try {
      await container.authUseCases.confirmPasswordReset(
        parsed.data.token,
        parsed.data.password,
      );
      res.json({ ok: true, data: { reset: true } });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر إعادة تعيين كلمة المرور',
      });
    }
  });

  app.get('/api/auth/google', async (_req: Request, res: Response) => {
    if (!container.authContract.getGoogleAuthUrl) {
      res.redirect('/login?oauth=demo-unavailable');
      return;
    }
    try {
      const appUrl = process.env.VITE_APP_URL || `http://localhost:${PORT}`;
      const redirectUrl = await container.authContract.getGoogleAuthUrl(
        `${appUrl}/api/auth/google/callback`,
      );
      res.redirect(redirectUrl);
    } catch {
      res.redirect('/login?oauth=error');
    }
  });

  app.get('/api/auth/google/callback', async (req: Request, res: Response) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    if (!code || !container.authContract.exchangeOAuthCode) {
      res.redirect('/login?oauth=error');
      return;
    }
    try {
      const session = await container.authContract.exchangeOAuthCode(code);
      if (session.accessToken && session.refreshToken) {
        setSessionCookies(req, res, session.accessToken, session.refreshToken);
      }
      res.redirect('/settings/profile');
    } catch {
      res.redirect('/login?oauth=error');
    }
  });

  app.patch('/api/auth/password', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'كلمة المرور غير مستوفية للشروط',
      });
      return;
    }
    try {
      await container.authUseCases.changePassword(
        parsed.data.currentPassword,
        parsed.data.newPassword,
        accessToken,
      );
      await container.auditLogger.recordEvent({
        actorId: user.id,
        action: 'auth.password_change',
        ipHash: hashIp(req.ip),
      });
      res.json({ ok: true, data: { updated: true } });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور',
      });
    }
  });

  app.patch('/api/auth/email', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }
    const parsed = changeEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'البريد الإلكتروني غير صالح',
      });
      return;
    }
    try {
      const result = await container.authUseCases.changeEmail(
        parsed.data.newEmail,
        accessToken,
      );
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحديث البريد الإلكتروني',
      });
    }
  });

  app.get('/api/auth/sessions', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }
    const sessions = await container.authUseCases.listActiveSessions(accessToken);
    res.json({ ok: true, data: sessions });
  });

  app.delete('/api/auth/sessions/:id', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }
    await container.authUseCases.revokeSession(req.params.id, accessToken);
    res.json({ ok: true, data: { revoked: true } });
  });

  app.delete('/api/auth/account', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }
    await container.authUseCases.softDeleteAccount(accessToken);
    await container.auditLogger.recordEvent({
      actorId: user.id,
      action: 'auth.account_soft_delete',
      ipHash: hashIp(req.ip),
    });
    clearSessionCookies(req, res);
    res.json({ ok: true, data: { deleted: true } });
  });

  // ── Profile endpoints ──
  app.get('/api/profile/id/:userId', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const profile = await container.profileUseCases.getProfileById(
      req.params.userId,
      accessToken,
    );
    if (!profile) {
      res.status(404).json({ ok: false, error: 'الملف الشخصي غير موجود' });
      return;
    }
    res.json({ ok: true, data: profile });
  });

  app.get('/api/profile/demo-avatar/:userId', (req: Request, res: Response) => {
    if (!container.demoAdapter) {
      res.status(404).end();
      return;
    }
    const bytes = container.demoAdapter.getDemoAvatarBytes(req.params.userId);
    if (!bytes) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.send(Buffer.from(bytes));
  });

  app.get('/api/profile/:username', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const profile = await container.profileUseCases.getPublicProfile(
      req.params.username,
      accessToken,
    );
    if (!profile) {
      // Unified 404 for both non-existent and private unauthorized profiles
      res.status(404).json({ ok: false, error: 'الملف الشخصي غير موجود' });
      return;
    }
    res.json({ ok: true, data: profile });
  });

  app.patch('/api/profile/me', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }

    const limitCheck = rateLimiter.consume(`profile:update:${user.id}`, 30, 3_600_000);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'تم تجاوز الحد المسموح لتعديلات الملف الشخصي في الساعة.',
      });
      return;
    }

    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات الملف الشخصي غير صالحة',
      });
      return;
    }

    try {
      const updated = await container.profileUseCases.updateProfile(
        user.id,
        parsed.data,
        accessToken,
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحديث الملف الشخصي',
      });
    }
  });

  app.post('/api/profile/avatar', (req: Request, res: Response) => {
    upload.single('avatar')(req, res, async (multerErr: unknown) => {
      if (multerErr) {
        res.status(400).json({ ok: false, error: 'تعذر معالجة ملف الصورة المرفوع' });
        return;
      }

      const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
      const user = await container.authUseCases.getCurrentUser(accessToken);
      if (!user || !accessToken) {
        res.status(401).json({ ok: false, error: 'غير مصرح' });
        return;
      }

      const limitCheck = rateLimiter.consume(`profile:avatar:${user.id}`, 5, 3_600_000);
      if (!limitCheck.allowed) {
        res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
        res.status(429).json({
          ok: false,
          error: 'تم تجاوز الحد الأقصى لرفع الصور الشخصية في الساعة.',
        });
        return;
      }

      const file = req.file;
      if (!file || !file.buffer || file.buffer.length === 0) {
        res.status(400).json({ ok: false, error: 'تعذر معالجة ملف الصورة المرفوع' });
        return;
      }

      const detectedMime = detectImageMimeFromMagicBytes(file.buffer);
      if (!detectedMime) {
        res.status(400).json({ ok: false, error: 'تعذر معالجة ملف الصورة المرفوع' });
        return;
      }

      try {
        // Strip EXIF metadata, resize to 512x512, and convert to WebP
        const processedWebp = await sharp(file.buffer)
          .rotate()
          .resize(512, 512, { fit: 'cover' })
          .webp({ quality: 82 })
          .toBuffer();

        const uploaded = await container.profileUseCases.uploadAvatar(
          user.id,
          {
            bytes: processedWebp,
            fileName: 'avatar.webp',
            mimeType: 'image/webp',
          },
          accessToken,
        );

        res.json({ ok: true, data: uploaded });
      } catch {
        res.status(400).json({ ok: false, error: 'تعذر معالجة ملف الصورة المرفوع' });
      }
    });
  });

  // Global API error guard
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'خطأ داخلي في الخادم';
    res.status(500).json({ ok: false, error: message });
  });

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
