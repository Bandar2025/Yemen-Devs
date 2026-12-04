import type { ToolExecutionResult } from './types';

/* ── 1. SQL Formatter ────────────────────────────────────────────────────── */

export const SAMPLE_SQL_FORMATTER = `select u.id, u.full_name, count(p.id) as project_count from users u left join projects p on p.owner_id = u.id where u.active = 1 group by u.id, u.full_name order by project_count desc limit 10;`;

const SQL_BREAK_KEYWORDS = [
  'SELECT',
  'FROM',
  'WHERE',
  'LEFT JOIN',
  'RIGHT JOIN',
  'INNER JOIN',
  'JOIN',
  'ON',
  'GROUP BY',
  'HAVING',
  'ORDER BY',
  'LIMIT',
  'INSERT INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE FROM',
  'CREATE TABLE',
] as const;

export function formatSqlQuery(
  input: string,
  mode: 'pretty' | 'minify' = 'pretty',
): ToolExecutionResult<string> {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'أدخل استعلام SQL لتنسيقه.',
      errorEn: 'Enter an SQL query to format.',
    };
  }
  const normalized = trimmed.replace(/\s+/g, ' ');
  if (mode === 'minify') {
    return { ok: true, data: normalized };
  }
  let formatted = normalized;
  for (const kw of SQL_BREAK_KEYWORDS) {
    const regex = new RegExp(`\\b${kw}\\b`, 'gi');
    formatted = formatted.replace(regex, `\n${kw}`);
  }
  formatted = formatted
    .replace(/\b(AND|OR)\b/gi, (m) => `\n  ${m.toUpperCase()}`)
    .replace(/,\s*/g, ',\n  ')
    .trim();
  return { ok: true, data: formatted };
}

/* ── 2. Interactive SQL Playground & CSV -> SQL ──────────────────────────── */

export interface SqlTable {
  readonly name: string;
  readonly columns: readonly string[];
  readonly rows: readonly Record<string, string | number | null>[];
}

export interface SqlQueryOutput {
  readonly statement: string;
  readonly columns: readonly string[];
  readonly rows: readonly Record<string, unknown>[];
  readonly infoAr: string;
  readonly infoEn: string;
}

export const SAMPLE_SQL_TABLES: Record<string, SqlTable> = {
  developers: {
    name: 'developers',
    columns: ['id', 'name', 'city', 'stack', 'years'],
    rows: [
      { id: 1, name: 'Tariq', city: 'Sanaa', stack: 'TypeScript', years: 5 },
      { id: 2, name: 'Sara', city: 'Aden', stack: 'React', years: 4 },
      { id: 3, name: 'Omar', city: 'Taiz', stack: 'Python', years: 6 },
      { id: 4, name: 'Layla', city: 'Mukalla', stack: 'Rust', years: 3 },
    ],
  },
};

export const SAMPLE_SQL_PLAYGROUND = `SELECT id, name, city, stack, years FROM developers WHERE years >= 4 ORDER BY years DESC;`;

function parseSqlLiteral(raw: string): string | number | null {
  const t = raw.trim();
  if (t.toUpperCase() === 'NULL') return null;
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
    return t.slice(1, -1);
  }
  const n = Number(t);
  return !Number.isNaN(n) && t !== '' ? n : t;
}

