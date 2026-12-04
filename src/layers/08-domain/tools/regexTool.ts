import type { ToolExecutionResult } from './types';

export const SAMPLE_REGEX_PRESET = {
  pattern: '[\\u0600-\\u06FF]+',
  flags: 'g',
  text: 'منصة Yemen Devs تجمع المطورين في صنعاء وعدن وتعز وحضرموت لبناء مشاريع مفتوحة المصدر.',
} as const;

export interface RegexMatchEntry {
  readonly value: string;
  readonly index: number;
  readonly length: number;
}

export interface RegexTextSegment {
  readonly text: string;
  readonly matched: boolean;
}

export interface RegexEvaluationResult {
  readonly matches: readonly RegexMatchEntry[];
  readonly segments: readonly RegexTextSegment[];
  readonly totalMatches: number;
}

export function evaluateRegexPattern(
  pattern: string,
  rawFlags: string,
  text: string,
): ToolExecutionResult<RegexEvaluationResult> {
  if (!pattern) {
    return {
      ok: false,
      errorAr: 'أدخل قاعدة البحث أولاً لتجربة المطابقة.',
      errorEn: 'Please enter a search pattern first.',
    };
  }

  const sanitizedFlags = Array.from(
    new Set(rawFlags.replace(/[^gimsuy]/g, '').split('')),
  ).join('');

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, sanitizedFlags);
  } catch (err) {
    const details = err instanceof Error ? err.message : 'Invalid pattern';
    return {
      ok: false,
      errorAr: `قاعدة البحث غير مكتملة أو غير صالحة (${details})`,
      errorEn: `Invalid regular expression: ${details}`,
    };
  }

  const matches: RegexMatchEntry[] = [];
  const segments: RegexTextSegment[] = [];

  if (sanitizedFlags.includes('g')) {
    let lastEnd = 0;
    let guard = 0;
    const maxIterations = 2000;

    while (guard < maxIterations) {
      guard += 1;
      const execResult = regex.exec(text);
      if (!execResult) break;

      const value = execResult[0];
      const index = execResult.index;

      if (index > lastEnd) {
        segments.push({ text: text.slice(lastEnd, index), matched: false });
      }
      if (value.length > 0) {
        segments.push({ text: value, matched: true });
      }
      matches.push({ value, index, length: value.length });
      lastEnd = index + value.length;

      if (value.length === 0) {
        regex.lastIndex += 1;
      }
    }

    if (lastEnd < text.length) {
      segments.push({ text: text.slice(lastEnd), matched: false });
    }
  } else {
    const single = regex.exec(text);
    if (single) {
      const value = single[0];
      const index = single.index;
      if (index > 0) {
        segments.push({ text: text.slice(0, index), matched: false });
      }
      if (value.length > 0) {
        segments.push({ text: value, matched: true });
      }
      if (index + value.length < text.length) {
        segments.push({ text: text.slice(index + value.length), matched: false });
      }
      matches.push({ value, index, length: value.length });
    } else if (text.length > 0) {
      segments.push({ text, matched: false });
    }
  }

  return {
    ok: true,
    data: {
      matches,
      segments,
      totalMatches: matches.length,
    },
  };
}
