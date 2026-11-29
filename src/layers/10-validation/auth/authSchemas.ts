import { z } from 'zod';
import { isCommonPassword } from './commonPasswords';

export const passwordPolicySchema = z
  .string()
  .min(10, 'كلمة المرور يجب أن تكون 10 أحرف على الأقل')
  .max(128, 'كلمة المرور طويلة جداً')
  .refine((val) => !isCommonPassword(val), {
    message: 'كلمة المرور شائعة جداً، يرجى اختيار كلمة مرور أقوى',
  });

export const registerSchema = z
  .object({
    email: z.string().trim().email('البريد الإلكتروني غير صالح').max(255),
    password: passwordPolicySchema,
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'اسم المستخدم 3 أحرف على الأقل')
      .max(30, 'اسم المستخدم 30 حرفاً كحد أقصى')
      .regex(
        /^[a-z0-9_]{3,30}$/,
        'اسم المستخدم يجب أن يحتوي أحرف إنجليزية صغيرة، أرقام، أو شرطة سفلية فقط',
      ),
    displayName: z
      .string()
      .trim()
      .min(2, 'الاسم الظاهر يجب أن يكون حرفين على الأقل')
      .max(60, 'الاسم الظاهر يجب ألا يتجاوز 60 حرفاً'),
  })
  .refine(
    (data) => data.password.toLowerCase() !== data.email.toLowerCase(),
    {
      message: 'لا يُسمح باستخدام البريد الإلكتروني ككلمة مرور',
      path: ['password'],
    },
  );

export const loginSchema = z.object({
  email: z.string().trim().email('بيانات الدخول غير صحيحة').max(255),
  password: z.string().min(1, 'بيانات الدخول غير صحيحة').max(128),
});

export const resetRequestSchema = z.object({
  email: z.string().trim().email('البريد الإلكتروني غير صالح').max(255),
});

export const resetConfirmSchema = z.object({
  token: z.string().trim().min(1, 'رمز الاستعادة مطلوب'),
  password: passwordPolicySchema,
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(1, 'رمز التحقق مطلوب'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'كلمة المرور الحالية مطلوبة'),
  newPassword: passwordPolicySchema,
});

export const changeEmailSchema = z.object({
  newEmail: z.string().trim().email('البريد الإلكتروني الجديد غير صالح').max(255),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ResetRequestInput = z.infer<typeof resetRequestSchema>;
export type ResetConfirmInput = z.infer<typeof resetConfirmSchema>;
