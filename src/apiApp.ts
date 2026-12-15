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
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createClient } from '@supabase/supabase-js';
import {
  adminSuspendSchema,
  aiMentorQuerySchema,
  challengeProgressSchema,
  changeEmailSchema,
  changePasswordSchema,
  createCommentSchema,
  createNotificationSchema,
  createPostSchema,
  curatedContentSchema,
  detectImageMimeFromMagicBytes,
  exchangeSessionSchema,
  globalSearchQuerySchema,
  loginSchema,
  MAX_AVATAR_BYTES,
  notificationIdSchema,
  oauthHandoffSchema,
  postListQuerySchema,
  profileUpdateSchema,
  publicProfilesListQuerySchema,
  reactionMutationSchema,
  registerSchema,
  reportCreateSchema,
  reportResolutionSchema,
  resendVerificationSchema,
  resetConfirmSchema,
  resetRequestSchema,
  safeResourceIdSchema,
  stackCreateSchema,
  updatePostSchema,
  userRoleSchema,
  verifyEmailSchema,
} from './layers/10-validation';
import type { ReportStatus, UserRole } from './layers/08-domain';
import type { OAuthPkceStorage } from './layers/11-repository-contracts';
import { createAdminMiddlewares, type AdminRequest } from './middleware/adminAuth';
import {
  detectSupabaseKeyType,
  isReadOnlyDatabaseError,
  READ_ONLY_DB_USER_MESSAGE,
} from './layers/12-data-adapters/server';
import {
  createServerContainer,
  resolveSupabaseServerCredentials,
  type ServerContainer,
} from './serverCompositionRoot';

dotenv.config();

const SESSION_COOKIE = 'yd_session';
const REFRESH_COOKIE = 'yd_refresh';
const OAUTH_PKCE_COOKIE = 'yd_pkce_state';
const FALLBACK_PKCE_SECRET = crypto.randomBytes(32).toString('hex');

function getIpHashSalt(): string {
  return process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || 'ydc_local_salt_v2';
}

function getPkceSigningSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    FALLBACK_PKCE_SECRET
  );
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    ?.trim()
    .toLowerCase();
  return req.secure || forwardedProto === 'https';
}

function hashIp(ip: string | undefined): string {
  return crypto
    .createHash('sha256')
    .update(`${getIpHashSalt()}:${ip || 'unknown'}`)
    .digest('hex')
    .slice(0, 32);
}