export function executeLocalSqlStatements(
  sqlText: string,
  initialTables: Record<string, SqlTable>,
): ToolExecutionResult<{
  readonly tables: Record<string, SqlTable>;
  readonly results: readonly SqlQueryOutput[];
}> {
  const tables: Record<string, SqlTable> = {};
  for (const [k, v] of Object.entries(initialTables)) {
    tables[k] = {
      name: v.name,
      columns: [...v.columns],
      rows: v.rows.map((r) => ({ ...r })),
    };
  }

  const statements = sqlText
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  if (statements.length === 0) {
    return {
      ok: false,
      errorAr: 'اكتب أمراً واحداً على الأقل مثل SELECT أو CREATE TABLE.',
      errorEn: 'Enter at least one SQL statement such as SELECT or CREATE TABLE.',
    };
  }

  const results: SqlQueryOutput[] = [];

  for (const stmt of statements) {
    const upper = stmt.toUpperCase();
    if (upper.startsWith('CREATE TABLE')) {
      const m = stmt.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z_][\w]*)\s*\(([^)]+)\)/i);
      if (!m) {
        return {
          ok: false,
          errorAr: `صيغة CREATE TABLE غير صالحة: ${stmt}`,
          errorEn: `Invalid CREATE TABLE syntax: ${stmt}`,
        };
      }
      const tbl = m[1].toLowerCase();
      const cols = m[2].split(',').map((c) => c.trim().split(/\s+/)[0]);
      tables[tbl] = { name: tbl, columns: cols, rows: [] };
      results.push({
        statement: stmt,
        columns: cols,
        rows: [],
        infoAr: `تم إنشاء الجدول ${tbl}`,
        infoEn: `Created table ${tbl}`,
      });
      continue;
    }

    if (upper.startsWith('INSERT INTO')) {
      const m = stmt.match(/INSERT\s+INTO\s+([a-zA-Z_][\w]*)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i);
      if (!m) {
        return {
          ok: false,
          errorAr: `صيغة INSERT غير صالحة: ${stmt}`,
          errorEn: `Invalid INSERT syntax: ${stmt}`,
        };
      }
      const tbl = m[1].toLowerCase();
      const target = tables[tbl];
      if (!target) {
        return {
          ok: false,
          errorAr: `الجدول ${tbl} غير موجود.`,
          errorEn: `Table ${tbl} does not exist.`,
        };
      }
      const cols = m[2].split(',').map((c) => c.trim());
      const vals = m[3].split(',').map((v) => parseSqlLiteral(v));
      const newRow: Record<string, string | number | null> = {};
      cols.forEach((col, i) => {
        newRow[col] = vals[i] ?? null;
      });
      tables[tbl] = {
        ...target,
        rows: [...target.rows, newRow],
      };
      results.push({
        statement: stmt,
        columns: cols,
        rows: [newRow],
        infoAr: `تمت إضافة صف إلى ${tbl}`,
        infoEn: `Inserted 1 row into ${tbl}`,
      });
      continue;
    }

    if (upper.startsWith('SELECT')) {
      const m = stmt.match(
        /SELECT\s+([\s\S]+?)\s+FROM\s+([a-zA-Z_][\w]*)(?:\s+WHERE\s+([\s\S]+?))?(?:\s+ORDER\s+BY\s+([a-zA-Z_][\w]*)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i,
      );
      if (!m) {
        return {
          ok: false,
          errorAr: `صيغة SELECT المدعومة: SELECT cols FROM table [WHERE col op val] [ORDER BY col] [LIMIT n]`,
          errorEn: `Supported SELECT syntax: SELECT cols FROM table [WHERE ...] [ORDER BY ...] [LIMIT n]`,
        };
      }
      const selectPart = m[1].trim();
      const tbl = m[2].toLowerCase();
      const whereClause = m[3]?.trim();
      const orderCol = m[4]?.trim();
      const orderDir = (m[5] ?? 'ASC').toUpperCase();
      const limitN = m[6] ? Number(m[6]) : null;

      const source = tables[tbl];
      if (!source) {
        return {
          ok: false,
          errorAr: `الجدول ${tbl} غير موجود.`,
          errorEn: `Table ${tbl} not found.`,
        };
      }

      let rows = [...source.rows];
      if (whereClause) {
        const wm = whereClause.match(/^([a-zA-Z_][\w]*)\s*(=|!=|>=|<=|>|<)\s*(.+)$/);
        if (wm) {
          const [, wCol, op, rawVal] = wm;
          const cmpVal = parseSqlLiteral(rawVal);
          rows = rows.filter((r) => {
            const v = r[wCol];
            if (v === null || v === undefined) return false;
            if (op === '=') return String(v) === String(cmpVal);
            if (op === '!=') return String(v) !== String(cmpVal);
            const numA = Number(v);
            const numB = Number(cmpVal);
            if (op === '>') return numA > numB;
            if (op === '<') return numA < numB;
            if (op === '>=') return numA >= numB;
            if (op === '<=') return numA <= numB;
            return true;
          });
        }
      }

      if (orderCol) {
        rows.sort((a, b) => {
          const av = a[orderCol] ?? '';
          const bv = b[orderCol] ?? '';
          const cmp =
            typeof av === 'number' && typeof bv === 'number'
              ? av - bv
              : String(av).localeCompare(String(bv));
          return orderDir === 'DESC' ? -cmp : cmp;
        });
      }

      if (limitN !== null) {
        rows = rows.slice(0, limitN);
      }

      const columns =
        selectPart === '*' ? [...source.columns] : selectPart.split(',').map((c) => c.trim());
      const projected = rows.map((r) => {
        const obj: Record<string, unknown> = {};
        for (const c of columns) {
          obj[c] = r[c] ?? null;
        }
        return obj;
      });

      results.push({
        statement: stmt,
        columns,
        rows: projected,
        infoAr: `تم إرجاع ${projected.length} صفوف`,
        infoEn: `Returned ${projected.length} rows`,
      });
      continue;
    }

    return {
      ok: false,
      errorAr: `الأمر غير مدعوم محلياً: ${stmt.slice(0, 40)}`,
      errorEn: `Unsupported statement: ${stmt.slice(0, 40)}`,
    };
  }

  return { ok: true, data: { tables, results } };
}

