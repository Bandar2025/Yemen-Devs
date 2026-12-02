// ==============================================================================
// Yemen Developers Community — Express BFF API Router/App
// Shared between local/Node server.ts and Vercel Serverless Function api/index.ts.
// Does NOT import Vite so serverless bundles stay fast and lean.
// ==============================================================================

import crypto from 'node:crypto';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { GoogleGenAI } from '@google/genai';
import {
  aiMentorQuerySchema,
  changeEmailSchema,
  changePasswordSchema,
  createNotificationSchema,
  detectImageMimeFromMagicBytes,
  loginSchema,
  MAX_AVATAR_BYTES,
  profileUpdateSchema,
  registerSchema,
  resetConfirmSchema,
  resetRequestSchema,
  verifyEmailSchema,
} from './layers/10-validation';
import { createServerContainer } from './serverCompositionRoot';

dotenv.config();

const SESSION_COOKIE = 'yd_session';
const REFRESH_COOKIE = 'yd_refresh';

function getIpHashSalt(): string {
  return process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || 'ydc_local_salt_v2';
}

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function hashIp(ip: string | undefined): string {
  return crypto
    .createHash('sha256')
    .update(`${getIpHashSalt()}:${ip || 'unknown'}`)
    .digest('hex')
    .slice(0, 32);
}

