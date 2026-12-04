import type { ToolExecutionResult } from './types';

/* ── 1. JSON Tree, Schema & Structural Diff ─────────────────────────────── */

export interface JsonTreeNode {
  readonly path: string;
  readonly key: string;
  readonly valueType: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
  readonly preview: string;
  readonly children: readonly JsonTreeNode[];
}

export interface JsonDiffEntry {
  readonly path: string;
  readonly status: 'added' | 'removed' | 'changed';
  readonly before?: string;
  readonly after?: string;
}

export interface JsonSchemaProperty {
  readonly type: string | readonly string[];
  readonly items?: JsonSchemaObject;
  readonly properties?: Record<string, JsonSchemaProperty>;
  readonly required?: readonly string[];
}

export interface JsonSchemaObject {
  readonly $schema?: string;
  readonly type: string;
  readonly properties?: Record<string, JsonSchemaProperty>;
  readonly required?: readonly string[];
  readonly items?: JsonSchemaObject;
}

export const SAMPLE_JSON_TREE_A = `{
  "platform": "Yemen Devs",
  "version": 2,
  "active": true,
  "modules": ["lab", "community", "learning"],
  "maintainer": {
    "name": "Tariq",
    "city": "Sana'a"
  }
}`;

export const SAMPLE_JSON_TREE_B = `{
  "platform": "Yemen Devs Atlas",
  "version": 3,
  "active": true,
  "modules": ["lab", "community", "projects"],
  "maintainer": {
    "name": "Tariq",
    "city": "Aden",
    "remote": true
  }
}`;

function inferSchemaNode(val: unknown): JsonSchemaObject {
  if (val === null) return { type: 'null' };
  if (Array.isArray(val)) {
    return {
      type: 'array',
      items: val.length > 0 ? inferSchemaNode(val[0]) : { type: 'string' },
    };
  }
  if (typeof val === 'object') {
    const record = val as Record<string, unknown>;
    const properties: Record<string, JsonSchemaProperty> = {};
    const required: string[] = [];
    for (const [k, v] of Object.entries(record)) {
      required.push(k);
      properties[k] = inferSchemaNode(v);
    }
    return { type: 'object', properties, required };
  }
  if (typeof val === 'number') {
    return { type: Number.isInteger(val) ? 'integer' : 'number' };
  }
  return { type: typeof val };
}

function toJsonTree(val: unknown, key: string, path: string, depth = 0): JsonTreeNode {
  if (val === null) {
    return { path, key, valueType: 'null', preview: 'null', children: [] };
  }
  if (Array.isArray(val)) {
    return {
      path,
      key,
      valueType: 'array',
      preview: `[${val.length}]`,
      children:
        depth > 6
          ? []
          : val.map((item, idx) => toJsonTree(item, `[${idx}]`, `${path}[${idx}]`, depth + 1)),
    };
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    return {
      path,
      key,
      valueType: 'object',
      preview: `{${entries.length}}`,
      children:
        depth > 6
          ? []
          : entries.map(([k, v]) => toJsonTree(v, k, path ? `${path}.${k}` : k, depth + 1)),
    };
  }
  const valueType =
    typeof val === 'string'
      ? 'string'
      : typeof val === 'number'
        ? 'number'
        : 'boolean';
  return {
    path,
    key,
    valueType,
    preview: typeof val === 'string' ? `"${val}"` : String(val),
    children: [],
  };
}

