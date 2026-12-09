import { z } from 'zod';

export const createCommentSchema = z.object({
  bodyMd: z
    .string()
    .trim()
    .min(3, 'التعليق قصير جدًا، اكتب 3 أحرف على الأقل.')
    .max(4000, 'الحد الأقصى للتعليق هو 4000 حرف.'),
});
