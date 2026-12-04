import type { ToolExecutionResult } from './types';

/* ── 1. HTTP Request Builder & Status Reference ──────────────────────────── */

export const SAMPLE_HTTP_CONFIG = {
  method: 'GET' as const,
  url: 'https://jsonplaceholder.typicode.com/todos/1',
  headersJson: '{\n  "Accept": "application/json"\n}',
  body: '',
};

export function validateHttpRequestConfig(config: {
  readonly method: string;
  readonly url: string;
  readonly headersJson: string;
}): ToolExecutionResult<{
  readonly normalizedUrl: string;
  readonly headers: Record<string, string>;
}> {
  const trimmed = config.url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      ok: false,
      errorAr: 'يجب أن يبدأ الرابط بـ http أو https.',
      errorEn: 'URL must start with http:// or https://.',
    };
  }
  try {
    const parsedUrl = new URL(trimmed);
    const parsedHeaders: unknown = config.headersJson.trim()
      ? JSON.parse(config.headersJson)
      : {};
    if (!parsedHeaders || typeof parsedHeaders !== 'object' || Array.isArray(parsedHeaders)) {
      return {
        ok: false,
        errorAr: 'يجب أن تكون الترويسات بصيغة كائن JSON صالح.',
        errorEn: 'Headers must be a valid JSON object.',
      };
    }
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsedHeaders as Record<string, unknown>)) {
      headers[k] = String(v);
    }
    return { ok: true, data: { normalizedUrl: parsedUrl.toString(), headers } };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid input';
    return {
      ok: false,
      errorAr: `تحقق من صحة الرابط أو ترويسات JSON: ${msg}`,
      errorEn: `Check URL or JSON headers: ${msg}`,
    };
  }
}

/* ── 2. DNS Records Reference & DoH Query Helper ─────────────────────────── */

export type DnsRecordType = 'A' | 'AAAA' | 'MX' | 'TXT' | 'CNAME' | 'NS';

export const DNS_RECORD_GUIDES: Record<DnsRecordType, { readonly ar: string; readonly en: string }> = {
  A: { ar: 'يربط اسم النطاق بعنوان خادم IPv4.', en: 'Maps domain name to IPv4 server address.' },
  AAAA: { ar: 'يربط النطاق بعنوان IPv6 الحديث.', en: 'Maps domain name to IPv6 address.' },
  MX: { ar: 'يحدد خوادم البريد الإلكتروني المسؤولة عن الاستقبال.', en: 'Directs email traffic to mail servers.' },
  TXT: { ar: 'يخزن نصوص التحقق وسجلات SPF و DKIM.', en: 'Stores verification tokens, SPF, and DKIM policies.' },
  CNAME: { ar: 'يشير بنطاق فرعي كاسم مستعار لنطاق آخر.', en: 'Aliases one hostname to another canonical name.' },
  NS: { ar: 'يحدد خوادم الأسماء المعتمدة لإدارة النطاق.', en: 'Lists authoritative nameservers for the domain.' },
};

export function sanitizeDomainInput(raw: string): ToolExecutionResult<string> {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .toLowerCase();
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleaned)) {
    return {
      ok: false,
      errorAr: 'أدخل اسم نطاق صالحاً مثل yemendevs.org أو cloudflare.com.',
      errorEn: 'Enter a valid domain such as yemendevs.org or cloudflare.com.',
    };
  }
  return { ok: true, data: cleaned };
}

/* ── 3. URL Anatomy Parser ───────────────────────────────────────────────── */

export const SAMPLE_URL_PARSER =
  'https://api.yemendevs.org:8443/v2/projects/search?lang=ar&stack=typescript#results';

export function parseUrlAnatomy(raw: string): ToolExecutionResult<{
  readonly protocol: string;
  readonly hostname: string;
  readonly port: string;
  readonly pathname: string;
  readonly hash: string;
  readonly origin: string;
  readonly params: readonly { readonly key: string; readonly value: string }[];
}> {
  try {
    const u = new URL(raw.trim());
    const params: { key: string; value: string }[] = [];
    u.searchParams.forEach((value, key) => params.push({ key, value }));
    return {
      ok: true,
      data: {
        protocol: u.protocol.replace(':', ''),
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? '443' : '80'),
        pathname: u.pathname,
        hash: u.hash || '—',
        origin: u.origin,
        params,
      },
    };
  } catch {
    return {
      ok: false,
      errorAr: 'أدخل رابطاً كاملاً يبدأ بـ https أو http.',
      errorEn: 'Enter a complete URL starting with http:// or https://.',
    };
  }
}

