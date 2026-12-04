import type { ToolExecutionResult } from './types';

/* ── 1. HTML Entities Converter ──────────────────────────────────────────── */

export const SAMPLE_HTML_ENTITIES =
  '<div class="card" data-title="Yemen Devs & Atlas">أهلاً بكم في "مختبر المطور" < 2026 ></div>';

const ENTITY_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function encodeHtmlEntities(input: string): string {
  return input.replace(/[&<>"']/g, (ch) => ENTITY_MAP[ch] ?? ch);
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
}

/* ── 2. HTML Formatter ───────────────────────────────────────────────────── */

export const SAMPLE_HTML_CODE =
  '<section class="hero"><h1>مرحباً بكم في Yemen Devs</h1><p>منصة المبرمجين اليمنيين والعرب.</p><ul><li>أدوات</li><li>مشاريع</li></ul></section>';

const VOID_HTML_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

export function formatHtmlCode(
  input: string,
  mode: 'pretty' | 'minify' = 'pretty',
): ToolExecutionResult<string> {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'أدخل شيفرة HTML لتنسيقها أو ضغطها.',
      errorEn: 'Enter HTML code to format or minify.',
    };
  }
  const tokens = trimmed.replace(/>\s+</g, '><').match(/<[^>]+>|[^<]+/g) ?? [];
  if (mode === 'minify') {
    return { ok: true, data: tokens.map((t) => t.trim()).filter(Boolean).join('') };
  }
  let indent = 0;
  const lines: string[] = [];
  for (const token of tokens) {
    if (token.startsWith('</')) {
      indent = Math.max(0, indent - 1);
      lines.push(`${'  '.repeat(indent)}${token}`);
    } else if (token.startsWith('<')) {
      const tag = token.slice(1).split(/[\s>/]/)[0].toLowerCase();
      lines.push(`${'  '.repeat(indent)}${token}`);
      if (!token.endsWith('/>') && !token.startsWith('<!') && !VOID_HTML_TAGS.has(tag)) {
        indent += 1;
      }
    } else if (token.trim()) {
      lines.push(`${'  '.repeat(indent)}${token.trim()}`);
    }
  }
  return { ok: true, data: lines.join('\n') };
}

/* ── 3. CSS Formatter / Minifier ─────────────────────────────────────────── */

export const SAMPLE_CSS_CODE = `.atlas-card{background:rgba(28,32,48,0.8);border:1px solid rgba(140,148,255,0.28);border-radius:16px;padding:20px;color:#f8fafc;}.atlas-card:hover{transform:translateY(-2px);}`;

export function formatCssCode(
  input: string,
  mode: 'pretty' | 'minify' = 'pretty',
): ToolExecutionResult<string> {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'أدخل شيفرة CSS لتنسيقها أو ضغطها.',
      errorEn: 'Enter CSS rules to format or minify.',
    };
  }
  if (mode === 'minify') {
    const out = trimmed
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}:;,])\s*/g, '$1')
      .replace(/;}/g, '}')
      .trim();
    return { ok: true, data: out };
  }
  const out = trimmed
    .replace(/\s+/g, ' ')
    .replace(/\s*\{\s*/g, ' {\n  ')
    .replace(/;\s*/g, ';\n  ')
    .replace(/\s*}\s*/g, '\n}\n\n')
    .replace(/\n {2}\n}/g, '\n}')
    .trim();
  return { ok: true, data: out };
}

/* ── 4. JavaScript Formatter / Minifier ──────────────────────────────────── */

export const SAMPLE_JS_CODE = `function greetDeveloper(name, city){const msg="أهلاً "+name+" من "+city;if(name){return msg.trim();}return "مرحباً";}`;