function resolveAppUrl(req: Request): string {
  if (process.env.VITE_APP_URL) {
    return process.env.VITE_APP_URL.replace(/\/+$/, '');
  }
  const forwardedHost = req.get('x-forwarded-host') || req.get('host');
  if (forwardedHost) {
    const proto = isHttpsRequest(req) ? 'https' : 'http';
    return `${proto}://${forwardedHost}`;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return `http://localhost:${process.env.PORT || 3000}`;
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

export function createApiApp(): express.Express {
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
    res.json({
      ok: true,
      mode: container.mode,
      supabaseConfigured: Boolean(
        process.env.VITE_SUPABASE_URL &&
          process.env.VITE_SUPABASE_ANON_KEY &&
          process.env.SUPABASE_SERVICE_ROLE_KEY,
      ),
    });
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

  app.get('/api/auth/google', async (req: Request, res: Response) => {
    if (!container.authContract.getGoogleAuthUrl) {
      res.redirect('/login?oauth=demo-unavailable');
      return;
    }
    try {
      const appUrl = resolveAppUrl(req);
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

  // ── Notification endpoints ──
  app.get('/api/notifications', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }

    try {
      const result = await container.notificationUseCases.listNotifications(
        user.id,
        accessToken,
      );
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحميل الإشعارات',
      });
    }
  });

  app.post('/api/notifications', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }

    const limitCheck = rateLimiter.consume(`notifications:create:${user.id}`, 40, 3_600_000);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'تم تجاوز الحد المسموح لإرسال الإشعارات في الساعة.',
      });
      return;
    }

    const parsed = createNotificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات الإشعار غير صالحة',
      });
      return;
    }

    try {
      const created = await container.notificationUseCases.createNotification(
        {
          id: user.id,
          displayName: user.displayName,
          username: user.username,
        },
        parsed.data,
        accessToken,
      );
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر إنشاء الإشعار',
      });
    }
  });

  app.patch('/api/notifications/:id/read', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }

    try {
      const updated = await container.notificationUseCases.markAsRead(
        user.id,
        req.params.id,
        accessToken,
      );
      if (!updated) {
        res.status(404).json({ ok: false, error: 'الإشعار غير موجود' });
        return;
      }
      res.json({ ok: true, data: updated });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحديث الإشعار',
      });
    }
  });

  app.post('/api/notifications/read-all', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }

    try {
      const result = await container.notificationUseCases.markAllAsRead(
        user.id,
        accessToken,
      );
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحديث الإشعارات',
      });
    }
  });

  // ── AI Technical Mentor Endpoint ──
  app.post('/api/ai/mentor', async (req: Request, res: Response) => {
    const ipCheck = rateLimiter.consume(`mentor:ip:${hashIp(req.ip)}`, 20, 900_000);
    if (!ipCheck.allowed) {
      res.setHeader('Retry-After', String(ipCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'تم تجاوز الحد المسموح للاستشارات التقنية. يرجى الانتظار قليلاً.',
      });
      return;
    }

    const parsed = aiMentorQuerySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'السؤال غير صالح',
      });
      return;
    }

    const prompt = parsed.data.prompt;
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
      try {
        const ai = new GoogleGenAI({ apiKey });
        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new Error('Gemini request timed out after 8000ms'));
          }, 8000);
        });
        const response = await Promise.race([
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
              systemInstruction:
                'أنت المرشد التقني المعماري لمنصة Yemen Devs (ملتقى مبرمجي اليمن). مهمتك تقديم استشارات هندسية متقدمة، مراجعة الأكواد، نصائح معمارية الويب وقواعد بيانات PostgreSQL وسياسات RLS وتطبيقات Offline-First. تحدث بلغة عربية تقنية واضحة ومباشرة مع أمثلة كود مدققة.',
            },
          }),
          timeoutPromise,
        ]);
        const reply = response.text || 'عذرًا، لم أتمكن من استخراج إجابة مناسبة في الوقت الحالي.';
        res.json({ ok: true, data: { reply, source: 'gemini' } });
        return;
      } catch (err) {
        console.error('Gemini API call failed, falling back to local expert engine:', err);
      } finally {
        if (timeoutHandle !== undefined) {
          clearTimeout(timeoutHandle);
        }
      }
    }

    // Local Domain Knowledge Engine Fallback
    const lower = prompt.toLowerCase();
    let reply = '';
    if (lower.includes('rls') || lower.includes('policy') || lower.includes('أمان') || lower.includes('security')) {
      reply = `🛡️ **دليل أمان وتصميم سياسات RLS في PostgreSQL:**\n\n1. **مبدأ الحظر الافتراضي (Default Deny):**\n\`\`\`sql\nALTER TABLE projects ENABLE ROW LEVEL SECURITY;\n\`\`\`\n2. **سياسة القراءة للجميع وسياسة الكتابة للمالك فقط:**\n\`\`\`sql\nCREATE POLICY "public_can_view_projects" ON projects FOR SELECT USING (true);\nCREATE POLICY "owner_can_manage_projects" ON projects FOR ALL TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);\n\`\`\`\n3. **فهرسة حقول التحقق:** تأكد دائمًا من إنشاء Index على \`owner_id\` أو \`user_id\` لمنع فحص كامل الجدول (Full Table Scan).`;
    } else if (lower.includes('offline') || lower.includes('اتصال') || lower.includes('pwa') || lower.includes('متقطع')) {
      reply = `⚡ **معمارية تطبيقات الويب للاتصال المتقطع (Offline-First):**\n\n- **التخزين المحلي الأولي (Local-First):** يجب أن يكتب المستخدم دائمًا إلى مخزن المتصفح (IndexedDB / safeStorage) أولاً لضمان عدم فقدان أي مدخلات عند انقطاع الإنترنت.\n- **قوائم الانتظار والمزامنة (Outbox Pattern):** يتم الاحتفاظ بالعمليات المعلقة في طابور محلي ومحاولة إرسالها للخدمة الخلفية بمجرد عودة \`navigator.onLine\`.\n- **حل التعارضات:** استخدام الحقول الزمنية \`updated_at\` أو خوارزميات CRDTs لتسوية الاختلافات بدون تعريض سلامة البيانات للخطر.`;
    } else if (lower.includes('طبقات') || lower.includes('معمارية') || lower.includes('layer') || lower.includes('architecture')) {
      reply = `🏛️ **معمارية الطبقات الأربع عشرة (14-Layers Architecture):**\n\n- **عزل النواة (Core Isolation):** طبقات Domain (08) وBusiness Rules (09) وValidation (10) وContracts (11) نقية تمامًا، لا تعتمد على React أو Express أو المتصفح.\n- **فصل العرض عن البيانات:** واجهات React في (02) تستخدم Context Providers في (04) دون التعامل المباشر مع استدعاءات الشبكة الخارجية.\n- **استقرار الاختبارات:** هذه الهيكلية تسمح بتشغيل مئات الاختبارات في أجزاء من الثانية دون الحاجة إلى تشغيل خوادم وهمية.`;
    } else {
      reply = `💡 **استشارة مهندس Yemen Devs:**\n\nبناءً على سؤالك حول "${prompt.slice(0, 80)}..."، إليك أهم التوصيات العملية:\n\n1. **التحقق من صحة المدخلات في الطرفين:** استخدم مكتبات مثل Zod في الواجهة والخادم معًا لمطابقة العقود الصارمة ومنع تسرب البيانات الملوثة.\n2. **تقليل حجم حزمة العميل (Bundle Size):** احرص على استخدام dynamic import للواجهات الثقيلة والاعتماد على خطوط وأيقونات SVG محلية.\n3. **عزل الأسرار:** لا تضع أي مفاتيح API خاصة أو كلمات سر في الواجهة الأمامية؛ مرر كل العمليات عبر خادم Express BFF باستخدام جلسات HttpOnly آمنة.`;
    }

    res.json({ ok: true, data: { reply, source: 'local-knowledge' } });
  });

  // Global API error guard
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'خطأ داخلي في الخادم';
    res.status(500).json({ ok: false, error: message });
  });

  return app;
}