/* ── 4. cURL Parser, OpenAPI Validator & HTTP Codes ──────────────────────── */

export const SAMPLE_CURL_CMD = `curl -X POST "https://api.yemendevs.org/v1/projects" -H "Authorization: Bearer token_123" -H "Content-Type: application/json" -d '{"name":"Atlas","public":true}'`;

export const SAMPLE_OPENAPI_JSON = `{
  "openapi": "3.0.3",
  "info": { "title": "Yemen Devs API", "version": "1.0.0" },
  "paths": {
    "/projects": { "get": { "summary": "List open source projects" } },
    "/lab/tools": { "get": { "summary": "List developer tools" } }
  }
}`;

export function parseCurlCommand(cmd: string): ToolExecutionResult<{
  readonly method: string;
  readonly url: string;
  readonly headers: Record<string, string>;
  readonly body: string;
  readonly fetchSnippet: string;
}> {
  const cleaned = cmd.replace(/\\\s*\n/g, ' ').trim();
  if (!cleaned.toLowerCase().startsWith('curl')) {
    return {
      ok: false,
      errorAr: 'يجب أن يبدأ الأمر بكلمة curl.',
      errorEn: 'Command must begin with curl.',
    };
  }
  const urlMatch = cleaned.match(/https?:\/\/[^\s'"]+/);
  if (!urlMatch) {
    return {
      ok: false,
      errorAr: 'لم يتم العثور على رابط HTTP/HTTPS داخل الأمر.',
      errorEn: 'No HTTP/HTTPS URL found in command.',
    };
  }
  const methodMatch = cleaned.match(/(?:-X|--request)\s+([A-Z]+)/i);
  const headers: Record<string, string> = {};
  const headerRegex = /(?:-H|--header)\s+['"]([^'"]+)['"]/g;
  let hm: RegExpExecArray | null;
  while ((hm = headerRegex.exec(cleaned)) !== null) {
    const idx = hm[1].indexOf(':');
    if (idx > 0) {
      headers[hm[1].slice(0, idx).trim()] = hm[1].slice(idx + 1).trim();
    }
  }
  const bodyMatch = cleaned.match(/(?:-d|--data|--data-raw)\s+['"]([\s\S]*?)['"]/);
  const body = bodyMatch ? bodyMatch[1] : '';
  const method = (methodMatch?.[1] ?? (body ? 'POST' : 'GET')).toUpperCase();

  const fetchSnippet = `const res = await fetch('${urlMatch[0]}', {\n  method: '${method}',\n  headers: ${JSON.stringify(headers, null, 2)}${body ? `,\n  body: ${JSON.stringify(body)}` : ''}\n});`;

  return {
    ok: true,
    data: { method, url: urlMatch[0], headers, body, fetchSnippet },
  };
}

export function validateOpenApiSpec(raw: string): ToolExecutionResult<{
  readonly title: string;
  readonly version: string;
  readonly endpoints: readonly { readonly path: string; readonly method: string; readonly summary: string }[];
}> {
  try {
    const parsed = JSON.parse(raw) as {
      openapi?: string;
      info?: { title?: string; version?: string };
      paths?: Record<string, Record<string, { summary?: string }>>;
    };
    if (!parsed.openapi || !parsed.info?.title || !parsed.paths) {
      return {
        ok: false,
        errorAr: 'المواصفة تنقصها الحقول الأساسية openapi و info و paths.',
        errorEn: 'Specification requires openapi, info, and paths objects.',
      };
    }
    const endpoints: { path: string; method: string; summary: string }[] = [];
    for (const [pathKey, methodsObj] of Object.entries(parsed.paths)) {
      for (const [m, detail] of Object.entries(methodsObj)) {
        endpoints.push({
          path: pathKey,
          method: m.toUpperCase(),
          summary: detail?.summary ?? 'No summary',
        });
      }
    }
    return {
      ok: true,
      data: {
        title: parsed.info.title,
        version: parsed.info.version ?? '1.0.0',
        endpoints,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error';
    return {
      ok: false,
      errorAr: `خطأ في قراءة OpenAPI JSON: ${msg}`,
      errorEn: `Invalid OpenAPI JSON: ${msg}`,
    };
  }
}

/* ── 5. IPv4 CIDR Subnet & User-Agent Inspector ──────────────────────────── */

export const SAMPLE_CIDR_INPUT = '192.168.10.25/24';
export const SAMPLE_UA_INPUT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export function calculateIpv4Subnet(cidrInput: string): ToolExecutionResult<{
  readonly ip: string;
  readonly prefix: number;
  readonly mask: string;
  readonly network: string;
  readonly broadcast: string;
  readonly firstHost: string;
  readonly lastHost: string;
  readonly usableHosts: number;
  readonly ipClass: string;
  readonly isPrivate: boolean;
}> {
  const match = cidrInput.trim().match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/);
  if (!match) {
    return {
      ok: false,
      errorAr: 'أدخل العنوان بصيغة CIDR مثل 192.168.1.10/24.',
      errorEn: 'Enter CIDR notation such as 192.168.1.10/24.',
    };
  }
  const octets = match[1].split('.').map(Number);
  const prefix = Number(match[2]);
  if (octets.some((o) => o < 0 || o > 255) || prefix < 0 || prefix > 32) {
    return {
      ok: false,
      errorAr: 'قيم العنوان أو القناع خارج النطاق (0-32).',
      errorEn: 'IP octets or CIDR prefix out of range (0-32).',
    };
  }

  const ipInt =
    (((octets[0] << 24) >>> 0) +
      ((octets[1] << 16) >>> 0) +
      ((octets[2] << 8) >>> 0) +
      octets[3]) >>>
    0;
  const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const netInt = (ipInt & maskInt) >>> 0;
  const bcastInt = (netInt | (~maskInt >>> 0)) >>> 0;
  const toIp = (n: number) =>
    [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');

  const totalAddresses = Math.pow(2, 32 - prefix);
  const usableHosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.max(0, totalAddresses - 2);
  const firstOctet = octets[0];

  return {
    ok: true,
    data: {
      ip: match[1],
      prefix,
      mask: toIp(maskInt),
      network: toIp(netInt),
      broadcast: toIp(bcastInt),
      firstHost: prefix >= 31 ? toIp(netInt) : toIp((netInt + 1) >>> 0),
      lastHost: prefix >= 31 ? toIp(bcastInt) : toIp((bcastInt - 1) >>> 0),
      usableHosts,
      ipClass: firstOctet < 128 ? 'A' : firstOctet < 192 ? 'B' : firstOctet < 224 ? 'C' : 'D/E',
      isPrivate:
        firstOctet === 10 ||
        (firstOctet === 172 && octets[1] >= 16 && octets[1] <= 31) ||
        (firstOctet === 192 && octets[1] === 168),
    },
  };
}

export function inspectUserAgentString(ua: string): {
  readonly browser: string;
  readonly os: string;
  readonly deviceAr: string;
  readonly deviceEn: string;
} {
  const s = ua.trim();
  const browser =
    /Edg\/([\d.]+)/.exec(s)?.[0] ||
    /Chrome\/([\d.]+)/.exec(s)?.[0] ||
    /Firefox\/([\d.]+)/.exec(s)?.[0] ||
    (/Safari\/[\d.]+/.test(s) && !/Chrome/.test(s) ? 'Safari' : 'Unknown');
  const os = /Windows NT 10\.0/.test(s)
    ? 'Windows 10/11'
    : /Android ([\d.]+)/.exec(s)?.[0] ||
      /iPhone OS ([\d_]+)/.exec(s)?.[0] ||
      (/Mac OS X/.test(s) ? 'macOS' : /Linux/.test(s) ? 'Linux' : 'Unknown');
  const isMobile = /Mobile|Android|iPhone/i.test(s);
  return {
    browser,
    os,
    deviceAr: isMobile ? 'هاتف محمول' : 'حاسوب مكتبي',
    deviceEn: isMobile ? 'Mobile' : 'Desktop',
  };
}

/* ── 6. SSL/TLS & Security Headers Inspector ─────────────────────────────── */

export const SAMPLE_SECURITY_HEADERS = `strict-transport-security: max-age=31536000; includeSubDomains
x-content-type-options: nosniff
x-frame-options: DENY
referrer-policy: strict-origin-when-cross-origin
content-security-policy: default-src 'self'`;

export function auditSecurityHeaders(rawHeaders: string): {
  readonly score: number;
  readonly checks: readonly {
    readonly header: string;
    readonly present: boolean;
    readonly tipAr: string;
    readonly tipEn: string;
  }[];
} {
  const lower = rawHeaders.toLowerCase();
  const rules = [
    {
      header: 'Strict-Transport-Security',
      key: 'strict-transport-security',
      tipAr: 'يفرض استخدام HTTPS المشفر ويمنع خفض الاتصال.',
      tipEn: 'Enforces HTTPS and protects against downgrade attacks.',
    },
    {
      header: 'Content-Security-Policy',
      key: 'content-security-policy',
      tipAr: 'يحدّ من مصادر السكربتات لمنع هجمات حقن الشيفرة.',
      tipEn: 'Restricts script origins to defend against XSS.',
    },
    {
      header: 'X-Content-Type-Options',
      key: 'x-content-type-options',
      tipAr: 'يمنع المتصفح من تخمين نوع الملفات بشكل غير آمن.',
      tipEn: 'Prevents MIME-type sniffing.',
    },
    {
      header: 'X-Frame-Options',
      key: 'x-frame-options',
      tipAr: 'يحمي الصفحة من التضمين المخادع داخل إطارات خارجية.',
      tipEn: 'Protects against clickjacking framing.',
    },
    {
      header: 'Referrer-Policy',
      key: 'referrer-policy',
      tipAr: 'يتحكم في بيانات الرابط المرسلة للجهات الخارجية.',
      tipEn: 'Controls referrer leakage across origins.',
    },
  ];
  const checks = rules.map((r) => ({
    header: r.header,
    present: lower.includes(r.key),
    tipAr: r.tipAr,
    tipEn: r.tipEn,
  }));
  const passed = checks.filter((c) => c.present).length;
  return {
    score: Math.round((passed / checks.length) * 100),
    checks,
  };
}

/* ── 7. Cron Expression Helper ───────────────────────────────────────────── */

export const SAMPLE_CRON_EXPR = '0 */6 * * 1-5';

export function evaluateCronExpression(expr: string): ToolExecutionResult<{
  readonly minute: string;
  readonly hour: string;
  readonly dayOfMonth: string;
  readonly month: string;
  readonly dayOfWeek: string;
  readonly summaryAr: string;
  readonly summaryEn: string;
}> {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return {
      ok: false,
      errorAr: 'تعبير الجدولة القياسي يتكون من 5 خانات مفصولة بمسافات (دقيقة ساعة يوم شهر أسبوع).',
      errorEn: 'Standard cron expressions have 5 space-separated fields (min hour dom mon dow).',
    };
  }
  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
  const fieldValid = /^(\*|\d+|\*\/\d+|\d+-\d+|\d+(,\d+)+)$/;
  if (!parts.every((p) => fieldValid.test(p))) {
    return {
      ok: false,
      errorAr: 'تأكد من كتابة أرقام أو رموز جدولة قياسية (* أو نطاقات مثل 1-5).',
      errorEn: 'Use valid cron tokens (*, numbers, */step, or ranges like 1-5).',
    };
  }

  const descMin = minute === '*' ? 'كل دقيقة' : minute.startsWith('*/') ? `كل ${minute.slice(2)} دقيقة` : `عند الدقيقة ${minute}`;
  const descHour = hour === '*' ? 'كل ساعة' : hour.startsWith('*/') ? `كل ${hour.slice(2)} ساعات` : `الساعة ${hour}`;
  const descDow = dayOfWeek === '*' ? 'طوال أيام الأسبوع' : `في أيام الأسبوع (${dayOfWeek})`;

  return {
    ok: true,
    data: {
      minute,
      hour,
      dayOfMonth,
      month,
      dayOfWeek,
      summaryAr: `يعمل الجدول ${descMin}، خلال ${descHour}، ${descDow}.`,
      summaryEn: `Runs at minute (${minute}), hour (${hour}), day-of-month (${dayOfMonth}), month (${month}), day-of-week (${dayOfWeek}).`,
    },
  };
}