export function formatJsCode(
  input: string,
  mode: 'pretty' | 'minify' = 'pretty',
): ToolExecutionResult<string> {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'أدخل شيفرة JavaScript لتنسيقها أو تصغيرها.',
      errorEn: 'Enter JavaScript code to format or minify.',
    };
  }
  if (mode === 'minify') {
    const out = trimmed
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}();,:])\s*/g, '$1')
      .trim();
    return { ok: true, data: out };
  }

  let indent = 0;
  let out = '';
  let inString: string | null = null;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (inString) {
      out += ch;
      if (ch === inString && trimmed[i - 1] !== '\\') inString = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inString = ch;
      out += ch;
      continue;
    }
    if (ch === '{') {
      indent += 1;
      out = `${out.trimEnd()} {\n${'  '.repeat(indent)}`;
    } else if (ch === '}') {
      indent = Math.max(0, indent - 1);
      out = `${out.trimEnd()}\n${'  '.repeat(indent)}}`;
      if (trimmed[i + 1] && trimmed[i + 1] !== ';') {
        out += `\n${'  '.repeat(indent)}`;
      }
    } else if (ch === ';') {
      out = `${out.trimEnd()};\n${'  '.repeat(indent)}`;
    } else if (ch === '\n' || ch === '\r') {
      continue;
    } else {
      out += ch;
    }
  }
  return {
    ok: true,
    data: out
      .split('\n')
      .map((l) => l.trimEnd())
      .filter((l, idx, arr) => !(l === '' && arr[idx - 1] === ''))
      .join('\n')
      .trim(),
  };
}

/* ── 5. Web Live Playground Document Builder ─────────────────────────────── */

export const SAMPLE_WEB_SANDBOX = {
  html: `<div class="badge-card">\n  <h2>Yemen Devs Live Studio</h2>\n  <p>تعديل حي لصفحات الويب مباشرة داخل المتصفح</p>\n  <button id="ping-btn">اختبر التفاعل</button>\n</div>`,
  css: `body{margin:0;padding:24px;font-family:system-ui,sans-serif;background:#12141e;color:#f8fafc;display:grid;place-items:center;min-height:80vh;}\n.badge-card{padding:24px;border-radius:16px;background:rgba(140,148,255,0.12);border:1px solid rgba(140,148,255,0.35);text-align:center;max-width:340px;}\nbutton{margin-top:12px;padding:10px 18px;border:0;border-radius:10px;background:#8c94ff;color:#111322;font-weight:700;cursor:pointer;}`,
  js: `document.getElementById('ping-btn')?.addEventListener('click', (e) => {\n  e.target.textContent = 'تم التفاعل بنجاح!';\n});`,
} as const;