export function analyzeJsonTreeAndSchema(input: string): ToolExecutionResult<{
  readonly tree: JsonTreeNode;
  readonly schemaJson: string;
}> {
  if (!input.trim()) {
    return {
      ok: false,
      errorAr: 'أدخل بيانات JSON صالحة للاستكشاف.',
      errorEn: 'Enter valid JSON input to explore.',
    };
  }
  try {
    const parsed: unknown = JSON.parse(input);
    const tree = toJsonTree(parsed, 'root', '$');
    const schema: JsonSchemaObject = {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      ...inferSchemaNode(parsed),
    };
    return {
      ok: true,
      data: {
        tree,
        schemaJson: JSON.stringify(schema, null, 2),
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error';
    return {
      ok: false,
      errorAr: `تعذر تحليل JSON: ${msg}`,
      errorEn: `Invalid JSON: ${msg}`,
    };
  }
}

function diffJsonValues(
  a: unknown,
  b: unknown,
  path: string,
  out: JsonDiffEntry[],
): void {
  if (Object.is(a, b)) return;
  if (
    a !== null &&
    b !== null &&
    typeof a === 'object' &&
    typeof b === 'object' &&
    !Array.isArray(a) &&
    !Array.isArray(b)
  ) {
    const recA = a as Record<string, unknown>;
    const recB = b as Record<string, unknown>;
    const keys = new Set([...Object.keys(recA), ...Object.keys(recB)]);
    for (const k of keys) {
      const nextPath = `${path}.${k}`;
      if (!(k in recA)) {
        out.push({ path: nextPath, status: 'added', after: JSON.stringify(recB[k]) });
      } else if (!(k in recB)) {
        out.push({ path: nextPath, status: 'removed', before: JSON.stringify(recA[k]) });
      } else {
        diffJsonValues(recA[k], recB[k], nextPath, out);
      }
    }
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i += 1) {
      const nextPath = `${path}[${i}]`;
      if (i >= a.length) {
        out.push({ path: nextPath, status: 'added', after: JSON.stringify(b[i]) });
      } else if (i >= b.length) {
        out.push({ path: nextPath, status: 'removed', before: JSON.stringify(a[i]) });
      } else {
        diffJsonValues(a[i], b[i], nextPath, out);
      }
    }
    return;
  }
  out.push({
    path,
    status: 'changed',
    before: JSON.stringify(a),
    after: JSON.stringify(b),
  });
}

export function compareJsonDocuments(
  leftRaw: string,
  rightRaw: string,
): ToolExecutionResult<readonly JsonDiffEntry[]> {
  try {
    const a: unknown = JSON.parse(leftRaw);
    const b: unknown = JSON.parse(rightRaw);
    const entries: JsonDiffEntry[] = [];
    diffJsonValues(a, b, '$', entries);
    return { ok: true, data: entries };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Parse error';
    return {
      ok: false,
      errorAr: `تأكد من صحة صيغة JSON في النصين: ${msg}`,
      errorEn: `Ensure both JSON documents are valid: ${msg}`,
    };
  }
}

/* ── 2. JSON <-> YAML & XML Converter ────────────────────────────────────── */

export const SAMPLE_JSON_YAML_XML = `{
  "service": {
    "name": "yemen-devs-api",
    "port": 3000,
    "tls": true,
    "regions": ["sanaa", "aden", "taiz"]
  }
}`;

function toYamlString(val: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (val === null) return 'null';
  if (typeof val === 'boolean' || typeof val === 'number') return String(val);
  if (typeof val === 'string') {
    if (/^[a-zA-Z0-9_.\-/]+$/.test(val) && val !== 'true' && val !== 'false' && val !== 'null') {
      return val;
    }
    return JSON.stringify(val);
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return '[]';
    return val
      .map((item) => {
        if (item !== null && typeof item === 'object') {
          const nested = toYamlString(item, indent + 1).trimStart();
          return `${pad}- ${nested}`;
        }
        return `${pad}- ${toYamlString(item, indent + 1)}`;
      })
      .join('\n');
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return '{}';
  return entries
    .map(([k, v]) => {
      if (v !== null && typeof v === 'object' && (!Array.isArray(v) || v.length > 0)) {
        return `${pad}${k}:\n${toYamlString(v, indent + 1)}`;
      }
      return `${pad}${k}: ${toYamlString(v, indent + 1)}`;
    })
    .join('\n');
}

function escapeXmlValue(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toXmlNode(val: unknown, tag: string, indent = 0): string {
  const pad = '  '.repeat(indent);
  const safeTag = tag.replace(/[^a-zA-Z0-9_-]/g, '_') || 'item';
  if (val === null || val === undefined) return `${pad}<${safeTag} />`;
  if (Array.isArray(val)) {
    return val.map((item) => toXmlNode(item, safeTag, indent)).join('\n');
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    if (entries.length === 0) return `${pad}<${safeTag} />`;
    const inner = entries.map(([k, v]) => toXmlNode(v, k, indent + 1)).join('\n');
    return `${pad}<${safeTag}>\n${inner}\n${pad}</${safeTag}>`;
  }
  return `${pad}<${safeTag}>${escapeXmlValue(String(val))}</${safeTag}>`;
}

export function convertJsonToYamlAndXml(
  input: string,
  target: 'yaml' | 'xml',
): ToolExecutionResult<string> {
  try {
    const parsed: unknown = JSON.parse(input);
    const out =
      target === 'yaml'
        ? toYamlString(parsed, 0)
        : `<?xml version="1.0" encoding="UTF-8"?>\n${toXmlNode(parsed, 'root', 0)}`;
    return { ok: true, data: out };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error';
    return {
      ok: false,
      errorAr: `صيغة JSON غير صالحة للتحويل: ${msg}`,
      errorEn: `Invalid JSON for conversion: ${msg}`,
    };
  }
}

/* ── 3. JSON to TypeScript Interfaces ────────────────────────────────────── */

export const SAMPLE_JSON_TO_TS = `{
  "id": 101,
  "username": "omar_dev",
  "verified": true,
  "skills": ["TypeScript", "PostgreSQL"],
  "profile": {
    "city": "Aden",
    "yearsExperience": 5
  }
}`;

function capitalizeName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
  if (!cleaned) return 'Item';
  return cleaned
    .split(/\s+/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
}

export function convertJsonToTypeScript(
  input: string,
  rootName = 'RootData',
): ToolExecutionResult<string> {
  try {
    const parsed: unknown = JSON.parse(input);
    const interfaces: string[] = [];
    const seenNames = new Set<string>();

    const inferType = (val: unknown, hint: string): string => {
      if (val === null) return 'null';
      if (Array.isArray(val)) {
        if (val.length === 0) return 'unknown[]';
        const elemType = inferType(val[0], `${hint}Item`);
        return `${elemType}[]`;
      }
      if (typeof val === 'object') {
        let ifaceName = capitalizeName(hint);
        while (seenNames.has(ifaceName)) {
          ifaceName += 'Node';
        }
        seenNames.add(ifaceName);
        const lines: string[] = [];
        for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          const propType = inferType(v, k);
          lines.push(`  readonly ${safeKey}: ${propType};`);
        }
        interfaces.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
        return ifaceName;
      }
      return typeof val;
    };

    const rootType = inferType(parsed, rootName);
    if (interfaces.length === 0) {
      return { ok: true, data: `export type ${capitalizeName(rootName)} = ${rootType};` };
    }
    return { ok: true, data: interfaces.reverse().join('\n\n') };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error';
    return {
      ok: false,
      errorAr: `تعذر توليد الأنواع لأن نص JSON غير صالح: ${msg}`,
      errorEn: `Cannot infer TypeScript types from invalid JSON: ${msg}`,
    };
  }
}

/* ── 4 & 5. CSV <-> JSON Converters ──────────────────────────────────────── */

export const SAMPLE_CSV_INPUT = `name,city,stack,years
طارق الحربي,صنعاء,TypeScript,5
سارة علي,عدن,React & Rust,4
عمر خالد,تعز,Python & AI,6`;

export const SAMPLE_JSON_FOR_CSV = `[
  { "name": "طارق الحربي", "city": "صنعاء", "stack": "TypeScript", "years": 5 },
  { "name": "سارة علي", "city": "عدن", "stack": "React & Rust", "years": 4 },
  { "name": "عمر خالد", "city": "تعز", "stack": "Python & AI", "years": 6 }
]`;

function splitCsvRow(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

export function parseCsvToJson(
  csvText: string,
  delimiter = ',',
): ToolExecutionResult<{ readonly json: string; readonly rowCount: number; readonly columns: readonly string[] }> {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return {
      ok: false,
      errorAr: 'أدخل أسطر CSV تحتوي على العناوين والبيانات.',
      errorEn: 'Enter CSV lines with a header row and records.',
    };
  }
  const headers = splitCsvRow(lines[0], delimiter);
  const rows = lines.slice(1).map((line) => {
    const vals = splitCsvRow(line, delimiter);
    const obj: Record<string, string | number | boolean> = {};
    headers.forEach((h, idx) => {
      const raw = vals[idx] ?? '';
      if (raw === 'true') obj[h] = true;
      else if (raw === 'false') obj[h] = false;
      else if (raw !== '' && !Number.isNaN(Number(raw))) obj[h] = Number(raw);
      else obj[h] = raw;
    });
    return obj;
  });
  return {
    ok: true,
    data: {
      json: JSON.stringify(rows, null, 2),
      rowCount: rows.length,
      columns: headers,
    },
  };
}

export function convertJsonToCsv(
  jsonText: string,
  delimiter = ',',
): ToolExecutionResult<{ readonly csv: string; readonly rowCount: number }> {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return {
        ok: false,
        errorAr: 'يجب أن يكون المدخل مصفوفة JSON تحتوي على عنصر واحد على الأقل.',
        errorEn: 'Input must be a non-empty JSON array of objects.',
      };
    }
    const headersSet = new Set<string>();
    for (const item of parsed) {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        Object.keys(item as Record<string, unknown>).forEach((k) => headersSet.add(k));
      }
    }
    const headers = [...headersSet];
    if (headers.length === 0) {
      return {
        ok: false,
        errorAr: 'لم يتم العثور على حقول داخل عناصر المصفوفة.',
        errorEn: 'No object properties found inside JSON array.',
      };
    }
    const escapeCell = (v: unknown) => {
      const str = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
      return str.includes(delimiter) || str.includes('"') || str.includes('\n')
        ? `"${str.replace(/"/g, '""')}"`
        : str;
    };
    const rows = parsed.map((row) => {
      const rec = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>;
      return headers.map((h) => escapeCell(rec[h])).join(delimiter);
    });
    return {
      ok: true,
      data: {
        csv: [headers.map((h) => escapeCell(h)).join(delimiter), ...rows].join('\n'),
        rowCount: parsed.length,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON';
    return {
      ok: false,
      errorAr: `تعذر قراءة JSON: ${msg}`,
      errorEn: `Invalid JSON: ${msg}`,
    };
  }
}

/* ── 6. XML Formatter & Validator ────────────────────────────────────────── */

export const SAMPLE_XML_INPUT = `<project name="yemen-devs"><team><member role="architect">Tariq</member><member role="frontend">Sara</member></team><active>true</active></project>`;

export function formatXmlCode(
  input: string,
  mode: 'pretty' | 'minify' = 'pretty',
): ToolExecutionResult<{ readonly output: string; readonly tagCount: number }> {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'أدخل مستند XML لتنسيقه أو فحصه.',
      errorEn: 'Enter XML content to format or validate.',
    };
  }
  const tokens = trimmed.replace(/>\s+</g, '><').match(/<[^>]+>|[^<]+/g) ?? [];
  const stack: string[] = [];
  let indent = 0;
  let tagCount = 0;
  const formattedLines: string[] = [];

  for (const token of tokens) {
    if (token.startsWith('<?') || token.startsWith('<!')) {
      formattedLines.push(`${'  '.repeat(indent)}${token}`);
    } else if (token.startsWith('</')) {
      const tag = token.slice(2, -1).trim();
      const expected = stack.pop();
      if (expected !== tag) {
        return {
          ok: false,
          errorAr: `وسم إغلاق غير متطابق </${tag}> (المتوقع </${expected ?? 'none'}>).`,
          errorEn: `Mismatched closing tag </${tag}> (expected </${expected ?? 'none'}>).`,
        };
      }
      indent = Math.max(0, indent - 1);
      formattedLines.push(`${'  '.repeat(indent)}${token}`);
    } else if (token.startsWith('<')) {
      tagCount += 1;
      const selfClosing = token.endsWith('/>');
      const tagName = token.slice(1, selfClosing ? -2 : -1).trim().split(/\s+/)[0];
      formattedLines.push(`${'  '.repeat(indent)}${token}`);
      if (!selfClosing) {
        stack.push(tagName);
        indent += 1;
      }
    } else if (token.trim()) {
      const last = formattedLines[formattedLines.length - 1];
      if (last && !last.endsWith('/>') && !last.startsWith('</') && !last.startsWith('<?')) {
        formattedLines[formattedLines.length - 1] = `${last}${token.trim()}`;
      } else {
        formattedLines.push(`${'  '.repeat(indent)}${token.trim()}`);
      }
    }
  }

  if (stack.length > 0) {
    return {
      ok: false,
      errorAr: `يوجد وسم مفتوح دون إغلاق: <${stack[stack.length - 1]}>.`,
      errorEn: `Unclosed XML tag detected: <${stack[stack.length - 1]}>.`,
    };
  }

  // Merge inline closing tags onto same line when content was attached
  const compactLines: string[] = [];
  for (const line of formattedLines) {
    const prev = compactLines[compactLines.length - 1];
    if (prev && /<([a-zA-Z0-9_:-]+)[^>]*>[^<]+$/.test(prev) && line.trim().startsWith('</')) {
      compactLines[compactLines.length - 1] = `${prev}${line.trim()}`;
    } else {
      compactLines.push(line);
    }
  }

  return {
    ok: true,
    data: {
      output: mode === 'minify' ? tokens.map((t) => t.trim()).join('') : compactLines.join('\n'),
      tagCount,
    },
  };
}

