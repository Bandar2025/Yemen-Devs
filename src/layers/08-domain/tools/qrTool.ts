import type { ToolExecutionResult } from './types';

export type QrEccLevel = 'L' | 'M' | 'Q' | 'H';

export const SAMPLE_QR_TEXT = 'https://yemendevs.org/lab';

/* Minimal pure TypeScript Byte-mode QR Code encoder (Versions 1..10, ECC L/M/Q/H) */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecCount; i += 1) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: number[], ecCount: number): number[] {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Array<number>(data.length + ecCount).fill(0);
  for (let i = 0; i < data.length; i += 1) res[i] = data[i];
  for (let i = 0; i < data.length; i += 1) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// [dataCodewords, ecPerBlock, blocks] per Version 1..10 & ECC
interface VersionSpec {
  readonly dataBytes: number;
  readonly ecPerBlock: number;
  readonly blocks: readonly number[]; // group1 count, group2 count -> dataLen per block
  readonly g1Data: number;
  readonly g2Data: number;
}

const VERSION_SPECS: Record<number, Record<QrEccLevel, VersionSpec>> = {
  1: {
    L: { dataBytes: 19, ecPerBlock: 7, blocks: [1, 0], g1Data: 19, g2Data: 0 },
    M: { dataBytes: 16, ecPerBlock: 10, blocks: [1, 0], g1Data: 16, g2Data: 0 },
    Q: { dataBytes: 13, ecPerBlock: 13, blocks: [1, 0], g1Data: 13, g2Data: 0 },
    H: { dataBytes: 9, ecPerBlock: 17, blocks: [1, 0], g1Data: 9, g2Data: 0 },
  },
  2: {
    L: { dataBytes: 34, ecPerBlock: 10, blocks: [1, 0], g1Data: 34, g2Data: 0 },
    M: { dataBytes: 28, ecPerBlock: 16, blocks: [1, 0], g1Data: 28, g2Data: 0 },
    Q: { dataBytes: 22, ecPerBlock: 22, blocks: [1, 0], g1Data: 22, g2Data: 0 },
    H: { dataBytes: 16, ecPerBlock: 28, blocks: [1, 0], g1Data: 16, g2Data: 0 },
  },
  3: {
    L: { dataBytes: 55, ecPerBlock: 15, blocks: [1, 0], g1Data: 55, g2Data: 0 },
    M: { dataBytes: 44, ecPerBlock: 26, blocks: [1, 0], g1Data: 44, g2Data: 0 },
    Q: { dataBytes: 34, ecPerBlock: 18, blocks: [2, 0], g1Data: 17, g2Data: 0 },
    H: { dataBytes: 26, ecPerBlock: 22, blocks: [2, 0], g1Data: 13, g2Data: 0 },
  },
  4: {
    L: { dataBytes: 80, ecPerBlock: 20, blocks: [1, 0], g1Data: 80, g2Data: 0 },
    M: { dataBytes: 64, ecPerBlock: 18, blocks: [2, 0], g1Data: 32, g2Data: 0 },
    Q: { dataBytes: 48, ecPerBlock: 26, blocks: [2, 0], g1Data: 24, g2Data: 0 },
    H: { dataBytes: 36, ecPerBlock: 16, blocks: [4, 0], g1Data: 9, g2Data: 0 },
  },
  5: {
    L: { dataBytes: 108, ecPerBlock: 26, blocks: [1, 0], g1Data: 108, g2Data: 0 },
    M: { dataBytes: 86, ecPerBlock: 24, blocks: [2, 0], g1Data: 43, g2Data: 0 },
    Q: { dataBytes: 62, ecPerBlock: 18, blocks: [2, 2], g1Data: 15, g2Data: 16 },
    H: { dataBytes: 46, ecPerBlock: 22, blocks: [2, 2], g1Data: 11, g2Data: 12 },
  },
  6: {
    L: { dataBytes: 136, ecPerBlock: 18, blocks: [2, 0], g1Data: 68, g2Data: 0 },
    M: { dataBytes: 108, ecPerBlock: 16, blocks: [4, 0], g1Data: 27, g2Data: 0 },
    Q: { dataBytes: 76, ecPerBlock: 24, blocks: [4, 0], g1Data: 19, g2Data: 0 },
    H: { dataBytes: 60, ecPerBlock: 28, blocks: [4, 0], g1Data: 15, g2Data: 0 },
  },
  7: {
    L: { dataBytes: 156, ecPerBlock: 20, blocks: [2, 0], g1Data: 78, g2Data: 0 },
    M: { dataBytes: 124, ecPerBlock: 18, blocks: [4, 0], g1Data: 31, g2Data: 0 },
    Q: { dataBytes: 88, ecPerBlock: 18, blocks: [2, 4], g1Data: 14, g2Data: 15 },
    H: { dataBytes: 66, ecPerBlock: 26, blocks: [4, 1], g1Data: 13, g2Data: 14 },
  },
  8: {
    L: { dataBytes: 194, ecPerBlock: 24, blocks: [2, 0], g1Data: 97, g2Data: 0 },
    M: { dataBytes: 154, ecPerBlock: 22, blocks: [2, 2], g1Data: 38, g2Data: 39 },
    Q: { dataBytes: 110, ecPerBlock: 22, blocks: [4, 2], g1Data: 18, g2Data: 19 },
    H: { dataBytes: 86, ecPerBlock: 26, blocks: [4, 2], g1Data: 14, g2Data: 15 },
  },
  9: {
    L: { dataBytes: 232, ecPerBlock: 30, blocks: [2, 0], g1Data: 116, g2Data: 0 },
    M: { dataBytes: 182, ecPerBlock: 22, blocks: [3, 2], g1Data: 36, g2Data: 37 },
    Q: { dataBytes: 132, ecPerBlock: 20, blocks: [4, 4], g1Data: 16, g2Data: 17 },
    H: { dataBytes: 100, ecPerBlock: 24, blocks: [4, 4], g1Data: 12, g2Data: 13 },
  },
  10: {
    L: { dataBytes: 274, ecPerBlock: 18, blocks: [2, 2], g1Data: 68, g2Data: 69 },
    M: { dataBytes: 216, ecPerBlock: 26, blocks: [4, 1], g1Data: 43, g2Data: 44 },
    Q: { dataBytes: 154, ecPerBlock: 24, blocks: [6, 2], g1Data: 19, g2Data: 20 },
    H: { dataBytes: 122, ecPerBlock: 28, blocks: [6, 2], g1Data: 15, g2Data: 16 },
  },
};

const ALIGNMENT_POSITIONS: Record<number, readonly number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

function computeFormatBits(ecc: QrEccLevel, mask: number): number {
  const eccBits = ecc === 'L' ? 1 : ecc === 'M' ? 0 : ecc === 'Q' ? 3 : 2;
  const data = (eccBits << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function buildQrCodewords(utf8: Uint8Array, version: number, ecc: QrEccLevel): number[] {
  const spec = VERSION_SPECS[version][ecc];
  const bits: number[] = [];
  const pushBits = (val: number, count: number) => {
    for (let i = count - 1; i >= 0; i -= 1) bits.push((val >> i) & 1);
  };
  // Byte mode indicator (0100) + char count (8 bits for versions 1..9, 16 bits for 10)
  pushBits(0b0100, 4);
  pushBits(utf8.length, version >= 10 ? 16 : 8);
  for (const b of utf8) pushBits(b, 8);
  const maxBits = spec.dataBytes * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j];
    dataBytes.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataBytes.length < spec.dataBytes) {
    dataBytes.push(padBytes[padIdx % 2]);
    padIdx += 1;
  }

  // Split into blocks + interleave
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (let b = 0; b < spec.blocks[0]; b += 1) {
    const slice = dataBytes.slice(offset, offset + spec.g1Data);
    offset += spec.g1Data;
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, spec.ecPerBlock));
  }
  for (let b = 0; b < spec.blocks[1]; b += 1) {
    const slice = dataBytes.slice(offset, offset + spec.g2Data);
    offset += spec.g2Data;
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, spec.ecPerBlock));
  }

  const out: number[] = [];
  const maxDataLen = Math.max(spec.g1Data, spec.g2Data);
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const blk of dataBlocks) {
      if (i < blk.length) out.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (const ec of ecBlocks) {
      out.push(ec[i]);
    }
  }
  return out;
}