export function buildWebSandboxDocument(html: string, css: string, js: string): string {
  const safeCss = css.replace(/<\/style/gi, '<\\/style');
  const safeJs = js.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head><meta charset="utf-8"><style>${safeCss}</style></head>
<body>${html}<script>${safeJs}</script></body>
</html>`;
}

/* ── 6. CSS Gradient Generator ───────────────────────────────────────────── */

export const SAMPLE_GRADIENT = {
  type: 'linear' as const,
  angle: 135,
  colorA: '#8c94ff',
  colorB: '#38bdf8',
  colorC: '#12141e',
  useThreeStops: false,
};

export function buildCssGradient(opts: {
  readonly type: 'linear' | 'radial';
  readonly angle: number;
  readonly colorA: string;
  readonly colorB: string;
  readonly colorC?: string;
  readonly useThreeStops?: boolean;
}): string {
  const stops =
    opts.useThreeStops && opts.colorC
      ? `${opts.colorA} 0%, ${opts.colorB} 52%, ${opts.colorC} 100%`
      : `${opts.colorA} 0%, ${opts.colorB} 100%`;
  if (opts.type === 'radial') {
    return `background: radial-gradient(circle at center, ${stops});`;
  }
  return `background: linear-gradient(${opts.angle}deg, ${stops});`;
}

/* ── 7. CSS Box Shadow Generator ─────────────────────────────────────────── */

export const SAMPLE_SHADOW = {
  offsetX: 0,
  offsetY: 16,
  blur: 36,
  spread: -10,
  color: '#8c94ff',
  opacity: 0.36,
  inset: false,
};

export function buildCssBoxShadow(opts: {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly blur: number;
  readonly spread: number;
  readonly color: string;
  readonly opacity: number;
  readonly inset: boolean;
}): string {
  const cleanHex = opts.color.replace('#', '');
  const r = Number.parseInt(cleanHex.slice(0, 2) || '8c', 16);
  const g = Number.parseInt(cleanHex.slice(2, 4) || '94', 16);
  const b = Number.parseInt(cleanHex.slice(4, 6) || 'ff', 16);
  const rgba = `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, opts.opacity)).toFixed(2)})`;
  return `box-shadow: ${opts.inset ? 'inset ' : ''}${opts.offsetX}px ${opts.offsetY}px ${opts.blur}px ${opts.spread}px ${rgba};`;
}

/* ── 8. CSS Units Converter ──────────────────────────────────────────────── */

export function convertCssUnits(
  pxValue: number,
  rootFontSize = 16,
  viewportWidth = 1440,
  viewportHeight = 900,
): {
  readonly px: number;
  readonly rem: string;
  readonly em: string;
  readonly pt: string;
  readonly vw: string;
  readonly vh: string;
  readonly percent: string;
} {
  const safeRoot = Math.max(1, rootFontSize);
  const safeVw = Math.max(1, viewportWidth);
  const safeVh = Math.max(1, viewportHeight);
  return {
    px: pxValue,
    rem: (pxValue / safeRoot).toFixed(4).replace(/\.?0+$/, ''),
    em: (pxValue / safeRoot).toFixed(4).replace(/\.?0+$/, ''),
    pt: (pxValue * 0.75).toFixed(2).replace(/\.?0+$/, ''),
    vw: ((pxValue / safeVw) * 100).toFixed(3).replace(/\.?0+$/, ''),
    vh: ((pxValue / safeVh) * 100).toFixed(3).replace(/\.?0+$/, ''),
    percent: ((pxValue / safeRoot) * 100).toFixed(1).replace(/\.0$/, ''),
  };
}

/* ── 9. CSS Glassmorphism & Border Radius Studio ─────────────────────────── */

export function buildGlassUiCss(opts: {
  readonly blur: number;
  readonly bgAlpha: number;
  readonly borderAlpha: number;
  readonly radiusTopLeft: number;
  readonly radiusTopRight: number;
  readonly radiusBottomRight: number;
  readonly radiusBottomLeft: number;
}): string {
  return [
    `background: rgba(140, 148, 255, ${opts.bgAlpha.toFixed(2)});`,
    `backdrop-filter: blur(${opts.blur}px) saturate(150%);`,
    `-webkit-backdrop-filter: blur(${opts.blur}px) saturate(150%);`,
    `border: 1px solid rgba(255, 255, 255, ${opts.borderAlpha.toFixed(2)});`,
    `border-radius: ${opts.radiusTopLeft}px ${opts.radiusTopRight}px ${opts.radiusBottomRight}px ${opts.radiusBottomLeft}px;`,
  ].join('\n');
}

/* ── 10. Flexbox & CSS Grid Layout Studio ────────────────────────────────── */

export function buildLayoutCss(opts: {
  readonly mode: 'flex' | 'grid';
  readonly columns: number;
  readonly gapPx: number;
  readonly justify: string;
  readonly align: string;
}): string {
  if (opts.mode === 'grid') {
    return [
      `display: grid;`,
      `grid-template-columns: repeat(${opts.columns}, minmax(0, 1fr));`,
      `gap: ${opts.gapPx}px;`,
      `align-items: ${opts.align};`,
    ].join('\n');
  }
  return [
    `display: flex;`,
    `flex-wrap: wrap;`,
    `justify-content: ${opts.justify};`,
    `align-items: ${opts.align};`,
    `gap: ${opts.gapPx}px;`,
  ].join('\n');
}

/* ── 11. SVG Viewer & Optimizer ──────────────────────────────────────────── */

export const SAMPLE_SVG_CODE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <!-- Yemen Devs emblem -->
  <rect x="8" y="8" width="104" height="104" rx="24" fill="#12141e" stroke="#8c94ff" stroke-width="3" />
  <circle cx="60" cy="60" r="28" fill="none" stroke="#38bdf8" stroke-width="4" />
  <circle cx="60" cy="60" r="10" fill="#8c94ff" />
</svg>`;

export function optimizeSvgMarkup(svg: string): ToolExecutionResult<{
  readonly optimized: string;
  readonly originalBytes: number;
  readonly optimizedBytes: number;
  readonly hasUnsafeScripts: boolean;
}> {
  const trimmed = svg.trim();
  if (!trimmed || !/<svg[\s>]/i.test(trimmed)) {
    return {
      ok: false,
      errorAr: 'أدخل شيفرة SVG صالحة تبدأ بوسم svg.',
      errorEn: 'Enter valid SVG markup starting with an <svg> element.',
    };
  }
  const hasUnsafeScripts = /<script[\s>]|on\w+\s*=/i.test(trimmed);
  const sanitized = trimmed
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();

  const encoder = new TextEncoder();
  return {
    ok: true,
    data: {
      optimized: sanitized,
      originalBytes: encoder.encode(trimmed).length,
      optimizedBytes: encoder.encode(sanitized).length,
      hasUnsafeScripts,
    },
  };
}