/* ── 7. Data Generators, Number Base Converter & Extractors ──────────────── */

export const SAMPLE_EXTRACTOR_TEXT =
  'تواصل معنا عبر support@yemendevs.org أو info@atlas.dev، وزُر https://yemendevs.org/lab و https://github.com/yemen-devs للمزيد.';

const SAMPLE_FIRST_NAMES = ['طارق', 'سارة', 'عمر', 'ليلى', 'خالد', 'نور', 'يوسف', 'ريم'] as const;
const SAMPLE_LAST_NAMES = ['الحربي', 'المقطري', 'الأهدل', 'السقاف', 'العمودي', 'الشميري'] as const;
const SAMPLE_CITIES = ['صنعاء', 'عدن', 'تعز', 'حضرموت', 'إب', 'الحديدة'] as const;
const SAMPLE_ROLES = ['Backend Engineer', 'Frontend Lead', 'AI Systems', 'DevOps'] as const;

export function generateFakeDataset(count: number): readonly {
  readonly id: number;
  readonly fullName: string;
  readonly email: string;
  readonly city: string;
  readonly role: string;
}[] {
  const safeCount = Math.max(1, Math.min(25, Math.floor(count)));
  const rows = [];
  for (let i = 0; i < safeCount; i += 1) {
    const first = SAMPLE_FIRST_NAMES[i % SAMPLE_FIRST_NAMES.length];
    const last = SAMPLE_LAST_NAMES[(i * 3) % SAMPLE_LAST_NAMES.length];
    const city = SAMPLE_CITIES[(i * 2) % SAMPLE_CITIES.length];
    const role = SAMPLE_ROLES[i % SAMPLE_ROLES.length];
    rows.push({
      id: 1001 + i,
      fullName: `${first} ${last}`,
      email: `dev${1001 + i}@yemendevs.org`,
      city,
      role,
    });
  }
  return rows;
}

