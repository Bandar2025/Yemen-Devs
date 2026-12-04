import type { ToolExecutionResult } from './types';

/* ── 1. JWT Decoder ──────────────────────────────────────────────────────── */

export const SAMPLE_JWT_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ5ZGNfZGV2XzEwMSIsIm5hbWUiOiJUYXJpcSBBbC1IYXJiaSIsInJvbGUiOiJhcmNoaXRlY3QiLCJpYXQiOjE3NjAwMDAwMDAsImV4cCI6MTg5MzQ1NjAwMH0.demo_signature_token_verify_on_server';

function decodeBase64UrlPart(part: string): string {
  const padded = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function decodeJwtToken(
  token: string,
  nowMs = Date.now(),
): ToolExecutionResult<{
  readonly headerJson: string;
  readonly payloadJson: string;
  readonly signature: string;
  readonly algorithm: string;
  readonly expired: boolean | null;
  readonly expiresAtIso: string | null;
  readonly issuedAtIso: string | null;
}> {
  const parts = token.trim().split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1]) {
    return {
      ok: false,
      errorAr: 'صيغة رمز JWT يجب أن تتكون من ثلاثة أجزاء مفصولة بنقطة.',
      errorEn: 'A valid JWT must contain three dot-separated segments.',
    };
  }
  try {
    const headerRaw = decodeBase64UrlPart(parts[0]);
    const payloadRaw = decodeBase64UrlPart(parts[1]);
    const header = JSON.parse(headerRaw) as Record<string, unknown>;
    const payload = JSON.parse(payloadRaw) as Record<string, unknown>;

    const exp = typeof payload.exp === 'number' ? payload.exp : null;
    const iat = typeof payload.iat === 'number' ? payload.iat : null;

    return {
      ok: true,
      data: {
        headerJson: JSON.stringify(header, null, 2),
        payloadJson: JSON.stringify(payload, null, 2),
        signature: parts[2],
        algorithm: typeof header.alg === 'string' ? header.alg : 'Unknown',
        expired: exp !== null ? exp * 1000 < nowMs : null,
        expiresAtIso: exp !== null ? new Date(exp * 1000).toISOString() : null,
        issuedAtIso: iat !== null ? new Date(iat * 1000).toISOString() : null,
      },
    };
  } catch {
    return {
      ok: false,
      errorAr: 'تعذر فك ترميز ترويسة أو حمولة الرمز.',
      errorEn: 'Failed to decode JWT header or payload.',
    };
  }
}

/* ── 2. Password Generator & Strength Meter ──────────────────────────────── */

export interface PasswordOptions {
  readonly length: number;
  readonly uppercase: boolean;
  readonly lowercase: boolean;
  readonly numbers: boolean;
  readonly symbols: boolean;
}

export function generateStrongPassword(opts: PasswordOptions): ToolExecutionResult<{
  readonly password: string;
  readonly entropyBits: number;
  readonly strengthAr: string;
  readonly strengthEn: string;
}> {
  const pools: string[] = [];
  if (opts.uppercase) pools.push('ABCDEFGHJKLMNPQRSTUVWXYZ');
  if (opts.lowercase) pools.push('abcdefghijkmnopqrstuvwxyz');
  if (opts.numbers) pools.push('23456789');
  if (opts.symbols) pools.push('!@#$%^&*()-_=+[]{}');

  if (pools.length === 0) {
    return {
      ok: false,
      errorAr: 'اختر مجموعة أحرف واحدة على الأقل لتوليد كلمة المرور.',
      errorEn: 'Select at least one character group.',
    };
  }

  const len = Math.max(8, Math.min(64, Math.floor(opts.length)));
  const combined = pools.join('');
  const chars: string[] = [];

  const getRandomInt = (max: number): number => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % max;
  };

  for (const pool of pools) {
    chars.push(pool[getRandomInt(pool.length)]);
  }
  while (chars.length < len) {
    chars.push(combined[getRandomInt(combined.length)]);
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = getRandomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  const entropyBits = Math.round(len * Math.log2(combined.length));
  const strengthAr =
    entropyBits >= 80 ? 'قوية جداً' : entropyBits >= 60 ? 'قوية' : 'متوسطة';
  const strengthEn =
    entropyBits >= 80 ? 'Very Strong' : entropyBits >= 60 ? 'Strong' : 'Moderate';

  return {
    ok: true,
    data: {
      password: chars.join(''),
      entropyBits,
      strengthAr,
      strengthEn,
    },
  };
}

