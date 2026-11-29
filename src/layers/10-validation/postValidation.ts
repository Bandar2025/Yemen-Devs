import type { PostKind } from '../08-domain';

export interface PostDraftInput {
  readonly kind: PostKind;
  readonly title: string;
  readonly body: string;
  readonly tagsRaw: string;
  readonly environmentStack?: string;
}

export interface ValidationResult<T> {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly value?: T;
}

export interface ValidatedPostInput {
  readonly kind: PostKind;
  readonly title: string;
  readonly body: string;
  readonly tags: readonly string[];
  readonly environmentStack?: string;
}

export function parseTags(tagsRaw: string): readonly string[] {
  return tagsRaw
    .split(/[,،\s]+/)
    .map((tag) => tag.replace(/^#/, '').trim())
    .filter((tag) => tag.length >= 2)
    .slice(0, 5);
}

export function validatePostDraft(input: PostDraftInput): ValidationResult<ValidatedPostInput> {
  const errors: string[] = [];
  const title = input.title.trim();
  const body = input.body.trim();
  const tags = parseTags(input.tagsRaw);

  if (title.length < 6) {
    errors.push('يرجى كتابة عنوان واضح لا يقل عن 6 أحرف.');
  }
  if (title.length > 140) {
    errors.push('العنوان يجب ألا يتجاوز 140 حرفًا.');
  }
  if (body.length < 15) {
    errors.push('يرجى كتابة تفاصيل كافية لا تقل عن 15 حرفًا.');
  }
  if (body.length > 2500) {
    errors.push('المحتوى طويل جدًا للمعاينة المحلية (الحد الأقصى 2500 حرف).');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    value: {
      kind: input.kind,
      title,
      body,
      tags: tags.length > 0 ? tags : ['تقنية', 'اليمن'],
      environmentStack: input.environmentStack?.trim() || undefined,
    },
  };
}

export function validateCommentBody(rawBody: string): ValidationResult<string> {
  const trimmed = rawBody.trim();
  if (trimmed.length < 3) {
    return {
      ok: false,
      errors: ['التعليق قصير جدًا، اكتب 3 أحرف على الأقل.'],
    };
  }
  if (trimmed.length > 1000) {
    return {
      ok: false,
      errors: ['الحد الأقصى للتعليق هو 1000 حرف.'],
    };
  }
  return {
    ok: true,
    errors: [],
    value: trimmed,
  };
}

export function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