function isLocalHostHeader(host: string): boolean {
  const hostname = host.split(':')[0]?.toLowerCase() ?? '';
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

function resolveAppUrl(req: Request): string {
  const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    ?.trim();
  if (forwardedHost && !isLocalHostHeader(forwardedHost)) {
    const proto = isHttpsRequest(req) ? 'https' : 'http';
    return `${proto}://${forwardedHost}`;
  }
  const originHeader = req.get('origin');
  if (originHeader) {
    try {
      const originUrl = new URL(originHeader);
      if (originUrl.protocol === 'https:' || isLocalHostHeader(originUrl.host)) {
        return originUrl.origin;
      }
    } catch {
      // ignore invalid origin
    }
  }
  if (forwardedHost && isLocalHostHeader(forwardedHost) && !process.env.VERCEL) {
    const referer = req.get('referer') || '';
    if (
      referer.startsWith(`http://${forwardedHost}`) ||
      referer.startsWith(`https://${forwardedHost}`)
    ) {
      const proto = isHttpsRequest(req) ? 'https' : 'http';
      return `${proto}://${forwardedHost}`;
    }
  }
  if (process.env.VITE_APP_URL) {
    return process.env.VITE_APP_URL.replace(/\/+$/, '');
  }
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

function getOAuthHandoffKey(): Buffer {
  return crypto
    .createHash('sha256')
    .update(`${getPkceSigningSecret()}:ydc_oauth_handoff_v1`)
    .digest();
}

const consumedHandoffJtis = new Map<string, number>();

function encryptOAuthHandoffToken(accessToken: string, refreshToken: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getOAuthHandoffKey(), iv);
  const payload = JSON.stringify({
    jti: crypto.randomUUID(),
    accessToken,
    refreshToken,
    exp: Date.now() + 90_000,
  });
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

function consumeOAuthHandoffToken(
  rawToken: string,
): { accessToken: string; refreshToken: string } | null {
  const parts = rawToken.split('.');
  if (parts.length !== 3) return null;
  const [ivB64, tagB64, dataB64] = parts;
  if (!ivB64 || !tagB64 || !dataB64) return null;

  try {
    const iv = Buffer.from(ivB64, 'base64url');
    const tag = Buffer.from(tagB64, 'base64url');
    const encrypted = Buffer.from(dataB64, 'base64url');
    if (iv.length !== 12 || tag.length !== 16) return null;

    const decipher = crypto.createDecipheriv('aes-256-gcm', getOAuthHandoffKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted) as {
      jti?: unknown;
      accessToken?: unknown;
      refreshToken?: unknown;
      exp?: unknown;
    };

    if (
      typeof parsed.jti !== 'string' ||
      typeof parsed.accessToken !== 'string' ||
      typeof parsed.refreshToken !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    const now = Date.now();
    for (const [k, exp] of consumedHandoffJtis.entries()) {
      if (exp <= now) {
        consumedHandoffJtis.delete(k);
      }
    }

    if (parsed.exp <= now || consumedHandoffJtis.has(parsed.jti)) {
      return null;
    }

    consumedHandoffJtis.set(parsed.jti, parsed.exp);
    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
    };
  } catch {
    return null;
  }
}

function escapeJsonForInlineScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function renderOAuthPopupBridgeHtml(opts: {
  handoffToken: string | null;
  errorReason: string | null;
}): string {
  const safePayload = escapeJsonForInlineScript({
    type: opts.handoffToken ? 'ydc-oauth-handoff' : 'ydc-oauth-error',
    handoffToken: opts.handoffToken,
    reason: opts.errorReason,
  });
  const isSuccess = Boolean(opts.handoffToken);
  const title = isSuccess ? 'تم تسجيل الدخول بنجاح' : 'تعذر إكمال المصادقة';
  const subtitle = isSuccess
    ? 'جاري مزامنة الجلسة مع نافذة المنصة وإغلاق هذه النافذة تلقائياً...'
    : 'يمكنك إغلاق هذه النافذة والمحاولة مجدداً من صفحة الدخول.';

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} | Yemen Devs</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
    .card { max-width: 420px; width: 100%; background: #1e293b; border: 1px solid rgba(148,163,184,.25); border-radius: 16px; padding: 24px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,.35); }
    h1 { margin: 0 0 10px; font-size: 18px; }
    p { margin: 0 0 18px; font-size: 14px; color: #cbd5e1; line-height: 1.6; }
    a { display: inline-block; padding: 10px 18px; border-radius: 10px; background: #14b8a6; color: #042f2e; font-weight: 700; text-decoration: none; font-size: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${subtitle}</p>
    <a href="${isSuccess ? '/settings/profile' : '/login?oauth=error'}">${isSuccess ? 'الانتقال إلى الملف الشخصي' : 'العودة لتسجيل الدخول'}</a>
  </div>
  <script>
    (function () {
      var msg = ${safePayload};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(msg, window.location.origin);
          setTimeout(function () { window.close(); }, 250);
          return;
        }
      } catch (e) {}
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          var ch = new BroadcastChannel('ydc_auth_channel');
          ch.postMessage(msg);
          ch.close();
        }
      } catch (e) {}
      setTimeout(function () {
        window.location.replace(${isSuccess ? "'/settings/profile'" : "'/login?oauth=error'"});
      }, 600);
    })();
  </script>
</body>
</html>`;
}

function signPkcePayload(entries: Record<string, string>): string {
  const payloadB64 = Buffer.from(JSON.stringify(entries), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', getPkceSigningSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifyPkcePayload(rawCookie: string | undefined): Record<string, string> {
  if (!rawCookie || typeof rawCookie !== 'string') return {};
  const dotIndex = rawCookie.indexOf('.');
  if (dotIndex <= 0) return {};
  const payloadB64 = rawCookie.slice(0, dotIndex);
  const sigB64 = rawCookie.slice(dotIndex + 1);
  if (!payloadB64 || !sigB64) return {};

  const expectedSigB64 = crypto
    .createHmac('sha256', getPkceSigningSecret())
    .update(payloadB64)
    .digest('base64url');

  const actualBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSigB64, 'utf8');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return {};
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
      return {};
    }
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(decoded as Record<string, unknown>)) {
      if (typeof v === 'string') {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function createCookieBackedPkceStorage(initialEntries: Record<string, string> = {}): {
  storage: OAuthPkceStorage;
  exportEntries: () => Record<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initialEntries));
  return {
    storage: {
      getItem(key: string): string | null {
        return map.get(key) ?? null;
      },
      setItem(key: string, value: string): void {
        map.set(key, value);
      },
      removeItem(key: string): void {
        map.delete(key);
      },
    },
    exportEntries: () => Object.fromEntries(map.entries()),
  };
}

function setSessionCookies(
  req: Request,
  res: Response,
  accessToken: string,
  refreshToken: string,
): void {
  const secure = isHttpsRequest(req);
  const sameSite = secure ? ('none' as const) : ('lax' as const);
  const partitioned = secure ? true : undefined;

  res.cookie(SESSION_COOKIE, accessToken, {
    httpOnly: true,
    sameSite,
    path: '/',
    maxAge: 3600 * 1000,
    secure,
    partitioned,
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    sameSite,
    path: '/api/auth/refresh',
    maxAge: 604800 * 1000,
    secure,
    partitioned,
  });
}

function clearSessionCookies(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  const sameSite = secure ? ('none' as const) : ('lax' as const);
  const partitioned = secure ? true : undefined;

  res.clearCookie(SESSION_COOKIE, {
    path: '/',
    httpOnly: true,
    sameSite,
    secure,
    partitioned,
  });
  res.clearCookie(REFRESH_COOKIE, {
    path: '/api/auth/refresh',
    httpOnly: true,
    sameSite,
    secure,
    partitioned,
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

export interface DbWritabilityProbeResult {
  readonly dbWritable: boolean | 'unknown';
  readonly readOnlyMode: boolean;
  readonly dbCheckReason?: string;
}

export interface ApiAppOptions {
  readonly probeDbWritability?: () => Promise<DbWritabilityProbeResult>;
}

export function createApiApp(
  customContainer?: ServerContainer,
  options?: ApiAppOptions,
): express.Express {
  const container = customContainer ?? createServerContainer();
  const app = express();
  const rateLimiter = new MemoryRateLimiter();
  const { requireAuth, requireStaff, requireAdmin } = createAdminMiddlewares({
    sessionCookieName: SESSION_COOKIE,
    authUseCases: container.authUseCases,
    adminRepository: container.adminRepository,
  });

  let cachedWritabilityProbe: { expiresAt: number; result: DbWritabilityProbeResult } | null = null;

  async function probeDatabaseWritability(forceFresh: boolean): Promise<DbWritabilityProbeResult> {
    if (!forceFresh && cachedWritabilityProbe && cachedWritabilityProbe.expiresAt > Date.now()) {
      return cachedWritabilityProbe.result;
    }

    if (options?.probeDbWritability) {
      const customResult = await options.probeDbWritability();
      cachedWritabilityProbe = {
        expiresAt: Date.now() + 15_000,
        result: customResult,
      };
      return customResult;
    }

    const creds = resolveSupabaseServerCredentials();
    if (container.mode !== 'production' || !creds.url || !creds.anonKey) {
      const demoResult: DbWritabilityProbeResult = {
        dbWritable: true,
        readOnlyMode: false,
      };
      cachedWritabilityProbe = {
        expiresAt: Date.now() + 15_000,
        result: demoResult,
      };
      return demoResult;
    }

    const rawServiceRoleKey = (
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
    )?.trim();
    const keyType = detectSupabaseKeyType(rawServiceRoleKey, creds.anonKey);
    const hasValidServiceRole = keyType === 'secret' || keyType === 'jwt';
    const probeApiKey = hasValidServiceRole ? rawServiceRoleKey! : creds.anonKey;

    let result: DbWritabilityProbeResult;
    try {
      const probeClient = createClient(creds.url, probeApiKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });

      const { data: rpcData, error: rpcError } = await probeClient.rpc('check_db_writable');

      if (!rpcError && rpcData && typeof rpcData === 'object') {
        const payload = rpcData as {
          writable?: unknown;
          read_only?: unknown;
          code?: unknown;
        };
        if (payload.writable === true) {
          result = { dbWritable: true, readOnlyMode: false };
        } else if (payload.writable === false) {
          const isReadOnly = payload.read_only === true || payload.code === '25006';
          result = {
            dbWritable: false,
            readOnlyMode: isReadOnly,
            dbCheckReason: isReadOnly ? '25006_read_only_sql_transaction' : 'write_probe_failed',
          };
        } else {
          result = { dbWritable: 'unknown', readOnlyMode: false, dbCheckReason: 'unexpected_rpc_payload' };
        }
      } else if (!rpcError && typeof rpcData === 'boolean') {
        result = rpcData
          ? { dbWritable: true, readOnlyMode: false }
          : {
              dbWritable: false,
              readOnlyMode: true,
              dbCheckReason: '25006_read_only_sql_transaction',
            };
      } else if (rpcError && isReadOnlyDatabaseError(rpcError)) {
        result = {
          dbWritable: false,
          readOnlyMode: true,
          dbCheckReason: '25006_read_only_sql_transaction',
        };
      } else if (hasValidServiceRole) {
        const { data: probeRow, error: insertErr } = await probeClient
          .from('audit_log')
          .insert({
            action: 'health.write_probe',
            target_type: 'system',
            metadata: { probe: true },
          })
          .select('id')
          .maybeSingle();

        if (isReadOnlyDatabaseError(insertErr)) {
          result = {
            dbWritable: false,
            readOnlyMode: true,
            dbCheckReason: '25006_read_only_sql_transaction',
          };
        } else if (!insertErr) {
          if (probeRow && typeof (probeRow as { id?: unknown }).id === 'string') {
            await probeClient
              .from('audit_log')
              .delete()
              .eq('id', (probeRow as { id: string }).id);
          }
          result = { dbWritable: true, readOnlyMode: false };
        } else {
          result = {
            dbWritable: 'unknown',
            readOnlyMode: false,
            dbCheckReason: 'write_probe_blocked',
          };
        }
      } else {
        result = {
          dbWritable: 'unknown',
          readOnlyMode: false,
          dbCheckReason: 'service_role_or_rpc_missing',
        };
      }
    } catch (probeErr) {
      if (isReadOnlyDatabaseError(probeErr)) {
        result = {
          dbWritable: false,
          readOnlyMode: true,
          dbCheckReason: '25006_read_only_sql_transaction',
        };
      } else {
        result = {
          dbWritable: 'unknown',
          readOnlyMode: false,
          dbCheckReason: 'probe_failed',
        };
      }
    }

    cachedWritabilityProbe = {
      expiresAt: Date.now() + 15_000,
      result,
    };
    return result;
  }

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_AVATAR_BYTES },
  });

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // ── CSRF Origin check for cookie-authenticated browser mutations ──
  app.use((req: Request, res: Response, next: NextFunction) => {
    const method = req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      next();
      return;
    }

    const hasAuthCookie = Boolean(req.cookies?.[SESSION_COOKIE] || req.cookies?.[REFRESH_COOKIE]);
    if (!hasAuthCookie) {
      next();
      return;
    }

    const originHeader = req.get('origin');
    if (!originHeader) {
      next();
      return;
    }

    const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '')
      .split(',')[0]
      ?.trim()
      .toLowerCase();
    if (!expectedHost) {
      next();
      return;
    }

    try {
      const originUrl = new URL(originHeader);
      if (originUrl.host.toLowerCase() !== expectedHost) {
        res.status(403).json({
          ok: false,
          error: 'طلب غير مصرح به من هذا المصدر.',
        });
        return;
      }
      next();
    } catch {
      res.status(403).json({
        ok: false,
        error: 'طلب غير مصرح به من هذا المصدر.',
      });
    }
  });

  // ── Route & Path Normalization for Vercel Serverless Only ──
  // On Express + Vite (server.ts), frontend modules (/src/*, /@vite/*, /assets/*)
  // and SPA routes MUST pass through untouched without being prefixed with /api.
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    app.use((req: Request, _res: Response, next: NextFunction) => {
      // If Vercel rewrote request to /api/index, retrieve the original URL
      const originalHeaderUrl =
        (req.headers['x-matched-path'] as string) ||
        (req.headers['x-forwarded-uri'] as string) ||
        (req.headers['x-invoke-path'] as string);

      if (
        originalHeaderUrl &&
        originalHeaderUrl !== '/api/index' &&
        originalHeaderUrl !== '/api/index.js' &&
        originalHeaderUrl !== '/api'
      ) {
        req.url = originalHeaderUrl;
      }

      // Ensure path starts with /api if stripped by serverless rewrites
      if (!req.url.startsWith('/api') && req.url !== '/' && !req.url.startsWith('/?')) {
        req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
      }

      next();
    });
  }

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
  app.get('/api/health', async (req, res) => {
    const creds = resolveSupabaseServerCredentials();
    const rawServiceRoleKey = (
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
    )?.trim();
    const serviceRoleKeyType = detectSupabaseKeyType(rawServiceRoleKey, creds.anonKey);
    const hasServiceRole = serviceRoleKeyType === 'secret' || serviceRoleKeyType === 'jwt';
    const forceFresh = req.query.fresh === '1';
    const probe = await probeDatabaseWritability(forceFresh);

    res.json({
      ok: true,
      mode: container.mode,
      supabaseConfigured: Boolean(creds.url && creds.anonKey),
      hasServiceRole,
      serviceRoleKeyType,
      dbWritable: probe.dbWritable,
      readOnlyMode: probe.readOnlyMode,
      ...(probe.dbCheckReason ? { dbCheckReason: probe.dbCheckReason } : {}),
      nodeEnv: process.env.NODE_ENV,
      serverTime: new Date().toISOString(),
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
      const appUrl = resolveAppUrl(req);
      const result = await container.authUseCases.register({
        ...parsed.data,
        appUrl,
      });
      if (!result.requiresEmailVerification && result.accessToken && result.refreshToken) {
        setSessionCookies(req, res, result.accessToken, result.refreshToken);
      }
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
      const status =
        message === READ_ONLY_DB_USER_MESSAGE
          ? 503
          : message.includes('مستخدم بالفعل')
            ? 409
            : message.includes('تجاوز الحد')
              ? 429
              : 400;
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
      const result = await container.authUseCases.verifyEmail(
        parsed.data.token,
        parsed.data.type,
      );
      if (result.accessToken && result.refreshToken) {
        setSessionCookies(req, res, result.accessToken, result.refreshToken);
      }
      res.json({
        ok: true,
        data: {
          verified: result.verified,
          ...(result.user ? { user: result.user } : {}),
        },
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر التحقق من البريد الإلكتروني',
      });
    }
  });

  app.post('/api/auth/resend-verification', async (req: Request, res: Response) => {
    if (!enforceAuthIpAndEmailRateLimit('resend', req, res)) return;
    const parsed = resendVerificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'البريد الإلكتروني غير صالح',
      });
      return;
    }

    try {
      const appUrl = resolveAppUrl(req);
      const result = await container.authUseCases.resendVerification(parsed.data.email, appUrl);
      res.json({ ok: true, data: result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذر إعادة إرسال رابط التحقق';
      const status = message.includes('تجاوز الحد') ? 429 : 400;
      res.status(status).json({ ok: false, error: message });
    }
  });

  app.post('/api/auth/session-exchange', async (req: Request, res: Response) => {
    const parsed = exchangeSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'بيانات الجلسة غير صالحة' });
      return;
    }

    try {
      const result = await container.authUseCases.establishSessionFromTokens(
        parsed.data.accessToken,
        parsed.data.refreshToken,
      );
      if (result.accessToken && result.refreshToken) {
        setSessionCookies(req, res, result.accessToken, result.refreshToken);
      } else if (result.accessToken) {
        setSessionCookies(req, res, result.accessToken, result.accessToken);
      }
      const role = await container.adminRepository
        .getRoleByUserId(result.user.id, result.accessToken)
        .catch(() => (result.user.isAdmin ? ('admin' as const) : ('user' as const)));
      res.json({
        ok: true,
        data: { user: { ...result.user, role, isAdmin: role === 'admin' || result.user.isAdmin } },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذر تفعيل الجلسة';
      const status = message === READ_ONLY_DB_USER_MESSAGE ? 503 : 401;
      res.status(status).json({
        ok: false,
        error: message,
      });
    }
  });

  app.post('/api/auth/oauth-handoff', async (req: Request, res: Response) => {
    const parsed = oauthHandoffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'رمز تسليم المصادقة غير صالح' });
      return;
    }

    const tokens = consumeOAuthHandoffToken(parsed.data.handoffToken);
    if (!tokens) {
      res.status(401).json({
        ok: false,
        error: 'انتهت صلاحية جلسة الربط المؤقتة أو تم استخدامها مسبقاً.',
      });
      return;
    }

    try {
      const user = await container.authUseCases.getCurrentUser(tokens.accessToken);
      if (!user) {
        res.status(401).json({ ok: false, error: 'تعذر التحقق من جلسة الدخول' });
        return;
      }
      setSessionCookies(req, res, tokens.accessToken, tokens.refreshToken);
      const role = await container.adminRepository
        .getRoleByUserId(user.id, tokens.accessToken)
        .catch(() => (user.isAdmin ? ('admin' as const) : ('user' as const)));
      res.json({
        ok: true,
        data: { user: { ...user, role, isAdmin: role === 'admin' || user.isAdmin } },
      });
    } catch (err) {
      if (err instanceof Error && err.message === READ_ONLY_DB_USER_MESSAGE) {
        res.status(503).json({ ok: false, error: READ_ONLY_DB_USER_MESSAGE });
        return;
      }
      res.status(401).json({ ok: false, error: 'تعذر إكمال تسليم الجلسة' });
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
      const role = await container.adminRepository
        .getRoleByUserId(session.user.id, session.accessToken)
        .catch(() => (session.user.isAdmin ? ('admin' as const) : ('user' as const)));
      await container.auditLogger.recordEvent({
        actorId: session.user.id,
        action: 'auth.login.http',
        ipHash: hashIp(req.ip),
        userAgent: req.get('user-agent'),
      });
      res.json({
        ok: true,
        data: { user: { ...session.user, role, isAdmin: role === 'admin' || session.user.isAdmin } },
      });
    } catch (err) {
      if (err instanceof Error && err.message === READ_ONLY_DB_USER_MESSAGE) {
        res.status(503).json({ ok: false, error: READ_ONLY_DB_USER_MESSAGE });
        return;
      }
      const rawMsg = err instanceof Error ? err.message : '';
      const message =
        rawMsg.includes('تأكيد بريدك الإلكتروني') ||
        rawMsg.includes('الحساب غير موجود') ||
        rawMsg.includes('بيانات الدخول غير صحيحة')
          ? rawMsg
          : 'بيانات الدخول غير صحيحة';
      res.status(401).json({ ok: false, error: message });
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

  app.get('/api/auth/me', async (req: Request, res: Response, next: NextFunction) => {
    try {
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
      const role = await container.adminRepository
        .getRoleByUserId(user.id, accessToken)
        .catch(() => (user.isAdmin ? ('admin' as const) : ('user' as const)));
      res.json({
        ok: true,
        data: {
          ...user,
          role,
          isAdmin: role === 'admin' || user.isAdmin,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/reset-request', async (req: Request, res: Response) => {
    if (!enforceAuthIpAndEmailRateLimit('reset', req, res)) return;
    const parsed = resetRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'البريد الإلكتروني غير صالح' });
      return;
    }

    const appUrl = resolveAppUrl(req);
    const result = await container.authUseCases.requestPasswordReset(parsed.data.email, appUrl);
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
        parsed.data.accessToken,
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
    const isPopup = req.query.popup === '1';
    if (!container.authContract.getGoogleAuthUrl) {
      res.redirect('/login?oauth=demo-unavailable');
      return;
    }
    try {
      const appUrl = resolveAppUrl(req);
      const pkce = createCookieBackedPkceStorage();
      const redirectUrl = await container.authContract.getGoogleAuthUrl(
        `${appUrl}/api/auth/callback`,
        pkce.storage,
      );
      const entries = pkce.exportEntries();
      if (isPopup) {
        entries.__ydc_popup = '1';
      }
      if (Object.keys(entries).length > 0) {
        const secure = isHttpsRequest(req);
        res.cookie(OAUTH_PKCE_COOKIE, signPkcePayload(entries), {
          httpOnly: true,
          sameSite: secure ? 'none' : 'lax',
          path: '/api/auth',
          maxAge: 600_000,
          secure,
          partitioned: secure ? true : undefined,
        });
      }
      res.redirect(redirectUrl);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'oauth_init_failed';
      if (isPopup) {
        res
          .status(400)
          .type('html')
          .send(renderOAuthPopupBridgeHtml({ handoffToken: null, errorReason: reason }));
        return;
      }
      res.redirect(`/login?oauth=error&reason=${encodeURIComponent(reason)}`);
    }
  });

  app.get('/api/auth/github', async (req: Request, res: Response) => {
    const isPopup = req.query.popup === '1';
    if (!container.authContract.getGitHubAuthUrl) {
      res.redirect('/login?oauth=demo-unavailable');
      return;
    }
    try {
      const appUrl = resolveAppUrl(req);
      const pkce = createCookieBackedPkceStorage();
      const redirectUrl = await container.authContract.getGitHubAuthUrl(
        `${appUrl}/api/auth/callback`,
        pkce.storage,
      );
      const entries = pkce.exportEntries();
      if (isPopup) {
        entries.__ydc_popup = '1';
      }
      if (Object.keys(entries).length > 0) {
        const secure = isHttpsRequest(req);
        res.cookie(OAUTH_PKCE_COOKIE, signPkcePayload(entries), {
          httpOnly: true,
          sameSite: secure ? 'none' : 'lax',
          path: '/api/auth',
          maxAge: 600_000,
          secure,
          partitioned: secure ? true : undefined,
        });
      }
      res.redirect(redirectUrl);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'oauth_init_failed';
      if (isPopup) {
        res
          .status(400)
          .type('html')
          .send(renderOAuthPopupBridgeHtml({ handoffToken: null, errorReason: reason }));
        return;
      }
      res.redirect(`/login?oauth=error&reason=${encodeURIComponent(reason)}`);
    }
  });

  async function handleOAuthCallback(req: Request, res: Response): Promise<void> {
    const oauthError = typeof req.query.error === 'string' ? req.query.error : '';
    const oauthErrorDesc =
      typeof req.query.error_description === 'string' ? req.query.error_description : '';
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const secure = isHttpsRequest(req);
    const rawPkceCookie = req.cookies?.[OAUTH_PKCE_COOKIE] as string | undefined;

    const pkceEntries = verifyPkcePayload(rawPkceCookie);
    const isPopup = pkceEntries.__ydc_popup === '1' || req.query.popup === '1';
    delete pkceEntries.__ydc_popup;

    res.clearCookie(OAUTH_PKCE_COOKIE, {
      path: '/api/auth',
      httpOnly: true,
      sameSite: secure ? 'none' : 'lax',
      secure,
      partitioned: secure ? true : undefined,
    });

    if (oauthError || !code || !container.authContract.exchangeOAuthCode) {
      const reason = oauthErrorDesc || oauthError || 'missing_oauth_code';
      if (isPopup) {
        res
          .status(400)
          .type('html')
          .send(renderOAuthPopupBridgeHtml({ handoffToken: null, errorReason: reason }));
        return;
      }
      res.redirect(`/login?oauth=error&reason=${encodeURIComponent(reason)}`);
      return;
    }

    const pkce = createCookieBackedPkceStorage(pkceEntries);

    try {
      const session = await container.authContract.exchangeOAuthCode(code, pkce.storage);
      if (session.accessToken && session.refreshToken) {
        setSessionCookies(req, res, session.accessToken, session.refreshToken);
      }

      if (isPopup && session.accessToken && session.refreshToken) {
        const handoffToken = encryptOAuthHandoffToken(
          session.accessToken,
          session.refreshToken,
        );
        res
          .status(200)
          .set('Cache-Control', 'no-store')
          .type('html')
          .send(renderOAuthPopupBridgeHtml({ handoffToken, errorReason: null }));
        return;
      }

      res.redirect('/settings/profile');
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'oauth_exchange_failed';
      if (isPopup) {
        res
          .status(400)
          .type('html')
          .send(renderOAuthPopupBridgeHtml({ handoffToken: null, errorReason: reason }));
        return;
      }
      res.redirect(`/login?oauth=error&reason=${encodeURIComponent(reason)}`);
    }
  }

  app.get('/api/auth/callback', async (req: Request, res: Response) => {
    await handleOAuthCallback(req, res);
  });

  app.get('/api/auth/google/callback', async (req: Request, res: Response) => {
    await handleOAuthCallback(req, res);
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
    try {
      await container.authUseCases.softDeleteAccount(accessToken);
      await container.auditLogger.recordEvent({
        actorId: user.id,
        action: 'auth.account_soft_delete',
        ipHash: hashIp(req.ip),
      });
      clearSessionCookies(req, res);
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذر تعطيل الحساب';
      const status = message === READ_ONLY_DB_USER_MESSAGE ? 503 : 400;
      res.status(status).json({ ok: false, error: message });
    }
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

  app.get('/api/profiles', async (req: Request, res: Response) => {
    const parsed = publicProfilesListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'معايير جلب الأعضاء غير صالحة.',
      });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const items = await container.profileUseCases.listPublicProfiles(
        parsed.data.limit,
        parsed.data.offset,
        accessToken,
      );
      res.json({ ok: true, data: { items } });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب قائمة الأعضاء.',
      });
    }
  });

  app.get('/api/profiles/search', async (req: Request, res: Response) => {
    const parsed = globalSearchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'معايير البحث غير صالحة.',
      });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const items = await container.profileUseCases.searchProfiles(
        parsed.data.q,
        parsed.data.limit,
        accessToken,
      );
      res.json({ ok: true, data: { items } });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر البحث عن الأعضاء.',
      });
    }
  });

  app.get('/api/search', async (req: Request, res: Response) => {
    const parsed = globalSearchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'معايير البحث غير صالحة.',
      });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const [posts, profiles] = await Promise.all([
        container.forumUseCases.searchPosts(parsed.data.q, parsed.data.limit, accessToken),
        container.profileUseCases.searchProfiles(parsed.data.q, parsed.data.limit, accessToken),
      ]);
      res.json({
        ok: true,
        data: {
          query: parsed.data.q,
          posts,
          profiles,
        },
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر إتمام البحث في قاعدة البيانات.',
      });
    }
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
      const message = err instanceof Error ? err.message : 'تعذر تحديث الملف الشخصي';
      const status = message === READ_ONLY_DB_USER_MESSAGE ? 503 : 400;
      res.status(status).json({
        ok: false,
        error: message,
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
      } catch (err) {
        if (err instanceof Error && err.message === READ_ONLY_DB_USER_MESSAGE) {
          res.status(503).json({ ok: false, error: READ_ONLY_DB_USER_MESSAGE });
          return;
        }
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

    const idParsed = notificationIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: 'معرّف الإشعار غير صالح' });
      return;
    }

    try {
      const updated = await container.notificationUseCases.markAsRead(
        user.id,
        idParsed.data,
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

  // ── Workspace Stacks & Daily Challenge Progress Endpoints (Supabase RLS) ──
  app.get('/api/stacks', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const result = await container.stacksUseCases.listStacks(accessToken);
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحميل بيئات العمل',
      });
    }
  });

  app.post('/api/stacks', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'يرجى تسجيل الدخول لمزامنة بيئات العمل' });
      return;
    }

    const parsed = stackCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات بيئة العمل غير صالحة',
      });
      return;
    }

    try {
      const created = await container.stacksRepository.createStack(parsed.data, accessToken);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر إنشاء بيئة العمل',
      });
    }
  });

  app.delete('/api/stacks/:id', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }

    try {
      const deleted = await container.stacksRepository.deleteStack(req.params.id, accessToken);
      if (!deleted) {
        res.status(404).json({ ok: false, error: 'بيئة العمل غير موجودة' });
        return;
      }
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر حذف بيئة العمل',
      });
    }
  });

  app.get('/api/challenges/progress', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }

    try {
      const items = await container.challengeRepository.listProgress(accessToken);
      res.json({ ok: true, data: { items } });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحميل تقدم التحديات',
      });
    }
  });

  app.post('/api/challenges/progress', async (req: Request, res: Response) => {
    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: 'غير مصرح' });
      return;
    }

    const parsed = challengeProgressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات التحدي غير صالحة',
      });
      return;
    }

    try {
      const saved = await container.challengeRepository.saveProgress(parsed.data, accessToken);
      res.json({ ok: true, data: saved });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر حفظ تقدم التحدي',
      });
    }
  });

  // ── Community Reports & Curated Ecosystem Content ──
  app.get('/api/curated-content', async (_req: Request, res: Response) => {
    try {
      const items = await container.adminUseCases.listCuratedContent(false);
      res.json({ ok: true, data: items });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب المحتوى المنسق',
      });
    }
  });

  app.post('/api/reports', requireAuth, async (req: AdminRequest, res: Response) => {
    const parsed = reportCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات البلاغ غير مكتملة',
      });
      return;
    }

    try {
      const report = await container.adminUseCases.submitReport(
        req.adminUser!.id,
        parsed.data,
        { ipHash: hashIp(req.ip), userAgent: req.get('user-agent') },
      );
      res.status(201).json({ ok: true, data: report });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر إرسال البلاغ',
      });
    }
  });

  // ── Phase D1 Admin & Governance Routes (Protected by requireStaff / requireAdmin) ──
  app.get('/api/admin/overview', requireStaff, async (_req: AdminRequest, res: Response) => {
    try {
      const stats = await container.adminUseCases.getStats();
      res.json({ ok: true, data: stats });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب إحصائيات الإدارة',
      });
    }
  });

  app.get('/api/admin/users', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const rawRole = typeof req.query.role === 'string' ? req.query.role : 'all';
      const roleFilter: UserRole | 'all' =
        rawRole === 'admin' || rawRole === 'moderator' || rawRole === 'user'
          ? rawRole
          : 'all';

      const users = await container.adminUseCases.listUsers({ search, role: roleFilter });
      res.json({ ok: true, data: users });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب المستخدمين',
      });
    }
  });

  app.patch('/api/admin/users/:id/role', requireAdmin, async (req: AdminRequest, res: Response) => {
    const roleParsed = userRoleSchema.safeParse(req.body?.role);
    if (!roleParsed.success) {
      res.status(400).json({ ok: false, error: 'الدور المحدد غير صالح.' });
      return;
    }

    try {
      const updated = await container.adminUseCases.updateUserRole(
        req.adminUser!.id,
        String(req.params.id),
        roleParsed.data,
        { ipHash: hashIp(req.ip), userAgent: req.get('user-agent') },
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحديث صلاحية المستخدم',
      });
    }
  });

  app.patch('/api/admin/users/:id/suspend', requireAdmin, async (req: AdminRequest, res: Response) => {
    const parsed = adminSuspendSchema.safeParse({
      userId: String(req.params.id),
      durationDays: req.body?.durationDays ?? null,
      reason: req.body?.reason,
    });
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات الإيقاف غير صالحة',
      });
      return;
    }

    try {
      const updated = await container.adminUseCases.suspendUser(
        req.adminUser!.id,
        parsed.data.userId,
        parsed.data.durationDays,
        parsed.data.reason,
        { ipHash: hashIp(req.ip), userAgent: req.get('user-agent') },
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحديث حالة الإيقاف',
      });
    }
  });

  app.get('/api/admin/reports', requireStaff, async (req: AdminRequest, res: Response) => {
    try {
      const rawStatus = typeof req.query.status === 'string' ? req.query.status : 'all';
      const statusFilter: ReportStatus | 'all' =
        rawStatus === 'pending' ||
        rawStatus === 'in_review' ||
        rawStatus === 'resolved' ||
        rawStatus === 'dismissed'
          ? rawStatus
          : 'all';

      const reports = await container.adminUseCases.listReports({ status: statusFilter });
      res.json({ ok: true, data: reports });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب البلاغات',
      });
    }
  });

  app.patch('/api/admin/reports/:id', requireStaff, async (req: AdminRequest, res: Response) => {
    const parsed = reportResolutionSchema.safeParse({
      reportId: String(req.params.id),
      status: req.body?.status,
      resolutionNote: req.body?.resolutionNote,
    });
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات معالجة البلاغ غير صالحة',
      });
      return;
    }

    try {
      const resolved = await container.adminUseCases.resolveReport(
        req.adminUser!.id,
        parsed.data,
        { ipHash: hashIp(req.ip), userAgent: req.get('user-agent') },
      );
      res.json({ ok: true, data: resolved });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تحديث البلاغ',
      });
    }
  });

  app.get('/api/admin/content', requireStaff, async (req: AdminRequest, res: Response) => {
    try {
      const includeDrafts = req.query.includeDrafts !== '0';
      const items = await container.adminUseCases.listCuratedContent(includeDrafts);
      res.json({ ok: true, data: items });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب المحتوى المنسق',
      });
    }
  });

  app.post('/api/admin/content', requireStaff, async (req: AdminRequest, res: Response) => {
    const parsed = curatedContentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات المحتوى المنسق غير صالحة',
      });
      return;
    }

    try {
      const saved = await container.adminUseCases.upsertCuratedContent(
        req.adminUser!.id,
        parsed.data,
        { ipHash: hashIp(req.ip), userAgent: req.get('user-agent') },
      );
      res.status(201).json({ ok: true, data: saved });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر حفظ المحتوى',
      });
    }
  });

  app.delete('/api/admin/content/:id', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      await container.adminUseCases.deleteCuratedContent(
        req.adminUser!.id,
        String(req.params.id),
        { ipHash: hashIp(req.ip), userAgent: req.get('user-agent') },
      );
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر حذف المحتوى',
      });
    }
  });

  app.get('/api/admin/audit', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const rawLimit = Number(req.query.limit ?? 50);
      const limit = Number.isFinite(rawLimit) ? rawLimit : 50;
      const logs = await container.adminUseCases.listAuditLogs(limit);
      res.json({ ok: true, data: logs });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب سجل التدقيق',
      });
    }
  });

  // ── Phase E Community Forum Endpoints (Posts, Comments, Reactions via RLS) ──
  app.get('/api/posts', async (req: Request, res: Response) => {
    const parsed = postListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'معايير البحث غير صالحة.',
      });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const result = await container.forumUseCases.listPosts(parsed.data, accessToken);
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب المنشورات.',
      });
    }
  });

  app.post('/api/posts', requireAuth, async (req: AdminRequest, res: Response) => {
    const limitCheck = rateLimiter.consume(`forum:post:${req.adminUser!.id}`, 20, 3_600_000);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'تم تجاوز الحد المسموح لنشر المشاركات في الساعة.',
      });
      return;
    }

    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات المنشور غير صالحة.',
      });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const created = await container.forumUseCases.createPost(parsed.data, accessToken);
      await container.auditLogger.recordEvent({
        actorId: req.adminUser!.id,
        action: 'forum.post_create',
        targetId: created.id,
        ipHash: hashIp(req.ip),
        userAgent: req.get('user-agent'),
      });
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر إنشاء المنشور.',
      });
    }
  });

  app.get('/api/posts/:id', async (req: Request, res: Response) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: 'معرّف المنشور غير صالح.' });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const post = await container.forumUseCases.getPostById(idParsed.data, accessToken);
      if (!post) {
        res.status(404).json({ ok: false, error: 'المنشور غير موجود' });
        return;
      }
      res.json({ ok: true, data: post });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب المنشور.',
      });
    }
  });

  app.patch('/api/posts/:id', requireAuth, async (req: AdminRequest, res: Response) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: 'معرّف المنشور غير صالح.' });
      return;
    }

    const parsed = updatePostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات التعديل غير صالحة.',
      });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const updated = await container.forumUseCases.updatePost(
        idParsed.data,
        parsed.data,
        accessToken,
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحديث المنشور.';
      const status = msg.includes('403') || msg.includes('صلاحية') ? 403 : 400;
      res.status(status).json({ ok: false, error: msg });
    }
  });

  app.delete('/api/posts/:id', requireAuth, async (req: AdminRequest, res: Response) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: 'معرّف المنشور غير صالح.' });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const deleted = await container.forumUseCases.deletePost(
        idParsed.data,
        accessToken,
      );
      if (!deleted) {
        res.status(404).json({ ok: false, error: 'المنشور غير موجود أو لا تملك صلاحية حذفه.' });
        return;
      }
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر حذف المنشور.';
      const status = msg.includes('403') || msg.includes('صلاحية') ? 403 : 400;
      res.status(status).json({ ok: false, error: msg });
    }
  });

  app.get('/api/posts/:id/comments', async (req: Request, res: Response) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: 'معرّف المنشور غير صالح.' });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const items = await container.forumUseCases.listComments(
        idParsed.data,
        accessToken,
      );
      res.json({ ok: true, data: items });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر جلب التعليقات.',
      });
    }
  });

  app.post('/api/posts/:id/comments', requireAuth, async (req: AdminRequest, res: Response) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: 'معرّف المنشور غير صالح.' });
      return;
    }

    const limitCheck = rateLimiter.consume(`forum:comment:${req.adminUser!.id}`, 60, 3_600_000);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'تم تجاوز الحد المسموح لإضافة التعليقات في الساعة.',
      });
      return;
    }

    const parsed = createCommentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'نص التعليق غير صالح.',
      });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const created = await container.forumUseCases.createComment(
        idParsed.data,
        parsed.data,
        accessToken,
      );
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر إضافة التعليق.',
      });
    }
  });

  app.delete('/api/comments/:id', requireAuth, async (req: AdminRequest, res: Response) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: 'معرّف التعليق غير صالح.' });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const deleted = await container.forumUseCases.deleteComment(
        idParsed.data,
        accessToken,
      );
      if (!deleted) {
        res.status(404).json({ ok: false, error: 'التعليق غير موجود أو لا تملك صلاحية حذفه.' });
        return;
      }
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر حذف التعليق.';
      const status = msg.includes('403') || msg.includes('صلاحية') ? 403 : 400;
      res.status(status).json({ ok: false, error: msg });
    }
  });

  app.post('/api/reactions', requireAuth, async (req: AdminRequest, res: Response) => {
    const parsed = reactionMutationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات التفاعل غير صالحة.',
      });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const result = await container.forumUseCases.addReaction(parsed.data, accessToken);
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر تسجيل التفاعل.',
      });
    }
  });

  app.delete('/api/reactions', requireAuth, async (req: AdminRequest, res: Response) => {
    const parsed = reactionMutationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'بيانات التفاعل غير صالحة.',
      });
      return;
    }

    const accessToken = req.cookies?.[SESSION_COOKIE] as string | undefined;
    try {
      const result = await container.forumUseCases.removeReaction(parsed.data, accessToken);
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر إزالة التفاعل.',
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
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      res.status(503).json({
        ok: false,
        error:
          'خدمة المرشد الذكي غير مفعّلة حالياً: يرجى إضافة مفتاح GEMINI_API_KEY في لوحة Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction =
      'أنت المرشد التقني المعماري لمنصة Yemen Devs (ملتقى مبرمجي اليمن). مهمتك تقديم استشارات هندسية متقدمة، مراجعة الأكواد، نصائح معمارية الويب وقواعد بيانات PostgreSQL وسياسات RLS وتطبيقات Offline-First. تحدث بلغة عربية تقنية واضحة ومباشرة مع أمثلة كود مدققة.';

    const maxAttempts = 2;
    const attemptTimeoutMs = 25_000;
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => {
        controller.abort(new Error(`Gemini request timed out after ${attemptTimeoutMs}ms`));
      }, attemptTimeoutMs);

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: controller.signal,
          },
        });

        clearTimeout(timeoutHandle);

        const reply =
          response.text?.trim() ||
          'عذرًا، لم أتمكن من استخراج إجابة مناسبة في الوقت الحالي.';
        res.json({ ok: true, data: { reply, source: 'gemini' } });
        return;
      } catch (err) {
        clearTimeout(timeoutHandle);
        lastError = err;

        const message = err instanceof Error ? err.message : String(err);
        const isClientConfigError =
          message.includes('API_KEY_INVALID') ||
          message.includes('PERMISSION_DENIED') ||
          message.includes('400') ||
          message.includes('403') ||
          message.includes('404');

        if (isClientConfigError || attempt === maxAttempts) {
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
      }
    }

    const errorMessage = lastError instanceof Error ? lastError.message : String(lastError);
    if (errorMessage.includes('API_KEY_INVALID') || errorMessage.includes('PERMISSION_DENIED')) {
      res.status(403).json({
        ok: false,
        error: 'تعذر التحقق من صلاحية مفتاح Gemini API. يرجى مراجعة الإعداد في Settings > Secrets.',
      });
      return;
    }

    if (errorMessage.includes('RESOURCE_EXHAUSTED') || errorMessage.includes('429')) {
      res.status(429).json({
        ok: false,
        error: 'تم استنفاد حصة الطلبات المؤقتة لخدمة Gemini. يرجى المحاولة بعد قليل.',
      });
      return;
    }

    if (errorMessage.includes('timed out') || errorMessage.includes('AbortError')) {
      res.status(504).json({
        ok: false,
        error: 'استغرق الاتصال بخدمة الذكاء الاصطناعي وقتًا أطول من المتوقع. يرجى المحاولة مرة أخرى.',
      });
      return;
    }

    res.status(502).json({
      ok: false,
      error: 'تعذر إكمال طلب المرشد الذكي في الوقت الحالي. يرجى المحاولة لاحقًا.',
    });
  });

  // ── Global API error guard (catches any error in Express pipeline) ──
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const errorObj = err instanceof Error ? err : new Error(String(err));
    console.error(`[API Error] ${req.method} ${req.originalUrl || req.url}:`, errorObj.message);

    if (res.headersSent) {
      return;
    }

    const message = errorObj.message || 'خطأ داخلي في الخادم';
    const isAuthError =
      message.includes('غير مصرح') ||
      message.includes('جلسة') ||
      message.includes('صلاحية');

    const status = isAuthError ? 401 : 500;

    res.status(status).json({
      ok: false,
      error: message,
      path: req.originalUrl || req.url,
      timestamp: new Date().toISOString(),
    });
  });

  return app;
}