export function generateQrMatrix(
  text: string,
  ecc: QrEccLevel = 'M',
): ToolExecutionResult<{
  readonly matrix: readonly (readonly boolean[])[];
  readonly version: number;
  readonly size: number;
}> {
  if (!text.trim()) {
    return {
      ok: false,
      errorAr: 'أدخل نصاً أو رابطاً لتوليد رمز الاستجابة السريعة.',
      errorEn: 'Enter text or a URL to generate a QR code.',
    };
  }
  const utf8 = new TextEncoder().encode(text);
  let chosenVersion = -1;
  for (let v = 1; v <= 10; v += 1) {
    const headerBytes = v >= 10 ? 3 : 2;
    if (utf8.length + headerBytes <= VERSION_SPECS[v][ecc].dataBytes) {
      chosenVersion = v;
      break;
    }
  }
  if (chosenVersion === -1) {
    return {
      ok: false,
      errorAr: 'النص أطول من سعة التوليد المباشر (الحد الأقصى ~270 بايت).',
      errorEn: 'Input exceeds supported QR payload capacity (~270 bytes).',
    };
  }

  const size = chosenVersion * 4 + 17;
  const grid: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array<boolean | null>(size).fill(null),
  );
  const fixed: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false),
  );

  const setModule = (r: number, c: number, dark: boolean, isFixed = true) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    grid[r][c] = dark;
    if (isFixed) fixed[r][c] = true;
  };

  const placeFinder = (row: number, col: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setModule(r, c, inside && (border || inner));
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    setModule(6, i, i % 2 === 0);
    setModule(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const align = ALIGNMENT_POSITIONS[chosenVersion];
  for (const r of align) {
    for (const c of align) {
      if (fixed[r][c]) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const border = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setModule(r + dr, c + dc, border);
        }
      }
    }
  }

  // Dark module & reserve format info
  setModule(size - 8, 8, true);
  for (let i = 0; i < 9; i += 1) {
    if (!fixed[8][i]) setModule(8, i, false);
    if (!fixed[i][8]) setModule(i, 8, false);
  }
  for (let i = 0; i < 8; i += 1) {
    setModule(8, size - 1 - i, false);
    if (i < 7) setModule(size - 1 - i, 8, false);
  }

  // Reserve version info for v >= 7
  if (chosenVersion >= 7) {
    const vInfoBits = (() => {
      let rem = chosenVersion << 12;
      for (let i = 17; i >= 12; i -= 1) {
        if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12);
      }
      return (chosenVersion << 12) | rem;
    })();
    for (let i = 0; i < 18; i += 1) {
      const bit = ((vInfoBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setModule(a, b, bit);
      setModule(b, a, bit);
    }
  }

  // Place data bits (Mask pattern 0: (r + c) % 2 === 0)
  const codewords = buildQrCodewords(utf8, chosenVersion, ecc);
  const maskId = 0;
  let byteIdx = 0;
  let bitIdx = 7;
  let up = true;

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1;
    for (let step = 0; step < size; step += 1) {
      const row = up ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const c = col - dc;
        if (!fixed[row][c]) {
          let bit = false;
          if (byteIdx < codewords.length) {
            bit = ((codewords[byteIdx] >> bitIdx) & 1) === 1;
            bitIdx -= 1;
            if (bitIdx < 0) {
              bitIdx = 7;
              byteIdx += 1;
            }
          }
          const masked = ((row + c) % 2 === 0) !== bit;
          grid[row][c] = masked;
        }
      }
    }
    up = !up;
  }

  // Write Format Information
  const fmt = computeFormatBits(ecc, maskId);
  for (let i = 0; i < 15; i += 1) {
    const bit = ((fmt >> i) & 1) === 1;
    if (i < 6) grid[i][8] = bit;
    else if (i < 8) grid[i + 1][8] = bit;
    else grid[size - 15 + i][8] = bit;

    if (i < 8) grid[8][size - 1 - i] = bit;
    else if (i < 9) grid[8][15 - i] = bit;
    else grid[8][14 - i] = bit;
  }

  const finalMatrix = grid.map((row) => row.map((cell) => Boolean(cell)));
  return {
    ok: true,
    data: { matrix: finalMatrix, version: chosenVersion, size },
  };
}

export function qrMatrixToSvg(
  matrix: readonly (readonly boolean[])[],
  fg = '#111322',
  bg = '#ffffff',
  quietZone = 3,
): string {
  const n = matrix.length;
  const total = n + quietZone * 2;
  const rects: string[] = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + quietZone}" y="${r + quietZone}" width="1" height="1" />`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="240" height="240" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}" /><g fill="${fg}">${rects.join('')}</g></svg>`;
}
