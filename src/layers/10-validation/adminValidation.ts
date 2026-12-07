import { z } from 'zod';

export const userRoleSchema = z.enum(['user', 'moderator', 'admin']);

export const adminRoleUpdateSchema = z.object({
  userId: z.string().trim().min(1, 'معرف المستخدم مطلوب'),
  role: userRoleSchema,
});

export const adminSuspendSchema = z.object({
  userId: z.string().trim().min(1, 'معرف المستخدم مطلوب'),
  durationDays: z
    .number()
    .int()
    .min(1, 'المدة يوم واحد على الأقل')
    .max(365, 'المدة القصوى للإيقاف 365 يوماً')
    .nullable(),
  reason: z.string().trim().max(300, 'السبب طويل جداً').optional(),
});

export const reportTargetTypeSchema = z.enum(['post', 'project', 'comment', 'profile']);
export const reportStatusSchema = z.enum(['pending', 'in_review', 'resolved', 'dismissed']);

export const reportCreateSchema = z.object({
  targetType: reportTargetTypeSchema,
  targetId: z.string().trim().min(1, 'معرف العنصر مطلوب').max(140),
  targetTitle: z.string().trim().max(200).default(''),
  reason: z.string().trim().min(3, 'يرجى تحديد سبب البلاغ (3 أحرف على الأقل)').max(160),
  details: z.string().trim().max(1500).optional(),
});

export const reportResolutionSchema = z.object({
  reportId: z.string().trim().min(1, 'معرف البلاغ مطلوب'),
  status: reportStatusSchema,
  resolutionNote: z.string().trim().max(800, 'ملاحظة المعالجة طويلة جداً').optional(),
});

export const curatedContentKindSchema = z.enum([
  'project',
  'discussion',
  'learning',
  'ai_update',
  'governorate_hub',
]);

export const curatedContentStatusSchema = z.enum(['published', 'draft', 'archived']);

export const curatedContentSchema = z.object({
  id: z.string().trim().optional(),
  kind: curatedContentKindSchema,
  titleAr: z.string().trim().min(3, 'العنوان العربي 3 أحرف على الأقل').max(160),
  titleEn: z.string().trim().min(3, 'العنوان الإنجليزي 3 أحرف على الأقل').max(160),
  summaryAr: z.string().trim().min(10, 'الملخص العربي 10 أحرف على الأقل').max(800),
  summaryEn: z.string().trim().min(10, 'الملخص الإنجليزي 10 أحرف على الأقل').max(800),
  category: z.string().trim().min(2, 'التصنيف مطلوب').max(60),
  status: curatedContentStatusSchema,
  featured: z.boolean(),
  externalUrl: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^https?:\/\//i.test(val),
      'الرابط الخارجي يجب أن يبدأ بـ http:// أو https://',
    )
    .nullable()
    .optional(),
});
