import { z } from 'zod';

export const developerNoteSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, { message: 'عنوان الملاحظة يجب ألا يقل عن حرفين' })
    .max(120, { message: 'عنوان الملاحظة يجب ألا يتجاوز 120 حرفًا' }),
  content: z
    .string()
    .trim()
    .min(5, { message: 'محتوى الملاحظة يجب ألا يقل عن 5 أحرف' })
    .max(10000, { message: 'المحتوى يتجاوز الحد الأقصى 10,000 حرف' }),
  tagsRaw: z.string().optional().default(''),
});

export const projectCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, { message: 'اسم المشروع يجب ألا يقل عن 3 أحرف' })
    .max(80, { message: 'اسم المشروع يجب ألا يتجاوز 80 حرفًا' }),
  summaryAr: z
    .string()
    .trim()
    .min(10, { message: 'الملخص بالعربية يجب ألا يقل عن 10 أحرف' })
    .max(300, { message: 'الملخص يجب ألا يتجاوز 300 حرف' }),
  summaryEn: z
    .string()
    .trim()
    .max(300, { message: 'الملخص بالإنجليزي يجب ألا يتجاوز 300 حرف' })
    .optional()
    .default(''),
  stackRaw: z.string().trim().min(2, { message: 'يرجى تحديد تقنية واحدة على الأقل' }),
  maturity: z.enum(['open-source', 'prototype', 'active-dev']),
  contributorsNeededRaw: z.string().optional().default(''),
  repoUrl: z
    .string()
    .trim()
    .url({ message: 'رابط المستودع غير صحيح' })
    .refine((url) => url.startsWith('https://'), {
      message: 'رابط المستودع يجب أن يبدأ بـ https://',
    })
    .or(z.literal(''))
    .optional(),
});

export const aiMentorQuerySchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, { message: 'السؤال يجب ألا يقل عن 3 أحرف' })
    .max(2000, { message: 'السؤال يجب ألا يتجاوز 2000 حرف' }),
  topic: z.string().optional().default('architecture'),
});

export const stackCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, { message: 'اسم بيئة العمل يجب ألا يقل عن حرفين' })
    .max(120, { message: 'اسم بيئة العمل يجب ألا يتجاوز 120 حرفًا' }),
  category: z
    .string()
    .trim()
    .min(2, { message: 'الفئة التقنية مطلوبة' })
    .max(80, { message: 'الفئة التقنية طويلة جدًا' }),
  description: z
    .string()
    .trim()
    .max(1000, { message: 'الوصف يجب ألا يتجاوز 1000 حرف' })
    .optional()
    .default(''),
  tools: z
    .array(z.string().trim().min(1).max(60))
    .min(1, { message: 'اختر أداة أو تقنية واحدة على الأقل' })
    .max(20, { message: 'الحد الأقصى 20 أداة في البيئة الواحدة' }),
  config: z.record(z.string(), z.unknown()).optional().default({}),
});

export const challengeProgressSchema = z.object({
  challengeId: z.string().trim().min(1).max(120),
  selectedIndex: z.number().int().min(0).max(20),
  isCorrect: z.boolean(),
  completedDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'تنسيق التاريخ غير صالح' }),
});