export function convertNumberBases(
  rawValue: string,
  fromBase: 2 | 8 | 10 | 16,
): ToolExecutionResult<{
  readonly decimal: string;
  readonly binary: string;
  readonly octal: string;
  readonly hex: string;
}> {
  const cleaned = rawValue.trim().replace(/^0[bxo]/i, '');
  if (!cleaned) {
    return {
      ok: false,
      errorAr: 'أدخل رقماً للتحويل بين الأنظمة العددية.',
      errorEn: 'Enter a number to convert across bases.',
    };
  }
  const validators: Record<2 | 8 | 10 | 16, RegExp> = {
    2: /^[01]+$/,
    8: /^[0-7]+$/,
    10: /^-?\d+$/,
    16: /^[0-9a-fA-F]+$/,
  };
  if (!validators[fromBase].test(cleaned)) {
    return {
      ok: false,
      errorAr: `الرقم لا يطابق النظام الأساسي (${fromBase}).`,
      errorEn: `Value does not match base-${fromBase} digits.`,
    };
  }
  const num = Number.parseInt(cleaned, fromBase);
  if (!Number.isSafeInteger(num)) {
    return {
      ok: false,
      errorAr: 'الرقم أكبر من الحد الآمن للتحويل.',
      errorEn: 'Number exceeds safe integer bounds.',
    };
  }
  return {
    ok: true,
    data: {
      decimal: num.toString(10),
      binary: num.toString(2),
      octal: num.toString(8),
      hex: num.toString(16).toUpperCase(),
    },
  };
}

