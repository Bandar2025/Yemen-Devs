import type { ToolExecutionResult } from './types';

export const SAMPLE_TIMESTAMP_INPUT = '1772668800';

export type TimestampUnit = 'auto' | 'seconds' | 'milliseconds';

export interface TimestampConversionResult {
  readonly unixSeconds: number;
  readonly unixMs: number;
  readonly isoUtc: string;
  readonly readableAr: string;
  readonly readableEn: string;
  readonly detectedUnit: 'seconds' | 'milliseconds' | 'date-string';
}

export function formatDateRecord(date: Date, detectedUnit: TimestampConversionResult['detectedUnit']): TimestampConversionResult {
  const ms = date.getTime();
  const seconds = Math.floor(ms / 1000);

  let readableAr = date.toUTCString();
  let readableEn = date.toUTCString();
  try {
    readableAr = new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'full',
      timeStyle: 'medium',
      timeZone: 'UTC',
    }).format(date);
    readableEn = new Intl.DateTimeFormat('en-US', {
      dateStyle: 'full',
      timeStyle: 'medium',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    // Fallback to UTC string if Intl options are restricted
  }

  return {
    unixSeconds: seconds,
    unixMs: ms,
    isoUtc: date.toISOString(),
    readableAr,
    readableEn,
    detectedUnit,
  };
}

export function convertTimestampInput(
  raw: string,
  unit: TimestampUnit = 'auto',
): ToolExecutionResult<TimestampConversionResult> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'يرجى إدخال طابع زمني رقمي أو تاريخ ISO أولاً.',
      errorEn: 'Please enter a numeric Unix timestamp or ISO date string.',
    };
  }

  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const numeric = Number(trimmed);
    if (!Number.isFinite(numeric)) {
      return {
        ok: false,
        errorAr: 'الرقم المدخل خارج النطاق الزمني المسموح.',
        errorEn: 'Timestamp number is out of valid range.',
      };
    }

    let resolvedUnit: 'seconds' | 'milliseconds';
    if (unit === 'seconds' || unit === 'milliseconds') {
      resolvedUnit = unit;
    } else {
      resolvedUnit = Math.abs(numeric) >= 1e12 ? 'milliseconds' : 'seconds';
    }

    const ms = resolvedUnit === 'seconds' ? Math.round(numeric * 1000) : Math.round(numeric);
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) {
      return {
        ok: false,
        errorAr: 'تعذر تحويل الرقم إلى تاريخ صالح.',
        errorEn: 'Unable to convert numeric timestamp to a valid date.',
      };
    }

    return { ok: true, data: formatDateRecord(date, resolvedUnit) };
  }

  const parsedMs = Date.parse(trimmed);
  if (Number.isNaN(parsedMs)) {
    return {
      ok: false,
      errorAr: 'تنسيق التاريخ غير معروف. جرب رقماً مثل 1772668800 أو تاريخاً مثل 2026-03-05T00:00:00Z.',
      errorEn: 'Unrecognized date format. Try a Unix number or ISO date string.',
    };
  }

  return { ok: true, data: formatDateRecord(new Date(parsedMs), 'date-string') };
}
