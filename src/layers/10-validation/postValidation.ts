import { z } from 'zod';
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

export const dbPostTypeSchema = z.enum(['idea', 'question', 'problem', 'discussion']);
export const dbPostStatusSchema = z.enum(['published', 'draft', 'hidden']);
export const reactionTargetTypeSchema = z.enum(['post', 'comment']);
export const reactionKindSchema = z.enum(['like', 'bookmark']);

export const createPostSchema = z.object({
  type: dbPostTypeSchema.default('idea'),
  title: z
    .string()
    .trim()
    .min(6, 'يرجى كتابة عنوان واضح لا يقل عن 6 أحرف.')
    .max(160, 'العنوان يجب ألا يتجاوز 160 حرفًا.'),
  bodyMd: z
    .string()
    .trim()
    .min(15, 'يرجى كتابة محتوى واضح لا يقل عن 15 حرفًا.')
    .max(12000, 'المحتوى طويل جدًا (الحد الأقصى 12000 حرف).'),
  status: z.enum(['published', 'draft']).optional().default('published'),
  tags: z
    .array(
      z
        .string()
        .trim()
        .transform((s) => s.replaceAll('#', '').trim())
        .pipe(z.string().min(2).max(40)),
    )
    .max(6)
    .optional(),
  environmentStack: z.string().trim().max(180).optional(),
  discussionStance: z.string().trim().max(120).optional(),
  categoryAr: z.string().trim().max(80).optional(),
  categoryEn: z.string().trim().max(80).optional(),
});

export const updatePostSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(6, 'العنوان يجب ألا يقل عن 6 أحرف.')
      .max(160, 'العنوان يجب ألا يتجاوز 160 حرفًا.')
      .optional(),
    bodyMd: z
      .string()
      .trim()
      .min(15, 'المحتوى يجب ألا يقل عن 15 حرفًا.')
      .max(12000, 'المحتوى طويل جدًا.')
      .optional(),
    status: dbPostStatusSchema.optional(),
    questionStatus: z.enum(['open', 'solved', 'needs-info']).optional(),
    tags: z.array(z.string().trim().min(2).max(40)).max(6).optional(),
    environmentStack: z.string().trim().max(180).optional(),
  })
  .refine((val) => Object.keys(val).length > 0, {
    message: 'يجب تحديد حقل واحد على الأقل للتحديث.',
  });

export const postListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  offset: z.coerce.number().int().min(0).max(5000).optional().default(0),
  type: dbPostTypeSchema.optional(),
  tab: z.enum(['latest', 'following', 'active']).optional().default('latest'),
  search: z.string().trim().max(120).optional(),
  tag: z.string().trim().max(50).optional(),
});

export const reactionMutationSchema = z.object({
  targetType: reactionTargetTypeSchema.default('post'),
  targetId: z.string().trim().min(1, 'معرّف الهدف مطلوب.').max(140),
  kind: reactionKindSchema,
});

export const safeResourceIdSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]{1,140}$/, 'معرّف العنصر غير صالح.');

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
  if (title.length > 160) {
    errors.push('العنوان يجب ألا يتجاوز 160 حرفًا.');
  }
  if (body.length < 15) {
    errors.push('يرجى كتابة تفاصيل كافية لا تقل عن 15 حرفًا.');
  }
  if (body.length > 12000) {
    errors.push('المحتوى طويل جدًا (الحد الأقصى 12000 حرف).');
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
  if (trimmed.length > 4000) {
    return {
      ok: false,
      errors: ['الحد الأقصى للتعليق هو 4000 حرف.'],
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