export function csvToSqlInserts(csv: string, tableName = 'records'): string {
  const lines = csv
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return '';
  const headers = lines[0].split(',').map((h) => h.trim());
  const safeTable = tableName.replace(/[^a-zA-Z0-9_]/g, '_') || 'records';
  return lines
    .slice(1)
    .map((line) => {
      const vals = line.split(',').map((v) => {
        const t = v.trim();
        return t !== '' && !Number.isNaN(Number(t)) ? t : `'${t.replace(/'/g, "''")}'`;
      });
      return `INSERT INTO ${safeTable} (${headers.join(', ')}) VALUES (${vals.join(', ')});`;
    })
    .join('\n');
}

/* ── 3. Text Diff Checker (LCS) ──────────────────────────────────────────── */

export interface DiffRow {
  readonly type: 'equal' | 'added' | 'removed';
  readonly leftLine?: number;
  readonly rightLine?: number;
  readonly text: string;
}

export const SAMPLE_DIFF_LEFT = `export interface UserConfig {
  theme: 'light';
  language: 'ar';
  notifications: true;
}`;

export const SAMPLE_DIFF_RIGHT = `export interface UserConfig {
  theme: 'dark';
  language: 'ar';
  favoritesEnabled: true;
  notifications: true;
}`;

export function computeLineDiff(leftText: string, rightText: string): {
  readonly rows: readonly DiffRow[];
  readonly added: number;
  readonly removed: number;
  readonly unchanged: number;
} {
  const a = leftText.replace(/\r\n/g, '\n').split('\n');
  const b = rightText.replace(/\r\n/g, '\n').split('\n');
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;
  let unchanged = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      rows.push({ type: 'equal', leftLine: i + 1, rightLine: j + 1, text: a[i] });
      unchanged += 1;
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ type: 'removed', leftLine: i + 1, text: a[i] });
      removed += 1;
      i += 1;
    } else {
      rows.push({ type: 'added', rightLine: j + 1, text: b[j] });
      added += 1;
      j += 1;
    }
  }
  while (i < m) {
    rows.push({ type: 'removed', leftLine: i + 1, text: a[i] });
    removed += 1;
    i += 1;
  }
  while (j < n) {
    rows.push({ type: 'added', rightLine: j + 1, text: b[j] });
    added += 1;
    j += 1;
  }

  return { rows, added, removed, unchanged };
}

/* ── 4. Word & Character Counter ─────────────────────────────────────────── */

export const SAMPLE_WORD_COUNTER_TEXT = `منصة Yemen Devs تجمع المطورين اليمنيين والعرب في مساحة هندسية حديثة.\nBuild reliable, accessible, and fast software together.`;

export function analyzeTextStats(text: string): {
  readonly characters: number;
  readonly charactersNoSpaces: number;
  readonly words: number;
  readonly lines: number;
  readonly paragraphs: number;
  readonly readingMinutes: number;
} {
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const wordsList = text.trim() ? text.trim().split(/\s+/) : [];
  const words = wordsList.length;
  const lines = text ? text.replace(/\r\n/g, '\n').split('\n').length : 0;
  const paragraphs = text.trim()
    ? text.trim().split(/\n\s*\n/).filter(Boolean).length
    : 0;
  const readingMinutes = words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;
  return { characters, charactersNoSpaces, words, lines, paragraphs, readingMinutes };
}

/* ── 5. Duplicate Lines Cleaner & Sorter ─────────────────────────────────── */

export const SAMPLE_DUPLICATE_LINES = `react
typescript
postgresql
react
vite
typescript
tailwindcss
`;

export function cleanDuplicateLines(
  input: string,
  options: {
    readonly trimLines: boolean;
    readonly removeEmpty: boolean;
    readonly sortMode: 'none' | 'asc' | 'desc';
    readonly caseSensitive: boolean;
  },
): {
  readonly output: string;
  readonly originalCount: number;
  readonly uniqueCount: number;
  readonly removedCount: number;
} {
  const rawLines = input.replace(/\r\n/g, '\n').split('\n');
  const seen = new Set<string>();
  const kept: string[] = [];

  for (const raw of rawLines) {
    const line = options.trimLines ? raw.trim() : raw;
    if (options.removeEmpty && line.trim() === '') continue;
    const key = options.caseSensitive ? line : line.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      kept.push(line);
    }
  }

  if (options.sortMode === 'asc') {
    kept.sort((a, b) => a.localeCompare(b));
  } else if (options.sortMode === 'desc') {
    kept.sort((a, b) => b.localeCompare(a));
  }

  return {
    output: kept.join('\n'),
    originalCount: rawLines.length,
    uniqueCount: kept.length,
    removedCount: Math.max(0, rawLines.length - kept.length),
  };
}
