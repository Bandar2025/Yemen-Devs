import type { ToolExecutionResult } from './types';

export interface UuidFormatOptions {
  readonly count: number;
  readonly uppercase: boolean;
  readonly withoutHyphens: boolean;
}

function createSingleUuidV4(): string {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    cryptoObj.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-');
}

export function generateUuidBatch(
  options: UuidFormatOptions,
): ToolExecutionResult<readonly string[]> {
  const count = Math.trunc(options.count);
  if (!Number.isFinite(count) || count < 1 || count > 50) {
    return {
      ok: false,
      errorAr: 'يجب أن يكون عدد المعرّفات بين 1 و 50 معرّفاً في المرة الواحدة.',
      errorEn: 'Batch count must be between 1 and 50 UUIDs.',
    };
  }

  const list: string[] = [];
  for (let i = 0; i < count; i++) {
    let value = createSingleUuidV4();
    if (options.withoutHyphens) {
      value = value.replace(/-/g, '');
    }
    if (options.uppercase) {
      value = value.toUpperCase();
    }
    list.push(value);
  }

  return { ok: true, data: list };
}
