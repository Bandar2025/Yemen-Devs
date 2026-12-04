import type { ToolExecutionResult } from './types';

export const SAMPLE_COLOR_HEX = '#14B8A6';

export interface RgbColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export interface HslColor {
  readonly h: number;
  readonly s: number;
  readonly l: number;
}

export interface ColorAnalysis {
  readonly hex: string;
  readonly rgb: RgbColor;
  readonly hsl: HslColor;
  readonly cssRgb: string;
  readonly cssHsl: string;
  readonly contrastOnDark: number;
  readonly contrastOnLight: number;
  readonly bestTextTone: 'light' | 'dark';
}

export function parseHexColor(rawHex: string): RgbColor | null {
  let clean = rawHex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    clean = clean
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return null;
  }

  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((channel) => channel.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / delta + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / delta + 2;
        break;
      default:
        h = (rn - gn) / delta + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function relativeLuminance({ r, g, b }: RgbColor): number {
  const toLinear = (channel: number) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(lumA: number, lumB: number): number {
  const brightest = Math.max(lumA, lumB);
  const darkest = Math.min(lumA, lumB);
  return Math.round(((brightest + 0.05) / (darkest + 0.05)) * 100) / 100;
}

export function analyzeHexColor(rawHex: string): ToolExecutionResult<ColorAnalysis> {
  const rgb = parseHexColor(rawHex);
  if (!rgb) {
    return {
      ok: false,
      errorAr: 'أدخل رمز لون سداسي عشري صحيح مثل #14B8A6 أو #0EA.',
      errorEn: 'Enter a valid 3-digit or 6-digit HEX color such as #14B8A6.',
    };
  }

  const hex = rgbToHex(rgb);
  const hsl = rgbToHsl(rgb);
  const lum = relativeLuminance(rgb);
  const contrastOnDark = contrastRatio(lum, relativeLuminance({ r: 15, g: 23, b: 42 }));
  const contrastOnLight = contrastRatio(lum, 1);

  return {
    ok: true,
    data: {
      hex,
      rgb,
      hsl,
      cssRgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      cssHsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
      contrastOnDark,
      contrastOnLight,
      bestTextTone: contrastOnLight >= contrastOnDark ? 'light' : 'dark',
    },
  };
}
