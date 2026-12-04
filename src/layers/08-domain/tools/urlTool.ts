import type { ToolExecutionResult } from './types';

export const SAMPLE_URL_INPUT =
  'https://yemendevs.org/search?q=تطوير الويب الحديث&track=frontend&year=2026';

export type UrlCodecMode = 'component' | 'full-url';

export interface UrlQueryParam {
  readonly key: string;
  readonly value: string;
}

export interface UrlInspectionResult {
  readonly output: string;
  readonly origin: string | null;
  readonly pathname: string | null;
  readonly hash: string | null;
  readonly params: readonly UrlQueryParam[];
}

function inspectUrlParts(candidate: string): Omit<UrlInspectionResult, 'output'> {
  try {
    const parsed = new URL(candidate);
    const params: UrlQueryParam[] = [];
    parsed.searchParams.forEach((value, key) => {
      params.push({ key, value });
    });
    return {
      origin: parsed.origin,
      pathname: parsed.pathname,
      hash: parsed.hash || null,
      params,
    };
  } catch {
    return {
      origin: null,
      pathname: null,
      hash: null,
      params: [],
    };
  }
}

export function encodeUrlText(
  raw: string,
  mode: UrlCodecMode = 'full-url',
): ToolExecutionResult<UrlInspectionResult> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'يرجى إدخال رابط أو نص أولاً.',
      errorEn: 'Please enter a URL or text first.',
    };
  }

  try {
    const output = mode === 'component' ? encodeURIComponent(trimmed) : encodeURI(trimmed);
    const inspected = inspectUrlParts(trimmed);
    return {
      ok: true,
      data: {
        output,
        ...inspected,
      },
    };
  } catch {
    return {
      ok: false,
      errorAr: 'تعذر تشفير النص المدخل كرابط آمن.',
      errorEn: 'Failed to encode the provided URL text.',
    };
  }
}

export function decodeUrlText(
  raw: string,
  mode: UrlCodecMode = 'full-url',
): ToolExecutionResult<UrlInspectionResult> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'يرجى إدخال الرابط المشفر أولاً.',
      errorEn: 'Please enter an encoded URL first.',
    };
  }

  try {
    const output = mode === 'component' ? decodeURIComponent(trimmed) : decodeURI(trimmed);
    const inspected = inspectUrlParts(output);
    return {
      ok: true,
      data: {
        output,
        ...inspected,
      },
    };
  } catch {
    return {
      ok: false,
      errorAr: 'تنسيق الترميز غير مكتمل أو يحتوي على رموز % غير صالحة.',
      errorEn: 'Malformed percent-encoding in the input URL.',
    };
  }
}