/* ── 3. AES-256-GCM Client-Side Vault ────────────────────────────────────── */

export const SAMPLE_AES_TEXT = 'بيانات مشروع حساسة — Yemen Devs Secure Key Demo';
export const SAMPLE_AES_PASSPHRASE = 'YemenDevs#2026!Vault';

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptAesGcmText(
  plaintext: string,
  passphrase: string,
): Promise<ToolExecutionResult<string>> {
  if (!plaintext || !passphrase) {
    return {
      ok: false,
      errorAr: 'أدخل النص السري وعبارة المرور للتشفير.',
      errorEn: 'Enter both plaintext and passphrase.',
    };
  }
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(passphrase, salt);
    const cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(plaintext),
    );
    const payload = JSON.stringify({
      v: 1,
      alg: 'AES-256-GCM',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(cipherBuf)),
    });
    return { ok: true, data: payload };
  } catch {
    return {
      ok: false,
      errorAr: 'تعذر تشفير النص في بيئة المتصفح الحالية.',
      errorEn: 'Web Crypto encryption failed in this environment.',
    };
  }
}

export async function decryptAesGcmText(
  encryptedJson: string,
  passphrase: string,
): Promise<ToolExecutionResult<string>> {
  if (!encryptedJson.trim() || !passphrase) {
    return {
      ok: false,
      errorAr: 'أدخل الحزمة المشفرة وعبارة المرور الصحيحة.',
      errorEn: 'Enter encrypted payload and passphrase.',
    };
  }
  try {
    const parsed = JSON.parse(encryptedJson) as { salt?: string; iv?: string; ct?: string };
    if (!parsed.salt || !parsed.iv || !parsed.ct) {
      return {
        ok: false,
        errorAr: 'صيغة الحزمة المشفرة غير مكتملة.',
        errorEn: 'Invalid encrypted payload format.',
      };
    }
    const key = await deriveAesKey(passphrase, base64ToBytes(parsed.salt));
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(parsed.iv) as BufferSource },
      key,
      base64ToBytes(parsed.ct) as BufferSource,
    );
    return { ok: true, data: new TextDecoder().decode(plainBuf) };
  } catch {
    return {
      ok: false,
      errorAr: 'عبارة المرور غير صحيحة أو البيانات المشفرة تالفة.',
      errorEn: 'Incorrect passphrase or corrupted ciphertext.',
    };
  }
}

/* ── 4. Browser CSP Policy & SRI Integrity Builder ───────────────────────── */

export interface CspConfig {
  readonly defaultSelf: boolean;
  readonly scriptSelf: boolean;
  readonly styleSelfInline: boolean;
  readonly imgDataHttps: boolean;
  readonly connectSelf: boolean;
  readonly frameNone: boolean;
}

export const SAMPLE_CSP_CONFIG: CspConfig = {
  defaultSelf: true,
  scriptSelf: true,
  styleSelfInline: true,
  imgDataHttps: true,
  connectSelf: true,
  frameNone: true,
};

export function buildCspHeader(cfg: CspConfig): string {
  const directives: string[] = [];
  if (cfg.defaultSelf) directives.push("default-src 'self'");
  if (cfg.scriptSelf) directives.push("script-src 'self'");
  if (cfg.styleSelfInline) directives.push("style-src 'self' 'unsafe-inline'");
  if (cfg.imgDataHttps) directives.push("img-src 'self' data: https:");
  if (cfg.connectSelf) directives.push("connect-src 'self' https:");
  if (cfg.frameNone) directives.push("frame-ancestors 'none'");
  directives.push("base-uri 'self'", "form-action 'self'");
  return directives.join('; ');
}

export async function computeSriIntegrity(
  assetText: string,
  algo: 'SHA-256' | 'SHA-384' | 'SHA-512' = 'SHA-384',
): Promise<ToolExecutionResult<string>> {
  if (!assetText) {
    return {
      ok: false,
      errorAr: 'أدخل محتوى الملف البرمجي أو الأنماط لحساب بصمة SRI.',
      errorEn: 'Enter script or stylesheet content to compute SRI digest.',
    };
  }
  const digest = await crypto.subtle.digest(algo, new TextEncoder().encode(assetText));
  const b64 = bytesToBase64(new Uint8Array(digest));
  return { ok: true, data: `${algo.toLowerCase().replace('-', '')}-${b64}` };
}
