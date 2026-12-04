import type { ToolExecutionResult } from './types';

export const SAMPLE_TEXT_CASE_INPUT = 'yemenDevs_developer_lab_phase one';

export interface TextCaseTransformResult {
  readonly lowercase: string;
  readonly uppercase: string;
  readonly titleCase: string;
  readonly camelCase: string;
  readonly pascalCase: string;
  readonly snakeCase: string;
  readonly kebabCase: string;
  readonly constantCase: string;
  readonly wordCount: number;
  readonly charCount: number;
}

function splitIntoWords(raw: string): readonly string[] {
  const normalized = raw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-./\\]+/g, ' ')
    .trim();

  if (!normalized) return [];
  return normalized.split(/\s+/).filter((word) => word.length > 0);
}

function capitalizeWord(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

export function transformTextCases(raw: string): ToolExecutionResult<TextCaseTransformResult> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'أدخل نصاً أولاً لتحويل صيغ الحروف.',
      errorEn: 'Please enter text to convert casing.',
    };
  }

  const words = splitIntoWords(trimmed);
  const lowerWords = words.map((w) => w.toLowerCase());

  return {
    ok: true,
    data: {
      lowercase: trimmed.toLowerCase(),
      uppercase: trimmed.toUpperCase(),
      titleCase: words.map(capitalizeWord).join(' '),
      camelCase:
        lowerWords.length === 0
          ? ''
          : lowerWords[0] + lowerWords.slice(1).map(capitalizeWord).join(''),
      pascalCase: lowerWords.map(capitalizeWord).join(''),
      snakeCase: lowerWords.join('_'),
      kebabCase: lowerWords.join('-'),
      constantCase: words.map((w) => w.toUpperCase()).join('_'),
      wordCount: words.length,
      charCount: trimmed.length,
    },
  };
}
