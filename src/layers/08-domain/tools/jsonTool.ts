import type { ToolExecutionResult } from './types';

export const SAMPLE_JSON_INPUT = `{
  "platform": "Yemen Devs",
  "lab": "Developer Lab",
  "offlineReady": true,
  "version": 1,
  "tracks": ["Frontend", "Backend", "AI Systems"],
  "maintainer": {
    "city": "Sana'a",
    "openSource": true
  }
}`;

export interface JsonFormatStats {
  readonly formatted: string;
  readonly lineCount: number;
  readonly keyCount: number;
  readonly byteSize: number;
}

function countJsonKeys(value: unknown): number {
  if (Array.isArray(value)) {
    let total = 0;
    for (const item of value) {
      total += countJsonKeys(item);
    }
    return total;
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    let total = entries.length;
    for (const [, nested] of entries) {
      total += countJsonKeys(nested);
    }
    return total;
  }

  return 0;
}

function measureUtf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function formatJsonText(
  raw: string,
  indentSpaces: 2 | 4 = 2,
): ToolExecutionResult<JsonFormatStats> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'يرجى إدخال نص البيانات أولاً قبل التنسيق.',
      errorEn: 'Please enter JSON text before formatting.',
    };
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    const formatted = JSON.stringify(parsed, null, indentSpaces);
    return {
      ok: true,
      data: {
        formatted,
        lineCount: formatted.split('\n').length,
        keyCount: countJsonKeys(parsed),
        byteSize: measureUtf8Bytes(formatted),
      },
    };
  } catch (err) {
    const details = err instanceof Error ? err.message : 'Invalid syntax';
    return {
      ok: false,
      errorAr: `تعذر قراءة البيانات: تأكد من صحة الأقواس وعلامات التنصيص (${details})`,
      errorEn: `Invalid JSON syntax: ${details}`,
    };
  }
}

export function minifyJsonText(raw: string): ToolExecutionResult<JsonFormatStats> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'يرجى إدخال نص البيانات أولاً قبل الضغط.',
      errorEn: 'Please enter JSON text before minifying.',
    };
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    const formatted = JSON.stringify(parsed);
    return {
      ok: true,
      data: {
        formatted,
        lineCount: 1,
        keyCount: countJsonKeys(parsed),
        byteSize: measureUtf8Bytes(formatted),
      },
    };
  } catch (err) {
    const details = err instanceof Error ? err.message : 'Invalid syntax';
    return {
      ok: false,
      errorAr: `تعذر ضغط البيانات: تأكد من سلامة النص المدخل (${details})`,
      errorEn: `Invalid JSON syntax: ${details}`,
    };
  }
}
