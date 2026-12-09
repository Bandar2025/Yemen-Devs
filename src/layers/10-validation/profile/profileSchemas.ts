import { z } from 'zod';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB
export const ALLOWED_AVATAR_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedAvatarMime = (typeof ALLOWED_AVATAR_MIMES)[number];

const safeHttpUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^https?:\/\/[^\s]+$/i.test(val),
    'يجب أن يبدأ الرابط بـ https:// أو http://',
  );

export const profileUpdateSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'الاسم الظاهر يجب أن يكون حرفين على الأقل')
    .max(60, 'الاسم الظاهر يجب ألا يتجاوز 60 حرفاً')
    .optional(),
  bio: z
    .string()
    .trim()
    .max(500, 'النبذة التعريفية يجب ألا تتجاوز 500 حرف')
    .optional()
    .nullable(),
  location: z
    .string()
    .trim()
    .max(100, 'الموقع الجغرافي يجب ألا يتجاوز 100 حرف')
    .optional()
    .nullable(),
  website: safeHttpUrlSchema.optional().nullable(),
  githubUrl: safeHttpUrlSchema.optional().nullable(),
  linkedinUrl: safeHttpUrlSchema.optional().nullable(),
  isPublic: z.boolean().optional(),
});

export type ProfileUpdateSchemaInput = z.infer<typeof profileUpdateSchema>;

export const publicProfilesListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(24),
  offset: z.coerce.number().int().min(0).max(5000).optional().default(0),
});

/**
 * Verifies real image file header magic bytes rather than trusting file extensions.
 */
export function detectImageMimeFromMagicBytes(bytes: Uint8Array): AllowedAvatarMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export function validateAvatarFileMeta(size: number, mimeType: string): { ok: boolean; error?: string } {
  if (size <= 0) {
    return { ok: false, error: 'الملف المرفوع فارغ' };
  }
  if (size > MAX_AVATAR_BYTES) {
    return { ok: false, error: 'حجم الصورة يجب ألا يتجاوز 2 ميجابايت' };
  }
  if (!ALLOWED_AVATAR_MIMES.includes(mimeType as AllowedAvatarMime)) {
    return { ok: false, error: 'يُسمح فقط بصور JPEG أو PNG أو WebP' };
  }
  return { ok: true };
}