export function extractUrlsAndEmails(text: string): {
  readonly urls: readonly string[];
  readonly emails: readonly string[];
  readonly slug: string;
} {
  const urls = [...new Set(text.match(/https?:\/\/[^\s<>"')،]+/gi) ?? [])];
  const emails = [...new Set(text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [])];
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  return { urls, emails, slug };
}

/* ── 8. Academic Citations Formatter (IEEE, APA, BibTeX) ─────────────────── */

export interface CitationInput {
  readonly author: string;
  readonly title: string;
  readonly venue: string;
  readonly year: string;
  readonly url?: string;
}

export const SAMPLE_CITATION_INPUT: CitationInput = {
  author: 'Tariq Al-Harbi',
  title: 'Offline-First Progressive Web Architectures for Intermittent Networks',
  venue: 'Yemen Devs Engineering Journal',
  year: '2026',
  url: 'https://yemendevs.org/papers/offline-first',
};

export function formatAcademicCitation(input: CitationInput): {
  readonly ieee: string;
  readonly apa: string;
  readonly bibtex: string;
} {
  const author = input.author.trim() || 'Anonymous Author';
  const title = input.title.trim() || 'Untitled Technical Paper';
  const venue = input.venue.trim() || 'Technical Proceedings';
  const year = input.year.trim() || '2026';
  const url = input.url?.trim() || '';
  const citeKey = `${author.split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9]/g, '') || 'ref'}${year}`;

  const ieee = `${author}, "${title}," ${venue}, ${year}.${url ? ` Available: ${url}` : ''}`;
  const apa = `${author} (${year}). ${title}. ${venue}.${url ? ` ${url}` : ''}`;
  const bibtex = `@article{${citeKey},\n  author = {${author}},\n  title = {${title}},\n  journal = {${venue}},\n  year = {${year}}${url ? `,\n  url = {${url}}` : ''}\n}`;

  return { ieee, apa, bibtex };
}
