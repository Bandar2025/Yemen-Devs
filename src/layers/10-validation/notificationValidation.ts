import { z } from 'zod';

export const createNotificationSchema = z
  .object({
    recipientId: z.string().trim().min(1).max(120).optional(),
    recipientUsername: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_]{3,30}$/)
      .optional(),
    type: z.enum(['comment', 'like', 'mention', 'reply', 'project_star', 'system']),
    titleAr: z.string().trim().min(1).max(200),
    titleEn: z.string().trim().min(1).max(200),
    bodyAr: z.string().trim().min(1).max(500),
    bodyEn: z.string().trim().min(1).max(500),
    targetType: z.enum(['post', 'discussion', 'question', 'project', 'profile']),
    targetId: z.string().trim().min(1).max(120),
  })
  .refine((val) => Boolean(val.recipientId || val.recipientUsername), {
    message: 'معرّف المستلم مطلوب',
  });

export const notificationIdSchema = z.string().trim().min(1).max(120);

export const globalSearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, 'يرجى إدخال كلمة بحث واحدة على الأقل.')
    .max(100, 'كلمة البحث طويلة جداً.'),
  limit: z.coerce.number().int().min(1).max(20).default(6),
});
