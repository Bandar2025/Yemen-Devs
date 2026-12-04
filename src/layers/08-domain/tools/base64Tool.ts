import type { ToolExecutionResult } from './types';

export const SAMPLE_BASE64_TEXT = 'مرحباً بكم في مختبر مبرمجي اليمن - Yemen Devs 2026';

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let output = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < bytes.length;
    const hasB2 = i + 2 < bytes.length;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;

    const triple = (b0 << 16) | (b1 << 8) | b2;
    output += BASE64_ALPHABET[(triple >> 18) & 0x3f];
    output += BASE64_ALPHABET[(triple >> 12) & 0x3f];
    output += hasB1 ? BASE64_ALPHABET[(triple >> 6) & 0x3f] : '=';
    output += hasB2 ? BASE64_ALPHABET[triple & 0x3f] : '=';
  }
  return output;
}

function base64ToBytes(encoded: string): Uint8Array | null {
  const cleaned = encoded.replace(/\s+/g, '');
  if (!cleaned || cleaned.length % 4 !== 0) {
    return null;
  }
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
    return null;
  }

  let padding = 0;
  if (cleaned.endsWith('==')) padding = 2;
  else if (cleaned.endsWith('=')) padding = 1;

  const totalBytes = (cleaned.length / 4) * 3 - padding;
  const bytes = new Uint8Array(totalBytes);
  let byteIndex = 0;

  for (let i = 0; i < cleaned.length; i += 4) {
    const c0 = BASE64_ALPHABET.indexOf(cleaned[i]);
    const c1 = BASE64_ALPHABET.indexOf(cleaned[i + 1]);
    const c2 = cleaned[i + 2] === '=' ? 0 : BASE64_ALPHABET.indexOf(cleaned[i + 2]);
    const c3 = cleaned[i + 3] === '=' ? 0 : BASE64_ALPHABET.indexOf(cleaned[i + 3]);

    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) {
      return null;
    }

    const triple = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    if (byteIndex < totalBytes) bytes[byteIndex++] = (triple >> 16) & 0xff;
    if (byteIndex < totalBytes) bytes[byteIndex++] = (triple >> 8) & 0xff;
    if (byteIndex < totalBytes) bytes[byteIndex++] = triple & 0xff;
  }

  return bytes;
}

export interface Base64Result {
  readonly output: string;
  readonly inputBytes: number;
  readonly outputLength: number;
}

export function encodeBase64Text(raw: string): ToolExecutionResult<Base64Result> {
  if (!raw) {
    return {
      ok: false,
      errorAr: 'يرجى كتابة نص أولاً لتحويله إلى ترميز Base64.',
      errorEn: 'Please enter text to encode.',
    };
  }

  const bytes = new TextEncoder().encode(raw);
  const output = bytesToBase64(bytes);
  return {
    ok: true,
    data: {
      output,
      inputBytes: bytes.length,
      outputLength: output.length,
    },
  };
}

export function decodeBase64Text(raw: string): ToolExecutionResult<Base64Result> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'يرجى لصق النص المشفر أولاً لفك ترميزه.',
      errorEn: 'Please enter a Base64 string to decode.',
    };
  }

  const bytes = base64ToBytes(trimmed);
  if (!bytes) {
    return {
      ok: false,
      errorAr: 'النص المدخل ليس ترميز Base64 صحيحاً.',
      errorEn: 'The input is not a valid Base64 string.',
    };
  }

  try {
    const output = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return {
      ok: true,
      data: {
        output,
        inputBytes: bytes.length,
        outputLength: output.length,
      },
    };
  } catch {
    return {
      ok: false,
      errorAr: 'تعذر قراءة النص الناتج كحروف عربية أو إنجليزية صالحة (UTF-8).',
      errorEn: 'Decoded bytes do not form valid UTF-8 text.',
    };
  }
}