/* ── 12 & 13. Image Helpers (Compression Stats & RGB Quantization) ───────── */

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function extractPaletteFromRgba(
  rgba: Uint8ClampedArray,
  maxColors = 6,
): readonly string[] {
  const buckets = new Map<string, number>();
  const step = Math.max(4, Math.floor(rgba.length / 4 / 2000) * 4);
  for (let i = 0; i < rgba.length; i += step) {
    if (rgba[i + 3] < 128) continue;
    const r = Math.round(rgba[i] / 24) * 24;
    const g = Math.round(rgba[i + 1] / 24) * 24;
    const b = Math.round(rgba[i + 2] / 24) * 24;
    const hex = `#${[r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
    buckets.set(hex, (buckets.get(hex) ?? 0) + 1);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxColors)
    .map(([hex]) => hex.toUpperCase());
}

/* ── 14. SEO, Open Graph & HTML Auditor Studio ───────────────────────────── */

export interface SeoInput {
  readonly title: string;
  readonly description: string;
  readonly url: string;
  readonly siteName: string;
  readonly imageUrl: string;
}

export const SAMPLE_SEO_INPUT: SeoInput = {
  title: 'Yemen Devs — ملتقى المبرمجين ومختبر المطور',
  description: 'منصة مجتمعية وهندسية تضم 58 أداة مطور ومعرض مشاريع مفتوحة المصدر وخرائط تعلم.',
  url: 'https://yemendevs.org',
  siteName: 'Yemen Devs',
  imageUrl: 'https://yemendevs.org/og-cover.png',
};

export function buildSeoBundle(input: SeoInput): {
  readonly metaTags: string;
  readonly jsonLd: string;
  readonly auditFindings: readonly { readonly labelAr: string; readonly labelEn: string; readonly passed: boolean }[];
} {
  const t = input.title.trim();
  const d = input.description.trim();
  const metaTags = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${input.siteName.trim()}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${input.url.trim()}" />`,
    `<meta property="og:image" content="${input.imageUrl.trim()}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join('\n');

  const jsonLd = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: input.siteName.trim() || t,
      description: d,
      url: input.url.trim(),
    },
    null,
    2,
  );

  const auditFindings = [
    {
      labelAr: `طول العنوان (${t.length} حرف — المثالي 30 إلى 65)`,
      labelEn: `Title length (${t.length} chars — ideal 30–65)`,
      passed: t.length >= 25 && t.length <= 70,
    },
    {
      labelAr: `طول الوصف (${d.length} حرف — المثالي 70 إلى 160)`,
      labelEn: `Description length (${d.length} chars — ideal 70–160)`,
      passed: d.length >= 50 && d.length <= 165,
    },
    {
      labelAr: 'الرابط الأساسي بصيغة HTTPS آمنة',
      labelEn: 'Canonical URL uses HTTPS',
      passed: input.url.trim().startsWith('https://'),
    },
  ];

  return { metaTags, jsonLd, auditFindings };
}

/* ── 15. Pixel Art Sprite Studio ─────────────────────────────────────────── */

export function buildSamplePixelGrid(size = 8): string[][] {
  const grid = Array.from({ length: size }, () => Array<string>(size).fill(''));
  const pattern = [
    '..XXXX..',
    '.XXXXXX.',
    'XX.XX.XX',
    'XXXXXXXX',
    'XXXXXXXX',
    '.X.XX.X.',
    'X......X',
    '.X....X.',
  ];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (pattern[r]?.[c] === 'X') {
        grid[r][c] = r < 4 ? '#8c94ff' : '#38bdf8';
      }
    }
  }
  return grid;
}

export function pixelGridToSvg(grid: readonly (readonly string[])[], cellPx = 24): string {
  const rows = grid.length;
  const cols = grid[0]?.length ?? rows;
  const rects: string[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const fill = grid[r][c];
      if (fill) {
        rects.push(`<rect x="${c * cellPx}" y="${r * cellPx}" width="${cellPx}" height="${cellPx}" fill="${fill}" />`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * cellPx} ${rows * cellPx}" width="${cols * cellPx}" height="${rows * cellPx}">${rects.join('')}</svg>`;
}
