// src/vercelHandler.ts
import dotenv2 from "dotenv";
import express2 from "express";

// src/apiApp.ts
import crypto3 from "node:crypto";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import express from "express";
import multer from "multer";
import sharp from "sharp";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { createClient as createClient10 } from "@supabase/supabase-js";

// src/layers/10-validation/postValidation.ts
import { z } from "zod";
var dbPostTypeSchema = z.enum(["idea", "question", "problem", "discussion"]);
var dbPostStatusSchema = z.enum(["published", "draft", "hidden"]);
var reactionTargetTypeSchema = z.enum(["post", "comment"]);
var reactionKindSchema = z.enum(["like", "bookmark"]);
var createPostSchema = z.object({
  type: dbPostTypeSchema.default("idea"),
  title: z.string().trim().min(6, "\u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0639\u0646\u0648\u0627\u0646 \u0648\u0627\u0636\u062D \u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 6 \u0623\u062D\u0631\u0641.").max(160, "\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 160 \u062D\u0631\u0641\u064B\u0627."),
  bodyMd: z.string().trim().min(15, "\u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0645\u062D\u062A\u0648\u0649 \u0648\u0627\u0636\u062D \u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 15 \u062D\u0631\u0641\u064B\u0627.").max(12e3, "\u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0637\u0648\u064A\u0644 \u062C\u062F\u064B\u0627 (\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 12000 \u062D\u0631\u0641)."),
  status: z.enum(["published", "draft"]).optional().default("published"),
  tags: z.array(
    z.string().trim().transform((s) => s.replaceAll("#", "").trim()).pipe(z.string().min(2).max(40))
  ).max(6).optional(),
  environmentStack: z.string().trim().max(180).optional(),
  discussionStance: z.string().trim().max(120).optional(),
  categoryAr: z.string().trim().max(80).optional(),
  categoryEn: z.string().trim().max(80).optional()
});
var updatePostSchema = z.object({
  title: z.string().trim().min(6, "\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 6 \u0623\u062D\u0631\u0641.").max(160, "\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 160 \u062D\u0631\u0641\u064B\u0627.").optional(),
  bodyMd: z.string().trim().min(15, "\u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 15 \u062D\u0631\u0641\u064B\u0627.").max(12e3, "\u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0637\u0648\u064A\u0644 \u062C\u062F\u064B\u0627.").optional(),
  status: dbPostStatusSchema.optional(),
  questionStatus: z.enum(["open", "solved", "needs-info"]).optional(),
  tags: z.array(z.string().trim().min(2).max(40)).max(6).optional(),
  environmentStack: z.string().trim().max(180).optional()
}).refine((val) => Object.keys(val).length > 0, {
  message: "\u064A\u062C\u0628 \u062A\u062D\u062F\u064A\u062F \u062D\u0642\u0644 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0644\u0644\u062A\u062D\u062F\u064A\u062B."
});
var postListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  offset: z.coerce.number().int().min(0).max(5e3).optional().default(0),
  type: dbPostTypeSchema.optional(),
  tab: z.enum(["latest", "following", "active"]).optional().default("latest"),
  search: z.string().trim().max(120).optional(),
  tag: z.string().trim().max(50).optional()
});
var reactionMutationSchema = z.object({
  targetType: reactionTargetTypeSchema.default("post"),
  targetId: z.string().trim().min(1, "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0647\u062F\u0641 \u0645\u0637\u0644\u0648\u0628.").max(140),
  kind: reactionKindSchema
});
var safeResourceIdSchema = z.string().trim().regex(/^[a-zA-Z0-9_-]{1,140}$/, "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0639\u0646\u0635\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");

// src/layers/10-validation/commentValidation.ts
import { z as z2 } from "zod";
var createCommentSchema = z2.object({
  bodyMd: z2.string().trim().min(3, "\u0627\u0644\u062A\u0639\u0644\u064A\u0642 \u0642\u0635\u064A\u0631 \u062C\u062F\u064B\u0627\u060C \u0627\u0643\u062A\u0628 3 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.").max(4e3, "\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u0644\u062A\u0639\u0644\u064A\u0642 \u0647\u0648 4000 \u062D\u0631\u0641.")
});

// src/layers/10-validation/auth/commonPasswords.ts
var COMMON_PASSWORDS_LIST = [
  "123456",
  "123456789",
  "1234567890",
  "12345678",
  "1234567",
  "password",
  "password1",
  "password123",
  "password1234",
  "qwerty",
  "qwerty123",
  "qwertyuiop",
  "111111",
  "1111111111",
  "0000000000",
  "123123123",
  "123456123456",
  "abc1234567",
  "iloveyou12",
  "admin12345",
  "administrator",
  "letmein123",
  "welcome123",
  "monkey1234",
  "dragon1234",
  "sunshine12",
  "princess12",
  "football12",
  "baseball12",
  "superman12",
  "trustno123",
  "passw0rd12",
  "p@ssword12",
  "p@ssw0rd12",
  "yemen12345",
  "yemendevs1",
  "sanaa12345",
  "aden123456",
  "changeme12",
  "test123456",
  "user123456",
  "guest12345",
  "master1234",
  "shadow1234",
  "ashley1234",
  "bailey1234",
  "charlie123",
  "donald1234",
  "flower1234",
  "freedom123",
  "hannah1234",
  "hunter1234",
  "jennifer12",
  "jessica123",
  "jordan1234",
  "joshua1234",
  "killer1234",
  "lovely1234",
  "loving1234",
  "matthew123",
  "michael123",
  "nicole1234",
  "pepper1234",
  "purple1234",
  "qazwsxedc1",
  "1qaz2wsx3e",
  "zaq12wsx3e",
  "asdfghjkl1",
  "zxcvbnm123"
];
var COMMON_PASSWORDS = new Set(COMMON_PASSWORDS_LIST);
function isCommonPassword(password) {
  const normalized = password.trim().toLowerCase();
  if (COMMON_PASSWORDS.has(normalized)) {
    return true;
  }
  if (/^(.)\1{9,}$/.test(normalized)) {
    return true;
  }
  if ("01234567890123456789".includes(normalized)) {
    return true;
  }
  if ("abcdefghijklmnopqrstuvwxyz".includes(normalized)) {
    return true;
  }
  return false;
}

// src/layers/10-validation/auth/authSchemas.ts
import { z as z3 } from "zod";
var passwordPolicySchema = z3.string().min(10, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 10 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(128, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0637\u0648\u064A\u0644\u0629 \u062C\u062F\u0627\u064B").refine((val) => !isCommonPassword(val), {
  message: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0634\u0627\u0626\u0639\u0629 \u062C\u062F\u0627\u064B\u060C \u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0623\u0642\u0648\u0649"
});
var registerSchema = z3.object({
  email: z3.string().trim().email("\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(255),
  password: passwordPolicySchema,
  username: z3.string().trim().toLowerCase().min(3, "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 3 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(30, "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 30 \u062D\u0631\u0641\u0627\u064B \u0643\u062D\u062F \u0623\u0642\u0635\u0649").regex(
    /^[a-z0-9_]{3,30}$/,
    "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u064A\u062C\u0628 \u0623\u0646 \u064A\u062D\u062A\u0648\u064A \u0623\u062D\u0631\u0641 \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0635\u063A\u064A\u0631\u0629\u060C \u0623\u0631\u0642\u0627\u0645\u060C \u0623\u0648 \u0634\u0631\u0637\u0629 \u0633\u0641\u0644\u064A\u0629 \u0641\u0642\u0637"
  ),
  displayName: z3.string().trim().min(2, "\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0638\u0627\u0647\u0631 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u062D\u0631\u0641\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(60, "\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0638\u0627\u0647\u0631 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 60 \u062D\u0631\u0641\u0627\u064B")
}).refine(
  (data) => data.password.toLowerCase() !== data.email.toLowerCase(),
  {
    message: "\u0644\u0627 \u064A\u064F\u0633\u0645\u062D \u0628\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0643\u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631",
    path: ["password"]
  }
);
var loginSchema = z3.object({
  email: z3.string().trim().email("\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629").max(255),
  password: z3.string().min(1, "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629").max(128)
});
var resetRequestSchema = z3.object({
  email: z3.string().trim().email("\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(255)
});
var resetConfirmSchema = z3.object({
  token: z3.string().trim().optional().default(""),
  accessToken: z3.string().trim().min(20).max(8192).optional(),
  password: passwordPolicySchema
}).refine((data) => Boolean(data.token || data.accessToken), {
  message: "\u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0645\u0637\u0644\u0648\u0628",
  path: ["token"]
});
var verifyEmailSchema = z3.object({
  token: z3.string().trim().min(1, "\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0637\u0644\u0648\u0628"),
  type: z3.enum(["signup", "email"]).optional()
});
var resendVerificationSchema = z3.object({
  email: z3.string().trim().email("\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(255)
});
var exchangeSessionSchema = z3.object({
  accessToken: z3.string().trim().min(20, "\u0631\u0645\u0632 \u0627\u0644\u062C\u0644\u0633\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(8192),
  refreshToken: z3.string().trim().min(10).max(2048).optional()
});
var oauthHandoffSchema = z3.object({
  handoffToken: z3.string().trim().min(20, "\u0631\u0645\u0632 \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0645\u0635\u0627\u062F\u0642\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(16384)
});
var changePasswordSchema = z3.object({
  currentPassword: z3.string().min(1, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0645\u0637\u0644\u0648\u0628\u0629"),
  newPassword: passwordPolicySchema
});
var changeEmailSchema = z3.object({
  newEmail: z3.string().trim().email("\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0627\u0644\u062C\u062F\u064A\u062F \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(255)
});

// src/layers/10-validation/profile/profileSchemas.ts
import { z as z4 } from "zod";
var MAX_AVATAR_BYTES = 2 * 1024 * 1024;
var ALLOWED_AVATAR_MIMES = ["image/jpeg", "image/png", "image/webp"];
var safeHttpUrlSchema = z4.string().trim().refine(
  (val) => val === "" || /^https?:\/\/[^\s]+$/i.test(val),
  "\u064A\u062C\u0628 \u0623\u0646 \u064A\u0628\u062F\u0623 \u0627\u0644\u0631\u0627\u0628\u0637 \u0628\u0640 https:// \u0623\u0648 http://"
);
var profileUpdateSchema = z4.object({
  displayName: z4.string().trim().min(2, "\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0638\u0627\u0647\u0631 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u062D\u0631\u0641\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(60, "\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0638\u0627\u0647\u0631 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 60 \u062D\u0631\u0641\u0627\u064B").optional(),
  bio: z4.string().trim().max(500, "\u0627\u0644\u0646\u0628\u0630\u0629 \u0627\u0644\u062A\u0639\u0631\u064A\u0641\u064A\u0629 \u064A\u062C\u0628 \u0623\u0644\u0627 \u062A\u062A\u062C\u0627\u0648\u0632 500 \u062D\u0631\u0641").optional().nullable(),
  location: z4.string().trim().max(100, "\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u062C\u063A\u0631\u0627\u0641\u064A \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 100 \u062D\u0631\u0641").optional().nullable(),
  website: safeHttpUrlSchema.optional().nullable(),
  githubUrl: safeHttpUrlSchema.optional().nullable(),
  linkedinUrl: safeHttpUrlSchema.optional().nullable(),
  isPublic: z4.boolean().optional()
});
var publicProfilesListQuerySchema = z4.object({
  limit: z4.coerce.number().int().min(1).max(50).optional().default(24),
  offset: z4.coerce.number().int().min(0).max(5e3).optional().default(0)
});
function detectImageMimeFromMagicBytes(bytes) {
  if (bytes.length < 12) return null;
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    return "image/jpeg";
  }
  if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) {
    return "image/png";
  }
  if (bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80) {
    return "image/webp";
  }
  return null;
}
function validateAvatarFileMeta(size, mimeType) {
  if (size <= 0) {
    return { ok: false, error: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0631\u0641\u0648\u0639 \u0641\u0627\u0631\u063A" };
  }
  if (size > MAX_AVATAR_BYTES) {
    return { ok: false, error: "\u062D\u062C\u0645 \u0627\u0644\u0635\u0648\u0631\u0629 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 2 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A" };
  }
  if (!ALLOWED_AVATAR_MIMES.includes(mimeType)) {
    return { ok: false, error: "\u064A\u064F\u0633\u0645\u062D \u0641\u0642\u0637 \u0628\u0635\u0648\u0631 JPEG \u0623\u0648 PNG \u0623\u0648 WebP" };
  }
  return { ok: true };
}

// src/layers/10-validation/notificationValidation.ts
import { z as z5 } from "zod";
var createNotificationSchema = z5.object({
  recipientId: z5.string().trim().min(1).max(120).optional(),
  recipientUsername: z5.string().trim().regex(/^[a-zA-Z0-9_]{3,30}$/).optional(),
  type: z5.enum(["comment", "like", "mention", "reply", "project_star", "system"]),
  titleAr: z5.string().trim().min(1).max(200),
  titleEn: z5.string().trim().min(1).max(200),
  bodyAr: z5.string().trim().min(1).max(500),
  bodyEn: z5.string().trim().min(1).max(500),
  targetType: z5.enum(["post", "discussion", "question", "project", "profile"]),
  targetId: z5.string().trim().min(1).max(120)
}).refine((val) => Boolean(val.recipientId || val.recipientUsername), {
  message: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0633\u062A\u0644\u0645 \u0645\u0637\u0644\u0648\u0628"
});
var notificationIdSchema = z5.string().trim().min(1).max(120);
var globalSearchQuerySchema = z5.object({
  q: z5.string().trim().min(1, "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0643\u0644\u0645\u0629 \u0628\u062D\u062B \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.").max(100, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0628\u062D\u062B \u0637\u0648\u064A\u0644\u0629 \u062C\u062F\u0627\u064B."),
  limit: z5.coerce.number().int().min(1).max(20).default(6)
});

// src/layers/10-validation/labValidation.ts
import { z as z6 } from "zod";
var developerNoteSchema = z6.object({
  title: z6.string().trim().min(2, { message: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0629 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 \u062D\u0631\u0641\u064A\u0646" }).max(120, { message: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0629 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 120 \u062D\u0631\u0641\u064B\u0627" }),
  content: z6.string().trim().min(5, { message: "\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0629 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 5 \u0623\u062D\u0631\u0641" }).max(1e4, { message: "\u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u064A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 10,000 \u062D\u0631\u0641" }),
  tagsRaw: z6.string().optional().default("")
});
var projectCreateSchema = z6.object({
  name: z6.string().trim().min(3, { message: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0634\u0631\u0648\u0639 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 3 \u0623\u062D\u0631\u0641" }).max(80, { message: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0634\u0631\u0648\u0639 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 80 \u062D\u0631\u0641\u064B\u0627" }),
  summaryAr: z6.string().trim().min(10, { message: "\u0627\u0644\u0645\u0644\u062E\u0635 \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 10 \u0623\u062D\u0631\u0641" }).max(300, { message: "\u0627\u0644\u0645\u0644\u062E\u0635 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 300 \u062D\u0631\u0641" }),
  summaryEn: z6.string().trim().max(300, { message: "\u0627\u0644\u0645\u0644\u062E\u0635 \u0628\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 300 \u062D\u0631\u0641" }).optional().default(""),
  stackRaw: z6.string().trim().min(2, { message: "\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u062A\u0642\u0646\u064A\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" }),
  maturity: z6.enum(["open-source", "prototype", "active-dev"]),
  contributorsNeededRaw: z6.string().optional().default(""),
  repoUrl: z6.string().trim().url({ message: "\u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u0633\u062A\u0648\u062F\u0639 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D" }).refine((url) => url.startsWith("https://"), {
    message: "\u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u0633\u062A\u0648\u062F\u0639 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0628\u062F\u0623 \u0628\u0640 https://"
  }).or(z6.literal("")).optional()
});
var aiMentorQuerySchema = z6.object({
  prompt: z6.string().trim().min(3, { message: "\u0627\u0644\u0633\u0624\u0627\u0644 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 3 \u0623\u062D\u0631\u0641" }).max(2e3, { message: "\u0627\u0644\u0633\u0624\u0627\u0644 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 2000 \u062D\u0631\u0641" }),
  topic: z6.string().optional().default("architecture")
});
var stackCreateSchema = z6.object({
  title: z6.string().trim().min(2, { message: "\u0627\u0633\u0645 \u0628\u064A\u0626\u0629 \u0627\u0644\u0639\u0645\u0644 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u0642\u0644 \u0639\u0646 \u062D\u0631\u0641\u064A\u0646" }).max(120, { message: "\u0627\u0633\u0645 \u0628\u064A\u0626\u0629 \u0627\u0644\u0639\u0645\u0644 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 120 \u062D\u0631\u0641\u064B\u0627" }),
  category: z6.string().trim().min(2, { message: "\u0627\u0644\u0641\u0626\u0629 \u0627\u0644\u062A\u0642\u0646\u064A\u0629 \u0645\u0637\u0644\u0648\u0628\u0629" }).max(80, { message: "\u0627\u0644\u0641\u0626\u0629 \u0627\u0644\u062A\u0642\u0646\u064A\u0629 \u0637\u0648\u064A\u0644\u0629 \u062C\u062F\u064B\u0627" }),
  description: z6.string().trim().max(1e3, { message: "\u0627\u0644\u0648\u0635\u0641 \u064A\u062C\u0628 \u0623\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 1000 \u062D\u0631\u0641" }).optional().default(""),
  tools: z6.array(z6.string().trim().min(1).max(60)).min(1, { message: "\u0627\u062E\u062A\u0631 \u0623\u062F\u0627\u0629 \u0623\u0648 \u062A\u0642\u0646\u064A\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" }).max(20, { message: "\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 20 \u0623\u062F\u0627\u0629 \u0641\u064A \u0627\u0644\u0628\u064A\u0626\u0629 \u0627\u0644\u0648\u0627\u062D\u062F\u0629" }),
  config: z6.record(z6.string(), z6.unknown()).optional().default({})
});
var challengeProgressSchema = z6.object({
  challengeId: z6.string().trim().min(1).max(120),
  selectedIndex: z6.number().int().min(0).max(20),
  isCorrect: z6.boolean(),
  completedDate: z6.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "\u062A\u0646\u0633\u064A\u0642 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" })
});

// src/layers/10-validation/adminValidation.ts
import { z as z7 } from "zod";
var userRoleSchema = z7.enum(["user", "moderator", "admin"]);
var adminRoleUpdateSchema = z7.object({
  userId: z7.string().trim().min(1, "\u0645\u0639\u0631\u0641 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0637\u0644\u0648\u0628"),
  role: userRoleSchema
});
var adminSuspendSchema = z7.object({
  userId: z7.string().trim().min(1, "\u0645\u0639\u0631\u0641 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0637\u0644\u0648\u0628"),
  durationDays: z7.number().int().min(1, "\u0627\u0644\u0645\u062F\u0629 \u064A\u0648\u0645 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(365, "\u0627\u0644\u0645\u062F\u0629 \u0627\u0644\u0642\u0635\u0648\u0649 \u0644\u0644\u0625\u064A\u0642\u0627\u0641 365 \u064A\u0648\u0645\u0627\u064B").nullable(),
  reason: z7.string().trim().max(300, "\u0627\u0644\u0633\u0628\u0628 \u0637\u0648\u064A\u0644 \u062C\u062F\u0627\u064B").optional()
});
var reportTargetTypeSchema = z7.enum(["post", "project", "comment", "profile"]);
var reportStatusSchema = z7.enum(["pending", "in_review", "resolved", "dismissed"]);
var reportCreateSchema = z7.object({
  targetType: reportTargetTypeSchema,
  targetId: z7.string().trim().min(1, "\u0645\u0639\u0631\u0641 \u0627\u0644\u0639\u0646\u0635\u0631 \u0645\u0637\u0644\u0648\u0628").max(140),
  targetTitle: z7.string().trim().max(200).default(""),
  reason: z7.string().trim().min(3, "\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0633\u0628\u0628 \u0627\u0644\u0628\u0644\u0627\u063A (3 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644)").max(160),
  details: z7.string().trim().max(1500).optional()
});
var reportResolutionSchema = z7.object({
  reportId: z7.string().trim().min(1, "\u0645\u0639\u0631\u0641 \u0627\u0644\u0628\u0644\u0627\u063A \u0645\u0637\u0644\u0648\u0628"),
  status: reportStatusSchema,
  resolutionNote: z7.string().trim().max(800, "\u0645\u0644\u0627\u062D\u0638\u0629 \u0627\u0644\u0645\u0639\u0627\u0644\u062C\u0629 \u0637\u0648\u064A\u0644\u0629 \u062C\u062F\u0627\u064B").optional()
});
var curatedContentKindSchema = z7.enum([
  "project",
  "discussion",
  "learning",
  "ai_update",
  "governorate_hub"
]);
var curatedContentStatusSchema = z7.enum(["published", "draft", "archived"]);
var curatedContentSchema = z7.object({
  id: z7.string().trim().optional(),
  kind: curatedContentKindSchema,
  titleAr: z7.string().trim().min(3, "\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0639\u0631\u0628\u064A 3 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(160),
  titleEn: z7.string().trim().min(3, "\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A 3 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(160),
  summaryAr: z7.string().trim().min(10, "\u0627\u0644\u0645\u0644\u062E\u0635 \u0627\u0644\u0639\u0631\u0628\u064A 10 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(800),
  summaryEn: z7.string().trim().min(10, "\u0627\u0644\u0645\u0644\u062E\u0635 \u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A 10 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(800),
  category: z7.string().trim().min(2, "\u0627\u0644\u062A\u0635\u0646\u064A\u0641 \u0645\u0637\u0644\u0648\u0628").max(60),
  status: curatedContentStatusSchema,
  featured: z7.boolean(),
  externalUrl: z7.string().trim().refine(
    (val) => !val || /^https?:\/\//i.test(val),
    "\u0627\u0644\u0631\u0627\u0628\u0637 \u0627\u0644\u062E\u0627\u0631\u062C\u064A \u064A\u062C\u0628 \u0623\u0646 \u064A\u0628\u062F\u0623 \u0628\u0640 http:// \u0623\u0648 https://"
  ).nullable().optional()
});

// src/layers/08-domain/user.ts
function normalizeUsername(raw) {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
}

// src/layers/08-domain/tools/hashTool.ts
var SHA256_K = new Uint32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);

// src/layers/08-domain/tools/qrTool.ts
var GF_EXP = new Uint8Array(512);
var GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 256) x ^= 285;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

// src/layers/08-domain/admin.ts
function resolveEffectiveRole(role, isAdminFlag) {
  if (role === "admin" || role === "moderator" || role === "user") {
    return role;
  }
  return isAdminFlag ? "admin" : "user";
}
function isStaffRole(role, isAdminFlag) {
  const effective = resolveEffectiveRole(role, isAdminFlag);
  return effective === "admin" || effective === "moderator";
}
function isAdminRole(role, isAdminFlag) {
  return resolveEffectiveRole(role, isAdminFlag) === "admin";
}

// src/layers/08-domain/post.ts
function mapPostKindToDbType(kind) {
  if (kind === "discussion") return "discussion";
  if (kind === "question") return "question";
  return "idea";
}

// src/middleware/adminAuth.ts
function createAdminMiddlewares(deps) {
  const resolveAuthenticatedUser = async (req, res) => {
    const accessToken = req.cookies?.[deps.sessionCookieName];
    if (!accessToken) {
      res.status(401).json({
        ok: false,
        error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648\u0644\u0627\u064B."
      });
      return null;
    }
    const user = await deps.authUseCases.getCurrentUser(accessToken);
    if (!user) {
      res.status(401).json({
        ok: false,
        error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u062C\u0644\u0633\u0629 \u0623\u0648 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0644\u0647."
      });
      return null;
    }
    const liveRole = await deps.adminRepository.getRoleByUserId(user.id, accessToken);
    const enriched = {
      ...user,
      role: liveRole,
      isAdmin: isAdminRole(liveRole, user.isAdmin)
    };
    return enriched;
  };
  const requireAuth = async (req, res, next) => {
    try {
      const user = await resolveAuthenticatedUser(req, res);
      if (!user) return;
      req.adminUser = user;
      next();
    } catch (err) {
      next(err);
    }
  };
  const requireStaff = async (req, res, next) => {
    try {
      const user = await resolveAuthenticatedUser(req, res);
      if (!user) return;
      if (!isStaffRole(user.role, user.isAdmin)) {
        res.status(403).json({
          ok: false,
          error: "403 Forbidden: \u064A\u062A\u0637\u0644\u0628 \u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u0627\u0631 \u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u0634\u0631\u0641 \u0623\u0648 \u0645\u062F\u064A\u0631."
        });
        return;
      }
      req.adminUser = user;
      next();
    } catch (err) {
      next(err);
    }
  };
  const requireAdmin = async (req, res, next) => {
    try {
      const user = await resolveAuthenticatedUser(req, res);
      if (!user) return;
      if (user.role !== "admin") {
        res.status(403).json({
          ok: false,
          error: "403 Forbidden: \u0647\u0630\u0627 \u0627\u0644\u0625\u062C\u0631\u0627\u0621 \u0645\u062D\u0635\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u0645\u062F\u064A\u0631\u064A\u0646 (Admin) \u0641\u0642\u0637."
        });
        return;
      }
      req.adminUser = user;
      next();
    } catch (err) {
      next(err);
    }
  };
  return {
    requireAuth,
    requireStaff,
    requireAdmin
  };
}

// src/layers/12-data-adapters/server/SupabaseAuthAdapter.ts
import { createClient } from "@supabase/supabase-js";

// src/layers/12-data-adapters/server/supabaseErrors.ts
var READ_ONLY_DB_USER_MESSAGE = "\u0627\u0644\u062E\u062F\u0645\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0645\u0624\u0642\u062A\u0627\u064B \u0628\u0633\u0628\u0628 \u0627\u0645\u062A\u0644\u0627\u0621 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0644\u0627\u062D\u0642\u0627\u064B \u0623\u0648 \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0645\u0639 \u0627\u0644\u0625\u062F\u0627\u0631\u0629.";
function isReadOnlyDatabaseError(error) {
  if (!error || typeof error !== "object") {
    if (typeof error === "string") {
      const lower = error.toLowerCase();
      return lower.includes("25006") || lower.includes("read-only") || lower.includes("read_only") || lower.includes("read_only_sql_transaction");
    }
    return false;
  }
  const err = error;
  const code = typeof err.code === "string" ? err.code.trim() : "";
  if (code === "25006") {
    return true;
  }
  const combined = `${err.message ?? ""} ${err.details ?? ""} ${err.hint ?? ""}`.toLowerCase();
  return combined.includes("25006") || combined.includes("read_only_sql_transaction") || combined.includes("read-only transaction") || combined.includes("read-only mode") || combined.includes("in a read-only") || combined.includes("read only") || combined.includes("read-only");
}
function detectSupabaseKeyType(serviceRoleKey, anonKey) {
  const trimmedKey = serviceRoleKey?.trim();
  if (!trimmedKey) {
    return "missing";
  }
  const trimmedAnon = anonKey?.trim();
  if (trimmedAnon && trimmedKey === trimmedAnon) {
    return "same_as_anon";
  }
  if (trimmedKey.startsWith("sb_publishable_")) {
    return "publishable";
  }
  if (trimmedKey.startsWith("sb_secret_")) {
    return "secret";
  }
  if (trimmedKey.startsWith("eyJ")) {
    return "jwt";
  }
  return "secret";
}

// src/layers/12-data-adapters/server/SupabaseAuthAdapter.ts
var SupabaseAuthAdapter = class {
  constructor(config) {
    this.url = config.url;
    this.anonKey = config.anonKey;
    this.appUrl = config.appUrl;
    const keyType = detectSupabaseKeyType(config.serviceRoleKey, config.anonKey);
    this.hasRealServiceRole = keyType === "secret" || keyType === "jwt";
    this.serviceClient = createClient(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
  }
  createAnonClient(accessToken) {
    return createClient(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : void 0
    });
  }
  createPkceClient(pkceStorage) {
    return createClient(this.url, this.anonKey, {
      auth: {
        flowType: "pkce",
        autoRefreshToken: false,
        persistSession: Boolean(pkceStorage),
        detectSessionInUrl: false,
        storage: pkceStorage
      }
    });
  }
  async ensureProfileWithUserClient(userClient, userId, email, userMetadata) {
    const rawUsername = typeof userMetadata?.username === "string" && userMetadata.username || typeof userMetadata?.user_name === "string" && userMetadata.user_name || typeof userMetadata?.preferred_username === "string" && userMetadata.preferred_username || normalizeUsername(email.split("@")[0] || "yemeni_dev") || "yemeni_dev";
    const suffix = userId.replace(/-/g, "").slice(0, 6);
    const normalizedCandidate = normalizeUsername(rawUsername);
    const candidateUsername = normalizedCandidate.length >= 3 ? normalizedCandidate.slice(0, 30) : `dev_${suffix}`;
    const rawDisplayName = typeof userMetadata?.display_name === "string" && userMetadata.display_name || typeof userMetadata?.full_name === "string" && userMetadata.full_name || typeof userMetadata?.name === "string" && userMetadata.name || email.split("@")[0] || "\u0645\u0637\u0648\u0631 \u064A\u0645\u0646\u064A";
    const safeDisplayName = rawDisplayName.trim().length >= 2 ? rawDisplayName.trim().slice(0, 60) : "\u0645\u0637\u0648\u0631 \u064A\u0645\u0646\u064A";
    const firstAttempt = await userClient.from("profiles").upsert(
      {
        id: userId,
        username: candidateUsername,
        display_name: safeDisplayName,
        email,
        is_public: true,
        is_admin: false
      },
      { onConflict: "id", ignoreDuplicates: true }
    ).select("username, display_name, avatar_url, is_admin, deleted_at").maybeSingle();
    if (!firstAttempt.error && firstAttempt.data) {
      return firstAttempt.data;
    }
    if (isReadOnlyDatabaseError(firstAttempt.error)) {
      throw new Error(READ_ONLY_DB_USER_MESSAGE);
    }
    const fallbackUsername = `${candidateUsername.slice(0, 22)}_${suffix}`;
    const secondAttempt = await userClient.from("profiles").upsert(
      {
        id: userId,
        username: fallbackUsername,
        display_name: safeDisplayName,
        email,
        is_public: true,
        is_admin: false
      },
      { onConflict: "id", ignoreDuplicates: true }
    ).select("username, display_name, avatar_url, is_admin, deleted_at").maybeSingle();
    if (secondAttempt.data) {
      return secondAttempt.data;
    }
    if (isReadOnlyDatabaseError(secondAttempt.error)) {
      throw new Error(READ_ONLY_DB_USER_MESSAGE);
    }
    const existing = await userClient.from("profiles").select("username, display_name, avatar_url, is_admin, deleted_at").eq("id", userId).maybeSingle();
    return existing.data ?? null;
  }
  async ensureProfileViaRpc(userId, email, accessToken) {
    const rpcClient = this.hasRealServiceRole ? this.serviceClient : accessToken ? this.createAnonClient(accessToken) : null;
    if (!rpcClient) {
      return false;
    }
    const { data: rpcData, error: rpcErr } = await rpcClient.rpc("ensure_user_profile", {
      user_id: userId,
      user_email: email
    });
    if (rpcErr) {
      if (isReadOnlyDatabaseError(rpcErr)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      return false;
    }
    const payload = rpcData;
    if (payload?.read_only || payload?.code === "25006") {
      throw new Error(READ_ONLY_DB_USER_MESSAGE);
    }
    return Boolean(payload?.ensured);
  }
  async mapUserSession(userId, fallbackEmail, emailVerified, accessToken, userMetadata) {
    const readerClient = accessToken ? this.createAnonClient(accessToken) : this.serviceClient;
    let { data: profile } = await readerClient.from("profiles").select("username, display_name, avatar_url, is_admin, deleted_at").eq("id", userId).maybeSingle();
    if (!profile && (accessToken || this.hasRealServiceRole)) {
      await this.ensureProfileViaRpc(userId, fallbackEmail, accessToken);
      const refetched = await readerClient.from("profiles").select("username, display_name, avatar_url, is_admin, deleted_at").eq("id", userId).maybeSingle();
      profile = refetched.data;
      if (!profile && accessToken) {
        profile = await this.ensureProfileWithUserClient(
          readerClient,
          userId,
          fallbackEmail,
          userMetadata
        );
      }
    }
    if (profile?.deleted_at) {
      throw new Error("\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629");
    }
    let avatarSignedUrl = null;
    if (profile?.avatar_url) {
      const storageClient = accessToken ? readerClient : this.serviceClient;
      const { data: signed } = await storageClient.storage.from("avatars").createSignedUrl(profile.avatar_url, 3600);
      avatarSignedUrl = signed?.signedUrl ?? null;
    }
    const metaDisplayName = typeof userMetadata?.display_name === "string" && userMetadata.display_name || typeof userMetadata?.full_name === "string" && userMetadata.full_name || typeof userMetadata?.name === "string" && userMetadata.name;
    return {
      id: userId,
      email: fallbackEmail,
      username: profile?.username ?? (typeof userMetadata?.username === "string" ? normalizeUsername(userMetadata.username) : normalizeUsername(fallbackEmail.split("@")[0] || "dev")),
      displayName: profile?.display_name ?? metaDisplayName ?? "\u0645\u0637\u0648\u0631 \u064A\u0645\u0646\u064A",
      avatarUrl: avatarSignedUrl,
      isAdmin: Boolean(profile?.is_admin),
      emailVerified
    };
  }
  async register(data) {
    const normalizedUsername = normalizeUsername(data.username);
    const targetOrigin = (data.appUrl || this.appUrl).replace(/\/+$/, "");
    const rpcAvail = await this.serviceClient.rpc("is_username_available", {
      p_username: normalizedUsername
    });
    if (!rpcAvail.error && rpcAvail.data === false) {
      throw new Error("\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644");
    }
    if (rpcAvail.error) {
      if (isReadOnlyDatabaseError(rpcAvail.error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      const { data: existingUsername, error: queryErr } = await this.serviceClient.from("profiles").select("id").ilike("username", normalizedUsername).maybeSingle();
      if (isReadOnlyDatabaseError(queryErr)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      if (existingUsername) {
        throw new Error("\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644");
      }
    }
    const mapSignUpAuthError = (error) => {
      if (isReadOnlyDatabaseError(error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      const errObj = error;
      const msg = errObj?.message?.toLowerCase() ?? "";
      const code = errObj?.code?.toLowerCase() ?? "";
      if (msg.includes("already") || msg.includes("registered") || code === "email_exists") {
        throw new Error("\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644. \u064A\u0645\u0643\u0646\u0643 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0628\u0627\u0634\u0631\u0629.");
      }
      if (msg.includes("rate limit") || errObj?.status === 429) {
        throw new Error(
          "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0644\u0625\u0631\u0633\u0627\u0644 \u0631\u0633\u0627\u0626\u0644 \u0627\u0644\u062A\u062D\u0642\u0642 \u0641\u064A Supabase \u062D\u0627\u0644\u064A\u0627\u064B. \u0627\u0646\u062A\u0638\u0631 \u0642\u0644\u064A\u0644\u0627\u064B \u062B\u0645 \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B \u0623\u0648 \u0627\u062F\u062E\u0644 \u0639\u0628\u0631 Google / GitHub."
        );
      }
      if (msg.includes("signups not allowed")) {
        throw new Error("\u062A\u0645 \u062A\u0639\u0637\u064A\u0644 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0628\u0627\u0644\u0628\u0631\u064A\u062F \u0641\u064A \u0625\u0639\u062F\u0627\u062F\u0627\u062A Supabase.");
      }
      if (msg.includes("invalid") && msg.includes("email")) {
        throw new Error("\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645.");
      }
      if (msg.includes("database error") || errObj?.status === 500) {
        throw new Error(
          "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u062C\u062F\u064A\u062F \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A. \u064A\u0631\u062C\u0649 \u062A\u0637\u0628\u064A\u0642 \u0623\u062D\u062F\u062B \u062A\u0631\u062D\u064A\u0644 SQL \u0644\u0644\u0645\u0635\u0627\u062F\u0642\u0629 \u062B\u0645 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629."
        );
      }
      if (msg.includes("password")) {
        throw new Error("\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0644\u0627 \u062A\u0633\u062A\u0648\u0641\u064A \u0634\u0631\u0648\u0637 \u0627\u0644\u0642\u0648\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629.");
      }
      throw new Error("\u062A\u0639\u0630\u0631 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u062A\u0633\u062C\u064A\u0644. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062F\u062E\u0644\u0629 \u0648\u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.");
    };
    let createdUserId = "";
    let emailConfirmedAt = null;
    let sessionTokens = null;
    if (this.hasRealServiceRole) {
      const { data: adminCreated, error: adminErr } = await this.serviceClient.auth.admin.createUser({
        email: data.email,
        password: data.password,
        email_confirm: true,
        user_metadata: {
          username: normalizedUsername,
          display_name: data.displayName
        }
      });
      if (adminErr || !adminCreated.user) {
        mapSignUpAuthError(adminErr);
      }
      createdUserId = adminCreated.user.id;
      emailConfirmedAt = adminCreated.user.email_confirmed_at ?? (/* @__PURE__ */ new Date()).toISOString();
      const anonSignIn = this.createAnonClient();
      const { data: signedInData } = await anonSignIn.auth.signInWithPassword({
        email: data.email,
        password: data.password
      });
      if (signedInData?.session) {
        sessionTokens = {
          access_token: signedInData.session.access_token,
          refresh_token: signedInData.session.refresh_token
        };
      }
    } else {
      const client = this.createAnonClient();
      const { data: signUpData, error } = await client.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: `${targetOrigin}/verify-email`,
          data: {
            username: normalizedUsername,
            display_name: data.displayName
          }
        }
      });
      if (error || !signUpData.user) {
        mapSignUpAuthError(error);
      }
      createdUserId = signUpData.user.id;
      emailConfirmedAt = signUpData.user.email_confirmed_at;
      if (signUpData.session) {
        sessionTokens = {
          access_token: signUpData.session.access_token,
          refresh_token: signUpData.session.refresh_token
        };
      }
    }
    await this.ensureProfileViaRpc(createdUserId, data.email, sessionTokens?.access_token);
    const profileWriter = sessionTokens?.access_token ? this.createAnonClient(sessionTokens.access_token) : this.serviceClient;
    const { data: existingSelf, error: selfQueryErr } = await profileWriter.from("profiles").select("id").eq("id", createdUserId).maybeSingle();
    if (isReadOnlyDatabaseError(selfQueryErr)) {
      throw new Error(READ_ONLY_DB_USER_MESSAGE);
    }
    if (!existingSelf) {
      const { error: profileError } = await profileWriter.from("profiles").upsert(
        {
          id: createdUserId,
          username: normalizedUsername,
          display_name: data.displayName,
          email: data.email,
          is_public: true,
          is_admin: false,
          role: "user"
        },
        { onConflict: "id", ignoreDuplicates: true }
      );
      if (profileError) {
        if (isReadOnlyDatabaseError(profileError)) {
          throw new Error(READ_ONLY_DB_USER_MESSAGE);
        }
        const isUniqueViolation = profileError.code === "23505";
        const isRlsWithoutServiceRole = !sessionTokens?.access_token && !this.hasRealServiceRole && (profileError.code === "42501" || profileError.message.toLowerCase().includes("row-level security"));
        if (isUniqueViolation) {
          if (this.hasRealServiceRole) {
            await this.serviceClient.auth.admin.deleteUser(createdUserId).catch(() => void 0);
          }
          throw new Error("\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644");
        }
        if (!isRlsWithoutServiceRole) {
          if (this.hasRealServiceRole) {
            await this.serviceClient.auth.admin.deleteUser(createdUserId).catch(() => void 0);
          }
          throw new Error("\u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A\u060C \u0631\u0628\u0645\u0627 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644.");
        }
      }
    }
    return {
      user: {
        id: createdUserId,
        email: data.email,
        username: normalizedUsername,
        displayName: data.displayName,
        avatarUrl: null,
        isAdmin: false,
        emailVerified: Boolean(emailConfirmedAt || sessionTokens)
      },
      requiresEmailVerification: !sessionTokens,
      accessToken: sessionTokens?.access_token,
      refreshToken: sessionTokens?.refresh_token
    };
  }
  async login(data) {
    const client = this.createAnonClient();
    const { data: signInData, error } = await client.auth.signInWithPassword({
      email: data.email,
      password: data.password
    });
    if (error || !signInData.session || !signInData.user) {
      if (isReadOnlyDatabaseError(error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      const msg = error?.message?.toLowerCase() ?? "";
      const code = error?.code?.toLowerCase() ?? "";
      if (msg.includes("email not confirmed") || code === "email_not_confirmed") {
        throw new Error("\u064A\u0631\u062C\u0649 \u062A\u0623\u0643\u064A\u062F \u0628\u0631\u064A\u062F\u0643 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0639\u0628\u0631 \u0627\u0644\u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u0631\u0633\u0644 \u0625\u0644\u064A\u0643 \u0642\u0628\u0644 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644.");
      }
      if (msg.includes("user not found") || code === "user_not_found") {
        throw new Error("\u0627\u0644\u062D\u0633\u0627\u0628 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F. \u064A\u0645\u0643\u0646\u0643 \u0625\u0646\u0634\u0627\u0621 \u062D\u0633\u0627\u0628 \u0645\u0637\u0648\u0631 \u062C\u062F\u064A\u062F.");
      }
      if (msg.includes("invalid login credentials") || code === "invalid_credentials" || msg.includes("invalid_grant")) {
        throw new Error("\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629. \u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631.");
      }
      throw new Error("\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629");
    }
    if (!signInData.user.email_confirmed_at) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u0623\u0643\u064A\u062F \u0628\u0631\u064A\u062F\u0643 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0639\u0628\u0631 \u0627\u0644\u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u0631\u0633\u0644 \u0625\u0644\u064A\u0643 \u0642\u0628\u0644 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644.");
    }
    const userClient = this.createAnonClient(signInData.session.access_token);
    const { data: existingProfile } = await userClient.from("profiles").select("id").eq("id", signInData.user.id).maybeSingle();
    if (!existingProfile) {
      await this.ensureProfileViaRpc(
        signInData.user.id,
        signInData.user.email ?? data.email,
        signInData.session.access_token
      );
    }
    const user = await this.mapUserSession(
      signInData.user.id,
      signInData.user.email ?? data.email,
      true,
      signInData.session.access_token,
      signInData.user.user_metadata
    );
    return {
      user,
      accessToken: signInData.session.access_token,
      refreshToken: signInData.session.refresh_token
    };
  }
  async refreshSession(refreshToken) {
    if (!refreshToken) {
      return { refreshed: false };
    }
    const client = this.createAnonClient();
    const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.session) {
      return { refreshed: false };
    }
    return {
      refreshed: true,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token
    };
  }
  async getCurrentUser(accessToken) {
    if (!accessToken) return null;
    const client = this.createAnonClient(accessToken);
    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data.user) {
      return null;
    }
    try {
      return await this.mapUserSession(
        data.user.id,
        data.user.email ?? "",
        Boolean(data.user.email_confirmed_at),
        accessToken,
        data.user.user_metadata
      );
    } catch {
      return null;
    }
  }
  async logout(accessToken) {
    if (!accessToken) return;
    const client = this.createAnonClient(accessToken);
    await client.auth.signOut().catch(() => void 0);
    await this.serviceClient.auth.admin.signOut(accessToken).catch(() => void 0);
  }
  async requestPasswordReset(email, appUrl) {
    const targetOrigin = (appUrl || this.appUrl).replace(/\/+$/, "");
    const client = this.createAnonClient();
    await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${targetOrigin}/reset-password`
    });
    return {
      message: "\u0625\u0630\u0627 \u0643\u0627\u0646 \u0627\u0644\u0628\u0631\u064A\u062F \u0645\u0633\u062C\u0644\u0627\u064B \u0644\u062F\u064A\u0646\u0627\u060C \u0641\u0633\u062A\u0635\u0644\u0643 \u0631\u0633\u0627\u0644\u0629 \u0644\u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631"
    };
  }
  async confirmPasswordReset(token, newPassword, accessToken) {
    if (accessToken) {
      const userClient = this.createAnonClient(accessToken);
      const { error: userUpdateErr } = await userClient.auth.updateUser({
        password: newPassword
      });
      if (!userUpdateErr) {
        return;
      }
    }
    const client = this.createAnonClient();
    let verifiedUserId;
    let verifiedAccessToken;
    if (token) {
      const otpRes = await client.auth.verifyOtp({
        token_hash: token,
        type: "recovery"
      });
      if (!otpRes.error && otpRes.data.user) {
        verifiedUserId = otpRes.data.user.id;
        verifiedAccessToken = otpRes.data.session?.access_token;
      } else {
        const pkceClient = this.createPkceClient();
        const codeRes = await pkceClient.auth.exchangeCodeForSession(token);
        if (!codeRes.error && codeRes.data.user) {
          verifiedUserId = codeRes.data.user.id;
          verifiedAccessToken = codeRes.data.session?.access_token;
        }
      }
    }
    if (!verifiedUserId) {
      throw new Error("\u0631\u0627\u0628\u0637 \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0646\u062A\u0647\u064A \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629");
    }
    if (verifiedAccessToken) {
      const sessionClient = this.createAnonClient(verifiedAccessToken);
      const { error: sessionUpdateErr } = await sessionClient.auth.updateUser({
        password: newPassword
      });
      if (!sessionUpdateErr) {
        return;
      }
    }
    const { error: updateErr } = await this.serviceClient.auth.admin.updateUserById(
      verifiedUserId,
      { password: newPassword }
    );
    if (updateErr) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631. \u064A\u0631\u062C\u0649 \u0637\u0644\u0628 \u0631\u0627\u0628\u0637 \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u062C\u062F\u064A\u062F.");
    }
  }
  async verifyEmail(token, preferredType = "signup") {
    const client = this.createAnonClient();
    const candidateTypes = preferredType === "email" ? ["email", "signup"] : ["signup", "email"];
    for (const otpType of candidateTypes) {
      const { data, error } = await client.auth.verifyOtp({
        token_hash: token,
        type: otpType
      });
      if (!error) {
        if (data.session && data.user) {
          const user = await this.mapUserSession(
            data.user.id,
            data.user.email ?? "",
            true,
            data.session.access_token,
            data.user.user_metadata
          );
          return {
            verified: true,
            user,
            accessToken: data.session.access_token,
            refreshToken: data.session.refresh_token
          };
        }
        return { verified: true };
      }
    }
    throw new Error("\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0646\u062A\u0647\u064A \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629");
  }
  async resendVerification(email, appUrl) {
    const targetOrigin = (appUrl || this.appUrl).replace(/\/+$/, "");
    const client = this.createAnonClient();
    const { error } = await client.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${targetOrigin}/verify-email`
      }
    });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("rate limit") || error.status === 429) {
        throw new Error("\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0644\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0625\u0631\u0633\u0627\u0644. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u062F\u0642\u064A\u0642\u0629 \u062B\u0645 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.");
      }
      throw new Error("\u062A\u0639\u0630\u0631 \u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644 \u0631\u0627\u0628\u0637 \u0627\u0644\u062A\u0641\u0639\u064A\u0644. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A.");
    }
    return {
      message: "\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0631\u0633\u0627\u0644\u0629 \u062A\u0623\u0643\u064A\u062F \u062C\u062F\u064A\u062F\u0629 \u0625\u0644\u0649 \u0628\u0631\u064A\u062F\u0643 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0648\u0627\u0631\u062F \u0623\u0648 \u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u063A\u064A\u0631 \u0627\u0644\u0645\u0631\u063A\u0648\u0628 \u0641\u064A\u0647\u0627."
    };
  }
  async establishSessionFromTokens(accessToken, refreshToken) {
    const client = this.createAnonClient(accessToken);
    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data.user) {
      throw new Error("\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0631\u0627\u0628\u0637 \u0627\u0644\u062A\u062D\u0642\u0642 \u0623\u0648 \u0623\u0646\u0647 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
    }
    const user = await this.mapUserSession(
      data.user.id,
      data.user.email ?? "",
      Boolean(data.user.email_confirmed_at || true),
      accessToken,
      data.user.user_metadata
    );
    return {
      user,
      accessToken,
      refreshToken
    };
  }
  async getGoogleAuthUrl(redirectTo, pkceStorage) {
    const client = this.createPkceClient(pkceStorage);
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, skipBrowserRedirect: true }
    });
    if (error || !data.url) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0628\u062F\u0621 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0639\u0628\u0631 Google");
    }
    return data.url;
  }
  async getGitHubAuthUrl(redirectTo, pkceStorage) {
    const client = this.createPkceClient(pkceStorage);
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo, skipBrowserRedirect: true }
    });
    if (error || !data.url) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0628\u062F\u0621 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0639\u0628\u0631 GitHub");
    }
    return data.url;
  }
  async exchangeOAuthCode(code, pkceStorage) {
    const client = this.createPkceClient(pkceStorage);
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.session || !data.user) {
      const raw = error?.message?.toLowerCase() ?? "";
      if (raw.includes("code verifier") || raw.includes("pkce")) {
        throw new Error("\u0627\u0646\u062A\u0647\u062A \u062C\u0644\u0633\u0629 \u0627\u0644\u062A\u062D\u0642\u0642 \u0627\u0644\u0645\u0624\u0642\u062A\u0629 (PKCE). \u064A\u0631\u062C\u0649 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0636\u063A\u0637 \u0639\u0644\u0649 \u0632\u0631 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644.");
      }
      if (raw.includes("expired") || raw.includes("invalid")) {
        throw new Error("\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0631\u0645\u0632 \u0627\u0644\u0645\u0635\u0627\u062F\u0642\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.");
      }
      throw new Error("\u0641\u0634\u0644 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 OAuth \u0645\u0639 \u0627\u0644\u0645\u0632\u0648\u062F \u0627\u0644\u062E\u0627\u0631\u062C\u064A.");
    }
    const email = data.user.email ?? "";
    const user = await this.mapUserSession(
      data.user.id,
      email,
      true,
      data.session.access_token,
      data.user.user_metadata
    );
    return {
      user,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token
    };
  }
  async changePassword(currentPassword, newPassword, accessToken) {
    const current = await this.getCurrentUser(accessToken);
    if (!current || !accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const verifyClient = this.createAnonClient();
    const { error: signInErr } = await verifyClient.auth.signInWithPassword({
      email: current.email,
      password: currentPassword
    });
    if (signInErr) {
      throw new Error("\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629");
    }
    const userClient = this.createAnonClient(accessToken);
    const { error: userUpdateErr } = await userClient.auth.updateUser({ password: newPassword });
    if (userUpdateErr) {
      const { error } = await this.serviceClient.auth.admin.updateUserById(current.id, {
        password: newPassword
      });
      if (error) {
        throw new Error("\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631");
      }
    }
  }
  async changeEmail(newEmail, accessToken) {
    const current = await this.getCurrentUser(accessToken);
    if (!current || !accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const userClient = this.createAnonClient(accessToken);
    const { error } = await userClient.auth.updateUser({ email: newEmail });
    if (error) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0637\u0644\u0628 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A");
    }
    return { pendingConfirmation: true };
  }
  async listActiveSessions(accessToken) {
    const current = await this.getCurrentUser(accessToken);
    if (!current) return [];
    return [
      {
        id: "current",
        deviceLabel: "\u0627\u0644\u062C\u0644\u0633\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 (HttpOnly Session)",
        ipMasked: "\u0645\u062D\u0645\u064A",
        lastActiveAt: (/* @__PURE__ */ new Date()).toISOString(),
        isCurrent: true
      }
    ];
  }
  async revokeSession(_sessionId, accessToken) {
    if (!accessToken) throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    await this.logout(accessToken);
  }
  async softDeleteAccount(accessToken) {
    const current = await this.getCurrentUser(accessToken);
    if (!current || !accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const userClient = this.createAnonClient(accessToken);
    const { error } = await userClient.from("profiles").update({ deleted_at: (/* @__PURE__ */ new Date()).toISOString(), is_public: false }).eq("id", current.id);
    if (error) {
      if (isReadOnlyDatabaseError(error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      throw new Error("\u062A\u0639\u0630\u0631 \u062D\u0630\u0641 \u0627\u0644\u062D\u0633\u0627\u0628");
    }
    await this.logout(accessToken);
  }
};

// src/layers/12-data-adapters/server/SupabaseProfileRepository.ts
import { createClient as createClient2 } from "@supabase/supabase-js";
var UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
var PROFILE_SELECT_COLUMNS = "id, username, display_name, email, avatar_url, bio, location, website, github_url, linkedin_url, is_public, is_admin, role, created_at, updated_at";
var PROFILE_LEGACY_COLUMNS = "id, username, display_name, email, avatar_url, bio, location, website, github_url, linkedin_url, is_public, is_admin, created_at, updated_at";
var SupabaseProfileRepository = class {
  constructor(config) {
    this.url = config.url;
    this.anonKey = config.anonKey;
    this.serviceClient = createClient2(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
  }
  createUserClient(accessToken) {
    return createClient2(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : void 0
    });
  }
  async toDomainProfile(row, includeEmail, accessToken) {
    let resolvedAvatar = null;
    if (row.avatar_url) {
      const storageClient = includeEmail && accessToken ? this.createUserClient(accessToken) : this.serviceClient;
      const { data: signed } = await storageClient.storage.from("avatars").createSignedUrl(row.avatar_url, 3600);
      resolvedAvatar = signed?.signedUrl ?? null;
    }
    const effectiveRole = resolveEffectiveRole(row.role, row.is_admin);
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      email: includeEmail ? row.email : "",
      avatarUrl: resolvedAvatar,
      bio: row.bio,
      location: row.location,
      website: row.website,
      githubUrl: row.github_url,
      linkedinUrl: row.linkedin_url,
      isPublic: row.is_public,
      isAdmin: effectiveRole === "admin" || row.is_admin,
      role: effectiveRole,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  async getByUsername(username, accessToken) {
    const client = this.createUserClient(accessToken);
    let viewerId = null;
    if (accessToken) {
      const { data: userData } = await client.auth.getUser(accessToken);
      viewerId = userData.user?.id ?? null;
    }
    let { data, error } = await client.from("profiles").select(PROFILE_SELECT_COLUMNS).ilike("username", username.trim().toLowerCase()).is("deleted_at", null).maybeSingle();
    if (error && error.code === "42703") {
      const legacy = await client.from("profiles").select(PROFILE_LEGACY_COLUMNS).ilike("username", username.trim().toLowerCase()).is("deleted_at", null).maybeSingle();
      data = legacy.data;
      error = legacy.error;
    }
    if (error || !data) {
      return null;
    }
    const row = data;
    const isOwner = viewerId !== null && viewerId === row.id;
    return this.toDomainProfile(row, isOwner, isOwner ? accessToken : void 0);
  }
  async getById(userId, accessToken) {
    if (!UUID_REGEX.test(userId)) {
      return null;
    }
    const client = this.createUserClient(accessToken);
    let viewerId = null;
    if (accessToken) {
      const { data: userData } = await client.auth.getUser(accessToken);
      viewerId = userData.user?.id ?? null;
    }
    let { data, error } = await client.from("profiles").select(PROFILE_SELECT_COLUMNS).eq("id", userId).is("deleted_at", null).maybeSingle();
    if (error && error.code === "42703") {
      const legacy = await client.from("profiles").select(PROFILE_LEGACY_COLUMNS).eq("id", userId).is("deleted_at", null).maybeSingle();
      data = legacy.data;
      error = legacy.error;
    }
    if (error || !data) {
      return null;
    }
    const row = data;
    const isOwner = viewerId === row.id;
    return this.toDomainProfile(row, isOwner, isOwner ? accessToken : void 0);
  }
  async listPublicProfiles(limit = 24, offset = 0, accessToken) {
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const safeOffset = Math.max(offset, 0);
    const client = this.createUserClient(accessToken);
    let { data, error } = await client.from("profiles").select(PROFILE_SELECT_COLUMNS).is("deleted_at", null).eq("is_public", true).order("created_at", { ascending: false }).range(safeOffset, safeOffset + safeLimit - 1);
    if (error && error.code === "42703") {
      const legacy = await client.from("profiles").select(PROFILE_LEGACY_COLUMNS).is("deleted_at", null).eq("is_public", true).order("created_at", { ascending: false }).range(safeOffset, safeOffset + safeLimit - 1);
      data = legacy.data;
      error = legacy.error;
    }
    if (error || !data) {
      return [];
    }
    return Promise.all(data.map((row) => this.toDomainProfile(row, false)));
  }
  async searchProfiles(query, limit = 8, accessToken) {
    const safeTerm = query.trim().replace(/[,()%_*."\\]/g, " ").trim();
    if (!safeTerm) return [];
    const safeLimit = Math.min(Math.max(limit, 1), 20);
    const client = this.createUserClient(accessToken);
    let { data, error } = await client.from("profiles").select(PROFILE_SELECT_COLUMNS).is("deleted_at", null).eq("is_public", true).or(`display_name.ilike.%${safeTerm}%,username.ilike.%${safeTerm}%`).order("created_at", { ascending: false }).limit(safeLimit);
    if (error && error.code === "42703") {
      const legacy = await client.from("profiles").select(PROFILE_LEGACY_COLUMNS).is("deleted_at", null).eq("is_public", true).or(`display_name.ilike.%${safeTerm}%,username.ilike.%${safeTerm}%`).order("created_at", { ascending: false }).limit(safeLimit);
      data = legacy.data;
      error = legacy.error;
    }
    if (error || !data) {
      return [];
    }
    return Promise.all(data.map((row) => this.toDomainProfile(row, false)));
  }
  async updateProfile(userId, data, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const client = this.createUserClient(accessToken);
    const updatePayload = {};
    if (data.displayName !== void 0) updatePayload.display_name = data.displayName;
    if (data.bio !== void 0) updatePayload.bio = data.bio;
    if (data.location !== void 0) updatePayload.location = data.location;
    if (data.website !== void 0) updatePayload.website = data.website || null;
    if (data.githubUrl !== void 0) updatePayload.github_url = data.githubUrl || null;
    if (data.linkedinUrl !== void 0) updatePayload.linkedin_url = data.linkedinUrl || null;
    if (data.isPublic !== void 0) updatePayload.is_public = data.isPublic;
    let { data: updated, error } = await client.from("profiles").update(updatePayload).eq("id", userId).is("deleted_at", null).select(PROFILE_SELECT_COLUMNS).single();
    if (error && error.code === "42703") {
      const legacy = await client.from("profiles").update(updatePayload).eq("id", userId).is("deleted_at", null).select(PROFILE_LEGACY_COLUMNS).single();
      updated = legacy.data;
      error = legacy.error;
    }
    if (error || !updated) {
      if (isReadOnlyDatabaseError(error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      throw new Error("\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A");
    }
    return this.toDomainProfile(updated, true, accessToken);
  }
  async uploadAvatarBinary(userId, payload, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const objectPath = `${userId}/avatar.webp`;
    const userClient = this.createUserClient(accessToken);
    let storageClient = this.serviceClient;
    let { error: uploadError } = await storageClient.storage.from("avatars").upload(objectPath, payload.bytes, {
      contentType: "image/webp",
      upsert: true
    });
    if (uploadError) {
      await userClient.storage.from("avatars").remove([objectPath]).catch(() => void 0);
      const userUpload = await userClient.storage.from("avatars").upload(objectPath, payload.bytes, {
        contentType: "image/webp",
        upsert: false
      });
      uploadError = userUpload.error;
      storageClient = userClient;
    }
    if (uploadError) {
      if (isReadOnlyDatabaseError(uploadError)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      throw new Error("\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629");
    }
    const { error: updateErr } = await userClient.from("profiles").update({ avatar_url: objectPath }).eq("id", userId);
    if (updateErr) {
      if (isReadOnlyDatabaseError(updateErr)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      throw new Error("\u062A\u0639\u0630\u0631 \u0631\u0628\u0637 \u0627\u0644\u0635\u0648\u0631\u0629 \u0628\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A");
    }
    const { data: signed } = await storageClient.storage.from("avatars").createSignedUrl(objectPath, 3600);
    return {
      avatarUrl: objectPath,
      signedUrl: signed?.signedUrl ?? ""
    };
  }
};

// src/layers/12-data-adapters/server/SupabaseAuditLogger.ts
import { createClient as createClient3 } from "@supabase/supabase-js";
var SupabaseAuditLogger = class {
  constructor(config) {
    this.serviceClient = createClient3(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
  }
  async recordEvent(event) {
    try {
      await this.serviceClient.from("audit_log").insert({
        actor_id: event.actorId ?? null,
        action: event.action,
        target_type: event.targetType ?? null,
        target_id: event.targetId ?? null,
        ip_hash: event.ipHash ?? null,
        user_agent: event.userAgent ? event.userAgent.slice(0, 255) : null,
        metadata: event.metadata ?? null
      });
    } catch {
    }
  }
};

// src/layers/12-data-adapters/server/SupabaseNotificationRepository.ts
import { createClient as createClient4 } from "@supabase/supabase-js";
var BASE_NOTIFICATION_COLUMNS = "id, recipient_id, actor_id, actor_name, actor_username, type, title_ar, title_en, body_ar, body_en, target_type, target_id, read_at, created_at";
var EXTENDED_NOTIFICATION_COLUMNS = `${BASE_NOTIFICATION_COLUMNS}, reference_id, is_read`;
var SupabaseNotificationRepository = class {
  constructor(config) {
    this.url = config.url;
    this.anonKey = config.anonKey;
    this.serviceClient = createClient4(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
  }
  createUserClient(accessToken) {
    return createClient4(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : void 0
    });
  }
  toDomain(row) {
    const readAt = row.read_at ?? null;
    const isRead = typeof row.is_read === "boolean" ? row.is_read : readAt !== null;
    return {
      id: row.id,
      recipientId: row.recipient_id,
      actorId: row.actor_id,
      actorName: row.actor_name,
      actorUsername: row.actor_username,
      type: row.type,
      titleAr: row.title_ar,
      titleEn: row.title_en,
      bodyAr: row.body_ar,
      bodyEn: row.body_en,
      targetType: row.target_type,
      targetId: row.target_id,
      referenceId: row.reference_id ?? row.target_id,
      isRead,
      readAt: readAt ?? (isRead ? row.created_at : null),
      createdAt: row.created_at,
      origin: "supabase"
    };
  }
  async listForUser(userId, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const client = this.createUserClient(accessToken);
    let { data, error } = await client.from("notifications").select(EXTENDED_NOTIFICATION_COLUMNS).eq("recipient_id", userId).order("created_at", { ascending: false }).limit(40);
    if (error && error.code === "42703") {
      const legacy = await client.from("notifications").select(BASE_NOTIFICATION_COLUMNS).eq("recipient_id", userId).order("created_at", { ascending: false }).limit(40);
      data = legacy.data;
      error = legacy.error;
    }
    if (error) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A");
    }
    return (data ?? []).map((row) => this.toDomain(row));
  }
  async markAsRead(userId, notificationId, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const client = this.createUserClient(accessToken);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    let { data, error } = await client.from("notifications").update({ read_at: nowIso, is_read: true }).eq("id", notificationId).eq("recipient_id", userId).select(EXTENDED_NOTIFICATION_COLUMNS).maybeSingle();
    if (error && error.code === "42703") {
      const legacy = await client.from("notifications").update({ read_at: nowIso }).eq("id", notificationId).eq("recipient_id", userId).select(BASE_NOTIFICATION_COLUMNS).maybeSingle();
      data = legacy.data;
      error = legacy.error;
    }
    if (error || !data) {
      return null;
    }
    return this.toDomain(data);
  }
  async markAllAsRead(userId, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const client = this.createUserClient(accessToken);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    let { data, error } = await client.from("notifications").update({ read_at: nowIso, is_read: true }).eq("recipient_id", userId).or("read_at.is.null,is_read.eq.false").select("id");
    if (error && error.code === "42703") {
      const legacy = await client.from("notifications").update({ read_at: nowIso }).eq("recipient_id", userId).is("read_at", null).select("id");
      data = legacy.data;
      error = legacy.error;
    }
    if (error) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u062D\u0627\u0644\u0629 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A");
    }
    return { updatedCount: data?.length ?? 0 };
  }
  async createNotification(actor, input, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    let recipientId = input.recipientId;
    if (!recipientId && input.recipientUsername) {
      const { data: profileRow } = await this.serviceClient.from("profiles").select("id").ilike("username", input.recipientUsername.trim().toLowerCase()).is("deleted_at", null).maybeSingle();
      if (!profileRow?.id) {
        throw new Error("\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0645\u0633\u062A\u0644\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
      }
      recipientId = profileRow.id;
    }
    if (!recipientId) {
      throw new Error("\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0633\u062A\u0644\u0645 \u0645\u0637\u0644\u0648\u0628");
    }
    const client = this.createUserClient(accessToken);
    const { data, error } = await client.from("notifications").insert({
      recipient_id: recipientId,
      actor_id: actor.id,
      actor_name: actor.displayName,
      actor_username: actor.username ?? null,
      type: input.type,
      title_ar: input.titleAr,
      title_en: input.titleEn,
      body_ar: input.bodyAr,
      body_en: input.bodyEn,
      target_type: input.targetType,
      target_id: input.targetId
    }).select(
      "id, recipient_id, actor_id, actor_name, actor_username, type, title_ar, title_en, body_ar, body_en, target_type, target_id, read_at, created_at"
    ).single();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0625\u0634\u0639\u0627\u0631");
    }
    return this.toDomain(data);
  }
};

// src/layers/12-data-adapters/server/SupabaseStacksRepository.ts
import { createClient as createClient5 } from "@supabase/supabase-js";
var SupabaseStacksRepository = class {
  constructor(config) {
    this.url = config.url;
    this.anonKey = config.anonKey;
  }
  createUserClient(accessToken) {
    return createClient5(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : void 0
    });
  }
  toDomain(row) {
    return {
      id: row.id,
      userId: row.user_id ?? void 0,
      title: row.title,
      category: row.category,
      description: row.description ?? "",
      tools: Array.isArray(row.tools) ? row.tools : [],
      config: row.config ?? {},
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  async listStacks(accessToken) {
    const client = this.createUserClient(accessToken);
    const { data, error } = await client.from("stacks").select("*").order("created_at", { ascending: false });
    if (error || !data) {
      return [];
    }
    return data.map((row) => this.toDomain(row));
  }
  async createStack(payload, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u2014 \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u062D\u0641\u0638 \u0627\u0644\u0628\u064A\u0626\u0629 \u0641\u064A \u0627\u0644\u0633\u062D\u0627\u0628\u0629");
    }
    const client = this.createUserClient(accessToken);
    const { data: userData } = await client.auth.getUser(accessToken);
    const userId = userData.user?.id;
    if (!userId) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645");
    }
    const { data, error } = await client.from("stacks").insert({
      user_id: userId,
      title: payload.title,
      category: payload.category,
      description: payload.description,
      tools: payload.tools,
      config: payload.config ?? {}
    }).select("*").single();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0628\u064A\u0626\u0629 \u0627\u0644\u0639\u0645\u0644 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A");
    }
    return this.toDomain(data);
  }
  async deleteStack(id, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const client = this.createUserClient(accessToken);
    const { error } = await client.from("stacks").delete().eq("id", id);
    return !error;
  }
  async listProgress(accessToken) {
    if (!accessToken) return [];
    const client = this.createUserClient(accessToken);
    const { data, error } = await client.from("challenge_progress").select("challenge_id,selected_index,is_correct,completed_date,updated_at").order("updated_at", { ascending: false });
    if (error || !data) return [];
    return data.map((row) => ({
      challengeId: row.challenge_id,
      selectedIndex: row.selected_index,
      isCorrect: row.is_correct,
      completedDate: row.completed_date,
      updatedAt: row.updated_at
    }));
  }
  async saveProgress(payload, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const client = this.createUserClient(accessToken);
    const { data: userData } = await client.auth.getUser(accessToken);
    const userId = userData.user?.id;
    if (!userId) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645");
    }
    const { data, error } = await client.from("challenge_progress").upsert(
      {
        user_id: userId,
        challenge_id: payload.challengeId,
        selected_index: payload.selectedIndex,
        is_correct: payload.isCorrect,
        completed_date: payload.completedDate,
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      },
      { onConflict: "user_id,challenge_id" }
    ).select("challenge_id,selected_index,is_correct,completed_date,updated_at").single();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0645\u0632\u0627\u0645\u0646\u0629 \u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u062A\u062D\u062F\u064A \u0645\u0639 Supabase");
    }
    const row = data;
    return {
      challengeId: row.challenge_id,
      selectedIndex: row.selected_index,
      isCorrect: row.is_correct,
      completedDate: row.completed_date,
      updatedAt: row.updated_at
    };
  }
};

// src/layers/12-data-adapters/server/InMemoryDemoAuthAdapter.ts
import crypto2 from "node:crypto";

// src/layers/12-data-adapters/demoSeedData.ts
var DEMO_COMMUNITY_SNAPSHOT = {
  sourceMode: "phase-1-demo-seed",
  previewProfileId: "member-demo-1",
  members: [
    {
      id: "member-demo-1",
      handle: "tariq_alharbi",
      nameAr: "\u0637\u0627\u0631\u0642 \u0627\u0644\u062D\u0631\u0628\u064A",
      nameEn: "Tariq Al-Harbi",
      roleTitleAr: "\u0645\u0647\u0646\u062F\u0633 \u0645\u0639\u0645\u0627\u0631\u064A\u0629 \u0628\u0631\u0645\u062C\u064A\u0627\u062A \u0648\u0648\u0627\u062C\u0647\u0627\u062A \u0627\u0644\u0648\u064A\u0628",
      roleTitleEn: "Software Architect & Web Systems Engineer",
      cityAr: "\u0635\u0646\u0639\u0627\u0621",
      cityEn: "Sanaa",
      bioAr: "\u0645\u0647\u062A\u0645 \u0628\u0628\u0646\u0627\u0621 \u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0627\u0644\u0648\u064A\u0628 \u0627\u0644\u0645\u0631\u0646\u0629 \u0644\u0644\u0627\u062A\u0635\u0627\u0644 \u0627\u0644\u0645\u062A\u0642\u0637\u0639 (Offline-First) \u0648\u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u0623\u0646\u0638\u0645\u0629 \u0627\u0644\u0645\u0639\u064A\u0627\u0631\u064A\u0629 \u0628\u0627\u0644\u0644\u063A\u062A\u064A\u0646 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0648\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629.",
      bioEn: "Focused on resilient offline-first web applications and modular system architectures for Arabic and English communities.",
      skills: ["TypeScript", "React", "PostgreSQL", "PWA", "System Design"],
      availability: "available",
      projectsCount: 4,
      answersCount: 19,
      joinedYear: 2024,
      isFollowedByPreview: true,
      origin: "demo-seed"
    },
    {
      id: "member-demo-2",
      handle: "sara_baomer",
      nameAr: "\u0633\u0627\u0631\u0629 \u0628\u0627\u0639\u0645\u0631",
      nameEn: "Sara Ba-Omer",
      roleTitleAr: "\u0645\u0647\u0646\u062F\u0633\u0629 \u062A\u0639\u0644\u0645 \u0622\u0644\u064A \u0648\u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629",
      roleTitleEn: "ML & Arabic NLP Engineer",
      cityAr: "\u0627\u0644\u0645\u0643\u0644\u0627",
      cityEn: "Mukalla",
      bioAr: "\u0623\u0639\u0645\u0644 \u0639\u0644\u0649 \u062A\u0642\u064A\u064A\u0645 \u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0627\u0644\u0644\u063A\u0648\u064A\u0629 \u0645\u0641\u062A\u0648\u062D\u0629 \u0627\u0644\u0645\u0635\u062F\u0631 \u0639\u0644\u0649 \u0627\u0644\u0644\u0647\u062C\u0627\u062A \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0648\u062A\u062D\u0633\u064A\u0646 \u0643\u0641\u0627\u0621\u0629 \u0627\u0644\u0627\u0633\u062A\u062F\u0644\u0627\u0644 \u0639\u0644\u0649 \u0627\u0644\u0623\u062C\u0647\u0632\u0629 \u0627\u0644\u0645\u062A\u0648\u0633\u0637\u0629.",
      bioEn: "Evaluating open-weight language models on Arabic dialects and optimizing inference efficiency on mid-range hardware.",
      skills: ["Python", "PyTorch", "Arabic NLP", "RAG", "FastAPI"],
      availability: "mentoring",
      projectsCount: 3,
      answersCount: 27,
      joinedYear: 2024,
      isFollowedByPreview: true,
      origin: "demo-seed"
    },
    {
      id: "member-demo-3",
      handle: "omar_aden",
      nameAr: "\u0639\u0645\u0631 \u0627\u0644\u0639\u0648\u0644\u0642\u064A",
      nameEn: "Omar Al-Aulaqi",
      roleTitleAr: "\u0645\u0637\u0648\u0631 \u0623\u0646\u0638\u0645\u0629 \u062E\u0644\u0641\u064A\u0629 \u0648\u0628\u0646\u064A\u0629 \u062A\u062D\u062A\u064A\u0629 \u0633\u062D\u0627\u0628\u064A\u0629",
      roleTitleEn: "Backend & Cloud Infrastructure Engineer",
      cityAr: "\u0639\u062F\u0646",
      cityEn: "Aden",
      bioAr: "\u0645\u062A\u062E\u0635\u0635 \u0641\u064A \u062A\u0635\u0645\u064A\u0645 \u0642\u0648\u0627\u0639\u062F \u0628\u064A\u0627\u0646\u0627\u062A PostgreSQL \u0648\u0633\u064A\u0627\u0633\u0627\u062A \u0627\u0644\u0623\u0645\u0627\u0646\u060C \u0648\u0628\u0646\u0627\u0621 \u062E\u062F\u0645\u0627\u062A \u062E\u0644\u0641\u064A\u0629 \u0639\u0627\u0644\u064A\u0629 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F\u064A\u0629 \u0644\u0641\u0631\u0642 \u0627\u0644\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0646\u0627\u0634\u0626\u0629.",
      bioEn: "Specializing in PostgreSQL schema design, Row Level Security, and resilient backend pipelines for emerging teams.",
      skills: ["PostgreSQL", "Node.js", "Docker", "Supabase", "Linux"],
      availability: "available",
      projectsCount: 5,
      answersCount: 31,
      joinedYear: 2023,
      isFollowedByPreview: true,
      origin: "demo-seed"
    },
    {
      id: "member-demo-4",
      handle: "nadia_taiz",
      nameAr: "\u0646\u0627\u062F\u064A\u0629 \u0627\u0644\u0634\u0631\u0639\u0628\u064A",
      nameEn: "Nadia Al-Sharabi",
      roleTitleAr: "\u0645\u0637\u0648\u0631\u0629 \u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0627\u0644\u062C\u0648\u0627\u0644 \u0648\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645",
      roleTitleEn: "Mobile Developer & UX Engineer",
      cityAr: "\u062A\u0639\u0632",
      cityEn: "Taiz",
      bioAr: "\u0623\u0635\u0645\u0645 \u0648\u0623\u0637\u0648\u0651\u0631 \u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0645\u062A\u062C\u0627\u0648\u0628\u0629 \u062A\u0636\u0639 \u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0639\u0631\u0628\u064A RTL \u0648\u0633\u0647\u0648\u0644\u0629 \u0627\u0644\u0648\u0635\u0648\u0644 \u0641\u064A \u0627\u0644\u0645\u0642\u062F\u0645\u0629.",
      bioEn: "Building responsive mobile and web experiences with native Arabic RTL ergonomics and accessibility at the core.",
      skills: ["Flutter", "React", "Tailwind CSS", "Accessibility", "Figma"],
      availability: "focused",
      projectsCount: 6,
      answersCount: 14,
      joinedYear: 2024,
      isFollowedByPreview: false,
      origin: "demo-seed"
    },
    {
      id: "member-demo-5",
      handle: "hamza_ibb",
      nameAr: "\u062D\u0645\u0632\u0629 \u0627\u0644\u0648\u0635\u0627\u0628\u064A",
      nameEn: "Hamza Al-Wasabi",
      roleTitleAr: "\u0637\u0627\u0644\u0628 \u0639\u0644\u0648\u0645 \u062D\u0627\u0633\u0648\u0628 \u0648\u0645\u0637\u0648\u0631 \u0628\u0631\u0645\u062C\u064A\u0627\u062A \u0645\u0641\u062A\u0648\u062D\u0629 \u0627\u0644\u0645\u0635\u062F\u0631",
      roleTitleEn: "CS Student & Open-Source Contributor",
      cityAr: "\u0625\u0628",
      cityEn: "Ibb",
      bioAr: "\u0623\u0634\u0627\u0631\u0643 \u0641\u064A \u062A\u0648\u062B\u064A\u0642 \u0627\u0644\u0623\u062F\u0648\u0627\u062A \u0627\u0644\u062A\u0642\u0646\u064A\u0629 \u0628\u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0648\u0628\u0646\u0627\u0621 \u0623\u062F\u0648\u0627\u062A \u0633\u0637\u0631 \u0627\u0644\u0623\u0648\u0627\u0645\u0631 \u0644\u0644\u0645\u0637\u0648\u0631\u064A\u0646 \u0627\u0644\u0645\u0628\u062A\u062F\u0626\u064A\u0646.",
      bioEn: "Writing Arabic technical guides and building lightweight CLI utilities for early-career developers.",
      skills: ["TypeScript", "Git", "Go", "CLI Tools"],
      availability: "available",
      projectsCount: 2,
      answersCount: 9,
      joinedYear: 2025,
      isFollowedByPreview: false,
      origin: "demo-seed"
    }
  ],
  posts: [
    {
      id: "post-demo-1",
      kind: "feed",
      authorId: "member-demo-1",
      title: "\u062A\u062C\u0631\u0628\u0629 \u0639\u0645\u0644\u064A\u0629: \u0628\u0646\u0627\u0621 \u062A\u0637\u0628\u064A\u0642 \u0648\u064A\u0628 \u0633\u0631\u064A\u0639 \u0627\u0644\u062A\u062D\u0645\u064A\u0644 \u064A\u0639\u0645\u0644 \u0645\u0639 \u0627\u0646\u0642\u0637\u0627\u0639 \u0627\u0644\u0634\u0628\u0643\u0629 \u0641\u064A \u0627\u0644\u064A\u0645\u0646",
      excerpt: "\u0643\u064A\u0641 \u062E\u0641\u0636\u0646\u0627 \u062D\u062C\u0645 \u0627\u0644\u062D\u0632\u0645\u0629 \u0627\u0644\u0623\u0648\u0644\u064A\u0629 \u0625\u0644\u0649 \u0623\u0642\u0644 \u0645\u0646 140 \u0643\u064A\u0644\u0648\u0628\u0627\u064A\u062A \u0648\u0627\u0639\u062A\u0645\u062F\u0646\u0627 \u062D\u0641\u0638 \u0627\u0644\u0645\u0633\u0648\u062F\u0627\u062A \u0645\u062D\u0644\u064A\u064B\u0627 \u0642\u0628\u0644 \u0625\u0636\u0627\u0641\u0629 \u0623\u064A \u0645\u0632\u0627\u0645\u0646\u0629 \u0633\u062D\u0627\u0628\u064A\u0629.",
      body: "\u0639\u0646\u062F \u0628\u0646\u0627\u0621 \u062A\u0637\u0628\u064A\u0642\u0627\u062A \u064A\u0639\u062A\u0645\u062F \u0639\u0644\u064A\u0647\u0627 \u0627\u0644\u0645\u0637\u0648\u0631\u0648\u0646 \u0641\u064A \u0628\u064A\u0626\u0627\u062A \u0627\u062A\u0635\u0627\u0644 \u0645\u062A\u0642\u0637\u0639\u060C \u064A\u0635\u0628\u062D \u062A\u0642\u0644\u064A\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F\u064A\u0627\u062A \u0627\u0644\u062B\u0642\u064A\u0644\u0629 \u0642\u0631\u0627\u0631\u064B\u0627 \u0645\u0639\u0645\u0627\u0631\u064A\u064B\u0627 \u0642\u0628\u0644 \u0623\u0646 \u064A\u0643\u0648\u0646 \u062A\u062D\u0633\u064A\u0646\u064B\u0627 \u0628\u0635\u0631\u064A\u064B\u0627. \u0628\u062F\u0623\u0646\u0627 \u0628\u0641\u0635\u0644 \u0642\u0648\u0627\u0639\u062F \u0627\u0644\u0623\u0639\u0645\u0627\u0644 \u0639\u0646 \u0645\u0643\u062A\u0628\u0627\u062A \u0627\u0644\u0648\u0627\u062C\u0647\u0629 \u0648\u062D\u0641\u0638 \u0645\u0633\u0648\u062F\u0627\u062A \u0627\u0644\u0646\u0634\u0631 \u0641\u064A \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0645\u0639 \u0645\u0624\u0634\u0631\u0627\u062A \u0648\u0627\u0636\u062D\u0629 \u0644\u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629.",
      categoryAr: "\u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u0648\u0627\u062C\u0647\u0627\u062A",
      categoryEn: "Frontend Architecture",
      tags: ["\u0623\u062F\u0627\u0621", "RTL", "Offline-First", "TypeScript"],
      createdAtIso: "2026-11-28T16:30:00Z",
      createdAtLabelAr: "\u0645\u0646\u0630 \u0633\u0627\u0639\u062A\u064A\u0646",
      createdAtLabelEn: "2h ago",
      readMinutes: 4,
      likesCount: 24,
      commentsCount: 2,
      origin: "demo-seed"
    },
    {
      id: "post-demo-2",
      kind: "feed",
      authorId: "member-demo-2",
      title: "\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0647\u0646\u062F\u0633\u064A\u0629 \u062D\u0648\u0644 \u062A\u0642\u064A\u064A\u0645 \u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0627\u0644\u0644\u063A\u0648\u064A\u0629 \u0641\u064A \u0641\u0647\u0645 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0627\u0644\u062A\u0642\u0646\u064A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629",
      excerpt: "\u0645\u0642\u0627\u0631\u0646\u0629 \u0623\u0648\u0644\u064A\u0629 \u0628\u064A\u0646 \u0627\u0633\u062A\u062F\u0644\u0627\u0644 \u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0648\u062E\u0648\u0627\u0631\u0632\u0645\u064A\u0627\u062A \u0627\u0644\u0628\u062D\u062B \u0627\u0644\u0647\u062C\u064A\u0646 \u0639\u0644\u0649 \u0646\u0635\u0648\u0635 \u0639\u0631\u0628\u064A\u0629 \u062A\u0642\u0646\u064A\u0629 \u0645\u062E\u062A\u0644\u0637\u0629 \u0628\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629.",
      body: "\u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0628\u0631\u0645\u062C\u064A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0628\u0637\u0628\u064A\u0639\u062A\u0647\u0627 \u062B\u0646\u0627\u0626\u064A\u0629 \u0627\u0644\u0627\u062A\u062C\u0627\u0647 (Bidirectional) \u0648\u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0623\u0633\u0645\u0627\u0621 \u062F\u0648\u0627\u0644 \u0648\u0645\u0643\u062A\u0628\u0627\u062A \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0648\u0633\u0637 \u0627\u0644\u062C\u0645\u0644 \u0627\u0644\u0639\u0631\u0628\u064A\u0629. \u0623\u0638\u0647\u0631\u062A \u0627\u0644\u062A\u062C\u0627\u0631\u0628 \u0623\u0646 \u062A\u0642\u0633\u064A\u0645 \u0627\u0644\u0645\u0642\u0627\u0637\u0639 \u0628\u0637\u0631\u064A\u0642\u0629 \u062A\u062D\u0641\u0638 \u0627\u0644\u0643\u062A\u0644 \u0627\u0644\u0628\u0631\u0645\u062C\u064A\u0629 \u064A\u0631\u0641\u0639 \u062F\u0642\u0629 \u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0628\u0634\u0643\u0644 \u0645\u0644\u062D\u0648\u0638.",
      categoryAr: "\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
      categoryEn: "AI Engineering",
      tags: ["Arabic-NLP", "RAG", "Evaluation"],
      createdAtIso: "2026-11-28T11:00:00Z",
      createdAtLabelAr: "\u0645\u0646\u0630 7 \u0633\u0627\u0639\u0627\u062A",
      createdAtLabelEn: "7h ago",
      readMinutes: 6,
      likesCount: 31,
      commentsCount: 1,
      origin: "demo-seed"
    },
    {
      id: "post-demo-3",
      kind: "discussion",
      authorId: "member-demo-3",
      title: "\u0646\u0642\u0627\u0634 \u0645\u0639\u0645\u0627\u0631\u064A: \u0645\u062A\u0649 \u0646\u062E\u062A\u0627\u0631 Modular Monolith \u0628\u062F\u0644 Microservices \u0641\u064A \u0645\u0634\u0627\u0631\u064A\u0639\u0646\u0627 \u0627\u0644\u0645\u062D\u0644\u064A\u0629\u061F",
      excerpt: "\u0645\u0631\u0627\u062C\u0639\u0629 \u0647\u0627\u062F\u0626\u0629 \u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u062A\u0634\u063A\u064A\u0644\u060C \u062A\u0639\u0642\u064A\u062F \u0627\u0644\u0646\u0634\u0631\u060C \u0648\u0625\u062F\u0627\u0631\u0629 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0641\u064A \u0641\u0631\u0642 \u0627\u0644\u062A\u0637\u0648\u064A\u0631 \u0645\u0646 3 \u0625\u0644\u0649 12 \u0645\u0637\u0648\u0631\u064B\u0627.",
      body: "\u0643\u062B\u064A\u0631 \u0645\u0646 \u0627\u0644\u0641\u0631\u0642 \u062A\u0628\u062F\u0623 \u0628\u062A\u0642\u0633\u064A\u0645 \u0627\u0644\u062E\u062F\u0645\u0629 \u0625\u0644\u0649 6 \u0623\u0648 8 \u062E\u062F\u0645\u0627\u062A \u0635\u063A\u064A\u0631\u0629 \u0642\u0628\u0644 \u0627\u0633\u062A\u0642\u0631\u0627\u0631 \u0646\u0645\u0648\u0630\u062C \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0646\u0641\u0633\u0647\u060C \u0645\u0627 \u064A\u0636\u0627\u0639\u0641 \u0645\u0634\u0627\u0643\u0644 \u0627\u0644\u0645\u0631\u0627\u0642\u0628\u0629 \u0648\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u062E\u0648\u0627\u062F\u0645. Modular Monolith \u0628\u0639\u0642\u0648\u062F Repository \u0648\u0627\u0636\u062D\u0629 \u064A\u0645\u0646\u062D\u0646\u0627 \u0627\u0644\u062A\u0646\u0638\u064A\u0645 \u062F\u0648\u0646 \u0636\u0631\u064A\u0628\u0629 \u0627\u0644\u0634\u0628\u0643\u0629.",
      categoryAr: "\u0645\u0639\u0645\u0627\u0631\u064A\u0629 \u0627\u0644\u0623\u0646\u0638\u0645\u0629",
      categoryEn: "System Architecture",
      tags: ["Modular-Monolith", "PostgreSQL", "Architecture"],
      createdAtIso: "2026-11-27T18:15:00Z",
      createdAtLabelAr: "\u0623\u0645\u0633",
      createdAtLabelEn: "Yesterday",
      readMinutes: 7,
      likesCount: 42,
      commentsCount: 2,
      discussionStanceAr: "\u0645\u0642\u062A\u0631\u062D \u0645\u0639\u0645\u0627\u0631\u064A \u0645\u0641\u062A\u0648\u062D \u0644\u0644\u0646\u0642\u0627\u0634",
      origin: "demo-seed"
    },
    {
      id: "post-demo-4",
      kind: "discussion",
      authorId: "member-demo-4",
      title: "\u062A\u0648\u062D\u064A\u062F \u0645\u0639\u0627\u064A\u064A\u0631 \u062F\u0639\u0645 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 RTL \u0641\u064A \u0645\u0643\u062A\u0628\u0627\u062A \u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062D\u062F\u064A\u062B\u0629 \u0628\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u062E\u0635\u0627\u0626\u0635 \u0627\u0644\u0645\u0646\u0637\u0642\u064A\u0629",
      excerpt: "\u0644\u0645\u0627\u0630\u0627 \u064A\u0624\u062F\u064A \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F \u0639\u0644\u0649 left/right \u0625\u0644\u0649 \u0643\u0633\u0631 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0641\u064A \u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A\u060C \u0648\u0643\u064A\u0641 \u0646\u0633\u062A\u0628\u062F\u0644\u0647\u0627 \u0628\u0640 inline properties\u061F",
      body: "\u0627\u0644\u0627\u0646\u062A\u0642\u0627\u0644 \u0625\u0644\u0649 margin-inline \u0648padding-inline \u0648inset-inline \u0644\u0627 \u064A\u0642\u062A\u0635\u0631 \u0639\u0644\u0649 \u062C\u0645\u0627\u0644\u064A\u0629 \u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629\u060C \u0628\u0644 \u064A\u062C\u0639\u0644 \u0627\u0644\u0627\u0646\u062A\u0642\u0627\u0644 \u0628\u064A\u0646 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0648\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0622\u0644\u064A\u064B\u0627 \u062F\u0648\u0646 \u0643\u062A\u0627\u0628\u0629 \u0645\u0644\u0641\u0627\u062A \u062A\u0646\u0633\u064A\u0642 \u0645\u0632\u062F\u0648\u062C\u0629.",
      categoryAr: "\u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u0623\u0646\u0638\u0645\u0629",
      categoryEn: "Design Systems",
      tags: ["CSS-Logical", "RTL", "Accessibility"],
      createdAtIso: "2026-11-26T14:20:00Z",
      createdAtLabelAr: "\u0645\u0646\u0630 \u064A\u0648\u0645\u064A\u0646",
      createdAtLabelEn: "2d ago",
      readMinutes: 5,
      likesCount: 29,
      commentsCount: 1,
      discussionStanceAr: "\u062F\u0644\u064A\u0644 \u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u0627\u062C\u0647\u0627\u062A",
      origin: "demo-seed"
    },
    {
      id: "post-demo-5",
      kind: "question",
      authorId: "member-demo-5",
      title: "\u0643\u064A\u0641 \u0646\u0645\u0646\u0639 \u0627\u0633\u062A\u0639\u0644\u0627\u0645\u0627\u062A \u0627\u0644\u0628\u062D\u062B \u0627\u0644\u0646\u0635\u064A \u0641\u064A PostgreSQL \u0645\u0646 \u0625\u0628\u0637\u0627\u0621 \u0627\u0644\u062C\u062F\u0627\u0648\u0644 \u0639\u0646\u062F \u0646\u0645\u0648 \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0627\u062A \u0627\u0644\u0639\u0631\u0628\u064A\u0629\u061F",
      excerpt: "\u0623\u0648\u0627\u062C\u0647 \u0628\u0637\u0626\u064B\u0627 \u0641\u064A \u0627\u0633\u062A\u0639\u0644\u0627\u0645 ILIKE \u0639\u0644\u0649 \u0639\u0645\u0648\u062F \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0639\u0631\u0628\u064A \u0648\u0623\u0628\u062D\u062B \u0639\u0646 \u0628\u0646\u064A\u0629 \u0641\u0647\u0631\u0633\u0629 \u0645\u0646\u0627\u0633\u0628\u0629 \u062A\u062F\u0639\u0645 \u0627\u0644\u062A\u0634\u0643\u064A\u0644 \u0648\u062A\u0637\u0628\u064A\u0639 \u0627\u0644\u0623\u0644\u0641.",
      body: "\u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u062A\u062C\u0631\u064A\u0628\u064A\u0629 \u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 40 \u0623\u0644\u0641 \u0633\u062C\u0644\u060C \u0627\u0633\u062A\u063A\u0631\u0642 \u0627\u0644\u0628\u062D\u062B \u0639\u0628\u0631 ILIKE \u0623\u0643\u062B\u0631 \u0645\u0646 350ms. \u0645\u0627 \u0623\u0641\u0636\u0644 \u0637\u0631\u064A\u0642\u0629 \u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645 pg_trgm \u0623\u0648 tsvector \u0645\u0639 \u062A\u0637\u0628\u064A\u0639 \u0627\u0644\u0646\u0635 \u0627\u0644\u0639\u0631\u0628\u064A \u0641\u064A PostgreSQL\u061F",
      categoryAr: "\u0642\u0648\u0627\u0639\u062F \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
      categoryEn: "Databases",
      tags: ["PostgreSQL", "Indexing", "Arabic-Search"],
      createdAtIso: "2026-11-28T09:10:00Z",
      createdAtLabelAr: "\u0645\u0646\u0630 9 \u0633\u0627\u0639\u0627\u062A",
      createdAtLabelEn: "9h ago",
      readMinutes: 3,
      likesCount: 15,
      commentsCount: 1,
      questionStatus: "solved",
      environmentStack: "PostgreSQL 16 \xB7 pg_trgm",
      origin: "demo-seed"
    },
    {
      id: "post-demo-6",
      kind: "question",
      authorId: "member-demo-1",
      title: "\u0645\u0627 \u0623\u0641\u0636\u0644 \u0622\u0644\u064A\u0629 \u0644\u0645\u0632\u0627\u0645\u0646\u0629 \u0627\u0644\u0645\u0633\u0648\u062F\u0627\u062A \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u0645\u062D\u0644\u064A\u064B\u0627 \u0639\u0646\u062F \u0639\u0648\u062F\u0629 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0641\u064A \u062A\u0637\u0628\u064A\u0642\u0627\u062A PWA\u061F",
      excerpt: "\u0646\u062D\u0641\u0638 \u0645\u0633\u0648\u062F\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u064A localStorage \u0623\u0648 IndexedDB\u060C \u0644\u0643\u0646 \u0646\u0631\u064A\u062F \u062A\u062C\u0646\u0628 \u062A\u0639\u0627\u0631\u0636 \u0627\u0644\u062A\u0639\u062F\u064A\u0644\u0627\u062A \u0625\u0630\u0627 \u0641\u062A\u062D \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u062A\u0628\u0648\u064A\u0628\u064A\u0646.",
      body: "\u0639\u0646\u062F \u062A\u062D\u0631\u064A\u0631 \u0645\u0646\u0634\u0648\u0631 \u0641\u064A \u062A\u0628\u0648\u064A\u0628 \u062B\u0645 \u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0627\u062D\u0642\u064B\u0627\u060C \u0643\u064A\u0641 \u0646\u0635\u0645\u0645 \u0645\u0641\u062A\u0627\u062D \u0646\u0633\u062E\u0629 (Version / UpdatedAt) \u0628\u0633\u064A\u0637\u064B\u0627 \u064A\u0636\u0645\u0646 \u0639\u062F\u0645 \u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0641\u0648\u0642 \u0646\u0633\u062E\u0629 \u0623\u062D\u062F\u062B \u062F\u0648\u0646 \u062A\u0639\u0642\u064A\u062F CRDTs\u061F",
      categoryAr: "\u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0627\u0644\u0648\u064A\u0628 \u0627\u0644\u062A\u0642\u062F\u0645\u064A\u0629",
      categoryEn: "PWA & Sync",
      tags: ["PWA", "IndexedDB", "Offline-Sync"],
      createdAtIso: "2026-11-27T20:40:00Z",
      createdAtLabelAr: "\u0645\u0646\u0630 \u064A\u0648\u0645",
      createdAtLabelEn: "1d ago",
      readMinutes: 4,
      likesCount: 18,
      commentsCount: 1,
      questionStatus: "open",
      environmentStack: "Vite 8 \xB7 TypeScript \xB7 IndexedDB",
      origin: "demo-seed"
    },
    {
      id: "post-demo-7",
      kind: "question",
      authorId: "member-demo-4",
      title: "\u062A\u0639\u0627\u0631\u0636 \u0645\u062D\u0627\u0630\u0627\u0629 \u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u062A\u0631\u062A\u064A\u0628\u064A\u0629 \u0641\u064A \u0642\u0648\u0627\u0626\u0645 RTL \u0639\u0646\u062F \u0627\u0633\u062A\u062E\u062F\u0627\u0645 IBM Plex Sans Arabic",
      excerpt: "\u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u062A\u062A\u062D\u0631\u0643 \u0623\u0641\u0642\u064A\u064B\u0627 \u0639\u0646\u062F \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0639\u062F\u0651\u0627\u062F\u0627\u062A \u0627\u0644\u062D\u064A\u0629 \u0641\u064A \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A\u061B \u0647\u0644 \u0627\u0644\u0623\u0641\u0636\u0644 \u0641\u0631\u0636 tabular-nums \u0623\u0645 \u062E\u0637 monospace\u061F",
      body: "\u0641\u064A \u0634\u0627\u0634\u0627\u062A \u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u0648\u0642\u0648\u0627\u0626\u0645 \u0627\u0644\u0645\u0647\u0627\u0645\u060C \u0646\u0644\u0627\u062D\u0638 \u0627\u0647\u062A\u0632\u0627\u0632\u064B\u0627 \u0637\u0641\u064A\u0641\u064B\u0627 \u0641\u064A \u0627\u0644\u0639\u0631\u0636 \u0639\u0646\u062F \u062A\u063A\u064A\u0631 \u0627\u0644\u0623\u0631\u0642\u0627\u0645. \u0645\u0627 \u0627\u0644\u0645\u0645\u0627\u0631\u0633\u0629 \u0627\u0644\u0623\u0646\u0638\u0641 \u0645\u0639 \u0627\u0644\u062D\u0641\u0627\u0638 \u0639\u0644\u0649 \u0627\u0646\u0633\u062C\u0627\u0645 \u0627\u0644\u062E\u0637 \u0627\u0644\u0639\u0631\u0628\u064A\u061F",
      categoryAr: "\u0627\u0644\u062E\u0637\u0648\u0637 \u0648\u0627\u0644\u0648\u0627\u062C\u0647\u0629",
      categoryEn: "Typography & UI",
      tags: ["Typography", "RTL", "CSS"],
      createdAtIso: "2026-11-25T15:00:00Z",
      createdAtLabelAr: "\u0645\u0646\u0630 3 \u0623\u064A\u0627\u0645",
      createdAtLabelEn: "3d ago",
      readMinutes: 2,
      likesCount: 11,
      commentsCount: 0,
      questionStatus: "needs-info",
      environmentStack: "Tailwind CSS v4 \xB7 RTL",
      origin: "demo-seed"
    }
  ],
  comments: [
    {
      id: "comment-demo-1",
      postId: "post-demo-1",
      authorId: "member-demo-3",
      authorName: "\u0639\u0645\u0631 \u0627\u0644\u0639\u0648\u0644\u0642\u064A",
      authorRole: "\u0645\u0647\u0646\u062F\u0633 \u0623\u0646\u0638\u0645\u0629 \u062E\u0644\u0641\u064A\u0629",
      body: "\u062A\u0642\u0644\u064A\u0644 \u0627\u0644\u062D\u0632\u0645\u0629 \u0627\u0644\u0623\u0648\u0644\u064A\u0629 \u0641\u0631\u0642 \u0645\u0639\u0646\u0627 \u0643\u062B\u064A\u0631\u064B\u0627 \u0623\u064A\u0636\u064B\u0627 \u0641\u064A \u0645\u062D\u0627\u0641\u0638\u0627\u062A \u062E\u0627\u0631\u062C \u0627\u0644\u0645\u0631\u0627\u0643\u0632 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629\u060C \u062E\u0627\u0635\u0629 \u0639\u0646\u062F \u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u0636\u063A\u0637 Brotli.",
      createdAtLabel: "\u0645\u0646\u0630 \u0633\u0627\u0639\u0629",
      origin: "demo-seed"
    },
    {
      id: "comment-demo-2",
      postId: "post-demo-1",
      authorId: "member-demo-4",
      authorName: "\u0646\u0627\u062F\u064A\u0629 \u0627\u0644\u0634\u0631\u0639\u0628\u064A",
      authorRole: "\u0645\u0637\u0648\u0631\u0629 \u0648\u0627\u062C\u0647\u0627\u062A \u0648\u062A\u062C\u0631\u0628\u0629 \u0645\u0633\u062A\u062E\u062F\u0645",
      body: "\u0641\u0635\u0644 \u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0633\u0648\u062F\u0629 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0628\u0648\u0636\u0648\u062D \u064A\u062D\u0645\u064A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0646 \u0641\u0642\u062F\u0627\u0646 \u0643\u062A\u0627\u0628\u062A\u0647 \u0625\u0630\u0627 \u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u0641\u062C\u0623\u0629.",
      createdAtLabel: "\u0645\u0646\u0630 40 \u062F\u0642\u064A\u0642\u0629",
      origin: "demo-seed"
    },
    {
      id: "comment-demo-3",
      postId: "post-demo-3",
      authorId: "member-demo-1",
      authorName: "\u0637\u0627\u0631\u0642 \u0627\u0644\u062D\u0631\u0628\u064A",
      authorRole: "\u0645\u0647\u0646\u062F\u0633 \u0645\u0639\u0645\u0627\u0631\u064A\u0629 \u0628\u0631\u0645\u062C\u064A\u0627\u062A",
      body: "\u0627\u062A\u0641\u0642 \u062A\u0645\u0627\u0645\u064B\u0627\u061B \u0648\u062C\u0648\u062F Repository Contracts \u0648\u0627\u0636\u062D\u0629 \u064A\u0639\u0637\u064A\u0643 \u0643\u0644 \u0645\u0632\u0627\u064A\u0627 \u0627\u0644\u0641\u0635\u0644 \u062F\u0648\u0646 \u062A\u0643\u0644\u0641\u0629 \u0635\u064A\u0627\u0646\u0629 8 \u0645\u0633\u062A\u0648\u062F\u0639\u0627\u062A.",
      createdAtLabel: "\u0645\u0646\u0630 12 \u0633\u0627\u0639\u0629",
      origin: "demo-seed"
    },
    {
      id: "comment-demo-4",
      postId: "post-demo-5",
      authorId: "member-demo-3",
      authorName: "\u0639\u0645\u0631 \u0627\u0644\u0639\u0648\u0644\u0642\u064A",
      authorRole: "\u0645\u0647\u0646\u062F\u0633 \u0642\u0648\u0627\u0639\u062F \u0628\u064A\u0627\u0646\u0627\u062A",
      body: "\u0623\u0646\u0634\u0626 \u0639\u0645\u0648\u062F\u064B\u0627 \u0645\u0648\u0644\u062F\u064B\u0627 (Generated Column) \u064A\u0632\u064A\u0644 \u0627\u0644\u062A\u0634\u0643\u064A\u0644 \u0648\u064A\u0648\u062D\u0651\u062F \u0627\u0644\u0623\u0644\u0641 \u0648\u0627\u0644\u062A\u0627\u0621 \u0627\u0644\u0645\u0631\u0628\u0648\u0637\u0629\u060C \u062B\u0645 \u0627\u0631\u0628\u0637\u0647 \u0628\u0641\u0647\u0631\u0633 GIN \u0628\u0627\u0633\u062A\u062E\u062F\u0627\u0645 pg_trgm\u061B \u0633\u064A\u0646\u062E\u0641\u0636 \u0627\u0644\u0632\u0645\u0646 \u0625\u0644\u0649 \u0623\u0642\u0644 \u0645\u0646 15ms.",
      createdAtLabel: "\u0645\u0646\u0630 6 \u0633\u0627\u0639\u0627\u062A",
      isAcceptedAnswer: true,
      origin: "demo-seed"
    }
  ],
  projects: [
    {
      id: "proj-demo-1",
      ownerId: "member-demo-2",
      name: "Yemen-NLP Normalize",
      summaryAr: "\u0645\u0643\u062A\u0628\u0629 \u062E\u0641\u064A\u0641\u0629 \u0644\u062A\u0637\u0628\u064A\u0639 \u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0648\u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0627\u062E\u062A\u0644\u0627\u0641\u0627\u062A \u0627\u0644\u0625\u0645\u0644\u0627\u0626\u064A\u0629 \u0627\u0644\u0634\u0627\u0626\u0639\u0629 \u0642\u0628\u0644 \u0627\u0644\u0641\u0647\u0631\u0633\u0629 \u0648\u0627\u0644\u0628\u062D\u062B \u0641\u064A PostgreSQL.",
      summaryEn: "Lightweight Arabic text normalization toolkit for consistent search indexing across dialectal and formal content.",
      stack: ["TypeScript", "Python", "PostgreSQL"],
      maturity: "open-source",
      contributorsNeeded: ["\u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A \u0627\u0644\u0623\u062F\u0627\u0621", "\u062A\u0648\u062B\u064A\u0642 \u0623\u0645\u062B\u0644\u0629 SQL"],
      starsCount: 84,
      repoUrl: "https://github.com/example-ydc/yemen-nlp-normalize",
      origin: "demo-seed"
    },
    {
      id: "proj-demo-2",
      ownerId: "member-demo-1",
      name: "Sanaa Clinic Offline POS",
      summaryAr: "\u0646\u0645\u0648\u0630\u062C \u0623\u0648\u0644\u064A \u0644\u0646\u0638\u0627\u0645 \u0625\u062F\u0627\u0631\u0629 \u0639\u064A\u0627\u062F\u0627\u062A \u064A\u0639\u0645\u0644 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A \u0645\u0639 \u0645\u0632\u0627\u0645\u0646\u0629 \u0622\u0645\u0646\u0629 \u0639\u0646\u062F \u062A\u0648\u0641\u0631 \u0627\u0644\u0634\u0628\u0643\u0629.",
      summaryEn: "Offline-capable clinic operations prototype with resilient local-first storage and delayed sync.",
      stack: ["React", "TypeScript", "IndexedDB", "PWA"],
      maturity: "prototype",
      contributorsNeeded: ["\u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u0627\u062C\u0647\u0627\u062A \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631", "\u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A \u0627\u0644\u0637\u0628\u0627\u0639\u0629 RTL"],
      starsCount: 52,
      repoUrl: "https://github.com/example-ydc/clinic-offline-pos",
      origin: "demo-seed"
    },
    {
      id: "proj-demo-3",
      ownerId: "member-demo-3",
      name: "Aden Microgrid Monitor",
      summaryAr: "\u0644\u0648\u062D\u0629 \u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0648\u0623\u062D\u0645\u0627\u0644 \u0645\u0646\u0638\u0648\u0645\u0627\u062A \u0627\u0644\u0637\u0627\u0642\u0629 \u0627\u0644\u0634\u0645\u0633\u064A\u0629 \u0627\u0644\u0635\u063A\u064A\u0631\u0629 \u0639\u0628\u0631 \u0648\u0627\u062C\u0647\u0627\u062A API \u0645\u0646\u062E\u0641\u0636\u0629 \u0627\u0644\u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0644\u0644\u0628\u064A\u0627\u0646\u0627\u062A.",
      summaryEn: "Low-bandwidth solar microgrid load monitoring dashboard designed for constrained networks.",
      stack: ["PostgreSQL", "Express", "React", "Tailwind CSS"],
      maturity: "active-dev",
      contributorsNeeded: ["\u0645\u0647\u0646\u062F\u0633 \u0648\u0627\u062C\u0647\u0627\u062A \u0628\u064A\u0627\u0646\u0627\u062A", "\u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A \u062A\u0643\u0627\u0645\u0644"],
      starsCount: 67,
      repoUrl: "https://github.com/example-ydc/aden-microgrid-monitor",
      origin: "demo-seed"
    },
    {
      id: "proj-demo-4",
      ownerId: "member-demo-4",
      name: "RTL A11y Guard",
      summaryAr: "\u0623\u062F\u0627\u0629 \u0641\u062D\u0635 \u0633\u0631\u064A\u0639\u0629 \u0644\u0627\u0643\u062A\u0634\u0627\u0641 \u062E\u0635\u0627\u0626\u0635 CSS \u0627\u0644\u0641\u064A\u0632\u064A\u0627\u0626\u064A\u0629 (left/right) \u0627\u0644\u062A\u064A \u062A\u0643\u0633\u0631 \u0648\u0627\u062C\u0647\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0639\u0631\u0628\u064A\u0629.",
      summaryEn: "Automated linter helper to detect physical CSS directional properties that break RTL layouts.",
      stack: ["TypeScript", "Tailwind CSS", "CLI"],
      maturity: "open-source",
      contributorsNeeded: ["\u0642\u0648\u0627\u0639\u062F \u0641\u062D\u0635 \u0625\u0636\u0627\u0641\u064A\u0629", "\u062A\u0643\u0627\u0645\u0644 GitHub Action"],
      starsCount: 93,
      repoUrl: "https://github.com/example-ydc/rtl-a11y-guard",
      origin: "demo-seed"
    }
  ],
  tools: [
    {
      id: "tool-demo-1",
      name: "PostgreSQL + pg_trgm",
      categoryAr: "\u0642\u0648\u0627\u0639\u062F \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0627\u0644\u0628\u062D\u062B",
      categoryEn: "Database & Search",
      summaryAr: "\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0639\u0644\u0627\u0626\u0642\u064A\u0629 \u0645\u0639 \u0641\u0647\u0631\u0633\u0629 \u062B\u0644\u0627\u062B\u064A\u0629 \u0627\u0644\u0623\u062D\u0631\u0641 \u0645\u062B\u0627\u0644\u064A\u0629 \u0644\u0644\u0628\u062D\u062B \u0627\u0644\u0633\u0631\u064A\u0639 \u062F\u0648\u0646 \u062E\u0648\u0627\u062F\u0645 \u0628\u062D\u062B \u0645\u0646\u0641\u0635\u0644\u0629.",
      summaryEn: "Relational database with trigram indexing ideal for fast search without separate search clusters.",
      license: "open-source",
      bestForAr: "\u0627\u0644\u0645\u0646\u0635\u0627\u062A \u0627\u0644\u0645\u062C\u062A\u0645\u0639\u064A\u0629 \u0648\u0627\u0644\u0628\u062D\u062B \u0627\u0644\u0639\u0631\u0628\u064A \u0627\u0644\u0633\u0631\u064A\u0639",
      bestForEn: "Community platforms & fast Arabic search",
      url: "https://www.postgresql.org/",
      savesCount: 47,
      origin: "demo-seed"
    },
    {
      id: "tool-demo-2",
      name: "Supabase Auth & RLS",
      categoryAr: "\u0627\u0644\u0645\u0635\u0627\u062F\u0642\u0629 \u0648\u0627\u0644\u0623\u0645\u0627\u0646",
      categoryEn: "Auth & Security",
      summaryAr: "\u0637\u0628\u0642\u0629 \u0645\u0635\u0627\u062F\u0642\u0629 \u0648\u0633\u064A\u0627\u0633\u0627\u062A \u0623\u0645\u0627\u0646 \u0639\u0644\u0649 \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0635\u0641\u0648\u0641 \u062A\u062A\u064A\u062D \u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0641\u064A \u0627\u0644\u062E\u0627\u062F\u0645 \u0645\u0628\u0627\u0634\u0631\u0629.",
      summaryEn: "Authentication and Row Level Security policies enforcing access control directly at database level.",
      license: "free-tier",
      bestForAr: "\u0625\u0637\u0644\u0627\u0642 \u0627\u0644\u0640 MVP \u0628\u0633\u0631\u0639\u0629 \u0645\u0639 \u062D\u0645\u0627\u064A\u0629 \u0635\u0641\u064A\u0629 \u0635\u0627\u0631\u0645\u0629",
      bestForEn: "Rapid MVP launch with strict row-level protection",
      url: "https://supabase.com/",
      savesCount: 63,
      origin: "demo-seed"
    },
    {
      id: "tool-demo-3",
      name: "Ollama Local Runtime",
      categoryAr: "\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0627\u0644\u0645\u062D\u0644\u064A",
      categoryEn: "Local AI Inference",
      summaryAr: "\u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0627\u0644\u0644\u063A\u0648\u064A\u0629 \u0645\u0641\u062A\u0648\u062D\u0629 \u0627\u0644\u0645\u0635\u062F\u0631 \u0645\u062D\u0644\u064A\u064B\u0627 \u0644\u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0628\u0631\u0648\u0645\u0628\u062A\u0627\u062A \u062F\u0648\u0646 \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0631\u0635\u064A\u062F \u0633\u062D\u0627\u0628\u064A.",
      summaryEn: "Run open-weight LLMs locally for prompt prototyping without cloud token costs.",
      license: "open-source",
      bestForAr: "\u0627\u0644\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0645\u062D\u0644\u064A \u0648\u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629 \u0648\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0646\u0645\u0627\u0630\u062C",
      bestForEn: "Local prototyping, privacy, and model testing",
      url: "https://ollama.com/",
      savesCount: 55,
      origin: "demo-seed"
    },
    {
      id: "tool-demo-4",
      name: "Playwright E2E",
      categoryAr: "\u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631 \u0648\u0636\u0645\u0627\u0646 \u0627\u0644\u062C\u0648\u062F\u0629",
      categoryEn: "Testing & QA",
      summaryAr: "\u0623\u062A\u0645\u062A\u0629 \u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0648\u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062A\u0648\u0627\u0641\u0642 \u0639\u0628\u0631 \u0627\u0644\u0647\u0627\u062A\u0641 \u0648\u0633\u0637\u062D \u0627\u0644\u0645\u0643\u062A\u0628 \u0648\u0627\u0644\u0627\u062A\u062C\u0627\u0647\u064A\u0646 RTL \u0648LTR.",
      summaryEn: "Cross-browser end-to-end testing across mobile, desktop, and RTL/LTR viewports.",
      license: "open-source",
      bestForAr: "\u0636\u0645\u0627\u0646 \u062C\u0648\u062F\u0629 \u0627\u0644\u0648\u0627\u062C\u0647\u0627\u062A \u0648\u0645\u0646\u0639 \u0627\u0646\u0643\u0633\u0627\u0631 \u0627\u0644\u062A\u0646\u0633\u064A\u0642",
      bestForEn: "UI reliability and layout regression prevention",
      url: "https://playwright.dev/",
      savesCount: 38,
      origin: "demo-seed"
    },
    {
      id: "tool-demo-5",
      name: "Cloudflare R2",
      categoryAr: "\u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u0633\u062D\u0627\u0628\u064A",
      categoryEn: "Object Storage",
      summaryAr: "\u062A\u062E\u0632\u064A\u0646 \u0645\u0644\u0641\u0627\u062A \u0645\u062A\u0648\u0627\u0641\u0642 \u0645\u0639 S3 \u062F\u0648\u0646 \u0631\u0633\u0648\u0645 \u062E\u0631\u0648\u062C \u0628\u064A\u0627\u0646\u0627\u062A (Egress)\u060C \u0645\u0646\u0627\u0633\u0628 \u0644\u0645\u0634\u0627\u0631\u064A\u0639 \u0627\u0644\u0648\u0633\u0627\u0626\u0637 \u0648\u0627\u0644\u0645\u0644\u0641\u0627\u062A.",
      summaryEn: "S3-compatible object storage with zero egress fees for community media and assets.",
      license: "cloud",
      bestForAr: "\u0627\u0633\u062A\u0636\u0627\u0641\u0629 \u0645\u0631\u0641\u0642\u0627\u062A \u0627\u0644\u0645\u0634\u0627\u0631\u064A\u0639 \u0648\u0627\u0644\u0635\u0648\u0631 \u0628\u062A\u0643\u0644\u0641\u0629 \u0645\u062A\u0648\u0642\u0639\u0629",
      bestForEn: "Hosting project assets with predictable cost",
      url: "https://www.cloudflare.com/developer-platform/r2/",
      savesCount: 29,
      origin: "demo-seed"
    }
  ],
  aiUpdates: [
    {
      id: "ai-demo-1",
      titleAr: "\u062A\u062D\u0633\u0646 \u0645\u0644\u062D\u0648\u0638 \u0641\u064A \u0641\u0647\u0645 \u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0645\u0641\u062A\u0648\u062D\u0629 \u0627\u0644\u0623\u0648\u0632\u0627\u0646 \u0644\u0644\u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0628\u0631\u0645\u062C\u064A\u0629 \u0645\u062A\u0639\u062F\u062F\u0629 \u0627\u0644\u0645\u0644\u0641\u0627\u062A",
      titleEn: "Significant gains in open-weight models for multi-file code reasoning",
      sourceName: "Open Weights Digest",
      publishedLabelAr: "\u0646\u0648\u0641\u0645\u0628\u0631 2026",
      publishedLabelEn: "Nov 2026",
      impact: "models",
      takeawayAr: "\u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0627\u0644\u0645\u062A\u0648\u0633\u0637\u0629 \u0623\u0635\u0628\u062D\u062A \u062A\u062D\u0642\u0642 \u062F\u0642\u0629 \u0623\u0639\u0644\u0649 \u0641\u064A \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0639\u0642\u0648\u062F \u0648\u0627\u0644\u0623\u0646\u0648\u0627\u0639 \u0645\u0639 \u0627\u0633\u062A\u0647\u0644\u0627\u0643 \u0630\u0627\u0643\u0631\u0629 \u0623\u0642\u0644\u060C \u0645\u0645\u0627 \u064A\u0633\u0647\u0644 \u062A\u0634\u063A\u064A\u0644\u0647\u0627 \u0645\u062D\u0644\u064A\u064B\u0627 \u0644\u0641\u0631\u0642 \u0627\u0644\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0635\u063A\u064A\u0631\u0629.",
      takeawayEn: "Mid-sized open-weight models now deliver stronger multi-file refactoring accuracy with lower VRAM footprints.",
      tags: ["Open-Weights", "Code-Models", "Local-AI"],
      origin: "demo-seed"
    },
    {
      id: "ai-demo-2",
      titleAr: "\u0645\u0639\u0627\u064A\u064A\u0631 \u062C\u062F\u064A\u062F\u0629 \u0644\u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0627\u0644\u0645\u0639\u0631\u0641\u0629 (RAG) \u0641\u064A \u0627\u0644\u0645\u0633\u062A\u0646\u062F\u0627\u062A \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0627\u0644\u0645\u062E\u062A\u0644\u0637\u0629",
      titleEn: "New retrieval benchmarks for bilingual Arabic-English technical documentation",
      sourceName: "Arabic AI Research Notes",
      publishedLabelAr: "\u0646\u0648\u0641\u0645\u0628\u0631 2026",
      publishedLabelEn: "Nov 2026",
      impact: "research",
      takeawayAr: "\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u062A\u0636\u0645\u064A\u0646\u0627\u062A \u0647\u062C\u064A\u0646\u0629 \u0645\u0639 \u062A\u0637\u0628\u064A\u0639 \u0639\u0631\u0628\u064A \u0642\u0628\u0644 \u0627\u0644\u0641\u0647\u0631\u0633\u0629 \u064A\u0642\u0644\u0635 \u0623\u062E\u0637\u0627\u0621 \u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0627\u0644\u0645\u0636\u0645\u0646\u0629 \u062F\u0627\u062E\u0644 \u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0639\u0631\u0628\u064A \u0628\u0646\u0633\u0628\u0629 \u0648\u0627\u0636\u062D\u0629.",
      takeawayEn: "Hybrid lexical-vector retrieval with Arabic normalization significantly improves mixed Arabic-English doc lookup.",
      tags: ["RAG", "Arabic", "Benchmarks"],
      origin: "demo-seed"
    },
    {
      id: "ai-demo-3",
      titleAr: "\u062A\u0637\u0648\u0631\u0627\u062A \u0623\u062F\u0648\u0627\u062A \u0627\u0644\u062A\u062D\u0642\u0642 \u0627\u0644\u0622\u0644\u064A \u0645\u0646 \u0627\u0644\u0623\u0643\u0648\u0627\u062F \u0627\u0644\u0645\u0648\u0644\u0651\u062F\u0629 \u0639\u0628\u0631 \u0641\u062D\u0648\u0635\u0627\u062A \u0627\u0644\u0645\u0639\u0645\u0627\u0631\u064A\u0629 \u0627\u0644\u0633\u0627\u0643\u0646\u0629",
      titleEn: "Static architectural guardrails for AI-assisted TypeScript codebases",
      sourceName: "Engineering Tooling Brief",
      publishedLabelAr: "\u0646\u0648\u0641\u0645\u0628\u0631 2026",
      publishedLabelEn: "Nov 2026",
      impact: "dev-tools",
      takeawayAr: "\u062F\u0645\u062C \u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A \u062D\u062F\u0648\u062F \u0627\u0644\u0637\u0628\u0642\u0627\u062A (Layer Boundary Tests) \u0641\u064A CI \u064A\u0645\u0646\u0639 \u062A\u0633\u0631\u0628 \u0645\u0646\u0637\u0642 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0625\u0644\u0649 \u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u0639\u0631\u0636 \u0639\u0646\u062F \u0627\u0644\u062A\u0648\u0633\u0639 \u0627\u0644\u0633\u0631\u064A\u0639.",
      takeawayEn: "Enforcing static layer boundary assertions in CI prevents data-adapter leakage into UI components.",
      tags: ["Architecture", "TypeScript", "CI"],
      origin: "demo-seed"
    },
    {
      id: "ai-demo-4",
      titleAr: "\u0636\u063A\u0637 \u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0648\u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0627\u0633\u062A\u062F\u0644\u0627\u0644 \u0639\u0628\u0631 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0628\u0627\u0633\u062A\u062E\u062F\u0627\u0645 WebGPU \u0641\u064A \u0627\u0644\u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0627\u0644\u062E\u0641\u064A\u0641\u0629",
      titleEn: "Client-side quantized inference via WebGPU for lightweight developer tools",
      sourceName: "Edge Runtime Weekly",
      publishedLabelAr: "\u0623\u0643\u062A\u0648\u0628\u0631 2026",
      publishedLabelEn: "Oct 2026",
      impact: "infrastructure",
      takeawayAr: "\u062A\u0634\u063A\u064A\u0644 \u0645\u0647\u0627\u0645 \u0627\u0644\u062A\u0635\u0646\u064A\u0641 \u0648\u0627\u0644\u062A\u0644\u062E\u064A\u0635 \u0627\u0644\u0642\u0635\u064A\u0631\u0629 \u0645\u062D\u0644\u064A\u064B\u0627 \u064A\u062E\u0641\u0641 \u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u062E\u0648\u0627\u062F\u0645 \u0648\u064A\u062D\u0641\u0638 \u062E\u0635\u0648\u0635\u064A\u0629 \u0645\u0633\u0648\u062F\u0627\u062A \u0627\u0644\u0645\u0637\u0648\u0631\u064A\u0646.",
      takeawayEn: "Running small classification tasks locally reduces server latency and preserves draft privacy.",
      tags: ["WebGPU", "Edge-AI", "Performance"],
      origin: "demo-seed"
    }
  ],
  groups: [
    {
      id: "group-demo-1",
      nameAr: "\u062A\u062C\u0645\u0651\u0639 \u0645\u0637\u0648\u0631\u064A \u0635\u0646\u0639\u0627\u0621",
      nameEn: "Sanaa Developers Guild",
      scope: "regional",
      focusAr: "\u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u062E\u0628\u0631\u0627\u062A \u0627\u0644\u0647\u0646\u062F\u0633\u064A\u0629\u060C \u0645\u0631\u0627\u062C\u0639\u0627\u062A \u0627\u0644\u0643\u0648\u062F\u060C \u0648\u0628\u0646\u0627\u0621 \u0627\u0644\u0645\u0634\u0627\u0631\u064A\u0639 \u0627\u0644\u0645\u0634\u062A\u0631\u0643\u0629 \u0644\u0644\u0645\u0637\u0648\u0631\u064A\u0646 \u0641\u064A \u0635\u0646\u0639\u0627\u0621.",
      focusEn: "Engineering knowledge sharing, code reviews, and collaborative projects in Sanaa.",
      regionOrTrackAr: "\u0635\u0646\u0639\u0627\u0621",
      regionOrTrackEn: "Sanaa",
      cadenceAr: "\u0644\u0642\u0627\u0621 \u0646\u0642\u0627\u0634 \u0623\u0633\u0628\u0648\u0639\u064A",
      cadenceEn: "Weekly review session",
      membersCount: 185,
      origin: "demo-seed"
    },
    {
      id: "group-demo-2",
      nameAr: "\u0645\u062C\u062A\u0645\u0639 \u0639\u062F\u0646 \u0644\u0644\u0628\u0631\u0645\u062C\u064A\u0627\u062A \u0648\u0627\u0644\u0633\u062D\u0627\u0628\u0629",
      nameEn: "Aden Software & Cloud Circle",
      scope: "regional",
      focusAr: "\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0623\u0646\u0638\u0645\u0629 \u0627\u0644\u062E\u0644\u0641\u064A\u0629\u060C \u0627\u0644\u0628\u0646\u064A\u0629 \u0627\u0644\u0633\u062D\u0627\u0628\u064A\u0629\u060C \u0648\u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u0627\u0644\u0645\u0648\u062B\u0648\u0642\u0629.",
      focusEn: "Backend engineering, cloud infrastructure, and production systems in Aden.",
      regionOrTrackAr: "\u0639\u062F\u0646",
      regionOrTrackEn: "Aden",
      cadenceAr: "\u062C\u0644\u0633\u0629 \u062A\u0642\u0646\u064A\u0629 \u0643\u0644 \u0623\u0633\u0628\u0648\u0639\u064A\u0646",
      cadenceEn: "Bi-weekly tech talk",
      membersCount: 142,
      origin: "demo-seed"
    },
    {
      id: "group-demo-3",
      nameAr: "\u0646\u0627\u062F\u064A \u062A\u0639\u0632 \u0644\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0648\u064A\u0628 \u0648\u0627\u0644\u062A\u0635\u0645\u064A\u0645",
      nameEn: "Taiz Web & UI Guild",
      scope: "regional",
      focusAr: "\u0648\u0627\u062C\u0647\u0627\u062A React\u060C \u0623\u0646\u0638\u0645\u0629 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 RTL\u060C \u0648\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0639\u0644\u0649 \u0627\u0644\u062C\u0648\u0627\u0644.",
      focusEn: "React interfaces, Arabic RTL design systems, and mobile-first UX.",
      regionOrTrackAr: "\u062A\u0639\u0632",
      regionOrTrackEn: "Taiz",
      cadenceAr: "\u0645\u0631\u0627\u062C\u0639\u0629 \u0645\u0634\u0627\u0631\u064A\u0639 \u0634\u0647\u0631\u064A\u0629",
      cadenceEn: "Monthly showcase",
      membersCount: 128,
      origin: "demo-seed"
    },
    {
      id: "group-demo-4",
      nameAr: "\u0645\u062C\u0645\u0648\u0639\u0629 \u062D\u0636\u0631\u0645\u0648\u062A \u0644\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
      nameEn: "Hadramout Data & AI Group",
      scope: "regional",
      focusAr: "\u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629\u060C \u062A\u062D\u0644\u064A\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A\u060C \u0648\u0628\u0646\u0627\u0621 \u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0627\u0644\u0639\u0645\u0644\u064A\u0629.",
      focusEn: "Arabic NLP, applied machine learning, and data systems in Hadramout.",
      regionOrTrackAr: "\u062D\u0636\u0631\u0645\u0648\u062A",
      regionOrTrackEn: "Hadramout",
      cadenceAr: "\u0646\u0627\u062F\u064A \u0642\u0631\u0627\u0621\u0629 \u0623\u0628\u062D\u0627\u062B \u0623\u0633\u0628\u0648\u0639\u064A",
      cadenceEn: "Weekly paper club",
      membersCount: 96,
      origin: "demo-seed"
    },
    {
      id: "group-demo-5",
      nameAr: "\u0645\u0633\u0627\u0631 \u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u0623\u0646\u0638\u0645\u0629 \u0648\u0627\u0644\u0640 PostgreSQL",
      nameEn: "Systems & PostgreSQL Track",
      scope: "specialty",
      focusAr: "\u0645\u0646\u0627\u0642\u0634\u0627\u062A \u0645\u062A\u062E\u0635\u0635\u0629 \u0641\u064A \u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u062C\u062F\u0627\u0648\u0644\u060C \u0627\u0644\u0641\u0647\u0627\u0631\u0633\u060C \u0627\u0644\u0623\u0645\u0627\u0646 \u0627\u0644\u0635\u0641\u064A RLS\u060C \u0648\u0642\u0627\u0628\u0644\u064A\u0629 \u0627\u0644\u062A\u0648\u0633\u0639.",
      focusEn: "Deep dives into relational modeling, indexing, RLS security, and scalability.",
      regionOrTrackAr: "\u062A\u062E\u0635\u0635\u064A \xB7 \u0642\u0648\u0627\u0639\u062F \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
      regionOrTrackEn: "Specialty \xB7 Databases",
      cadenceAr: "\u062A\u062D\u062F\u064A \u0645\u0639\u0645\u0627\u0631\u064A \u0634\u0647\u0631\u064A",
      cadenceEn: "Monthly architecture challenge",
      membersCount: 210,
      origin: "demo-seed"
    },
    {
      id: "group-demo-6",
      nameAr: "\u062A\u062C\u0645\u0651\u0639 \u0645\u0628\u0631\u0645\u062C\u064A \u0627\u0644\u064A\u0645\u0646 \u0641\u064A \u0627\u0644\u0645\u0647\u062C\u0631",
      nameEn: "Yemeni Diaspora Engineers",
      scope: "specialty",
      focusAr: "\u0631\u0628\u0637 \u0627\u0644\u0645\u0647\u0646\u062F\u0633\u064A\u0646 \u0627\u0644\u064A\u0645\u0646\u064A\u064A\u0646 \u0628\u0627\u0644\u062E\u0627\u0631\u062C \u0645\u0639 \u0627\u0644\u0637\u0644\u0627\u0628 \u0648\u0627\u0644\u0645\u0637\u0648\u0631\u064A\u0646 \u0628\u0627\u0644\u062F\u0627\u062E\u0644 \u0644\u0644\u0625\u0631\u0634\u0627\u062F \u0648\u0646\u0642\u0644 \u0627\u0644\u062E\u0628\u0631\u0629.",
      focusEn: "Connecting diaspora engineers with local developers for mentorship and open source.",
      regionOrTrackAr: "\u0639\u0627\u0644\u0645\u064A \xB7 \u0625\u0631\u0634\u0627\u062F \u0648\u062A\u0648\u062C\u064A\u0647",
      regionOrTrackEn: "Global \xB7 Mentorship",
      cadenceAr: "\u0633\u0627\u0639\u0627\u062A \u0625\u0631\u0634\u0627\u062F \u0623\u0633\u0628\u0648\u0639\u064A\u0629",
      cadenceEn: "Weekly office hours",
      membersCount: 164,
      origin: "demo-seed"
    }
  ],
  learningResources: [
    {
      id: "learn-demo-1",
      titleAr: "\u0627\u0644\u0645\u062F\u062E\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642\u064A \u0625\u0644\u0649 TypeScript \u0648\u0627\u0644\u0645\u0639\u0645\u0627\u0631\u064A\u0629 \u0627\u0644\u0646\u0638\u064A\u0641\u0629",
      titleEn: "Practical TypeScript & Clean Layered Architecture",
      trackAr: "\u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u0628\u0631\u0645\u062C\u064A\u0627\u062A",
      trackEn: "Software Engineering",
      level: "beginner",
      language: "ar",
      estimatedHours: 8,
      modulesCount: 6,
      summaryAr: "\u0641\u0647\u0645 \u0627\u0644\u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u0635\u0627\u0631\u0645\u0629 \u0648\u0641\u0635\u0644 \u0627\u0644\u0646\u0637\u0627\u0642 \u0639\u0646 \u0627\u0644\u0648\u0627\u062C\u0647\u0629 \u0644\u062A\u0623\u0633\u064A\u0633 \u0645\u0634\u0627\u0631\u064A\u0639 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u0646\u0645\u0648.",
      summaryEn: "Strict typing and domain isolation fundamentals for maintainable applications.",
      origin: "demo-seed"
    },
    {
      id: "learn-demo-2",
      titleAr: "\u062A\u0635\u0645\u064A\u0645 \u0642\u0648\u0627\u0639\u062F PostgreSQL \u0648\u0633\u064A\u0627\u0633\u0627\u062A \u0627\u0644\u062D\u0645\u0627\u064A\u0629 RLS \u0645\u0646 \u0627\u0644\u0635\u0641\u0631",
      titleEn: "PostgreSQL Relational Modeling & Row Level Security",
      trackAr: "\u0627\u0644\u0623\u0646\u0638\u0645\u0629 \u0627\u0644\u062E\u0644\u0641\u064A\u0629",
      trackEn: "Backend Systems",
      level: "intermediate",
      language: "ar",
      estimatedHours: 12,
      modulesCount: 8,
      summaryAr: "\u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u0639\u0644\u0627\u0642\u0627\u062A\u060C \u0627\u0644\u0642\u064A\u0648\u062F \u0627\u0644\u0641\u0631\u064A\u062F\u0629\u060C \u0627\u0644\u0641\u0647\u0627\u0631\u0633 \u0627\u0644\u0639\u0631\u0628\u064A\u0629\u060C \u0648\u062A\u0623\u0645\u064A\u0646 \u0643\u0644 \u0635\u0641 \u0628\u0631\u0645\u062C\u064A\u064B\u0627.",
      summaryEn: "Designing foreign keys, Arabic search indexes, and row-level security policies.",
      origin: "demo-seed"
    },
    {
      id: "learn-demo-3",
      titleAr: "\u0628\u0646\u0627\u0621 \u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0648\u064A\u0628 \u0645\u0648\u062B\u0648\u0642\u0629 \u0644\u0644\u0627\u062A\u0635\u0627\u0644 \u0627\u0644\u0645\u062A\u0642\u0637\u0639 (Offline-First PWA)",
      titleEn: "Resilient Offline-First Web Apps & PWA Architecture",
      trackAr: "\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0648\u064A\u0628",
      trackEn: "Web Engineering",
      level: "intermediate",
      language: "en",
      estimatedHours: 10,
      modulesCount: 5,
      summaryAr: "\u062A\u0642\u0646\u064A\u0627\u062A \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u0645\u062D\u0644\u064A \u0627\u0644\u0622\u0645\u0646\u060C \u062A\u0642\u0644\u064A\u0644 \u062D\u0632\u0645 JS\u060C \u0648\u0625\u062F\u0627\u0631\u0629 \u062D\u0627\u0644\u0627\u062A \u0627\u0646\u0642\u0637\u0627\u0639 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A.",
      summaryEn: "Safe local draft persistence, bundle optimization, and offline UX patterns.",
      origin: "demo-seed"
    },
    {
      id: "learn-demo-4",
      titleAr: "\u062A\u0642\u064A\u064A\u0645 \u0648\u062A\u062D\u0633\u064A\u0646 \u0623\u0646\u0638\u0645\u0629 \u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0627\u0644\u0645\u0639\u0631\u0641\u0629 RAG \u0644\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0639\u0631\u0628\u064A\u0629",
      titleEn: "Evaluating & Tuning RAG Pipelines for Arabic Technical Text",
      trackAr: "\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
      trackEn: "AI Engineering",
      level: "advanced",
      language: "ar",
      estimatedHours: 14,
      modulesCount: 7,
      summaryAr: "\u0627\u0633\u062A\u0631\u0627\u062A\u064A\u062C\u064A\u0627\u062A \u062A\u0642\u0637\u064A\u0639 \u0627\u0644\u0645\u0633\u062A\u0646\u062F\u0627\u062A \u062B\u0646\u0627\u0626\u064A\u0629 \u0627\u0644\u0644\u063A\u0629\u060C \u0627\u0644\u0642\u064A\u0627\u0633 \u0627\u0644\u0643\u0645\u064A \u0644\u0644\u062F\u0642\u0629\u060C \u0648\u062A\u0642\u0644\u064A\u0644 \u0627\u0644\u0647\u0644\u0648\u0633\u0629.",
      summaryEn: "Bilingual chunking, retrieval evaluation metrics, and hallucination mitigation.",
      origin: "demo-seed"
    }
  ]
};

// src/layers/12-data-adapters/server/InMemoryDemoAuthAdapter.ts
function hashPassword(password) {
  return crypto2.createHash("sha256").update(`ydc_demo_salt:${password}`).digest("hex");
}
var InMemoryDemoAuthAdapter = class {
  constructor() {
    this.accounts = /* @__PURE__ */ new Map();
    this.sessionsByAccess = /* @__PURE__ */ new Map();
    this.sessionsByRefresh = /* @__PURE__ */ new Map();
    this.verificationTokens = /* @__PURE__ */ new Map();
    this.resetTokens = /* @__PURE__ */ new Map();
    this.avatarBuffers = /* @__PURE__ */ new Map();
    this.notifications = [];
    this.auditEvents = [];
    const now = "2025-01-01T00:00:00.000Z";
    this.seedAccount({
      id: "demo-user-1",
      email: "demo@yemendevs.org",
      passwordHash: hashPassword("YemenDevsDemo2026!"),
      username: "yemeni_dev",
      displayName: "\u0645\u0647\u0646\u062F\u0633 \u064A\u0645\u0646\u064A \u062A\u062C\u0631\u064A\u0628\u064A",
      emailVerified: true,
      isAdmin: true,
      isPublic: true,
      bio: "\u0645\u0637\u0648\u0631 \u0628\u0631\u0645\u062C\u064A\u0627\u062A \u0648\u0645\u0639\u0645\u0627\u0631\u064A \u0623\u0646\u0638\u0645\u0629 \u0641\u064A \u0645\u0644\u062A\u0642\u0649 \u0645\u0628\u0631\u0645\u062C\u064A \u0627\u0644\u064A\u0645\u0646 (Demo Mode).",
      location: "\u0635\u0646\u0639\u0627\u0621\u060C \u0627\u0644\u064A\u0645\u0646",
      website: "https://yemendevs.org",
      githubUrl: "https://github.com/yemendevs",
      linkedinUrl: "https://linkedin.com/company/yemendevs",
      avatarUrl: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now
    });
    this.seedAccount({
      id: "demo-private-user",
      email: "private@yemendevs.org",
      passwordHash: hashPassword("PrivateDev2026!"),
      username: "private_dev",
      displayName: "\u0645\u0637\u0648\u0631 \u0628\u0645\u0644\u0641 \u062E\u0627\u0635",
      emailVerified: true,
      isAdmin: false,
      isPublic: false,
      bio: "\u062D\u0633\u0627\u0628 \u062E\u0627\u0635 \u0644\u0627 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0638\u0647\u0631 \u0644\u0644\u0639\u0627\u0645\u0629.",
      location: "\u0639\u062F\u0646\u060C \u0627\u0644\u064A\u0645\u0646",
      website: null,
      githubUrl: null,
      linkedinUrl: null,
      avatarUrl: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now
    });
    for (const member of DEMO_COMMUNITY_SNAPSHOT.members) {
      if (!this.findAccountByUsername(member.handle)) {
        this.seedAccount({
          id: member.id,
          email: `${member.handle}@yemendevs.org`,
          passwordHash: hashPassword("MemberDemo2026!"),
          username: member.handle,
          displayName: member.nameAr,
          emailVerified: true,
          isAdmin: false,
          isPublic: true,
          bio: member.bioAr,
          location: member.cityAr,
          website: null,
          githubUrl: null,
          linkedinUrl: null,
          avatarUrl: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now
        });
      }
    }
    this.notifications.push(
      {
        id: "notif-seed-1",
        recipientId: "demo-user-1",
        actorId: "member-demo-2",
        actorName: "\u0637\u0627\u0631\u0642 \u0627\u0644\u0635\u0646\u0639\u0627\u0646\u064A",
        actorUsername: "tariq_sanaa",
        type: "comment",
        titleAr: "\u062A\u0639\u0644\u064A\u0642 \u062C\u062F\u064A\u062F \u0639\u0644\u0649 \u0645\u0646\u0634\u0648\u0631\u0643",
        titleEn: "New comment on your post",
        bodyAr: "\u0623\u0636\u0627\u0641 \u0637\u0627\u0631\u0642 \u062A\u0639\u0644\u064A\u0642\u064B\u0627 \u062D\u0648\u0644 \u0628\u0646\u064A\u0629 \u0627\u0644\u0637\u0628\u0642\u0627\u062A \u0648\u0641\u0635\u0644 \u0642\u0648\u0627\u0639\u062F \u0627\u0644\u0623\u0639\u0645\u0627\u0644.",
        bodyEn: "Tariq commented on your clean architecture separation thread.",
        targetType: "discussion",
        targetId: "post-demo-1",
        readAt: null,
        createdAt: new Date(Date.now() - 18 * 60 * 1e3).toISOString(),
        origin: "demo-seed"
      },
      {
        id: "notif-seed-2",
        recipientId: "demo-user-1",
        actorId: "member-demo-3",
        actorName: "\u0633\u0627\u0631\u0629 \u0628\u0627\u0648\u0632\u064A\u0631",
        actorUsername: "sara_aden",
        type: "mention",
        titleAr: "\u0625\u0634\u0627\u0631\u0629 \u0625\u0644\u064A\u0643 (@yemeni_dev)",
        titleEn: "Mentioned you (@yemeni_dev)",
        bodyAr: "\u0630\u0643\u0631\u062A @yemeni_dev \u0641\u064A \u0646\u0642\u0627\u0634 \u062D\u0648\u0644 \u062F\u0639\u0645 RTL \u0641\u064A \u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062A\u0635\u0645\u064A\u0645.",
        bodyEn: "Mentioned @yemeni_dev in the RTL Design Systems thread.",
        targetType: "discussion",
        targetId: "post-demo-2",
        readAt: null,
        createdAt: new Date(Date.now() - 2 * 3600 * 1e3).toISOString(),
        origin: "demo-seed"
      },
      {
        id: "notif-seed-3",
        recipientId: "demo-user-1",
        actorId: "member-demo-4",
        actorName: "\u0639\u0645\u0627\u0631 \u0627\u0644\u062D\u0636\u0631\u0645\u064A",
        actorUsername: "ammar_mukalla",
        type: "reply",
        titleAr: "\u0631\u062F \u062C\u062F\u064A\u062F \u0639\u0644\u0649 \u0633\u0624\u0627\u0644 \u062A\u0642\u0646\u064A",
        titleEn: "New reply on a technical question",
        bodyAr: "\u0634\u0627\u0631\u0643 \u0639\u0645\u0627\u0631 \u062D\u0644\u0627\u064B \u0645\u0642\u062A\u0631\u062D\u064B\u0627 \u0641\u064A \u0646\u0642\u0627\u0634 \u0627\u0644\u0623\u062F\u0627\u0621 \u0648\u062A\u062D\u0633\u064A\u0646 \u0627\u0644\u062D\u0632\u0645.",
        bodyEn: "Ammar shared a proposed solution in the bundle optimization thread.",
        targetType: "question",
        targetId: "post-demo-3",
        readAt: new Date(Date.now() - 24 * 3600 * 1e3).toISOString(),
        createdAt: new Date(Date.now() - 26 * 3600 * 1e3).toISOString(),
        origin: "demo-seed"
      }
    );
  }
  seedAccount(account) {
    this.accounts.set(account.id, account);
  }
  findAccountByEmail(email) {
    const normalized = email.trim().toLowerCase();
    for (const acc of this.accounts.values()) {
      if (acc.email.toLowerCase() === normalized) return acc;
    }
    return void 0;
  }
  findAccountByUsername(username) {
    const normalized = username.trim().toLowerCase();
    for (const acc of this.accounts.values()) {
      if (acc.username.toLowerCase() === normalized) return acc;
    }
    return void 0;
  }
  createSession(userId) {
    const entry = {
      sessionId: `sess_${crypto2.randomUUID()}`,
      userId,
      accessToken: `demo_acc_${crypto2.randomUUID()}`,
      refreshToken: `demo_ref_${crypto2.randomUUID()}`,
      lastActiveAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.sessionsByAccess.set(entry.accessToken, entry);
    this.sessionsByRefresh.set(entry.refreshToken, entry);
    return entry;
  }
  toUserSession(acc) {
    return {
      id: acc.id,
      email: acc.email,
      username: acc.username,
      displayName: acc.displayName,
      avatarUrl: acc.avatarUrl,
      isAdmin: acc.isAdmin,
      emailVerified: acc.emailVerified
    };
  }
  toUserProfile(acc, includeEmail) {
    return {
      id: acc.id,
      username: acc.username,
      displayName: acc.displayName,
      email: includeEmail ? acc.email : "",
      avatarUrl: acc.avatarUrl,
      bio: acc.bio,
      location: acc.location,
      website: acc.website,
      githubUrl: acc.githubUrl,
      linkedinUrl: acc.linkedinUrl,
      isPublic: acc.isPublic,
      isAdmin: acc.isAdmin,
      createdAt: acc.createdAt,
      updatedAt: acc.updatedAt
    };
  }
  async register(data) {
    const username = normalizeUsername(data.username);
    if (this.findAccountByUsername(username)) {
      throw new Error("\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644");
    }
    if (this.findAccountByEmail(data.email)) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0628\u0647\u0630\u0627 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A");
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const account = {
      id: `user_${crypto2.randomUUID()}`,
      email: data.email.trim().toLowerCase(),
      passwordHash: hashPassword(data.password),
      username,
      displayName: data.displayName.trim(),
      emailVerified: false,
      isAdmin: false,
      isPublic: true,
      bio: null,
      location: null,
      website: null,
      githubUrl: null,
      linkedinUrl: null,
      avatarUrl: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now
    };
    this.accounts.set(account.id, account);
    const token = `verify_${crypto2.randomUUID()}`;
    this.verificationTokens.set(token, account.id);
    return {
      user: this.toUserSession(account),
      requiresEmailVerification: true,
      demoVerificationToken: token
    };
  }
  async login(data) {
    const account = this.findAccountByEmail(data.email);
    if (!account || account.deletedAt !== null || !account.emailVerified || account.passwordHash !== hashPassword(data.password)) {
      throw new Error("\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629");
    }
    const session = this.createSession(account.id);
    return {
      user: this.toUserSession(account),
      accessToken: session.accessToken,
      refreshToken: session.refreshToken
    };
  }
  async refreshSession(refreshToken) {
    if (!refreshToken) return { refreshed: false };
    const existing = this.sessionsByRefresh.get(refreshToken);
    if (!existing) return { refreshed: false };
    const account = this.accounts.get(existing.userId);
    if (!account || account.deletedAt !== null) {
      return { refreshed: false };
    }
    this.sessionsByAccess.delete(existing.accessToken);
    this.sessionsByRefresh.delete(existing.refreshToken);
    const rotated = this.createSession(account.id);
    return {
      refreshed: true,
      accessToken: rotated.accessToken,
      refreshToken: rotated.refreshToken
    };
  }
  async getCurrentUser(accessToken) {
    if (!accessToken) return null;
    const session = this.sessionsByAccess.get(accessToken);
    if (!session) return null;
    const account = this.accounts.get(session.userId);
    if (!account || account.deletedAt !== null) return null;
    return this.toUserSession(account);
  }
  async logout(accessToken) {
    if (!accessToken) return;
    const session = this.sessionsByAccess.get(accessToken);
    if (session) {
      this.sessionsByAccess.delete(session.accessToken);
      this.sessionsByRefresh.delete(session.refreshToken);
    }
  }
  async requestPasswordReset(email) {
    const account = this.findAccountByEmail(email);
    let demoResetToken;
    if (account && account.deletedAt === null) {
      demoResetToken = `reset_${crypto2.randomUUID()}`;
      this.resetTokens.set(demoResetToken, account.id);
    }
    return {
      message: "\u0625\u0630\u0627 \u0643\u0627\u0646 \u0627\u0644\u0628\u0631\u064A\u062F \u0645\u0633\u062C\u0644\u0627\u064B \u0644\u062F\u064A\u0646\u0627\u060C \u0641\u0633\u062A\u0635\u0644\u0643 \u0631\u0633\u0627\u0644\u0629 \u0644\u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",
      demoResetToken
    };
  }
  async confirmPasswordReset(token, newPassword, accessToken) {
    let userId = token ? this.resetTokens.get(token) : void 0;
    if (!userId && accessToken) {
      const session = this.sessionsByAccess.get(accessToken);
      userId = session?.userId;
    }
    if (!userId) {
      throw new Error("\u0631\u0627\u0628\u0637 \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0646\u062A\u0647\u064A \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629");
    }
    const account = this.accounts.get(userId);
    if (!account) {
      throw new Error("\u0627\u0644\u062D\u0633\u0627\u0628 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    account.passwordHash = hashPassword(newPassword);
    account.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (token) {
      this.resetTokens.delete(token);
    }
  }
  async verifyEmail(token) {
    const userId = this.verificationTokens.get(token);
    if (!userId) {
      throw new Error("\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0646\u062A\u0647\u064A \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629");
    }
    const account = this.accounts.get(userId);
    if (!account) {
      throw new Error("\u0627\u0644\u062D\u0633\u0627\u0628 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    account.emailVerified = true;
    account.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.verificationTokens.delete(token);
    const session = this.createSession(account.id);
    return {
      verified: true,
      user: this.toUserSession(account),
      accessToken: session.accessToken,
      refreshToken: session.refreshToken
    };
  }
  async resendVerification(email) {
    const account = this.findAccountByEmail(email);
    if (account && !account.emailVerified && account.deletedAt === null) {
      const token = `verify_${crypto2.randomUUID()}`;
      this.verificationTokens.set(token, account.id);
    }
    return {
      message: "\u0625\u0630\u0627 \u0643\u0627\u0646 \u0627\u0644\u0628\u0631\u064A\u062F \u0645\u0633\u062C\u0644\u0627\u064B \u0648\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u062A\u0641\u0639\u064A\u0644\u060C \u0641\u0633\u062A\u0635\u0644\u0643 \u0631\u0633\u0627\u0644\u0629 \u062A\u0623\u0643\u064A\u062F \u062C\u062F\u064A\u062F\u0629."
    };
  }
  async establishSessionFromTokens(accessToken) {
    const user = await this.getCurrentUser(accessToken);
    if (!user) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 \u0627\u0644\u062F\u062E\u0648\u0644");
    }
    const existing = this.sessionsByAccess.get(accessToken);
    return {
      user,
      accessToken,
      refreshToken: existing?.refreshToken
    };
  }
  async getGoogleAuthUrl(redirectTo) {
    return `${redirectTo}?code=demo_google_oauth_code`;
  }
  async getGitHubAuthUrl(redirectTo) {
    return `${redirectTo}?code=demo_github_oauth_code`;
  }
  async exchangeOAuthCode(code) {
    const isGithub = code.includes("github");
    const demoEmail = isGithub ? "github_dev@yemendevs.org" : "google_dev@yemendevs.org";
    const demoUsername = isGithub ? "github_developer" : "google_developer";
    const demoName = isGithub ? "\u0645\u0637\u0648\u0631 GitHub \u064A\u0645\u0646\u064A" : "\u0645\u0637\u0648\u0631 Google \u064A\u0645\u0646\u064A";
    let account = this.findAccountByEmail(demoEmail);
    if (!account) {
      account = {
        id: `oauth_${isGithub ? "gh" : "goog"}_${Date.now()}`,
        email: demoEmail,
        passwordHash: hashPassword("OAuthDemo2026!"),
        username: demoUsername,
        displayName: demoName,
        emailVerified: true,
        isAdmin: false,
        isPublic: true,
        bio: `\u062D\u0633\u0627\u0628 \u0645\u0648\u062B\u0642 \u0639\u0628\u0631 ${isGithub ? "GitHub" : "Google"}`,
        location: "\u0627\u0644\u064A\u0645\u0646",
        website: null,
        githubUrl: isGithub ? "https://github.com" : null,
        linkedinUrl: null,
        avatarUrl: null,
        deletedAt: null,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.seedAccount(account);
    }
    const session = this.createSession(account.id);
    return {
      user: this.toUserSession(account),
      accessToken: session.accessToken,
      refreshToken: session.refreshToken
    };
  }
  async changePassword(currentPassword, newPassword, accessToken) {
    const user = await this.getCurrentUser(accessToken);
    if (!user) throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    const account = this.accounts.get(user.id);
    if (!account || account.passwordHash !== hashPassword(currentPassword)) {
      throw new Error("\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629");
    }
    account.passwordHash = hashPassword(newPassword);
    account.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  }
  async changeEmail(newEmail, accessToken) {
    const user = await this.getCurrentUser(accessToken);
    if (!user) throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    const account = this.accounts.get(user.id);
    if (!account) throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    account.email = newEmail.trim().toLowerCase();
    account.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    return { pendingConfirmation: true };
  }
  async listActiveSessions(accessToken) {
    const current = accessToken ? this.sessionsByAccess.get(accessToken) : void 0;
    if (!current) return [];
    const items = [];
    for (const entry of this.sessionsByAccess.values()) {
      if (entry.userId === current.userId) {
        items.push({
          id: entry.sessionId,
          deviceLabel: "Express HttpOnly Session (Demo)",
          ipMasked: "127.0.0.x",
          lastActiveAt: entry.lastActiveAt,
          isCurrent: entry.sessionId === current.sessionId
        });
      }
    }
    return items;
  }
  async revokeSession(sessionId, accessToken) {
    const current = accessToken ? this.sessionsByAccess.get(accessToken) : void 0;
    if (!current) throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    for (const entry of this.sessionsByAccess.values()) {
      if (entry.sessionId === sessionId && entry.userId === current.userId) {
        this.sessionsByAccess.delete(entry.accessToken);
        this.sessionsByRefresh.delete(entry.refreshToken);
        return;
      }
    }
  }
  async softDeleteAccount(accessToken) {
    const current = accessToken ? this.sessionsByAccess.get(accessToken) : void 0;
    if (!current) throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    const account = this.accounts.get(current.userId);
    if (account) {
      account.deletedAt = (/* @__PURE__ */ new Date()).toISOString();
      account.isPublic = false;
    }
    for (const entry of [...this.sessionsByAccess.values()]) {
      if (entry.userId === current.userId) {
        this.sessionsByAccess.delete(entry.accessToken);
        this.sessionsByRefresh.delete(entry.refreshToken);
      }
    }
  }
  async getByUsername(username, accessToken) {
    const account = this.findAccountByUsername(username);
    if (!account || account.deletedAt !== null) return null;
    const viewer = await this.getCurrentUser(accessToken);
    const isOwnerOrAdmin = viewer !== null && (viewer.id === account.id || viewer.isAdmin);
    if (!account.isPublic && !isOwnerOrAdmin) {
      return null;
    }
    return this.toUserProfile(account, viewer?.id === account.id);
  }
  async getById(userId, accessToken) {
    const account = this.accounts.get(userId);
    if (!account || account.deletedAt !== null) return null;
    const viewer = await this.getCurrentUser(accessToken);
    const isOwnerOrAdmin = viewer !== null && (viewer.id === account.id || viewer.isAdmin);
    if (!account.isPublic && !isOwnerOrAdmin) {
      return null;
    }
    return this.toUserProfile(account, viewer?.id === account.id);
  }
  async listPublicProfiles(limit = 24, offset = 0) {
    const items = [...this.accounts.values()].filter((a) => a.deletedAt === null && a.isPublic).slice(offset, offset + limit);
    return items.map((a) => this.toUserProfile(a, false));
  }
  async searchProfiles(query, limit = 8) {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const safeLimit = Math.min(Math.max(limit, 1), 20);
    const matches = [];
    for (const account of this.accounts.values()) {
      if (account.deletedAt !== null || !account.isPublic) continue;
      if (account.displayName.toLowerCase().includes(needle) || account.username.toLowerCase().includes(needle)) {
        matches.push(this.toUserProfile(account, false));
        if (matches.length >= safeLimit) break;
      }
    }
    return matches;
  }
  async updateProfile(userId, data, accessToken) {
    const viewer = await this.getCurrentUser(accessToken);
    if (!viewer || viewer.id !== userId && !viewer.isAdmin) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const account = this.accounts.get(userId);
    if (!account || account.deletedAt !== null) {
      throw new Error("\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    if (data.displayName !== void 0) account.displayName = data.displayName;
    if (data.bio !== void 0) account.bio = data.bio;
    if (data.location !== void 0) account.location = data.location;
    if (data.website !== void 0) account.website = data.website || null;
    if (data.githubUrl !== void 0) account.githubUrl = data.githubUrl || null;
    if (data.linkedinUrl !== void 0) account.linkedinUrl = data.linkedinUrl || null;
    if (data.isPublic !== void 0) account.isPublic = data.isPublic;
    account.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    return this.toUserProfile(account, true);
  }
  async uploadAvatarBinary(userId, payload) {
    const account = this.accounts.get(userId);
    if (!account) throw new Error("\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    this.avatarBuffers.set(userId, payload.bytes);
    const url = `/api/profile/demo-avatar/${encodeURIComponent(userId)}?v=${Date.now()}`;
    account.avatarUrl = url;
    account.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    return { avatarUrl: url, signedUrl: url };
  }
  getDemoAvatarBytes(userId) {
    return this.avatarBuffers.get(userId) ?? null;
  }
  async recordEvent(event) {
    this.auditEvents.push(event);
  }
  async listForUser(userId) {
    return this.notifications.filter((item) => item.recipientId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async markAsRead(userId, notificationId) {
    const idx = this.notifications.findIndex(
      (item) => item.id === notificationId && item.recipientId === userId
    );
    if (idx === -1) return null;
    const updated = {
      ...this.notifications[idx],
      readAt: this.notifications[idx].readAt ?? (/* @__PURE__ */ new Date()).toISOString()
    };
    this.notifications[idx] = updated;
    return updated;
  }
  async markAllAsRead(userId) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    let updatedCount = 0;
    for (let i = 0; i < this.notifications.length; i += 1) {
      if (this.notifications[i].recipientId === userId && !this.notifications[i].readAt) {
        this.notifications[i] = { ...this.notifications[i], readAt: now };
        updatedCount += 1;
      }
    }
    return { updatedCount };
  }
  async createNotification(actor, input) {
    let recipientId = input.recipientId;
    if (!recipientId && input.recipientUsername) {
      const target = this.findAccountByUsername(input.recipientUsername);
      recipientId = target?.id;
    }
    if (!recipientId) {
      recipientId = actor.id;
    }
    const item = {
      id: `notif_${crypto2.randomUUID()}`,
      recipientId,
      actorId: actor.id,
      actorName: actor.displayName,
      actorUsername: actor.username ?? null,
      type: input.type,
      titleAr: input.titleAr,
      titleEn: input.titleEn,
      bodyAr: input.bodyAr,
      bodyEn: input.bodyEn,
      targetType: input.targetType,
      targetId: input.targetId,
      readAt: null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      origin: "local-session"
    };
    this.notifications.unshift(item);
    return item;
  }
};

// src/layers/12-data-adapters/server/InMemoryDemoStacksRepository.ts
var InMemoryDemoStacksRepository = class {
  constructor() {
    this.stacks = [
      {
        id: "demo-stack-1",
        title: "Modern Full-Stack React + Supabase",
        category: "Full-Stack Web",
        description: "React 19, Vite, TypeScript, Tailwind CSS, and Supabase RLS backend.",
        tools: ["React", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL"],
        config: { region: "eu-west-2", mode: "production" },
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z"
      }
    ];
    this.progress = [];
  }
  async listStacks() {
    return this.stacks;
  }
  async createStack(payload) {
    const item = {
      id: `demo-stack-${Date.now()}`,
      title: payload.title,
      category: payload.category,
      description: payload.description,
      tools: payload.tools,
      config: payload.config ?? {},
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.stacks = [item, ...this.stacks];
    return item;
  }
  async deleteStack(id) {
    const prev = this.stacks.length;
    this.stacks = this.stacks.filter((s) => s.id !== id);
    return this.stacks.length < prev;
  }
  async listProgress() {
    return this.progress;
  }
  async saveProgress(payload) {
    const record = {
      ...payload,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.progress = [record, ...this.progress.filter((p) => p.challengeId !== payload.challengeId)];
    return record;
  }
};

// src/layers/12-data-adapters/server/SupabaseAdminRepository.ts
import { createClient as createClient6 } from "@supabase/supabase-js";
var SupabaseAdminRepository = class {
  constructor(config) {
    this.url = config.url;
    this.anonKey = config.anonKey;
    this.serviceClient = createClient6(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
  }
  createUserClient(accessToken) {
    if (!this.anonKey) return null;
    return createClient6(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } }
    });
  }
  toAdminUser(row) {
    const role = resolveEffectiveRole(row.role, row.is_admin);
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      email: row.email,
      role,
      isAdmin: role === "admin" || Boolean(row.is_admin),
      isPublic: Boolean(row.is_public),
      suspendedUntil: row.suspended_until ?? null,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  toReport(row) {
    return {
      id: row.id,
      reporterId: row.reporter_id,
      targetType: row.target_type,
      targetId: row.target_id,
      targetTitle: row.target_title ?? "",
      reason: row.reason,
      details: row.details ?? "",
      status: row.status,
      resolvedBy: row.resolved_by,
      resolutionNote: row.resolution_note,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  toCuratedItem(row) {
    return {
      id: row.id,
      kind: row.kind,
      titleAr: row.title_ar,
      titleEn: row.title_en,
      summaryAr: row.summary_ar,
      summaryEn: row.summary_en,
      category: row.category,
      status: row.status,
      featured: Boolean(row.featured),
      externalUrl: row.external_url,
      authorId: row.author_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  async getRoleByUserId(userId, accessToken) {
    const readWithClient = async (client) => {
      const withRole = await client.from("profiles").select("role, is_admin, deleted_at, suspended_until").eq("id", userId).maybeSingle();
      if (!withRole.error && withRole.data) {
        if (withRole.data.deleted_at) return "user";
        if (withRole.data.suspended_until && new Date(withRole.data.suspended_until).getTime() > Date.now()) {
          return "user";
        }
        return resolveEffectiveRole(
          withRole.data.role,
          Boolean(withRole.data.is_admin)
        );
      }
      const legacy = await client.from("profiles").select("is_admin, deleted_at").eq("id", userId).maybeSingle();
      if (legacy.data && !legacy.data.deleted_at) {
        return legacy.data.is_admin ? "admin" : "user";
      }
      return null;
    };
    const viaService = await readWithClient(this.serviceClient);
    if (viaService !== null) {
      return viaService;
    }
    if (accessToken) {
      const userClient = this.createUserClient(accessToken);
      if (userClient) {
        const viaUser = await readWithClient(userClient);
        if (viaUser !== null) {
          return viaUser;
        }
      }
    }
    return "user";
  }
  async getStats() {
    const yesterday = new Date(Date.now() - 864e5).toISOString();
    const [usersRes, projectsRes, reportsRes, curatedRes, auditRes] = await Promise.all([
      this.serviceClient.from("profiles").select("id, role, is_admin, suspended_until").is("deleted_at", null),
      this.serviceClient.from("projects").select("id", { count: "exact", head: true }),
      this.serviceClient.from("content_reports").select("id", { count: "exact", head: true }).in("status", ["pending", "in_review"]),
      this.serviceClient.from("curated_content").select("id", { count: "exact", head: true }).eq("status", "published"),
      this.serviceClient.from("audit_log").select("id", { count: "exact", head: true }).gte("created_at", yesterday)
    ]);
    const rows = usersRes.data ?? [];
    let activeAdmins = 0;
    let activeModerators = 0;
    let suspendedUsers = 0;
    const nowMs = Date.now();
    for (const row of rows) {
      const role = resolveEffectiveRole(row.role, row.is_admin);
      if (role === "admin") activeAdmins += 1;
      if (role === "moderator") activeModerators += 1;
      if (row.suspended_until && new Date(row.suspended_until).getTime() > nowMs) {
        suspendedUsers += 1;
      }
    }
    return {
      totalUsers: rows.length,
      activeAdmins,
      activeModerators,
      suspendedUsers,
      totalPosts: 0,
      totalProjects: projectsRes.count ?? 0,
      openReports: reportsRes.count ?? 0,
      publishedCurated: curatedRes.count ?? 0,
      auditEvents24h: auditRes.count ?? 0
    };
  }
  async listUsers(filter) {
    let query = this.serviceClient.from("profiles").select(
      "id, username, display_name, email, role, is_admin, is_public, suspended_until, created_at, updated_at"
    ).is("deleted_at", null).order("created_at", { ascending: false }).limit(100);
    if (filter?.role && filter.role !== "all") {
      query = query.eq("role", filter.role);
    }
    if (filter?.search?.trim()) {
      const term = filter.search.trim().replace(/[%_,]/g, "");
      if (term) {
        query = query.or(
          `username.ilike.%${term}%,display_name.ilike.%${term}%,email.ilike.%${term}%`
        );
      }
    }
    const { data, error } = await query;
    if (error) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.");
    }
    return (data ?? []).map((row) => this.toAdminUser(row));
  }
  async updateUserRole(userId, role) {
    const { data, error } = await this.serviceClient.from("profiles").update({
      role,
      is_admin: role === "admin"
    }).eq("id", userId).is("deleted_at", null).select(
      "id, username, display_name, email, role, is_admin, is_public, suspended_until, created_at, updated_at"
    ).single();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645.");
    }
    return this.toAdminUser(data);
  }
  async suspendUser(userId, suspendedUntil) {
    const { data, error } = await this.serviceClient.from("profiles").update({ suspended_until: suspendedUntil }).eq("id", userId).is("deleted_at", null).select(
      "id, username, display_name, email, role, is_admin, is_public, suspended_until, created_at, updated_at"
    ).single();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u062D\u0627\u0644\u0629 \u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645.");
    }
    return this.toAdminUser(data);
  }
  async listReports(filter) {
    let query = this.serviceClient.from("content_reports").select("*").order("created_at", { ascending: false }).limit(100);
    if (filter?.status && filter.status !== "all") {
      query = query.eq("status", filter.status);
    }
    const { data, error } = await query;
    if (error) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0628\u0644\u0627\u063A\u0627\u062A.");
    }
    return (data ?? []).map((row) => this.toReport(row));
  }
  async createReport(reporterId, payload) {
    const { data, error } = await this.serviceClient.from("content_reports").insert({
      reporter_id: reporterId,
      target_type: payload.targetType,
      target_id: payload.targetId,
      target_title: payload.targetTitle,
      reason: payload.reason,
      details: payload.details ?? "",
      status: "pending"
    }).select("*").single();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0628\u0644\u0627\u063A.");
    }
    return this.toReport(data);
  }
  async resolveReport(actorId, payload) {
    const { data, error } = await this.serviceClient.from("content_reports").update({
      status: payload.status,
      resolved_by: actorId,
      resolution_note: payload.resolutionNote ?? null
    }).eq("id", payload.reportId).select("*").single();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u062D\u0627\u0644\u0629 \u0627\u0644\u0628\u0644\u0627\u063A.");
    }
    return this.toReport(data);
  }
  async listCuratedContent(includeDrafts = true) {
    let query = this.serviceClient.from("curated_content").select("*").order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(100);
    if (!includeDrafts) {
      query = query.eq("status", "published");
    }
    const { data, error } = await query;
    if (error) {
      if (!includeDrafts || error.code === "42P01" || error.code === "PGRST205" || error.message?.includes("curated_content")) {
        return [];
      }
      throw new Error("\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0646\u0633\u0642.");
    }
    return (data ?? []).map((row) => this.toCuratedItem(row));
  }
  async upsertCuratedContent(actorId, payload) {
    const rowPayload = {
      kind: payload.kind,
      title_ar: payload.titleAr,
      title_en: payload.titleEn,
      summary_ar: payload.summaryAr,
      summary_en: payload.summaryEn,
      category: payload.category,
      status: payload.status,
      featured: payload.featured,
      external_url: payload.externalUrl || null,
      author_id: actorId
    };
    const query = payload.id ? this.serviceClient.from("curated_content").update(rowPayload).eq("id", payload.id).select("*").single() : this.serviceClient.from("curated_content").insert(rowPayload).select("*").single();
    const { data, error } = await query;
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0646\u0633\u0642.");
    }
    return this.toCuratedItem(data);
  }
  async deleteCuratedContent(contentId) {
    const { error } = await this.serviceClient.from("curated_content").delete().eq("id", contentId);
    if (error) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062D\u0630\u0641 \u0627\u0644\u0645\u062D\u062A\u0648\u0649.");
    }
  }
  async listAuditLogs(limit = 50) {
    const { data, error } = await this.serviceClient.from("audit_log").select("id, actor_id, action, target_type, target_id, ip_hash, metadata, created_at").order("created_at", { ascending: false }).limit(limit);
    if (error) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642 \u0627\u0644\u0623\u0645\u0646\u064A.");
    }
    return (data ?? []).map((row) => ({
      id: row.id,
      actorId: row.actor_id,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      ipHash: row.ip_hash,
      metadata: row.metadata,
      createdAt: row.created_at
    }));
  }
};

// src/layers/12-data-adapters/server/InMemoryDemoAdminRepository.ts
var InMemoryDemoAdminRepository = class {
  constructor(demoAuth) {
    this.users = /* @__PURE__ */ new Map();
    this.reports = [];
    this.curated = [];
    this.demoAuth = demoAuth;
    const now = "2026-12-01T10:00:00.000Z";
    this.users.set("demo-user-1", {
      id: "demo-user-1",
      username: "yemeni_dev",
      displayName: "\u0645\u0647\u0646\u062F\u0633 \u064A\u0645\u0646\u064A \u062A\u062C\u0631\u064A\u0628\u064A",
      email: "demo@yemendevs.org",
      role: "admin",
      isAdmin: true,
      isPublic: true,
      suspendedUntil: null,
      createdAt: now,
      updatedAt: now
    });
    this.users.set("demo-private-user", {
      id: "demo-private-user",
      username: "private_dev",
      displayName: "\u0645\u0637\u0648\u0631 \u0628\u0645\u0644\u0641 \u062E\u0627\u0635",
      email: "private@yemendevs.org",
      role: "user",
      isAdmin: false,
      isPublic: false,
      suspendedUntil: null,
      createdAt: now,
      updatedAt: now
    });
    DEMO_COMMUNITY_SNAPSHOT.members.forEach((member, idx) => {
      if (!this.users.has(member.id)) {
        const role = idx === 1 ? "moderator" : "user";
        this.users.set(member.id, {
          id: member.id,
          username: member.handle,
          displayName: member.nameAr,
          email: `${member.handle}@yemendevs.org`,
          role,
          isAdmin: false,
          isPublic: true,
          suspendedUntil: null,
          createdAt: now,
          updatedAt: now
        });
      }
    });
    this.reports.push(
      {
        id: "rep-seed-1",
        reporterId: "member-demo-3",
        reporterUsername: "ammar_aden",
        targetType: "post",
        targetId: "post-demo-2",
        targetTitle: "\u0646\u0642\u0627\u0634 \u062D\u0648\u0644 \u062A\u0633\u0639\u064A\u0631 \u0627\u0633\u062A\u0636\u0627\u0641\u0629 \u0627\u0644\u0645\u0634\u0627\u0631\u064A\u0639 \u0627\u0644\u0635\u063A\u064A\u0631\u0629 \u0628\u0627\u0644\u062F\u0648\u0644\u0627\u0631 \u0648\u0627\u0644\u0631\u064A\u0627\u0644",
        reason: "\u0645\u062D\u062A\u0648\u0649 \u062A\u062C\u0627\u0631\u064A \u0645\u062A\u0643\u0631\u0631 \u0641\u064A \u063A\u064A\u0631 \u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u0645\u0646\u0627\u0633\u0628",
        details: "\u064A\u0631\u062C\u0649 \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u062A\u0633\u0648\u064A\u0642\u064A\u0629 \u0627\u0644\u0645\u0631\u0641\u0642\u0629 \u0641\u064A \u0627\u0644\u062A\u0639\u0644\u064A\u0642\u0627\u062A \u0627\u0644\u0623\u062E\u064A\u0631\u0629.",
        status: "pending",
        resolvedBy: null,
        resolutionNote: null,
        createdAt: new Date(Date.now() - 45 * 6e4).toISOString(),
        updatedAt: new Date(Date.now() - 45 * 6e4).toISOString()
      },
      {
        id: "rep-seed-2",
        reporterId: "member-demo-4",
        reporterUsername: "sarah_taiz",
        targetType: "project",
        targetId: "proj-demo-3",
        targetTitle: "\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0641\u0648\u062A\u0631\u0629 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0645\u0641\u062A\u0648\u062D\u0629 \u0627\u0644\u0645\u0635\u062F\u0631",
        reason: "\u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u0633\u062A\u0648\u062F\u0639 \u0644\u0627 \u064A\u0639\u0645\u0644 \u0648\u064A\u062D\u062A\u0627\u062C \u062A\u062D\u062F\u064A\u062B\u0627\u064B",
        details: "\u0627\u0644\u0631\u0627\u0628\u0637 \u064A\u0634\u064A\u0631 \u0625\u0644\u0649 \u0641\u0631\u0639 \u0645\u062D\u0630\u0648\u0641 \u0639\u0644\u0649 GitHub.",
        status: "in_review",
        resolvedBy: null,
        resolutionNote: null,
        createdAt: new Date(Date.now() - 3 * 36e5).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 36e5).toISOString()
      }
    );
    this.curated.push(
      {
        id: "curated-seed-1",
        kind: "governorate_hub",
        titleAr: "\u062A\u062C\u0645\u0639 \u0645\u0637\u0648\u0631\u064A \u0635\u0646\u0639\u0627\u0621 \u0644\u0644\u0623\u0646\u0638\u0645\u0629 \u0627\u0644\u0645\u0648\u0632\u0639\u0629",
        titleEn: "Sanaa Distributed Systems Chapter",
        summaryAr: "\u062C\u0644\u0633\u0627\u062A \u0623\u0633\u0628\u0648\u0639\u064A\u0629 \u0644\u0645\u0646\u0627\u0642\u0634\u0629 \u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u062E\u0648\u0627\u062F\u0645 \u0639\u0627\u0644\u064A\u0629 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F\u064A\u0629\u060C \u0642\u0648\u0627\u0639\u062F \u0628\u064A\u0627\u0646\u0627\u062A PostgreSQL\u060C \u0648\u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0627\u0644\u0639\u0645\u0644 \u062F\u0648\u0646 \u0627\u062A\u0635\u0627\u0644 \u0644\u0644\u0634\u0628\u0643\u0627\u062A \u0627\u0644\u0645\u062A\u0642\u0637\u0639\u0629.",
        summaryEn: "Weekly architecture sessions covering resilient backends, PostgreSQL RLS, and offline-first applications.",
        category: "community",
        status: "published",
        featured: true,
        externalUrl: null,
        authorId: "demo-user-1",
        createdAt: now,
        updatedAt: now
      },
      {
        id: "curated-seed-2",
        kind: "governorate_hub",
        titleAr: "\u0645\u0644\u062A\u0642\u0649 \u0639\u062F\u0646 \u0644\u0644\u062A\u0642\u0646\u064A\u0627\u062A \u0627\u0644\u0633\u062D\u0627\u0628\u064A\u0629 \u0648\u0627\u0644\u0648\u0627\u062C\u0647\u0627\u062A",
        titleEn: "Aden Cloud & Frontend Guild",
        summaryAr: "\u0645\u0628\u0627\u062F\u0631\u0629 \u062A\u0642\u0646\u064A\u0629 \u062A\u0631\u0643\u0632 \u0639\u0644\u0649 \u062A\u062D\u0633\u064A\u0646 \u0623\u062F\u0627\u0621 \u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0627\u0644\u0648\u064A\u0628 \u0648\u062A\u0637\u0648\u064A\u0631 \u0628\u0648\u0627\u0628\u0627\u062A \u0627\u0644\u062F\u0641\u0639 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0628\u0645\u0639\u0627\u064A\u064A\u0631 \u0623\u0645\u0627\u0646 \u062D\u062F\u064A\u062B\u0629.",
        summaryEn: "Coastal engineering guild focused on web performance and modern payment architecture for Yemeni startups.",
        category: "frontend",
        status: "published",
        featured: true,
        externalUrl: null,
        authorId: "demo-user-1",
        createdAt: now,
        updatedAt: now
      },
      {
        id: "curated-seed-3",
        kind: "learning",
        titleAr: "\u0627\u0644\u0645\u0633\u0627\u0631 \u0627\u0644\u062A\u0637\u0628\u064A\u0642\u064A \u0644\u0623\u0645\u0627\u0646 Supabase \u0648 PostgreSQL RLS",
        titleEn: "Practical Supabase & PostgreSQL RLS Track",
        summaryAr: "\u062F\u0644\u064A\u0644 \u0639\u0631\u0628\u064A \u0645\u062A\u0643\u0627\u0645\u0644 \u0644\u0628\u0646\u0627\u0621 \u0633\u064A\u0627\u0633\u0627\u062A \u0639\u0632\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0639\u0644\u0649 \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0635\u0641\u0648\u0641 \u0648\u0645\u0646\u0639 \u062A\u0635\u0639\u064A\u062F \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A \u0641\u064A \u062A\u0637\u0628\u064A\u0642\u0627\u062A SaaS.",
        summaryEn: "Hands-on Arabic engineering track for row-level security policies and RBAC protection.",
        category: "security",
        status: "published",
        featured: true,
        externalUrl: null,
        authorId: "demo-user-1",
        createdAt: now,
        updatedAt: now
      },
      {
        id: "curated-seed-4",
        kind: "ai_update",
        titleAr: "\u0645\u0639\u064A\u0627\u0631 \u062A\u0642\u064A\u064A\u0645 \u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0627\u0644\u0644\u063A\u0648\u064A\u0629 \u0641\u064A \u0627\u0644\u0628\u0631\u0645\u062C\u0629 \u0628\u0627\u0644\u0644\u063A\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629",
        titleEn: "Arabic Code & Documentation LLM Benchmark",
        summaryAr: "\u062F\u0631\u0627\u0633\u0629 \u062A\u0637\u0628\u064A\u0642\u064A\u0629 \u0644\u0642\u064A\u0627\u0633 \u062F\u0642\u0629 \u0646\u0645\u0627\u0630\u062C \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0641\u064A \u062A\u0648\u0644\u064A\u062F \u0648\u062B\u0627\u0626\u0642 API \u0639\u0631\u0628\u064A\u0629 \u0648\u0645\u0631\u0627\u062C\u0639\u0629 \u0623\u0645\u0627\u0646 \u0627\u0633\u062A\u0639\u0644\u0627\u0645\u0627\u062A SQL.",
        summaryEn: "Benchmark evaluating LLM accuracy on Arabic API documentation and SQL RLS policy reviews.",
        category: "ai",
        status: "published",
        featured: false,
        externalUrl: null,
        authorId: "demo-user-1",
        createdAt: now,
        updatedAt: now
      }
    );
  }
  async getRoleByUserId(userId) {
    const existing = this.users.get(userId);
    if (existing) {
      if (existing.suspendedUntil && new Date(existing.suspendedUntil).getTime() > Date.now()) {
        return "user";
      }
      return existing.role;
    }
    if (this.demoAuth) {
      const profile = await this.demoAuth.getById(userId);
      if (profile?.isAdmin) return "admin";
    }
    return "user";
  }
  async getStats() {
    const allUsers = [...this.users.values()];
    const nowMs = Date.now();
    return {
      totalUsers: allUsers.length,
      activeAdmins: allUsers.filter((u) => u.role === "admin").length,
      activeModerators: allUsers.filter((u) => u.role === "moderator").length,
      suspendedUsers: allUsers.filter(
        (u) => u.suspendedUntil && new Date(u.suspendedUntil).getTime() > nowMs
      ).length,
      totalPosts: DEMO_COMMUNITY_SNAPSHOT.posts.length,
      totalProjects: DEMO_COMMUNITY_SNAPSHOT.projects.length,
      openReports: this.reports.filter(
        (r) => r.status === "pending" || r.status === "in_review"
      ).length,
      publishedCurated: this.curated.filter((c) => c.status === "published").length,
      auditEvents24h: this.demoAuth ? this.demoAuth.auditEvents.length + 2 : 2
    };
  }
  async listUsers(filter) {
    const q = filter?.search?.trim().toLowerCase() ?? "";
    return [...this.users.values()].filter((user) => {
      if (filter?.role && filter.role !== "all" && user.role !== filter.role) {
        return false;
      }
      if (!q) return true;
      return user.username.toLowerCase().includes(q) || user.displayName.toLowerCase().includes(q) || user.email.toLowerCase().includes(q);
    });
  }
  async updateUserRole(userId, role) {
    const existing = this.users.get(userId);
    if (!existing) {
      throw new Error("\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
    }
    const updated = {
      ...existing,
      role,
      isAdmin: role === "admin",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.users.set(userId, updated);
    return updated;
  }
  async suspendUser(userId, suspendedUntil) {
    const existing = this.users.get(userId);
    if (!existing) {
      throw new Error("\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
    }
    const updated = {
      ...existing,
      suspendedUntil,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.users.set(userId, updated);
    return updated;
  }
  async listReports(filter) {
    return this.reports.filter((rep) => {
      if (filter?.status && filter.status !== "all") {
        return rep.status === filter.status;
      }
      return true;
    });
  }
  async createReport(reporterId, payload) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const reporter = this.users.get(reporterId);
    const item = {
      id: `rep-${Date.now()}`,
      reporterId,
      reporterUsername: reporter?.username ?? null,
      targetType: payload.targetType,
      targetId: payload.targetId,
      targetTitle: payload.targetTitle,
      reason: payload.reason,
      details: payload.details ?? "",
      status: "pending",
      resolvedBy: null,
      resolutionNote: null,
      createdAt: now,
      updatedAt: now
    };
    this.reports.unshift(item);
    return item;
  }
  async resolveReport(actorId, payload) {
    const idx = this.reports.findIndex((r) => r.id === payload.reportId);
    if (idx < 0) {
      throw new Error("\u0627\u0644\u0628\u0644\u0627\u063A \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
    }
    const updated = {
      ...this.reports[idx],
      status: payload.status,
      resolvedBy: actorId,
      resolutionNote: payload.resolutionNote ?? null,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.reports[idx] = updated;
    return updated;
  }
  async listCuratedContent(includeDrafts = true) {
    return this.curated.filter((item) => includeDrafts || item.status === "published");
  }
  async upsertCuratedContent(actorId, payload) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (payload.id) {
      const idx = this.curated.findIndex((c) => c.id === payload.id);
      if (idx >= 0) {
        const updated = {
          ...this.curated[idx],
          ...payload,
          id: payload.id,
          externalUrl: payload.externalUrl ?? null,
          updatedAt: now
        };
        this.curated[idx] = updated;
        return updated;
      }
    }
    const created = {
      id: `curated-${Date.now()}`,
      kind: payload.kind,
      titleAr: payload.titleAr,
      titleEn: payload.titleEn,
      summaryAr: payload.summaryAr,
      summaryEn: payload.summaryEn,
      category: payload.category,
      status: payload.status,
      featured: payload.featured,
      externalUrl: payload.externalUrl ?? null,
      authorId: actorId,
      createdAt: now,
      updatedAt: now
    };
    this.curated.unshift(created);
    return created;
  }
  async deleteCuratedContent(contentId) {
    const idx = this.curated.findIndex((c) => c.id === contentId);
    if (idx >= 0) {
      this.curated.splice(idx, 1);
    }
  }
  async listAuditLogs(limit = 50) {
    const base = [
      {
        id: "audit-seed-1",
        actorId: "demo-user-1",
        actorUsername: "yemeni_dev",
        action: "admin.policy.rls_verified",
        targetType: "system",
        targetId: "profiles",
        ipHash: "seeded_local_hash",
        metadata: { scope: "D1" },
        createdAt: new Date(Date.now() - 2 * 36e5).toISOString()
      }
    ];
    const dynamicLogs = (this.demoAuth?.auditEvents ?? []).slice().reverse().map((ev, index) => ({
      id: `audit-live-${index + 1}`,
      actorId: ev.actorId ?? null,
      actorUsername: ev.actorId ? this.users.get(ev.actorId)?.username ?? null : null,
      action: ev.action,
      targetType: ev.targetType ?? null,
      targetId: ev.targetId ?? null,
      ipHash: ev.ipHash ?? null,
      metadata: ev.metadata ?? null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    }));
    return [...dynamicLogs, ...base].slice(0, limit);
  }
};

// src/layers/12-data-adapters/server/SupabasePostRepository.ts
import { createClient as createClient7 } from "@supabase/supabase-js";
function isMissingRelationError(error) {
  if (!error) return false;
  return error.code === "PGRST205" || error.code === "42P01" || Boolean(error.message?.includes("Could not find the table"));
}
var UUID_REGEX2 = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function isUuid(value) {
  return UUID_REGEX2.test(value);
}
function toTagSlug(raw) {
  return raw.trim().toLowerCase().replace(/^#/, "").replace(/\s+/g, "-").replace(/[^a-z0-9\u0600-\u06ff-]/g, "");
}
var SupabasePostRepository = class {
  constructor(config) {
    this.url = config.url;
    this.anonKey = config.anonKey;
  }
  createUserClient(accessToken) {
    return createClient7(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : void 0
    });
  }
  async resolveCurrentUserId(client, accessToken) {
    if (!accessToken) return null;
    const { data } = await client.auth.getUser(accessToken);
    return data.user?.id ?? null;
  }
  async hydratePosts(client, rows, viewerId) {
    if (rows.length === 0) return [];
    const postIds = rows.map((r) => r.id);
    const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
    const [profilesRes, postTagsRes, reactionsRes, commentsRes] = await Promise.all([
      client.from("profiles").select("id,display_name,username,avatar_url,role").in("id", authorIds),
      client.from("post_tags").select("post_id,tags(name,slug)").in("post_id", postIds),
      client.from("reactions").select("target_id,profile_id,kind").eq("target_type", "post").in("target_id", postIds),
      client.from("comments").select("post_id").is("deleted_at", null).in("post_id", postIds)
    ]);
    const authorMap = /* @__PURE__ */ new Map();
    for (const p of profilesRes.data ?? []) {
      authorMap.set(p.id, {
        id: p.id,
        displayName: p.display_name || p.username || "\u0645\u0637\u0648\u0631 \u0641\u064A \u0627\u0644\u0645\u062C\u062A\u0645\u0639",
        username: p.username || "developer",
        avatarUrl: p.avatar_url && /^https?:\/\//i.test(p.avatar_url) ? p.avatar_url : void 0,
        roleTitleAr: p.role === "admin" ? "\u0645\u062F\u064A\u0631 \u0627\u0644\u0645\u0646\u0635\u0629" : p.role === "moderator" ? "\u0645\u0634\u0631\u0641 \u062A\u0642\u0646\u064A" : "\u0645\u0637\u0648\u0631 \u0628\u0631\u0645\u062C\u064A\u0627\u062A",
        roleTitleEn: p.role === "admin" ? "Platform Admin" : p.role === "moderator" ? "Moderator" : "Software Developer"
      });
    }
    const tagsMap = /* @__PURE__ */ new Map();
    for (const row of postTagsRes.data ?? []) {
      const list = tagsMap.get(row.post_id) ?? [];
      const tagEntries = Array.isArray(row.tags) ? row.tags : row.tags ? [row.tags] : [];
      for (const t of tagEntries) {
        if (t?.name && !list.includes(t.name)) {
          list.push(t.name);
        }
      }
      tagsMap.set(row.post_id, list);
    }
    const likesMap = /* @__PURE__ */ new Map();
    const likedByMeSet = /* @__PURE__ */ new Set();
    const bookmarkedByMeSet = /* @__PURE__ */ new Set();
    for (const r of reactionsRes.data ?? []) {
      if (r.kind === "like") {
        likesMap.set(r.target_id, (likesMap.get(r.target_id) ?? 0) + 1);
        if (viewerId && r.profile_id === viewerId) {
          likedByMeSet.add(r.target_id);
        }
      } else if (r.kind === "bookmark" && viewerId && r.profile_id === viewerId) {
        bookmarkedByMeSet.add(r.target_id);
      }
    }
    const commentsCountMap = /* @__PURE__ */ new Map();
    for (const c of commentsRes.data ?? []) {
      commentsCountMap.set(c.post_id, (commentsCountMap.get(c.post_id) ?? 0) + 1);
    }
    return rows.map((row) => ({
      id: row.id,
      authorId: row.author_id,
      type: row.type,
      title: row.title,
      bodyMd: row.body_md,
      status: row.status,
      tags: tagsMap.get(row.id) ?? [],
      likesCount: likesMap.get(row.id) ?? 0,
      commentsCount: commentsCountMap.get(row.id) ?? 0,
      likedByMe: likedByMeSet.has(row.id),
      bookmarkedByMe: bookmarkedByMeSet.has(row.id),
      environmentStack: row.environment_stack ?? void 0,
      questionStatus: row.question_status ?? void 0,
      discussionStance: row.discussion_stance ?? void 0,
      categoryAr: row.category_ar ?? "\u0645\u0634\u0627\u0631\u0643\u0629 \u0645\u062C\u062A\u0645\u0639\u064A\u0629",
      categoryEn: row.category_en ?? "Community Post",
      author: authorMap.get(row.author_id),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      deletedAt: row.deleted_at
    }));
  }
  async listPosts(query = {}, accessToken) {
    const limit = Math.min(Math.max(query.limit ?? 10, 1), 50);
    const offset = Math.max(query.offset ?? 0, 0);
    const client = this.createUserClient(accessToken);
    const viewerId = await this.resolveCurrentUserId(client, accessToken);
    let taggedPostIds = null;
    if (query.tag?.trim()) {
      const slug = toTagSlug(query.tag);
      if (!slug) {
        return { items: [], total: 0, hasMore: false, nextOffset: offset };
      }
      const { data: tagRows, error: tagErr } = await client.from("tags").select("id").eq("slug", slug);
      if (tagErr) {
        if (isMissingRelationError(tagErr)) {
          return { items: [], total: 0, hasMore: false, nextOffset: offset };
        }
        throw new Error("\u062A\u0639\u0630\u0631 \u062A\u0635\u0641\u064A\u0629 \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0627\u062A \u062D\u0633\u0628 \u0627\u0644\u0648\u0633\u0645.");
      }
      const tagIds = (tagRows ?? []).map((t) => t.id);
      if (tagIds.length === 0) {
        return { items: [], total: 0, hasMore: false, nextOffset: offset };
      }
      const { data: postTagRows } = await client.from("post_tags").select("post_id").in("tag_id", tagIds);
      taggedPostIds = Array.from(
        new Set((postTagRows ?? []).map((pt) => pt.post_id))
      );
      if (taggedPostIds.length === 0) {
        return { items: [], total: 0, hasMore: false, nextOffset: offset };
      }
    }
    let builder = client.from("posts").select("*", { count: "exact" }).is("deleted_at", null).eq("status", "published");
    if (taggedPostIds) {
      builder = builder.in("id", taggedPostIds);
    }
    if (query.type) {
      builder = builder.eq("type", query.type);
    }
    if (query.search?.trim()) {
      const safeTerm = query.search.trim().replace(/[,()%_*."\\]/g, " ").trim();
      if (safeTerm) {
        builder = builder.or(`title.ilike.%${safeTerm}%,body_md.ilike.%${safeTerm}%`);
      }
    }
    const { data, count, error } = await builder.order("created_at", { ascending: false }).range(offset, offset + limit - 1);
    if (error) {
      if (isMissingRelationError(error)) {
        return { items: [], total: 0, hasMore: false, nextOffset: offset };
      }
      throw new Error("\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0627\u062A \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.");
    }
    const rows = data ?? [];
    let items = await this.hydratePosts(client, rows, viewerId);
    if (query.tab === "active") {
      items = [...items].sort(
        (a, b) => b.likesCount + b.commentsCount * 2 - (a.likesCount + a.commentsCount * 2)
      );
    }
    const total = count ?? items.length;
    const nextOffset = offset + rows.length;
    const hasMore = nextOffset < total;
    return {
      items,
      total,
      hasMore,
      nextOffset
    };
  }
  async searchPosts(query, limit = 8, accessToken) {
    const safeTerm = query.trim().replace(/[,()%_*."\\]/g, " ").trim();
    if (!safeTerm) return [];
    const safeLimit = Math.min(Math.max(limit, 1), 20);
    const client = this.createUserClient(accessToken);
    const viewerId = await this.resolveCurrentUserId(client, accessToken);
    const { data, error } = await client.from("posts").select("*").is("deleted_at", null).eq("status", "published").or(`title.ilike.%${safeTerm}%,body_md.ilike.%${safeTerm}%`).order("created_at", { ascending: false }).limit(safeLimit);
    if (error) {
      if (isMissingRelationError(error)) {
        return [];
      }
      throw new Error("\u062A\u0639\u0630\u0631 \u0627\u0644\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0627\u062A.");
    }
    return this.hydratePosts(client, data ?? [], viewerId);
  }
  async getPostById(id, accessToken) {
    if (!isUuid(id)) return null;
    const client = this.createUserClient(accessToken);
    const viewerId = await this.resolveCurrentUserId(client, accessToken);
    const { data, error } = await client.from("posts").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
    if (error || !data) return null;
    const hydrated = await this.hydratePosts(client, [data], viewerId);
    return hydrated[0] ?? null;
  }
  async syncTagsForPost(client, postId, rawTags) {
    const cleanTags = Array.from(
      new Map(
        rawTags.map((t) => t.replace(/^#/, "").trim()).filter((t) => t.length >= 2).slice(0, 6).map((name) => [toTagSlug(name), name])
      ).entries()
    ).filter(([slug]) => slug.length >= 2);
    if (cleanTags.length === 0) return;
    const tagRows = cleanTags.map(([slug, name]) => ({ name, slug }));
    await client.from("tags").upsert(tagRows, { onConflict: "slug", ignoreDuplicates: true });
    const { data: resolvedTags } = await client.from("tags").select("id,slug").in(
      "slug",
      cleanTags.map(([slug]) => slug)
    );
    const tagIds = (resolvedTags ?? []).map((t) => ({
      post_id: postId,
      tag_id: t.id
    }));
    if (tagIds.length > 0) {
      await client.from("post_tags").upsert(tagIds, { onConflict: "post_id,tag_id", ignoreDuplicates: true });
    }
  }
  async createPost(payload, accessToken) {
    if (!accessToken) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0644\u0646\u0634\u0631 \u0641\u064A \u0627\u0644\u0645\u0646\u062A\u062F\u0649.");
    }
    const client = this.createUserClient(accessToken);
    const authorId = await this.resolveCurrentUserId(client, accessToken);
    if (!authorId) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645.");
    }
    const defaultCategories = {
      idea: { ar: "\u0645\u0634\u0627\u0631\u0643\u0629 \u0645\u062C\u062A\u0645\u0639\u064A\u0629", en: "Community Post" },
      discussion: { ar: "\u0646\u0642\u0627\u0634 \u0645\u0641\u062A\u0648\u062D", en: "Discussion" },
      question: { ar: "\u0633\u0624\u0627\u0644 \u062A\u0642\u0646\u064A", en: "Tech Question" },
      problem: { ar: "\u0645\u0634\u0643\u0644\u0629 \u0628\u0631\u0645\u062C\u064A\u0629", en: "Troubleshooting" }
    };
    const { data, error } = await client.from("posts").insert({
      author_id: authorId,
      type: payload.type,
      title: payload.title,
      body_md: payload.bodyMd,
      status: payload.status ?? "published",
      environment_stack: payload.environmentStack ?? null,
      question_status: payload.type === "question" || payload.type === "problem" ? "open" : null,
      discussion_stance: payload.discussionStance ?? null,
      category_ar: payload.categoryAr ?? defaultCategories[payload.type].ar,
      category_en: payload.categoryEn ?? defaultCategories[payload.type].en
    }).select("*").single();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.");
    }
    const createdRow = data;
    if (payload.tags && payload.tags.length > 0) {
      await this.syncTagsForPost(client, createdRow.id, payload.tags);
    }
    const hydrated = await this.hydratePosts(client, [createdRow], authorId);
    return hydrated[0];
  }
  async updatePost(id, payload, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    if (!isUuid(id)) {
      throw new Error("\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
    }
    const client = this.createUserClient(accessToken);
    const viewerId = await this.resolveCurrentUserId(client, accessToken);
    if (!viewerId) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    const patch = {};
    if (payload.title !== void 0) patch.title = payload.title;
    if (payload.bodyMd !== void 0) patch.body_md = payload.bodyMd;
    if (payload.status !== void 0) patch.status = payload.status;
    if (payload.questionStatus !== void 0) patch.question_status = payload.questionStatus;
    if (payload.environmentStack !== void 0) patch.environment_stack = payload.environmentStack;
    const { data, error } = await client.from("posts").update(patch).eq("id", id).is("deleted_at", null).select("*").maybeSingle();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0623\u0648 \u0623\u0646\u0643 \u0644\u0627 \u062A\u0645\u0644\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u062A\u0639\u062F\u064A\u0644.");
    }
    if (payload.tags) {
      await client.from("post_tags").delete().eq("post_id", id);
      await this.syncTagsForPost(client, id, payload.tags);
    }
    const hydrated = await this.hydratePosts(client, [data], viewerId);
    return hydrated[0];
  }
  async deletePost(id, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    if (!isUuid(id)) {
      return false;
    }
    const client = this.createUserClient(accessToken);
    const { count, error } = await client.from("posts").update({ deleted_at: (/* @__PURE__ */ new Date()).toISOString() }, { count: "exact" }).eq("id", id).is("deleted_at", null);
    return !error && (count ?? 0) > 0;
  }
};

// src/layers/12-data-adapters/server/SupabaseCommentRepository.ts
import { createClient as createClient8 } from "@supabase/supabase-js";
var UUID_REGEX3 = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function isUuid2(value) {
  return UUID_REGEX3.test(value);
}
function isMissingRelationError2(error) {
  if (!error) return false;
  return error.code === "PGRST205" || error.code === "42P01" || Boolean(error.message?.includes("Could not find the table"));
}
var SupabaseCommentRepository = class {
  constructor(config) {
    this.url = config.url;
    this.anonKey = config.anonKey;
  }
  createUserClient(accessToken) {
    return createClient8(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : void 0
    });
  }
  async hydrateComments(client, rows, viewerId) {
    if (rows.length === 0) return [];
    const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
    const commentIds = rows.map((r) => r.id);
    const [profilesRes, reactionsRes] = await Promise.all([
      client.from("profiles").select("id,display_name,username,avatar_url,role").in("id", authorIds),
      client.from("reactions").select("target_id,profile_id").eq("target_type", "comment").eq("kind", "like").in("target_id", commentIds)
    ]);
    const authorMap = /* @__PURE__ */ new Map();
    for (const p of profilesRes.data ?? []) {
      authorMap.set(p.id, {
        id: p.id,
        displayName: p.display_name || p.username || "\u0645\u0637\u0648\u0631 \u0641\u064A \u0627\u0644\u0645\u062C\u062A\u0645\u0639",
        username: p.username || "developer",
        avatarUrl: p.avatar_url && /^https?:\/\//i.test(p.avatar_url) ? p.avatar_url : void 0,
        roleTitleAr: p.role === "admin" ? "\u0645\u062F\u064A\u0631 \u0627\u0644\u0645\u0646\u0635\u0629" : p.role === "moderator" ? "\u0645\u0634\u0631\u0641 \u062A\u0642\u0646\u064A" : "\u0645\u0637\u0648\u0631 \u0628\u0631\u0645\u062C\u064A\u0627\u062A",
        roleTitleEn: p.role === "admin" ? "Platform Admin" : p.role === "moderator" ? "Moderator" : "Software Developer"
      });
    }
    const likesMap = /* @__PURE__ */ new Map();
    const likedByMeSet = /* @__PURE__ */ new Set();
    for (const r of reactionsRes.data ?? []) {
      likesMap.set(r.target_id, (likesMap.get(r.target_id) ?? 0) + 1);
      if (viewerId && r.profile_id === viewerId) {
        likedByMeSet.add(r.target_id);
      }
    }
    return rows.map((row) => ({
      id: row.id,
      postId: row.post_id,
      authorId: row.author_id,
      bodyMd: row.body_md,
      isAcceptedAnswer: Boolean(row.is_accepted_answer),
      likesCount: likesMap.get(row.id) ?? 0,
      likedByMe: likedByMeSet.has(row.id),
      author: authorMap.get(row.author_id),
      createdAt: row.created_at,
      deletedAt: row.deleted_at
    }));
  }
  async listCommentsByPostId(postId, accessToken) {
    if (!isUuid2(postId)) {
      return [];
    }
    const client = this.createUserClient(accessToken);
    let viewerId = null;
    if (accessToken) {
      const { data: userData } = await client.auth.getUser(accessToken);
      viewerId = userData.user?.id ?? null;
    }
    const { data, error } = await client.from("comments").select("*").eq("post_id", postId).is("deleted_at", null).order("created_at", { ascending: true });
    if (error) {
      if (isMissingRelationError2(error)) return [];
      throw new Error("\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u062A\u0639\u0644\u064A\u0642\u0627\u062A.");
    }
    return this.hydrateComments(client, data ?? [], viewerId);
  }
  async createComment(postId, payload, accessToken) {
    if (!accessToken) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0625\u0636\u0627\u0641\u0629 \u062A\u0639\u0644\u064A\u0642.");
    }
    if (!isUuid2(postId)) {
      throw new Error("\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0644\u0644\u062A\u0639\u0644\u064A\u0642 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.");
    }
    const client = this.createUserClient(accessToken);
    const { data: userData } = await client.auth.getUser(accessToken);
    const authorId = userData.user?.id;
    if (!authorId) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645.");
    }
    const { data, error } = await client.from("comments").insert({
      post_id: postId,
      author_id: authorId,
      body_md: payload.bodyMd
    }).select("*").single();
    if (error || !data) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u062A\u0639\u0644\u064A\u0642.");
    }
    const hydrated = await this.hydrateComments(client, [data], authorId);
    return hydrated[0];
  }
  async deleteComment(commentId, accessToken) {
    if (!accessToken) {
      throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    }
    if (!isUuid2(commentId)) {
      return false;
    }
    const client = this.createUserClient(accessToken);
    const { count, error } = await client.from("comments").update({ deleted_at: (/* @__PURE__ */ new Date()).toISOString() }, { count: "exact" }).eq("id", commentId).is("deleted_at", null);
    return !error && (count ?? 0) > 0;
  }
};

// src/layers/12-data-adapters/server/SupabaseReactionRepository.ts
import { createClient as createClient9 } from "@supabase/supabase-js";
var UUID_REGEX4 = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
var SupabaseReactionRepository = class {
  constructor(config) {
    this.url = config.url;
    this.anonKey = config.anonKey;
  }
  createUserClient(accessToken) {
    return createClient9(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : void 0
    });
  }
  async resolveUserId(client, accessToken) {
    if (!accessToken) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062A\u0641\u0627\u0639\u0644.");
    }
    const { data } = await client.auth.getUser(accessToken);
    const userId = data.user?.id;
    if (!userId) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645.");
    }
    return userId;
  }
  async addReaction(payload, accessToken) {
    if (!UUID_REGEX4.test(payload.targetId)) {
      throw new Error("\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0639\u0646\u0635\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062A\u0641\u0627\u0639\u0644.");
    }
    const client = this.createUserClient(accessToken);
    const userId = await this.resolveUserId(client, accessToken);
    const { error } = await client.from("reactions").upsert(
      {
        profile_id: userId,
        target_type: payload.targetType,
        target_id: payload.targetId,
        kind: payload.kind
      },
      { onConflict: "profile_id,target_type,target_id,kind", ignoreDuplicates: true }
    );
    if (error) {
      throw new Error("\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u062A\u0641\u0627\u0639\u0644.");
    }
    return {
      active: true,
      targetType: payload.targetType,
      targetId: payload.targetId,
      kind: payload.kind
    };
  }
  async removeReaction(payload, accessToken) {
    if (!UUID_REGEX4.test(payload.targetId)) {
      throw new Error("\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0639\u0646\u0635\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0644\u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u0627\u0639\u0644.");
    }
    const client = this.createUserClient(accessToken);
    const userId = await this.resolveUserId(client, accessToken);
    const { error } = await client.from("reactions").delete().eq("profile_id", userId).eq("target_type", payload.targetType).eq("target_id", payload.targetId).eq("kind", payload.kind);
    if (error) {
      throw new Error("\u062A\u0639\u0630\u0631 \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u0627\u0639\u0644.");
    }
    return {
      active: false,
      targetType: payload.targetType,
      targetId: payload.targetId,
      kind: payload.kind
    };
  }
  async toggleReaction(payload, accessToken) {
    if (!UUID_REGEX4.test(payload.targetId)) {
      throw new Error("\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0639\u0646\u0635\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
    }
    const client = this.createUserClient(accessToken);
    const userId = await this.resolveUserId(client, accessToken);
    const { data } = await client.from("reactions").select("id").eq("profile_id", userId).eq("target_type", payload.targetType).eq("target_id", payload.targetId).eq("kind", payload.kind).maybeSingle();
    if (data) {
      return this.removeReaction(payload, accessToken);
    }
    return this.addReaction(payload, accessToken);
  }
  async listUserReactionIds(kind, accessToken) {
    if (!accessToken) return [];
    const client = this.createUserClient(accessToken);
    const { data: userData } = await client.auth.getUser(accessToken);
    const userId = userData.user?.id;
    if (!userId) return [];
    const { data } = await client.from("reactions").select("target_id").eq("profile_id", userId).eq("kind", kind);
    return (data ?? []).map((r) => r.target_id);
  }
};

// src/layers/12-data-adapters/server/InMemoryDemoForumRepository.ts
var InMemoryDemoForumRepository = class {
  constructor(authAdapter) {
    this.posts = [];
    this.comments = [];
    this.reactions = [];
    this.authAdapter = authAdapter;
    const memberMap = new Map(DEMO_COMMUNITY_SNAPSHOT.members.map((m) => [m.id, m]));
    for (const seedPost of DEMO_COMMUNITY_SNAPSHOT.posts) {
      const member = memberMap.get(seedPost.authorId);
      this.posts.push({
        id: seedPost.id,
        authorId: seedPost.authorId,
        type: mapPostKindToDbType(seedPost.kind),
        title: seedPost.title,
        bodyMd: seedPost.body,
        status: "published",
        tags: [...seedPost.tags],
        likesCount: seedPost.likesCount,
        commentsCount: seedPost.commentsCount,
        likedByMe: false,
        bookmarkedByMe: false,
        environmentStack: seedPost.environmentStack,
        questionStatus: seedPost.questionStatus,
        discussionStance: seedPost.discussionStanceAr,
        categoryAr: seedPost.categoryAr,
        categoryEn: seedPost.categoryEn,
        author: member ? {
          id: member.id,
          displayName: member.nameAr,
          username: member.handle,
          roleTitleAr: member.roleTitleAr,
          roleTitleEn: member.roleTitleEn
        } : void 0,
        createdAt: seedPost.createdAtIso,
        updatedAt: seedPost.createdAtIso,
        deletedAt: null
      });
    }
    for (const seedComment of DEMO_COMMUNITY_SNAPSHOT.comments) {
      this.comments.push({
        id: seedComment.id,
        postId: seedComment.postId,
        authorId: seedComment.authorId,
        bodyMd: seedComment.body,
        isAcceptedAnswer: Boolean(seedComment.isAcceptedAnswer),
        likesCount: 0,
        likedByMe: false,
        author: {
          id: seedComment.authorId,
          displayName: seedComment.authorName,
          username: seedComment.authorId,
          roleTitleAr: seedComment.authorRole,
          roleTitleEn: seedComment.authorRole
        },
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        deletedAt: null
      });
    }
  }
  async resolveViewerId(accessToken) {
    if (!accessToken) return null;
    const user = await this.authAdapter.getCurrentUser(accessToken);
    return user?.id ?? null;
  }
  withLiveCounts(post, viewerId) {
    const baseLikes = DEMO_COMMUNITY_SNAPSHOT.posts.find((p) => p.id === post.id)?.likesCount ?? 0;
    const extraLikes = this.reactions.filter(
      (r) => r.targetType === "post" && r.targetId === post.id && r.kind === "like"
    ).length;
    const activeComments = this.comments.filter(
      (c) => c.postId === post.id && c.deletedAt === null
    ).length;
    const seedCommentCount = DEMO_COMMUNITY_SNAPSHOT.comments.filter(
      (c) => c.postId === post.id
    ).length;
    const baseComments = Math.max(
      DEMO_COMMUNITY_SNAPSHOT.posts.find((p) => p.id === post.id)?.commentsCount ?? 0,
      seedCommentCount
    );
    const likedByMe = Boolean(
      viewerId && this.reactions.some(
        (r) => r.profileId === viewerId && r.targetType === "post" && r.targetId === post.id && r.kind === "like"
      )
    );
    const bookmarkedByMe = Boolean(
      viewerId && this.reactions.some(
        (r) => r.profileId === viewerId && r.targetType === "post" && r.targetId === post.id && r.kind === "bookmark"
      )
    );
    return {
      ...post,
      likesCount: baseLikes + extraLikes,
      commentsCount: Math.max(baseComments, activeComments),
      likedByMe,
      bookmarkedByMe
    };
  }
  async listPosts(query = {}, accessToken) {
    const viewerId = await this.resolveViewerId(accessToken);
    const limit = Math.min(Math.max(query.limit ?? 10, 1), 50);
    const offset = Math.max(query.offset ?? 0, 0);
    let list = this.posts.filter((p) => p.deletedAt === null && p.status === "published").map((p) => this.withLiveCounts(p, viewerId));
    if (query.type) {
      list = list.filter((p) => p.type === query.type);
    }
    if (query.search?.trim()) {
      const needle = query.search.trim().toLowerCase();
      list = list.filter(
        (p) => p.title.toLowerCase().includes(needle) || p.bodyMd.toLowerCase().includes(needle) || p.tags.some((t) => t.toLowerCase().includes(needle))
      );
    }
    if (query.tag?.trim()) {
      const tagNeedle = query.tag.trim().toLowerCase();
      list = list.filter((p) => p.tags.some((t) => t.toLowerCase() === tagNeedle));
    }
    if (query.tab === "active") {
      list.sort(
        (a, b) => b.likesCount + b.commentsCount * 2 - (a.likesCount + a.commentsCount * 2)
      );
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    const items = list.slice(offset, offset + limit);
    const nextOffset = offset + items.length;
    return {
      items,
      total: list.length,
      hasMore: nextOffset < list.length,
      nextOffset
    };
  }
  async searchPosts(query, limit = 8, accessToken) {
    const res = await this.listPosts(
      { search: query, limit: Math.min(Math.max(limit, 1), 20), offset: 0 },
      accessToken
    );
    return res.items;
  }
  async getPostById(id, accessToken) {
    const viewerId = await this.resolveViewerId(accessToken);
    const found = this.posts.find((p) => p.id === id && p.deletedAt === null);
    return found ? this.withLiveCounts(found, viewerId) : null;
  }
  async createPost(payload, accessToken) {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0644\u0646\u0634\u0631 \u0641\u064A \u0627\u0644\u0645\u0646\u062A\u062F\u0649.");
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const created = {
      id: `demo-post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: user.id,
      type: payload.type,
      title: payload.title,
      bodyMd: payload.bodyMd,
      status: payload.status ?? "published",
      tags: payload.tags && payload.tags.length > 0 ? payload.tags : ["\u062A\u0642\u0646\u064A\u0629", "\u0627\u0644\u064A\u0645\u0646"],
      likesCount: 0,
      commentsCount: 0,
      likedByMe: false,
      bookmarkedByMe: false,
      environmentStack: payload.environmentStack,
      questionStatus: payload.type === "question" || payload.type === "problem" ? "open" : void 0,
      discussionStance: payload.discussionStance,
      categoryAr: payload.categoryAr ?? "\u0645\u0634\u0627\u0631\u0643\u0629 \u0645\u062C\u062A\u0645\u0639\u064A\u0629",
      categoryEn: payload.categoryEn ?? "Community Post",
      author: {
        id: user.id,
        displayName: user.displayName,
        username: user.username,
        roleTitleAr: user.role === "admin" ? "\u0645\u062F\u064A\u0631 \u0627\u0644\u0645\u0646\u0635\u0629" : "\u0645\u0637\u0648\u0631 \u0628\u0631\u0645\u062C\u064A\u0627\u062A",
        roleTitleEn: user.role === "admin" ? "Platform Admin" : "Developer"
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null
    };
    this.posts.unshift(created);
    return created;
  }
  async updatePost(id, payload, accessToken) {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    const idx = this.posts.findIndex((p) => p.id === id && p.deletedAt === null);
    if (idx === -1) throw new Error("\u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
    const existing = this.posts[idx];
    const isStaff = user.isAdmin || user.role === "moderator" || user.role === "admin";
    if (existing.authorId !== user.id && !isStaff) {
      throw new Error("403 Forbidden: \u0644\u0627 \u062A\u0645\u0644\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 \u062A\u0639\u062F\u064A\u0644 \u0647\u0630\u0627 \u0627\u0644\u0645\u0646\u0634\u0648\u0631.");
    }
    const updated = {
      ...existing,
      ...payload.title !== void 0 ? { title: payload.title } : {},
      ...payload.bodyMd !== void 0 ? { bodyMd: payload.bodyMd } : {},
      ...payload.status !== void 0 ? { status: payload.status } : {},
      ...payload.questionStatus !== void 0 ? { questionStatus: payload.questionStatus } : {},
      ...payload.tags !== void 0 ? { tags: payload.tags } : {},
      ...payload.environmentStack !== void 0 ? { environmentStack: payload.environmentStack } : {},
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.posts[idx] = updated;
    return this.withLiveCounts(updated, user.id);
  }
  async deletePost(id, accessToken) {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    const idx = this.posts.findIndex((p) => p.id === id && p.deletedAt === null);
    if (idx === -1) return false;
    const existing = this.posts[idx];
    if (existing.authorId !== user.id && !user.isAdmin && user.role !== "admin") {
      throw new Error("403 Forbidden: \u0644\u0627 \u062A\u0645\u0644\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u0645\u0646\u0634\u0648\u0631.");
    }
    this.posts[idx] = { ...existing, deletedAt: (/* @__PURE__ */ new Date()).toISOString() };
    return true;
  }
  async listCommentsByPostId(postId, accessToken) {
    const viewerId = await this.resolveViewerId(accessToken);
    return this.comments.filter((c) => c.postId === postId && c.deletedAt === null).map((c) => ({
      ...c,
      likesCount: this.reactions.filter(
        (r) => r.targetType === "comment" && r.targetId === c.id && r.kind === "like"
      ).length,
      likedByMe: Boolean(
        viewerId && this.reactions.some(
          (r) => r.profileId === viewerId && r.targetType === "comment" && r.targetId === c.id && r.kind === "like"
        )
      )
    }));
  }
  async createComment(postId, payload, accessToken) {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0625\u0636\u0627\u0641\u0629 \u062A\u0639\u0644\u064A\u0642.");
    }
    const postExists = this.posts.some((p) => p.id === postId && p.deletedAt === null);
    if (!postExists) {
      throw new Error("\u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
    }
    const created = {
      id: `demo-comment-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      postId,
      authorId: user.id,
      bodyMd: payload.bodyMd,
      isAcceptedAnswer: false,
      likesCount: 0,
      likedByMe: false,
      author: {
        id: user.id,
        displayName: user.displayName,
        username: user.username,
        roleTitleAr: "\u0645\u0637\u0648\u0631 \u0628\u0631\u0645\u062C\u064A\u0627\u062A",
        roleTitleEn: "Developer"
      },
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      deletedAt: null
    };
    this.comments.push(created);
    return created;
  }
  async deleteComment(commentId, accessToken) {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) throw new Error("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D");
    const idx = this.comments.findIndex((c) => c.id === commentId && c.deletedAt === null);
    if (idx === -1) return false;
    if (this.comments[idx].authorId !== user.id) {
      throw new Error("403 Forbidden: \u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u062A\u0639\u0644\u064A\u0642 \u0645\u0633\u062A\u062E\u062F\u0645 \u0622\u062E\u0631.");
    }
    this.comments[idx] = { ...this.comments[idx], deletedAt: (/* @__PURE__ */ new Date()).toISOString() };
    return true;
  }
  async addReaction(payload, accessToken) {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062A\u0641\u0627\u0639\u0644.");
    }
    const exists = this.reactions.some(
      (r) => r.profileId === user.id && r.targetType === payload.targetType && r.targetId === payload.targetId && r.kind === payload.kind
    );
    if (!exists) {
      this.reactions.push({
        profileId: user.id,
        targetType: payload.targetType,
        targetId: payload.targetId,
        kind: payload.kind
      });
    }
    return {
      active: true,
      targetType: payload.targetType,
      targetId: payload.targetId,
      kind: payload.kind
    };
  }
  async removeReaction(payload, accessToken) {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u0627\u0639\u0644.");
    }
    const idx = this.reactions.findIndex(
      (r) => r.profileId === user.id && r.targetType === payload.targetType && r.targetId === payload.targetId && r.kind === payload.kind
    );
    if (idx !== -1) {
      this.reactions.splice(idx, 1);
    }
    return {
      active: false,
      targetType: payload.targetType,
      targetId: payload.targetId,
      kind: payload.kind
    };
  }
};

// src/layers/09-business-rules/searchRules.ts
function countUnreadNotifications(items) {
  let count = 0;
  for (const item of items) {
    if (!item.readAt && item.isRead !== true) count += 1;
  }
  return count;
}
function filterNotifications(items, filter) {
  if (filter === "unread") {
    return items.filter((item) => item.readAt === null && item.isRead !== true);
  }
  if (filter === "mentions") {
    return items.filter((item) => item.type === "mention");
  }
  if (filter === "comments") {
    return items.filter((item) => item.type === "comment" || item.type === "reply");
  }
  return items;
}

// src/layers/07-application/authUseCases.ts
var AuthUseCases = class {
  constructor(deps) {
    this.auth = deps.authContract;
    this.auditLogger = deps.auditLogger;
  }
  async register(input) {
    const parsed = registerSchema.safeParse({
      email: input.email,
      password: input.password,
      username: normalizeUsername(input.username),
      displayName: input.displayName
    });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    const result = await this.auth.register({
      ...parsed.data,
      appUrl: input.appUrl
    });
    await this.auditLogger?.recordEvent({
      actorId: result.user.id,
      action: "auth.register",
      targetType: "user",
      targetId: result.user.id
    });
    return result;
  }
  async login(input) {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error("\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629");
    }
    const session = await this.auth.login(parsed.data);
    await this.auditLogger?.recordEvent({
      actorId: session.user.id,
      action: "auth.login",
      targetType: "user",
      targetId: session.user.id
    });
    return session;
  }
  async refreshSession(refreshToken) {
    return this.auth.refreshSession(refreshToken);
  }
  async getCurrentUser(accessToken) {
    return this.auth.getCurrentUser(accessToken);
  }
  async logout(accessToken) {
    await this.auth.logout(accessToken);
  }
  async requestPasswordReset(email, appUrl) {
    const parsed = resetRequestSchema.safeParse({ email });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D");
    }
    return this.auth.requestPasswordReset(parsed.data.email, appUrl);
  }
  async confirmPasswordReset(token, newPassword, accessToken) {
    const parsed = resetConfirmSchema.safeParse({ token, accessToken, password: newPassword });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0639\u064A\u064A\u0646 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    await this.auth.confirmPasswordReset(
      parsed.data.token,
      parsed.data.password,
      parsed.data.accessToken
    );
  }
  async verifyEmail(token, type) {
    const parsed = verifyEmailSchema.safeParse({ token, type });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0637\u0644\u0648\u0628");
    }
    return this.auth.verifyEmail(parsed.data.token, parsed.data.type);
  }
  async resendVerification(email, appUrl) {
    const parsed = resetRequestSchema.safeParse({ email });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D");
    }
    if (!this.auth.resendVerification) {
      return {
        message: "\u0625\u0630\u0627 \u0643\u0627\u0646 \u0627\u0644\u062D\u0633\u0627\u0628 \u063A\u064A\u0631 \u0645\u0641\u0639\u0651\u0644 \u0628\u0639\u062F\u060C \u0641\u0633\u064A\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0631\u0627\u0628\u0637 \u0627\u0644\u062A\u0623\u0643\u064A\u062F \u0625\u0644\u0649 \u0628\u0631\u064A\u062F\u0643 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A."
      };
    }
    return this.auth.resendVerification(parsed.data.email, appUrl);
  }
  async establishSessionFromTokens(accessToken, refreshToken) {
    if (!this.auth.establishSessionFromTokens) {
      throw new Error("\u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u062C\u0644\u0633\u0629 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0648\u0636\u0639");
    }
    return this.auth.establishSessionFromTokens(accessToken, refreshToken);
  }
  async completeOAuthHandoff(handoffToken) {
    if (!this.auth.completeOAuthHandoff) {
      throw new Error("\u062A\u0633\u0644\u064A\u0645 \u062C\u0644\u0633\u0629 \u0627\u0644\u0645\u0635\u0627\u062F\u0642\u0629 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0648\u0636\u0639");
    }
    const session = await this.auth.completeOAuthHandoff(handoffToken);
    await this.auditLogger?.recordEvent({
      actorId: session.user.id,
      action: "auth.oauth_handoff",
      targetType: "user",
      targetId: session.user.id
    });
    return session;
  }
  async changePassword(currentPassword, newPassword, accessToken) {
    if (!this.auth.changePassword) {
      throw new Error("\u062A\u063A\u064A\u064A\u0631 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0648\u0636\u0639");
    }
    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0645\u0633\u062A\u0648\u0641\u064A\u0629 \u0644\u0644\u0634\u0631\u0648\u0637");
    }
    await this.auth.changePassword(
      parsed.data.currentPassword,
      parsed.data.newPassword,
      accessToken
    );
  }
  async changeEmail(newEmail, accessToken) {
    if (!this.auth.changeEmail) {
      throw new Error("\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0648\u0636\u0639");
    }
    const parsed = changeEmailSchema.safeParse({ newEmail });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D");
    }
    return this.auth.changeEmail(parsed.data.newEmail, accessToken);
  }
  async listActiveSessions(accessToken) {
    if (!this.auth.listActiveSessions) return [];
    return this.auth.listActiveSessions(accessToken);
  }
  async revokeSession(sessionId, accessToken) {
    if (!this.auth.revokeSession) return;
    await this.auth.revokeSession(sessionId, accessToken);
  }
  async softDeleteAccount(accessToken) {
    if (!this.auth.softDeleteAccount) {
      throw new Error("\u062D\u0630\u0641 \u0627\u0644\u062D\u0633\u0627\u0628 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0648\u0636\u0639");
    }
    await this.auth.softDeleteAccount(accessToken);
  }
};

// src/layers/07-application/profileUseCases.ts
var ProfileUseCases = class {
  constructor(deps) {
    this.profiles = deps.profileRepository;
    this.bioDrafts = deps.bioDraftStorage;
    this.auditLogger = deps.auditLogger;
  }
  async getPublicProfile(username, accessToken) {
    const cleaned = username.trim().toLowerCase();
    if (!cleaned) return null;
    return this.profiles.getByUsername(cleaned, accessToken);
  }
  async getProfileById(userId, accessToken) {
    if (!userId) return null;
    return this.profiles.getById(userId, accessToken);
  }
  async searchProfiles(query, limit = 6, accessToken) {
    const cleaned = query.trim();
    if (!cleaned || !this.profiles.searchProfiles) return [];
    return this.profiles.searchProfiles(cleaned, limit, accessToken);
  }
  async listPublicProfiles(limit = 24, offset = 0, accessToken) {
    if (!this.profiles.listPublicProfiles) return [];
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const safeOffset = Math.max(offset, 0);
    return this.profiles.listPublicProfiles(safeLimit, safeOffset, accessToken);
  }
  async updateProfile(userId, payload, accessToken) {
    const parsed = profileUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    const updated = await this.profiles.updateProfile(userId, parsed.data, accessToken);
    this.bioDrafts.clearBioDraft();
    await this.auditLogger?.recordEvent({
      actorId: userId,
      action: "profile.update",
      targetType: "profile",
      targetId: userId
    });
    return updated;
  }
  async uploadAvatar(userId, payload, accessToken) {
    if (!this.profiles.uploadAvatarBinary) {
      throw new Error("\u0631\u0641\u0639 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u0627\u064B");
    }
    const detectedMime = detectImageMimeFromMagicBytes(payload.bytes);
    if (!detectedMime) {
      throw new Error("\u0635\u064A\u063A\u0629 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629. \u064A\u0631\u062C\u0649 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0635\u0648\u0631\u0629 JPEG \u0623\u0648 PNG \u0623\u0648 WebP \u062D\u0642\u064A\u0642\u064A\u0629.");
    }
    const metaCheck = validateAvatarFileMeta(payload.bytes.byteLength, detectedMime);
    if (!metaCheck.ok) {
      throw new Error(metaCheck.error ?? "\u062D\u062C\u0645 \u0623\u0648 \u0646\u0648\u0639 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D");
    }
    const result = await this.profiles.uploadAvatarBinary(
      userId,
      { ...payload, mimeType: detectedMime },
      accessToken
    );
    await this.auditLogger?.recordEvent({
      actorId: userId,
      action: "profile.avatar_upload",
      targetType: "profile",
      targetId: userId
    });
    return result;
  }
  loadOfflineBioDraft() {
    return this.bioDrafts.loadBioDraft();
  }
  saveOfflineBioDraft(bio) {
    this.bioDrafts.saveBioDraft(bio);
  }
  clearOfflineBioDraft() {
    this.bioDrafts.clearBioDraft();
  }
};

// src/layers/07-application/notificationUseCases.ts
var NotificationUseCases = class {
  constructor(deps) {
    this.repository = deps.repository;
    this.auditLogger = deps.auditLogger;
  }
  async listNotifications(userId, accessToken) {
    const items = await this.repository.listForUser(userId, accessToken);
    return {
      items,
      unreadCount: countUnreadNotifications(items)
    };
  }
  async markAsRead(userId, notificationId, accessToken) {
    const parsed = notificationIdSchema.safeParse(notificationId);
    if (!parsed.success) {
      throw new Error("\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D");
    }
    return this.repository.markAsRead(userId, parsed.data, accessToken);
  }
  async markAllAsRead(userId, accessToken) {
    return this.repository.markAllAsRead(userId, accessToken);
  }
  async createNotification(actor, input, accessToken) {
    const parsed = createNotificationSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    const created = await this.repository.createNotification(actor, parsed.data, accessToken);
    if (this.auditLogger) {
      await this.auditLogger.recordEvent({
        actorId: actor.id,
        action: `notification.create.${parsed.data.type}`,
        targetType: parsed.data.targetType
      });
    }
    return created;
  }
  filterItems(items, filter) {
    return filterNotifications(items, filter);
  }
  countUnread(items) {
    return countUnreadNotifications(items);
  }
};

// src/layers/07-application/stacksUseCases.ts
var StacksUseCases = class {
  constructor(deps) {
    this.stacksRepository = deps.stacksRepository;
    this.challengeRepository = deps.challengeRepository;
    this.guestCache = deps.guestCache;
  }
  async listStacks(accessToken) {
    try {
      const items = await this.stacksRepository.listStacks(accessToken);
      if (this.guestCache && items.length > 0) {
        this.guestCache.saveStacks(items);
      }
      return { items, source: "supabase" };
    } catch {
      const cached = this.guestCache ? this.guestCache.loadStacks() : [];
      return { items: cached, source: "local" };
    }
  }
  async createStack(input, opts) {
    const parsed = stackCreateSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0628\u064A\u0626\u0629 \u0627\u0644\u0639\u0645\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    if (opts?.authenticated === false) {
      const localItem = {
        id: `local-stack-${Date.now()}`,
        title: parsed.data.title,
        category: parsed.data.category,
        description: parsed.data.description,
        tools: parsed.data.tools,
        config: parsed.data.config,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      if (this.guestCache) {
        const existing = this.guestCache.loadStacks();
        this.guestCache.saveStacks([localItem, ...existing]);
      }
      return { item: localItem, source: "local" };
    }
    try {
      const created = await this.stacksRepository.createStack(parsed.data, opts?.accessToken);
      if (this.guestCache) {
        const existing = this.guestCache.loadStacks().filter((s) => s.id !== created.id);
        this.guestCache.saveStacks([created, ...existing]);
      }
      return { item: created, source: "supabase" };
    } catch (err) {
      if (this.guestCache) {
        const localItem = {
          id: `local-stack-${Date.now()}`,
          title: parsed.data.title,
          category: parsed.data.category,
          description: parsed.data.description,
          tools: parsed.data.tools,
          config: parsed.data.config,
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        const existing = this.guestCache.loadStacks();
        this.guestCache.saveStacks([localItem, ...existing]);
        return { item: localItem, source: "local" };
      }
      throw err;
    }
  }
  async deleteStack(id, opts) {
    const cleanId = id.trim();
    if (!cleanId) return { deleted: false, source: "local" };
    if (this.guestCache) {
      const existing = this.guestCache.loadStacks();
      this.guestCache.saveStacks(existing.filter((item) => item.id !== cleanId));
    }
    if (opts?.authenticated === false || cleanId.startsWith("local-stack-") || cleanId.startsWith("guest-stack-")) {
      return { deleted: true, source: "local" };
    }
    try {
      const ok = await this.stacksRepository.deleteStack(cleanId, opts?.accessToken);
      return { deleted: ok, source: "supabase" };
    } catch {
      return { deleted: true, source: "local" };
    }
  }
  async listChallengeProgress(accessToken) {
    try {
      const remote = await this.challengeRepository.listProgress(accessToken);
      if (this.guestCache) {
        const local = this.guestCache.loadChallengeProgress();
        const mergedMap = /* @__PURE__ */ new Map();
        for (const item of local) mergedMap.set(item.challengeId, item);
        for (const item of remote) mergedMap.set(item.challengeId, item);
        const merged = [...mergedMap.values()];
        this.guestCache.saveChallengeProgress(merged);
        return { items: merged, source: remote.length > 0 ? "supabase" : "local" };
      }
      return { items: remote, source: "supabase" };
    } catch {
      const cached = this.guestCache ? this.guestCache.loadChallengeProgress() : [];
      return { items: cached, source: "local" };
    }
  }
  async saveChallengeProgress(payload, opts) {
    const parsed = challengeProgressSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u062D\u062F\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    const fallbackRecord = {
      ...parsed.data,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const persistLocal = (rec) => {
      if (!this.guestCache) return;
      const existing = this.guestCache.loadChallengeProgress().filter((item) => item.challengeId !== rec.challengeId);
      this.guestCache.saveChallengeProgress([rec, ...existing]);
    };
    if (opts?.authenticated === false) {
      persistLocal(fallbackRecord);
      return { record: fallbackRecord, source: "local" };
    }
    try {
      const saved = await this.challengeRepository.saveProgress(parsed.data, opts?.accessToken);
      persistLocal(saved);
      return { record: saved, source: "supabase" };
    } catch {
      persistLocal(fallbackRecord);
      return { record: fallbackRecord, source: "local" };
    }
  }
};

// src/layers/07-application/adminUseCases.ts
var AdminUseCases = class {
  constructor(deps) {
    this.repo = deps.repository;
    this.auditLogger = deps.auditLogger;
  }
  async getStats() {
    return this.repo.getStats();
  }
  async listUsers(filter) {
    return this.repo.listUsers(filter);
  }
  async updateUserRole(actorId, targetUserId, role, meta) {
    const parsed = adminRoleUpdateSchema.safeParse({ userId: targetUserId, role });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    if (actorId === parsed.data.userId && parsed.data.role !== "admin") {
      throw new Error("\u0644\u0627 \u064A\u0645\u0643\u0646\u0643 \u0633\u062D\u0628 \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u0645\u062F\u064A\u0631 \u0645\u0646 \u062D\u0633\u0627\u0628\u0643 \u0627\u0644\u062D\u0627\u0644\u064A \u0644\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0646\u0638\u0627\u0645 \u0645\u0646 \u0627\u0644\u0625\u063A\u0644\u0627\u0642.");
    }
    const updated = await this.repo.updateUserRole(parsed.data.userId, parsed.data.role);
    await this.auditLogger?.recordEvent({
      actorId,
      action: "admin.role.update",
      targetType: "profile",
      targetId: parsed.data.userId,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: { role: parsed.data.role }
    });
    return updated;
  }
  async suspendUser(actorId, targetUserId, durationDays, reason, meta) {
    const parsed = adminSuspendSchema.safeParse({
      userId: targetUserId,
      durationDays,
      reason
    });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0625\u064A\u0642\u0627\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    if (actorId === parsed.data.userId && parsed.data.durationDays !== null) {
      throw new Error("\u0644\u0627 \u064A\u0645\u0643\u0646\u0643 \u062D\u0638\u0631 \u0623\u0648 \u0625\u064A\u0642\u0627\u0641 \u062D\u0633\u0627\u0628\u0643 \u0627\u0644\u062D\u0627\u0644\u064A.");
    }
    const suspendedUntil = parsed.data.durationDays !== null ? new Date(Date.now() + parsed.data.durationDays * 864e5).toISOString() : null;
    const updated = await this.repo.suspendUser(parsed.data.userId, suspendedUntil);
    await this.auditLogger?.recordEvent({
      actorId,
      action: suspendedUntil ? "admin.user.suspend" : "admin.user.unsuspend",
      targetType: "profile",
      targetId: parsed.data.userId,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: {
        durationDays: parsed.data.durationDays,
        reason: parsed.data.reason ?? null
      }
    });
    return updated;
  }
  async listReports(filter) {
    return this.repo.listReports(filter);
  }
  async submitReport(reporterId, payload, meta) {
    const parsed = reportCreateSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0628\u0644\u0627\u063A \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629");
    }
    const created = await this.repo.createReport(reporterId, parsed.data);
    await this.auditLogger?.recordEvent({
      actorId: reporterId,
      action: "report.create",
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: { reason: parsed.data.reason }
    });
    return created;
  }
  async resolveReport(actorId, payload, meta) {
    const parsed = reportResolutionSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0628\u0644\u0627\u063A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    const resolved = await this.repo.resolveReport(actorId, parsed.data);
    await this.auditLogger?.recordEvent({
      actorId,
      action: "report.resolve",
      targetType: "content_report",
      targetId: parsed.data.reportId,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: { status: parsed.data.status }
    });
    return resolved;
  }
  async listCuratedContent(includeDrafts = true) {
    return this.repo.listCuratedContent(includeDrafts);
  }
  async upsertCuratedContent(actorId, payload, meta) {
    const parsed = curatedContentSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0646\u0633\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629");
    }
    const saved = await this.repo.upsertCuratedContent(actorId, parsed.data);
    await this.auditLogger?.recordEvent({
      actorId,
      action: "content.upsert",
      targetType: "curated_content",
      targetId: saved.id,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: { kind: saved.kind, status: saved.status }
    });
    return saved;
  }
  async deleteCuratedContent(actorId, contentId, meta) {
    if (!contentId.trim()) {
      throw new Error("\u0645\u0639\u0631\u0641 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0645\u0637\u0644\u0648\u0628");
    }
    await this.repo.deleteCuratedContent(contentId.trim());
    await this.auditLogger?.recordEvent({
      actorId,
      action: "content.delete",
      targetType: "curated_content",
      targetId: contentId.trim(),
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent
    });
  }
  async listAuditLogs(limit = 50) {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
    return this.repo.listAuditLogs(safeLimit);
  }
};

// src/layers/07-application/forumUseCases.ts
var ForumUseCases = class {
  constructor(deps) {
    this.postRepository = deps.postRepository;
    this.commentRepository = deps.commentRepository;
    this.reactionRepository = deps.reactionRepository;
  }
  async listPosts(query = {}, accessToken) {
    return this.postRepository.listPosts(query, accessToken);
  }
  async searchPosts(query, limit = 6, accessToken) {
    const cleaned = query.trim();
    if (!cleaned) return [];
    if (this.postRepository.searchPosts) {
      return this.postRepository.searchPosts(cleaned, limit, accessToken);
    }
    const res = await this.postRepository.listPosts(
      { search: cleaned, limit, offset: 0 },
      accessToken
    );
    return res.items;
  }
  async getPostById(id, accessToken) {
    return this.postRepository.getPostById(id, accessToken);
  }
  async createPost(payload, accessToken) {
    return this.postRepository.createPost(payload, accessToken);
  }
  async updatePost(id, payload, accessToken) {
    return this.postRepository.updatePost(id, payload, accessToken);
  }
  async deletePost(id, accessToken) {
    return this.postRepository.deletePost(id, accessToken);
  }
  async listComments(postId, accessToken) {
    return this.commentRepository.listCommentsByPostId(postId, accessToken);
  }
  async createComment(postId, payload, accessToken) {
    return this.commentRepository.createComment(postId, payload, accessToken);
  }
  async deleteComment(commentId, accessToken) {
    return this.commentRepository.deleteComment(commentId, accessToken);
  }
  async addReaction(payload, accessToken) {
    return this.reactionRepository.addReaction(payload, accessToken);
  }
  async removeReaction(payload, accessToken) {
    return this.reactionRepository.removeReaction(payload, accessToken);
  }
};

// src/layers/01-device-platform/platformBridge.ts
var safeStorage = {
  getItem(key) {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(key, value);
    } catch {
    }
  },
  removeItem(key) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(key);
    } catch {
    }
  }
};

// src/layers/13-persistence/localBioDraftPersistence.ts
var BIO_DRAFT_KEY = "ydc_phase2_profile_bio_draft_v1";
var LocalStorageBioDraftAdapter = class {
  loadBioDraft() {
    const raw = safeStorage.getItem(BIO_DRAFT_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed.bio === "string") {
        return {
          bio: parsed.bio,
          updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : ""
        };
      }
      return null;
    } catch {
      return null;
    }
  }
  saveBioDraft(bio) {
    const payload = {
      bio,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    safeStorage.setItem(BIO_DRAFT_KEY, JSON.stringify(payload));
  }
  clearBioDraft() {
    safeStorage.removeItem(BIO_DRAFT_KEY);
  }
};

// src/serverCompositionRoot.ts
function resolveSupabaseServerCredentials() {
  const rawUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const url = rawUrl ? rawUrl.trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "") : void 0;
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_KEY)?.trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || anonKey)?.trim();
  const appUrl = (process.env.VITE_APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") || "http://localhost:3000").replace(/\/+$/, "");
  return { url, anonKey, serviceRoleKey, appUrl };
}
function createServerContainer() {
  const credentials = resolveSupabaseServerCredentials();
  const requestedMode = process.env.VITE_APP_MODE || process.env.NODE_ENV;
  const hasSupabase = Boolean(credentials.url && credentials.anonKey);
  if (hasSupabase) {
    try {
      const authContract = new SupabaseAuthAdapter({
        url: credentials.url,
        anonKey: credentials.anonKey,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey,
        appUrl: credentials.appUrl
      });
      const profileRepository = new SupabaseProfileRepository({
        url: credentials.url,
        anonKey: credentials.anonKey,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey
      });
      const auditLogger = new SupabaseAuditLogger({
        url: credentials.url,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey
      });
      const notificationRepository = new SupabaseNotificationRepository({
        url: credentials.url,
        anonKey: credentials.anonKey,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey
      });
      const stacksRepo = new SupabaseStacksRepository({
        url: credentials.url,
        anonKey: credentials.anonKey
      });
      const adminRepository = new SupabaseAdminRepository({
        url: credentials.url,
        anonKey: credentials.anonKey,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey
      });
      const postRepository = new SupabasePostRepository({
        url: credentials.url,
        anonKey: credentials.anonKey
      });
      const commentRepository = new SupabaseCommentRepository({
        url: credentials.url,
        anonKey: credentials.anonKey
      });
      const reactionRepository = new SupabaseReactionRepository({
        url: credentials.url,
        anonKey: credentials.anonKey
      });
      return {
        mode: "production",
        authContract,
        profileRepository,
        notificationRepository,
        stacksRepository: stacksRepo,
        challengeRepository: stacksRepo,
        adminRepository,
        postRepository,
        commentRepository,
        reactionRepository,
        auditLogger,
        authUseCases: new AuthUseCases({ authContract, auditLogger }),
        profileUseCases: new ProfileUseCases({
          profileRepository,
          bioDraftStorage: new LocalStorageBioDraftAdapter(),
          auditLogger
        }),
        notificationUseCases: new NotificationUseCases({
          repository: notificationRepository,
          auditLogger
        }),
        stacksUseCases: new StacksUseCases({
          stacksRepository: stacksRepo,
          challengeRepository: stacksRepo
        }),
        adminUseCases: new AdminUseCases({
          repository: adminRepository,
          auditLogger
        }),
        forumUseCases: new ForumUseCases({
          postRepository,
          commentRepository,
          reactionRepository
        })
      };
    } catch (err) {
      console.error(
        "[Server Boot Error] Failed to initialize Supabase adapters. Falling back to Demo mode to prevent 500 crash:",
        err
      );
    }
  } else if (requestedMode === "production") {
    console.warn(
      "[Server Boot Warning] Supabase credentials (SUPABASE_URL and SUPABASE_ANON_KEY) are not set. Starting in Demo mode to keep server functional."
    );
  }
  const demo = new InMemoryDemoAuthAdapter();
  const demoStacks = new InMemoryDemoStacksRepository();
  const demoAdmin = new InMemoryDemoAdminRepository(demo);
  const demoForum = new InMemoryDemoForumRepository(demo);
  return {
    mode: "demo",
    authContract: demo,
    profileRepository: demo,
    notificationRepository: demo,
    stacksRepository: demoStacks,
    challengeRepository: demoStacks,
    adminRepository: demoAdmin,
    postRepository: demoForum,
    commentRepository: demoForum,
    reactionRepository: demoForum,
    auditLogger: demo,
    authUseCases: new AuthUseCases({ authContract: demo, auditLogger: demo }),
    profileUseCases: new ProfileUseCases({
      profileRepository: demo,
      bioDraftStorage: new LocalStorageBioDraftAdapter(),
      auditLogger: demo
    }),
    notificationUseCases: new NotificationUseCases({
      repository: demo,
      auditLogger: demo
    }),
    stacksUseCases: new StacksUseCases({
      stacksRepository: demoStacks,
      challengeRepository: demoStacks
    }),
    adminUseCases: new AdminUseCases({
      repository: demoAdmin,
      auditLogger: demo
    }),
    forumUseCases: new ForumUseCases({
      postRepository: demoForum,
      commentRepository: demoForum,
      reactionRepository: demoForum
    }),
    demoAdapter: demo
  };
}

// src/apiApp.ts
dotenv.config();
var SESSION_COOKIE = "yd_session";
var REFRESH_COOKIE = "yd_refresh";
var OAUTH_PKCE_COOKIE = "yd_pkce_state";
var FALLBACK_PKCE_SECRET = crypto3.randomBytes(32).toString("hex");
function getIpHashSalt() {
  return process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "ydc_local_salt_v2";
}
function getPkceSigningSecret() {
  return process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || FALLBACK_PKCE_SECRET;
}
function isHttpsRequest(req) {
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "").split(",")[0]?.trim().toLowerCase();
  return req.secure || forwardedProto === "https";
}
function hashIp(ip) {
  return crypto3.createHash("sha256").update(`${getIpHashSalt()}:${ip || "unknown"}`).digest("hex").slice(0, 32);
}
function isLocalHostHeader(host) {
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}
function resolveAppUrl(req) {
  const forwardedHost = (req.get("x-forwarded-host") || req.get("host") || "").split(",")[0]?.trim();
  if (forwardedHost && !isLocalHostHeader(forwardedHost)) {
    const proto = isHttpsRequest(req) ? "https" : "http";
    return `${proto}://${forwardedHost}`;
  }
  const originHeader = req.get("origin");
  if (originHeader) {
    try {
      const originUrl = new URL(originHeader);
      if (originUrl.protocol === "https:" || isLocalHostHeader(originUrl.host)) {
        return originUrl.origin;
      }
    } catch {
    }
  }
  if (forwardedHost && isLocalHostHeader(forwardedHost) && !process.env.VERCEL) {
    const referer = req.get("referer") || "";
    if (referer.startsWith(`http://${forwardedHost}`) || referer.startsWith(`https://${forwardedHost}`)) {
      const proto = isHttpsRequest(req) ? "https" : "http";
      return `${proto}://${forwardedHost}`;
    }
  }
  if (process.env.VITE_APP_URL) {
    return process.env.VITE_APP_URL.replace(/\/+$/, "");
  }
  if (forwardedHost) {
    const proto = isHttpsRequest(req) ? "https" : "http";
    return `${proto}://${forwardedHost}`;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return `http://localhost:${process.env.PORT || 3e3}`;
}
function getOAuthHandoffKey() {
  return crypto3.createHash("sha256").update(`${getPkceSigningSecret()}:ydc_oauth_handoff_v1`).digest();
}
var consumedHandoffJtis = /* @__PURE__ */ new Map();
function encryptOAuthHandoffToken(accessToken, refreshToken) {
  const iv = crypto3.randomBytes(12);
  const cipher = crypto3.createCipheriv("aes-256-gcm", getOAuthHandoffKey(), iv);
  const payload = JSON.stringify({
    jti: crypto3.randomUUID(),
    accessToken,
    refreshToken,
    exp: Date.now() + 9e4
  });
  const encrypted = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}
function consumeOAuthHandoffToken(rawToken) {
  const parts = rawToken.split(".");
  if (parts.length !== 3) return null;
  const [ivB64, tagB64, dataB64] = parts;
  if (!ivB64 || !tagB64 || !dataB64) return null;
  try {
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const encrypted = Buffer.from(dataB64, "base64url");
    if (iv.length !== 12 || tag.length !== 16) return null;
    const decipher = crypto3.createDecipheriv("aes-256-gcm", getOAuthHandoffKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(decrypted);
    if (typeof parsed.jti !== "string" || typeof parsed.accessToken !== "string" || typeof parsed.refreshToken !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    const now = Date.now();
    for (const [k, exp] of consumedHandoffJtis.entries()) {
      if (exp <= now) {
        consumedHandoffJtis.delete(k);
      }
    }
    if (parsed.exp <= now || consumedHandoffJtis.has(parsed.jti)) {
      return null;
    }
    consumedHandoffJtis.set(parsed.jti, parsed.exp);
    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken
    };
  } catch {
    return null;
  }
}
function escapeJsonForInlineScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}
function renderOAuthPopupBridgeHtml(opts) {
  const safePayload = escapeJsonForInlineScript({
    type: opts.handoffToken ? "ydc-oauth-handoff" : "ydc-oauth-error",
    handoffToken: opts.handoffToken,
    reason: opts.errorReason
  });
  const isSuccess = Boolean(opts.handoffToken);
  const title = isSuccess ? "\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u0646\u062C\u0627\u062D" : "\u062A\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0645\u0635\u0627\u062F\u0642\u0629";
  const subtitle = isSuccess ? "\u062C\u0627\u0631\u064A \u0645\u0632\u0627\u0645\u0646\u0629 \u0627\u0644\u062C\u0644\u0633\u0629 \u0645\u0639 \u0646\u0627\u0641\u0630\u0629 \u0627\u0644\u0645\u0646\u0635\u0629 \u0648\u0625\u063A\u0644\u0627\u0642 \u0647\u0630\u0647 \u0627\u0644\u0646\u0627\u0641\u0630\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B..." : "\u064A\u0645\u0643\u0646\u0643 \u0625\u063A\u0644\u0627\u0642 \u0647\u0630\u0647 \u0627\u0644\u0646\u0627\u0641\u0630\u0629 \u0648\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B \u0645\u0646 \u0635\u0641\u062D\u0629 \u0627\u0644\u062F\u062E\u0648\u0644.";
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} | Yemen Devs</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
    .card { max-width: 420px; width: 100%; background: #1e293b; border: 1px solid rgba(148,163,184,.25); border-radius: 16px; padding: 24px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,.35); }
    h1 { margin: 0 0 10px; font-size: 18px; }
    p { margin: 0 0 18px; font-size: 14px; color: #cbd5e1; line-height: 1.6; }
    a { display: inline-block; padding: 10px 18px; border-radius: 10px; background: #14b8a6; color: #042f2e; font-weight: 700; text-decoration: none; font-size: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${subtitle}</p>
    <a href="${isSuccess ? "/settings/profile" : "/login?oauth=error"}">${isSuccess ? "\u0627\u0644\u0627\u0646\u062A\u0642\u0627\u0644 \u0625\u0644\u0649 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A" : "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644"}</a>
  </div>
  <script>
    (function () {
      var msg = ${safePayload};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(msg, window.location.origin);
          setTimeout(function () { window.close(); }, 250);
          return;
        }
      } catch (e) {}
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          var ch = new BroadcastChannel('ydc_auth_channel');
          ch.postMessage(msg);
          ch.close();
        }
      } catch (e) {}
      setTimeout(function () {
        window.location.replace(${isSuccess ? "'/settings/profile'" : "'/login?oauth=error'"});
      }, 600);
    })();
  </script>
</body>
</html>`;
}
function signPkcePayload(entries) {
  const payloadB64 = Buffer.from(JSON.stringify(entries), "utf8").toString("base64url");
  const sigB64 = crypto3.createHmac("sha256", getPkceSigningSecret()).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sigB64}`;
}
function verifyPkcePayload(rawCookie) {
  if (!rawCookie || typeof rawCookie !== "string") return {};
  const dotIndex = rawCookie.indexOf(".");
  if (dotIndex <= 0) return {};
  const payloadB64 = rawCookie.slice(0, dotIndex);
  const sigB64 = rawCookie.slice(dotIndex + 1);
  if (!payloadB64 || !sigB64) return {};
  const expectedSigB64 = crypto3.createHmac("sha256", getPkceSigningSecret()).update(payloadB64).digest("base64url");
  const actualBuf = Buffer.from(sigB64, "utf8");
  const expectedBuf = Buffer.from(expectedSigB64, "utf8");
  if (actualBuf.length !== expectedBuf.length || !crypto3.timingSafeEqual(actualBuf, expectedBuf)) {
    return {};
  }
  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
      return {};
    }
    const out = {};
    for (const [k, v] of Object.entries(decoded)) {
      if (typeof v === "string") {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}
function createCookieBackedPkceStorage(initialEntries = {}) {
  const map = new Map(Object.entries(initialEntries));
  return {
    storage: {
      getItem(key) {
        return map.get(key) ?? null;
      },
      setItem(key, value) {
        map.set(key, value);
      },
      removeItem(key) {
        map.delete(key);
      }
    },
    exportEntries: () => Object.fromEntries(map.entries())
  };
}
function setSessionCookies(req, res, accessToken, refreshToken) {
  const secure = isHttpsRequest(req);
  const sameSite = secure ? "none" : "lax";
  const partitioned = secure ? true : void 0;
  res.cookie(SESSION_COOKIE, accessToken, {
    httpOnly: true,
    sameSite,
    path: "/",
    maxAge: 3600 * 1e3,
    secure,
    partitioned
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    sameSite,
    path: "/api/auth/refresh",
    maxAge: 604800 * 1e3,
    secure,
    partitioned
  });
}
function clearSessionCookies(req, res) {
  const secure = isHttpsRequest(req);
  const sameSite = secure ? "none" : "lax";
  const partitioned = secure ? true : void 0;
  res.clearCookie(SESSION_COOKIE, {
    path: "/",
    httpOnly: true,
    sameSite,
    secure,
    partitioned
  });
  res.clearCookie(REFRESH_COOKIE, {
    path: "/api/auth/refresh",
    httpOnly: true,
    sameSite,
    secure,
    partitioned
  });
}
var MemoryRateLimiter = class {
  constructor() {
    this.buckets = /* @__PURE__ */ new Map();
  }
  consume(key, limit, windowMs) {
    const now = Date.now();
    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }
    if (existing.count >= limit) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1e3))
      };
    }
    existing.count += 1;
    return { allowed: true, retryAfterSec: 0 };
  }
};
function createApiApp(customContainer, options) {
  const container = customContainer ?? createServerContainer();
  const app2 = express();
  const rateLimiter = new MemoryRateLimiter();
  const { requireAuth, requireStaff, requireAdmin } = createAdminMiddlewares({
    sessionCookieName: SESSION_COOKIE,
    authUseCases: container.authUseCases,
    adminRepository: container.adminRepository
  });
  let cachedWritabilityProbe = null;
  async function probeDatabaseWritability(forceFresh) {
    if (!forceFresh && cachedWritabilityProbe && cachedWritabilityProbe.expiresAt > Date.now()) {
      return cachedWritabilityProbe.result;
    }
    if (options?.probeDbWritability) {
      const customResult = await options.probeDbWritability();
      cachedWritabilityProbe = {
        expiresAt: Date.now() + 15e3,
        result: customResult
      };
      return customResult;
    }
    const creds = resolveSupabaseServerCredentials();
    if (container.mode !== "production" || !creds.url || !creds.anonKey) {
      const demoResult = {
        dbWritable: true,
        readOnlyMode: false
      };
      cachedWritabilityProbe = {
        expiresAt: Date.now() + 15e3,
        result: demoResult
      };
      return demoResult;
    }
    const rawServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)?.trim();
    const keyType = detectSupabaseKeyType(rawServiceRoleKey, creds.anonKey);
    const hasValidServiceRole = keyType === "secret" || keyType === "jwt";
    const probeApiKey = hasValidServiceRole ? rawServiceRoleKey : creds.anonKey;
    let result;
    try {
      const probeClient = createClient10(creds.url, probeApiKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
      const { data: rpcData, error: rpcError } = await probeClient.rpc("check_db_writable");
      if (!rpcError && rpcData && typeof rpcData === "object") {
        const payload = rpcData;
        if (payload.writable === true) {
          result = { dbWritable: true, readOnlyMode: false };
        } else if (payload.writable === false) {
          const isReadOnly = payload.read_only === true || payload.code === "25006";
          result = {
            dbWritable: false,
            readOnlyMode: isReadOnly,
            dbCheckReason: isReadOnly ? "25006_read_only_sql_transaction" : "write_probe_failed"
          };
        } else {
          result = { dbWritable: "unknown", readOnlyMode: false, dbCheckReason: "unexpected_rpc_payload" };
        }
      } else if (!rpcError && typeof rpcData === "boolean") {
        result = rpcData ? { dbWritable: true, readOnlyMode: false } : {
          dbWritable: false,
          readOnlyMode: true,
          dbCheckReason: "25006_read_only_sql_transaction"
        };
      } else if (rpcError && isReadOnlyDatabaseError(rpcError)) {
        result = {
          dbWritable: false,
          readOnlyMode: true,
          dbCheckReason: "25006_read_only_sql_transaction"
        };
      } else if (hasValidServiceRole) {
        const { data: probeRow, error: insertErr } = await probeClient.from("audit_log").insert({
          action: "health.write_probe",
          target_type: "system",
          metadata: { probe: true }
        }).select("id").maybeSingle();
        if (isReadOnlyDatabaseError(insertErr)) {
          result = {
            dbWritable: false,
            readOnlyMode: true,
            dbCheckReason: "25006_read_only_sql_transaction"
          };
        } else if (!insertErr) {
          if (probeRow && typeof probeRow.id === "string") {
            await probeClient.from("audit_log").delete().eq("id", probeRow.id);
          }
          result = { dbWritable: true, readOnlyMode: false };
        } else {
          result = {
            dbWritable: "unknown",
            readOnlyMode: false,
            dbCheckReason: "write_probe_blocked"
          };
        }
      } else {
        result = {
          dbWritable: "unknown",
          readOnlyMode: false,
          dbCheckReason: "service_role_or_rpc_missing"
        };
      }
    } catch (probeErr) {
      if (isReadOnlyDatabaseError(probeErr)) {
        result = {
          dbWritable: false,
          readOnlyMode: true,
          dbCheckReason: "25006_read_only_sql_transaction"
        };
      } else {
        result = {
          dbWritable: "unknown",
          readOnlyMode: false,
          dbCheckReason: "probe_failed"
        };
      }
    }
    cachedWritabilityProbe = {
      expiresAt: Date.now() + 15e3,
      result
    };
    return result;
  }
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_AVATAR_BYTES }
  });
  app2.set("trust proxy", 1);
  app2.use(express.json({ limit: "1mb" }));
  app2.use(cookieParser());
  app2.use((req, res, next) => {
    const method = req.method.toUpperCase();
    if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
      next();
      return;
    }
    const hasAuthCookie = Boolean(req.cookies?.[SESSION_COOKIE] || req.cookies?.[REFRESH_COOKIE]);
    if (!hasAuthCookie) {
      next();
      return;
    }
    const originHeader = req.get("origin");
    if (!originHeader) {
      next();
      return;
    }
    const expectedHost = (req.get("x-forwarded-host") || req.get("host") || "").split(",")[0]?.trim().toLowerCase();
    if (!expectedHost) {
      next();
      return;
    }
    try {
      const originUrl = new URL(originHeader);
      if (originUrl.host.toLowerCase() !== expectedHost) {
        res.status(403).json({
          ok: false,
          error: "\u0637\u0644\u0628 \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0647 \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0645\u0635\u062F\u0631."
        });
        return;
      }
      next();
    } catch {
      res.status(403).json({
        ok: false,
        error: "\u0637\u0644\u0628 \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0647 \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0645\u0635\u062F\u0631."
      });
    }
  });
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    app2.use((req, _res, next) => {
      const originalHeaderUrl = req.headers["x-matched-path"] || req.headers["x-forwarded-uri"] || req.headers["x-invoke-path"];
      if (originalHeaderUrl && originalHeaderUrl !== "/api/index" && originalHeaderUrl !== "/api/index.js" && originalHeaderUrl !== "/api") {
        req.url = originalHeaderUrl;
      }
      if (!req.url.startsWith("/api") && req.url !== "/" && !req.url.startsWith("/?")) {
        req.url = `/api${req.url.startsWith("/") ? "" : "/"}${req.url}`;
      }
      next();
    });
  }
  function enforceAuthIpAndEmailRateLimit(scope, req, res) {
    const ipKey = `${scope}:ip:${hashIp(req.ip)}`;
    const ipCheck = rateLimiter.consume(ipKey, 5, 6e4);
    if (!ipCheck.allowed) {
      res.setHeader("Retry-After", String(ipCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0645\u0646 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0644\u064A\u0644\u0627\u064B \u062B\u0645 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649."
      });
      return false;
    }
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (email) {
      const emailKey = `${scope}:email:${email}`;
      const emailCheck = rateLimiter.consume(emailKey, 20, 36e5);
      if (!emailCheck.allowed) {
        res.setHeader("Retry-After", String(emailCheck.retryAfterSec));
        res.status(429).json({
          ok: false,
          error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0644\u0647\u0630\u0627 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u062E\u0644\u0627\u0644 \u0627\u0644\u0633\u0627\u0639\u0629."
        });
        return false;
      }
    }
    return true;
  }
  app2.get("/api/health", async (req, res) => {
    const creds = resolveSupabaseServerCredentials();
    const rawServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)?.trim();
    const serviceRoleKeyType = detectSupabaseKeyType(rawServiceRoleKey, creds.anonKey);
    const hasServiceRole = serviceRoleKeyType === "secret" || serviceRoleKeyType === "jwt";
    const forceFresh = req.query.fresh === "1";
    const probe = await probeDatabaseWritability(forceFresh);
    res.json({
      ok: true,
      mode: container.mode,
      supabaseConfigured: Boolean(creds.url && creds.anonKey),
      hasServiceRole,
      serviceRoleKeyType,
      dbWritable: probe.dbWritable,
      readOnlyMode: probe.readOnlyMode,
      ...probe.dbCheckReason ? { dbCheckReason: probe.dbCheckReason } : {},
      nodeEnv: process.env.NODE_ENV,
      serverTime: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app2.post("/api/auth/register", async (req, res) => {
    if (!enforceAuthIpAndEmailRateLimit("register", req, res)) return;
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629"
      });
      return;
    }
    try {
      const appUrl = resolveAppUrl(req);
      const result = await container.authUseCases.register({
        ...parsed.data,
        appUrl
      });
      if (!result.requiresEmailVerification && result.accessToken && result.refreshToken) {
        setSessionCookies(req, res, result.accessToken, result.refreshToken);
      }
      await container.auditLogger.recordEvent({
        actorId: result.user.id,
        action: "auth.register.http",
        ipHash: hashIp(req.ip),
        userAgent: req.get("user-agent")
      });
      res.status(201).json({
        ok: true,
        data: {
          user: result.user,
          requiresEmailVerification: result.requiresEmailVerification,
          ...container.mode === "demo" && result.demoVerificationToken ? { demoVerificationToken: result.demoVerificationToken } : {}
        }
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u062A\u0633\u062C\u064A\u0644";
      const status = message === READ_ONLY_DB_USER_MESSAGE ? 503 : message.includes("\u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644") ? 409 : message.includes("\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F") ? 429 : 400;
      res.status(status).json({ ok: false, error: message });
    }
  });
  app2.post("/api/auth/verify-email", async (req, res) => {
    const parsed = verifyEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: "\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0637\u0644\u0648\u0628" });
      return;
    }
    try {
      const result = await container.authUseCases.verifyEmail(
        parsed.data.token,
        parsed.data.type
      );
      if (result.accessToken && result.refreshToken) {
        setSessionCookies(req, res, result.accessToken, result.refreshToken);
      }
      res.json({
        ok: true,
        data: {
          verified: result.verified,
          ...result.user ? { user: result.user } : {}
        }
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A"
      });
    }
  });
  app2.post("/api/auth/resend-verification", async (req, res) => {
    if (!enforceAuthIpAndEmailRateLimit("resend", req, res)) return;
    const parsed = resendVerificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D"
      });
      return;
    }
    try {
      const appUrl = resolveAppUrl(req);
      const result = await container.authUseCases.resendVerification(parsed.data.email, appUrl);
      res.json({ ok: true, data: result });
    } catch (err) {
      const message = err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644 \u0631\u0627\u0628\u0637 \u0627\u0644\u062A\u062D\u0642\u0642";
      const status = message.includes("\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F") ? 429 : 400;
      res.status(status).json({ ok: false, error: message });
    }
  });
  app2.post("/api/auth/session-exchange", async (req, res) => {
    const parsed = exchangeSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062C\u0644\u0633\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      return;
    }
    try {
      const result = await container.authUseCases.establishSessionFromTokens(
        parsed.data.accessToken,
        parsed.data.refreshToken
      );
      if (result.accessToken && result.refreshToken) {
        setSessionCookies(req, res, result.accessToken, result.refreshToken);
      } else if (result.accessToken) {
        setSessionCookies(req, res, result.accessToken, result.accessToken);
      }
      const role = await container.adminRepository.getRoleByUserId(result.user.id, result.accessToken).catch(() => result.user.isAdmin ? "admin" : "user");
      res.json({
        ok: true,
        data: { user: { ...result.user, role, isAdmin: role === "admin" || result.user.isAdmin } }
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u062C\u0644\u0633\u0629";
      const status = message === READ_ONLY_DB_USER_MESSAGE ? 503 : 401;
      res.status(status).json({
        ok: false,
        error: message
      });
    }
  });
  app2.post("/api/auth/oauth-handoff", async (req, res) => {
    const parsed = oauthHandoffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: "\u0631\u0645\u0632 \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0645\u0635\u0627\u062F\u0642\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const tokens = consumeOAuthHandoffToken(parsed.data.handoffToken);
    if (!tokens) {
      res.status(401).json({
        ok: false,
        error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u062C\u0644\u0633\u0629 \u0627\u0644\u0631\u0628\u0637 \u0627\u0644\u0645\u0624\u0642\u062A\u0629 \u0623\u0648 \u062A\u0645 \u0627\u0633\u062A\u062E\u062F\u0627\u0645\u0647\u0627 \u0645\u0633\u0628\u0642\u0627\u064B."
      });
      return;
    }
    try {
      const user = await container.authUseCases.getCurrentUser(tokens.accessToken);
      if (!user) {
        res.status(401).json({ ok: false, error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 \u0627\u0644\u062F\u062E\u0648\u0644" });
        return;
      }
      setSessionCookies(req, res, tokens.accessToken, tokens.refreshToken);
      const role = await container.adminRepository.getRoleByUserId(user.id, tokens.accessToken).catch(() => user.isAdmin ? "admin" : "user");
      res.json({
        ok: true,
        data: { user: { ...user, role, isAdmin: role === "admin" || user.isAdmin } }
      });
    } catch (err) {
      if (err instanceof Error && err.message === READ_ONLY_DB_USER_MESSAGE) {
        res.status(503).json({ ok: false, error: READ_ONLY_DB_USER_MESSAGE });
        return;
      }
      res.status(401).json({ ok: false, error: "\u062A\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u062C\u0644\u0633\u0629" });
    }
  });
  app2.post("/api/auth/login", async (req, res) => {
    if (!enforceAuthIpAndEmailRateLimit("login", req, res)) return;
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(401).json({ ok: false, error: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
      return;
    }
    try {
      const session = await container.authUseCases.login(parsed.data);
      if (session.accessToken && session.refreshToken) {
        setSessionCookies(req, res, session.accessToken, session.refreshToken);
      }
      const role = await container.adminRepository.getRoleByUserId(session.user.id, session.accessToken).catch(() => session.user.isAdmin ? "admin" : "user");
      await container.auditLogger.recordEvent({
        actorId: session.user.id,
        action: "auth.login.http",
        ipHash: hashIp(req.ip),
        userAgent: req.get("user-agent")
      });
      res.json({
        ok: true,
        data: { user: { ...session.user, role, isAdmin: role === "admin" || session.user.isAdmin } }
      });
    } catch (err) {
      if (err instanceof Error && err.message === READ_ONLY_DB_USER_MESSAGE) {
        res.status(503).json({ ok: false, error: READ_ONLY_DB_USER_MESSAGE });
        return;
      }
      const rawMsg = err instanceof Error ? err.message : "";
      const message = rawMsg.includes("\u062A\u0623\u0643\u064A\u062F \u0628\u0631\u064A\u062F\u0643 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A") || rawMsg.includes("\u0627\u0644\u062D\u0633\u0627\u0628 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F") || rawMsg.includes("\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629") ? rawMsg : "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629";
      res.status(401).json({ ok: false, error: message });
    }
  });
  app2.post("/api/auth/logout", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      await container.authUseCases.logout(accessToken);
    } finally {
      clearSessionCookies(req, res);
    }
    res.json({ ok: true });
  });
  app2.post("/api/auth/refresh", async (req, res) => {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (!refreshToken) {
      clearSessionCookies(req, res);
      res.status(401).json({ ok: false, error: "\u062C\u0644\u0633\u0629 \u0627\u0644\u062A\u062D\u062F\u064A\u062B \u0645\u0641\u0642\u0648\u062F\u0629" });
      return;
    }
    const result = await container.authUseCases.refreshSession(refreshToken);
    if (!result.refreshed || !result.accessToken || !result.refreshToken) {
      clearSessionCookies(req, res);
      res.status(401).json({ ok: false, error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u062C\u0644\u0633\u0629" });
      return;
    }
    setSessionCookies(req, res, result.accessToken, result.refreshToken);
    res.json({ ok: true, data: { refreshed: true } });
  });
  app2.get("/api/auth/me", async (req, res, next) => {
    try {
      const accessToken = req.cookies?.[SESSION_COOKIE];
      if (!accessToken) {
        res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
        return;
      }
      const user = await container.authUseCases.getCurrentUser(accessToken);
      if (!user) {
        res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
        return;
      }
      const role = await container.adminRepository.getRoleByUserId(user.id, accessToken).catch(() => user.isAdmin ? "admin" : "user");
      res.json({
        ok: true,
        data: {
          ...user,
          role,
          isAdmin: role === "admin" || user.isAdmin
        }
      });
    } catch (err) {
      next(err);
    }
  });
  app2.post("/api/auth/reset-request", async (req, res) => {
    if (!enforceAuthIpAndEmailRateLimit("reset", req, res)) return;
    const parsed = resetRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const appUrl = resolveAppUrl(req);
    const result = await container.authUseCases.requestPasswordReset(parsed.data.email, appUrl);
    res.json({
      ok: true,
      data: {
        message: result.message,
        ...container.mode === "demo" && result.demoResetToken ? { demoResetToken: result.demoResetToken } : {}
      }
    });
  });
  app2.post("/api/auth/reset-confirm", async (req, res) => {
    const parsed = resetConfirmSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0639\u064A\u064A\u0646 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629"
      });
      return;
    }
    try {
      await container.authUseCases.confirmPasswordReset(
        parsed.data.token,
        parsed.data.password,
        parsed.data.accessToken
      );
      res.json({ ok: true, data: { reset: true } });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631"
      });
    }
  });
  app2.get("/api/auth/google", async (req, res) => {
    const isPopup = req.query.popup === "1";
    if (!container.authContract.getGoogleAuthUrl) {
      res.redirect("/login?oauth=demo-unavailable");
      return;
    }
    try {
      const appUrl = resolveAppUrl(req);
      const pkce = createCookieBackedPkceStorage();
      const redirectUrl = await container.authContract.getGoogleAuthUrl(
        `${appUrl}/api/auth/callback`,
        pkce.storage
      );
      const entries = pkce.exportEntries();
      if (isPopup) {
        entries.__ydc_popup = "1";
      }
      if (Object.keys(entries).length > 0) {
        const secure = isHttpsRequest(req);
        res.cookie(OAUTH_PKCE_COOKIE, signPkcePayload(entries), {
          httpOnly: true,
          sameSite: secure ? "none" : "lax",
          path: "/api/auth",
          maxAge: 6e5,
          secure,
          partitioned: secure ? true : void 0
        });
      }
      res.redirect(redirectUrl);
    } catch (err) {
      const reason = err instanceof Error ? err.message : "oauth_init_failed";
      if (isPopup) {
        res.status(400).type("html").send(renderOAuthPopupBridgeHtml({ handoffToken: null, errorReason: reason }));
        return;
      }
      res.redirect(`/login?oauth=error&reason=${encodeURIComponent(reason)}`);
    }
  });
  app2.get("/api/auth/github", async (req, res) => {
    const isPopup = req.query.popup === "1";
    if (!container.authContract.getGitHubAuthUrl) {
      res.redirect("/login?oauth=demo-unavailable");
      return;
    }
    try {
      const appUrl = resolveAppUrl(req);
      const pkce = createCookieBackedPkceStorage();
      const redirectUrl = await container.authContract.getGitHubAuthUrl(
        `${appUrl}/api/auth/callback`,
        pkce.storage
      );
      const entries = pkce.exportEntries();
      if (isPopup) {
        entries.__ydc_popup = "1";
      }
      if (Object.keys(entries).length > 0) {
        const secure = isHttpsRequest(req);
        res.cookie(OAUTH_PKCE_COOKIE, signPkcePayload(entries), {
          httpOnly: true,
          sameSite: secure ? "none" : "lax",
          path: "/api/auth",
          maxAge: 6e5,
          secure,
          partitioned: secure ? true : void 0
        });
      }
      res.redirect(redirectUrl);
    } catch (err) {
      const reason = err instanceof Error ? err.message : "oauth_init_failed";
      if (isPopup) {
        res.status(400).type("html").send(renderOAuthPopupBridgeHtml({ handoffToken: null, errorReason: reason }));
        return;
      }
      res.redirect(`/login?oauth=error&reason=${encodeURIComponent(reason)}`);
    }
  });
  async function handleOAuthCallback(req, res) {
    const oauthError = typeof req.query.error === "string" ? req.query.error : "";
    const oauthErrorDesc = typeof req.query.error_description === "string" ? req.query.error_description : "";
    const code = typeof req.query.code === "string" ? req.query.code : "";
    const secure = isHttpsRequest(req);
    const rawPkceCookie = req.cookies?.[OAUTH_PKCE_COOKIE];
    const pkceEntries = verifyPkcePayload(rawPkceCookie);
    const isPopup = pkceEntries.__ydc_popup === "1" || req.query.popup === "1";
    delete pkceEntries.__ydc_popup;
    res.clearCookie(OAUTH_PKCE_COOKIE, {
      path: "/api/auth",
      httpOnly: true,
      sameSite: secure ? "none" : "lax",
      secure,
      partitioned: secure ? true : void 0
    });
    if (oauthError || !code || !container.authContract.exchangeOAuthCode) {
      const reason = oauthErrorDesc || oauthError || "missing_oauth_code";
      if (isPopup) {
        res.status(400).type("html").send(renderOAuthPopupBridgeHtml({ handoffToken: null, errorReason: reason }));
        return;
      }
      res.redirect(`/login?oauth=error&reason=${encodeURIComponent(reason)}`);
      return;
    }
    const pkce = createCookieBackedPkceStorage(pkceEntries);
    try {
      const session = await container.authContract.exchangeOAuthCode(code, pkce.storage);
      if (session.accessToken && session.refreshToken) {
        setSessionCookies(req, res, session.accessToken, session.refreshToken);
      }
      if (isPopup && session.accessToken && session.refreshToken) {
        const handoffToken = encryptOAuthHandoffToken(
          session.accessToken,
          session.refreshToken
        );
        res.status(200).set("Cache-Control", "no-store").type("html").send(renderOAuthPopupBridgeHtml({ handoffToken, errorReason: null }));
        return;
      }
      res.redirect("/settings/profile");
    } catch (err) {
      const reason = err instanceof Error ? err.message : "oauth_exchange_failed";
      if (isPopup) {
        res.status(400).type("html").send(renderOAuthPopupBridgeHtml({ handoffToken: null, errorReason: reason }));
        return;
      }
      res.redirect(`/login?oauth=error&reason=${encodeURIComponent(reason)}`);
    }
  }
  app2.get("/api/auth/callback", async (req, res) => {
    await handleOAuthCallback(req, res);
  });
  app2.get("/api/auth/google/callback", async (req, res) => {
    await handleOAuthCallback(req, res);
  });
  app2.patch("/api/auth/password", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0645\u0633\u062A\u0648\u0641\u064A\u0629 \u0644\u0644\u0634\u0631\u0648\u0637"
      });
      return;
    }
    try {
      await container.authUseCases.changePassword(
        parsed.data.currentPassword,
        parsed.data.newPassword,
        accessToken
      );
      await container.auditLogger.recordEvent({
        actorId: user.id,
        action: "auth.password_change",
        ipHash: hashIp(req.ip)
      });
      res.json({ ok: true, data: { updated: true } });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u063A\u064A\u064A\u0631 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631"
      });
    }
  });
  app2.patch("/api/auth/email", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    const parsed = changeEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D"
      });
      return;
    }
    try {
      const result = await container.authUseCases.changeEmail(
        parsed.data.newEmail,
        accessToken
      );
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A"
      });
    }
  });
  app2.get("/api/auth/sessions", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    const sessions = await container.authUseCases.listActiveSessions(accessToken);
    res.json({ ok: true, data: sessions });
  });
  app2.delete("/api/auth/sessions/:id", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    await container.authUseCases.revokeSession(req.params.id, accessToken);
    res.json({ ok: true, data: { revoked: true } });
  });
  app2.delete("/api/auth/account", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    try {
      await container.authUseCases.softDeleteAccount(accessToken);
      await container.auditLogger.recordEvent({
        actorId: user.id,
        action: "auth.account_soft_delete",
        ipHash: hashIp(req.ip)
      });
      clearSessionCookies(req, res);
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      const message = err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u0639\u0637\u064A\u0644 \u0627\u0644\u062D\u0633\u0627\u0628";
      const status = message === READ_ONLY_DB_USER_MESSAGE ? 503 : 400;
      res.status(status).json({ ok: false, error: message });
    }
  });
  app2.get("/api/profile/id/:userId", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const profile = await container.profileUseCases.getProfileById(
      req.params.userId,
      accessToken
    );
    if (!profile) {
      res.status(404).json({ ok: false, error: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
      return;
    }
    res.json({ ok: true, data: profile });
  });
  app2.get("/api/profiles", async (req, res) => {
    const parsed = publicProfilesListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0645\u0639\u0627\u064A\u064A\u0631 \u062C\u0644\u0628 \u0627\u0644\u0623\u0639\u0636\u0627\u0621 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
      });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const items = await container.profileUseCases.listPublicProfiles(
        parsed.data.limit,
        parsed.data.offset,
        accessToken
      );
      res.json({ ok: true, data: { items } });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0623\u0639\u0636\u0627\u0621."
      });
    }
  });
  app2.get("/api/profiles/search", async (req, res) => {
    const parsed = globalSearchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0645\u0639\u0627\u064A\u064A\u0631 \u0627\u0644\u0628\u062D\u062B \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
      });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const items = await container.profileUseCases.searchProfiles(
        parsed.data.q,
        parsed.data.limit,
        accessToken
      );
      res.json({ ok: true, data: { items } });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0627\u0644\u0628\u062D\u062B \u0639\u0646 \u0627\u0644\u0623\u0639\u0636\u0627\u0621."
      });
    }
  });
  app2.get("/api/search", async (req, res) => {
    const parsed = globalSearchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0645\u0639\u0627\u064A\u064A\u0631 \u0627\u0644\u0628\u062D\u062B \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
      });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const [posts, profiles] = await Promise.all([
        container.forumUseCases.searchPosts(parsed.data.q, parsed.data.limit, accessToken),
        container.profileUseCases.searchProfiles(parsed.data.q, parsed.data.limit, accessToken)
      ]);
      res.json({
        ok: true,
        data: {
          query: parsed.data.q,
          posts,
          profiles
        }
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0628\u062D\u062B \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
      });
    }
  });
  app2.get("/api/profile/demo-avatar/:userId", (req, res) => {
    if (!container.demoAdapter) {
      res.status(404).end();
      return;
    }
    const bytes = container.demoAdapter.getDemoAvatarBytes(req.params.userId);
    if (!bytes) {
      res.status(404).end();
      return;
    }
    res.setHeader("Content-Type", "image/webp");
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.send(Buffer.from(bytes));
  });
  app2.get("/api/profile/:username", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const profile = await container.profileUseCases.getPublicProfile(
      req.params.username,
      accessToken
    );
    if (!profile) {
      res.status(404).json({ ok: false, error: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
      return;
    }
    res.json({ ok: true, data: profile });
  });
  app2.patch("/api/profile/me", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    const limitCheck = rateLimiter.consume(`profile:update:${user.id}`, 30, 36e5);
    if (!limitCheck.allowed) {
      res.setHeader("Retry-After", String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0644\u062A\u0639\u062F\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A \u0641\u064A \u0627\u0644\u0633\u0627\u0639\u0629."
      });
      return;
    }
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629"
      });
      return;
    }
    try {
      const updated = await container.profileUseCases.updateProfile(
        user.id,
        parsed.data,
        accessToken
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      const message = err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A";
      const status = message === READ_ONLY_DB_USER_MESSAGE ? 503 : 400;
      res.status(status).json({
        ok: false,
        error: message
      });
    }
  });
  app2.post("/api/profile/avatar", (req, res) => {
    upload.single("avatar")(req, res, async (multerErr) => {
      if (multerErr) {
        res.status(400).json({ ok: false, error: "\u062A\u0639\u0630\u0631 \u0645\u0639\u0627\u0644\u062C\u0629 \u0645\u0644\u0641 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0631\u0641\u0648\u0639" });
        return;
      }
      const accessToken = req.cookies?.[SESSION_COOKIE];
      const user = await container.authUseCases.getCurrentUser(accessToken);
      if (!user || !accessToken) {
        res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
        return;
      }
      const limitCheck = rateLimiter.consume(`profile:avatar:${user.id}`, 5, 36e5);
      if (!limitCheck.allowed) {
        res.setHeader("Retry-After", String(limitCheck.retryAfterSec));
        res.status(429).json({
          ok: false,
          error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u0631\u0641\u0639 \u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0634\u062E\u0635\u064A\u0629 \u0641\u064A \u0627\u0644\u0633\u0627\u0639\u0629."
        });
        return;
      }
      const file = req.file;
      if (!file || !file.buffer || file.buffer.length === 0) {
        res.status(400).json({ ok: false, error: "\u062A\u0639\u0630\u0631 \u0645\u0639\u0627\u0644\u062C\u0629 \u0645\u0644\u0641 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0631\u0641\u0648\u0639" });
        return;
      }
      const detectedMime = detectImageMimeFromMagicBytes(file.buffer);
      if (!detectedMime) {
        res.status(400).json({ ok: false, error: "\u062A\u0639\u0630\u0631 \u0645\u0639\u0627\u0644\u062C\u0629 \u0645\u0644\u0641 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0631\u0641\u0648\u0639" });
        return;
      }
      try {
        const processedWebp = await sharp(file.buffer).rotate().resize(512, 512, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
        const uploaded = await container.profileUseCases.uploadAvatar(
          user.id,
          {
            bytes: processedWebp,
            fileName: "avatar.webp",
            mimeType: "image/webp"
          },
          accessToken
        );
        res.json({ ok: true, data: uploaded });
      } catch (err) {
        if (err instanceof Error && err.message === READ_ONLY_DB_USER_MESSAGE) {
          res.status(503).json({ ok: false, error: READ_ONLY_DB_USER_MESSAGE });
          return;
        }
        res.status(400).json({ ok: false, error: "\u062A\u0639\u0630\u0631 \u0645\u0639\u0627\u0644\u062C\u0629 \u0645\u0644\u0641 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0631\u0641\u0648\u0639" });
      }
    });
  });
  app2.get("/api/notifications", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    try {
      const result = await container.notificationUseCases.listNotifications(
        user.id,
        accessToken
      );
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A"
      });
    }
  });
  app2.post("/api/notifications", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    const limitCheck = rateLimiter.consume(`notifications:create:${user.id}`, 40, 36e5);
    if (!limitCheck.allowed) {
      res.setHeader("Retry-After", String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0644\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0641\u064A \u0627\u0644\u0633\u0627\u0639\u0629."
      });
      return;
    }
    const parsed = createNotificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629"
      });
      return;
    }
    try {
      const created = await container.notificationUseCases.createNotification(
        {
          id: user.id,
          displayName: user.displayName,
          username: user.username
        },
        parsed.data,
        accessToken
      );
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0625\u0634\u0639\u0627\u0631"
      });
    }
  });
  app2.patch("/api/notifications/:id/read", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    const idParsed = notificationIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    try {
      const updated = await container.notificationUseCases.markAsRead(
        user.id,
        idParsed.data,
        accessToken
      );
      if (!updated) {
        res.status(404).json({ ok: false, error: "\u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
        return;
      }
      res.json({ ok: true, data: updated });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u0639\u0627\u0631"
      });
    }
  });
  app2.post("/api/notifications/read-all", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    try {
      const result = await container.notificationUseCases.markAllAsRead(
        user.id,
        accessToken
      );
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A"
      });
    }
  });
  app2.get("/api/stacks", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const result = await container.stacksUseCases.listStacks(accessToken);
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0628\u064A\u0626\u0627\u062A \u0627\u0644\u0639\u0645\u0644"
      });
    }
  });
  app2.post("/api/stacks", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0645\u0632\u0627\u0645\u0646\u0629 \u0628\u064A\u0626\u0627\u062A \u0627\u0644\u0639\u0645\u0644" });
      return;
    }
    const parsed = stackCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0628\u064A\u0626\u0629 \u0627\u0644\u0639\u0645\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629"
      });
      return;
    }
    try {
      const created = await container.stacksRepository.createStack(parsed.data, accessToken);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0628\u064A\u0626\u0629 \u0627\u0644\u0639\u0645\u0644"
      });
    }
  });
  app2.delete("/api/stacks/:id", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    try {
      const deleted = await container.stacksRepository.deleteStack(req.params.id, accessToken);
      if (!deleted) {
        res.status(404).json({ ok: false, error: "\u0628\u064A\u0626\u0629 \u0627\u0644\u0639\u0645\u0644 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
        return;
      }
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062D\u0630\u0641 \u0628\u064A\u0626\u0629 \u0627\u0644\u0639\u0645\u0644"
      });
    }
  });
  app2.get("/api/challenges/progress", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    try {
      const items = await container.challengeRepository.listProgress(accessToken);
      res.json({ ok: true, data: { items } });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u062A\u0642\u062F\u0645 \u0627\u0644\u062A\u062D\u062F\u064A\u0627\u062A"
      });
    }
  });
  app2.post("/api/challenges/progress", async (req, res) => {
    const accessToken = req.cookies?.[SESSION_COOKIE];
    const user = await container.authUseCases.getCurrentUser(accessToken);
    if (!user || !accessToken) {
      res.status(401).json({ ok: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" });
      return;
    }
    const parsed = challengeProgressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u062D\u062F\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629"
      });
      return;
    }
    try {
      const saved = await container.challengeRepository.saveProgress(parsed.data, accessToken);
      res.json({ ok: true, data: saved });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u062A\u0642\u062F\u0645 \u0627\u0644\u062A\u062D\u062F\u064A"
      });
    }
  });
  app2.get("/api/curated-content", async (_req, res) => {
    try {
      const items = await container.adminUseCases.listCuratedContent(false);
      res.json({ ok: true, data: items });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0646\u0633\u0642"
      });
    }
  });
  app2.post("/api/reports", requireAuth, async (req, res) => {
    const parsed = reportCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0628\u0644\u0627\u063A \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629"
      });
      return;
    }
    try {
      const report = await container.adminUseCases.submitReport(
        req.adminUser.id,
        parsed.data,
        { ipHash: hashIp(req.ip), userAgent: req.get("user-agent") }
      );
      res.status(201).json({ ok: true, data: report });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0628\u0644\u0627\u063A"
      });
    }
  });
  app2.get("/api/admin/overview", requireStaff, async (_req, res) => {
    try {
      const stats = await container.adminUseCases.getStats();
      res.json({ ok: true, data: stats });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u0629"
      });
    }
  });
  app2.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const search = typeof req.query.search === "string" ? req.query.search : void 0;
      const rawRole = typeof req.query.role === "string" ? req.query.role : "all";
      const roleFilter = rawRole === "admin" || rawRole === "moderator" || rawRole === "user" ? rawRole : "all";
      const users = await container.adminUseCases.listUsers({ search, role: roleFilter });
      res.json({ ok: true, data: users });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646"
      });
    }
  });
  app2.patch("/api/admin/users/:id/role", requireAdmin, async (req, res) => {
    const roleParsed = userRoleSchema.safeParse(req.body?.role);
    if (!roleParsed.success) {
      res.status(400).json({ ok: false, error: "\u0627\u0644\u062F\u0648\u0631 \u0627\u0644\u0645\u062D\u062F\u062F \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      return;
    }
    try {
      const updated = await container.adminUseCases.updateUserRole(
        req.adminUser.id,
        String(req.params.id),
        roleParsed.data,
        { ipHash: hashIp(req.ip), userAgent: req.get("user-agent") }
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645"
      });
    }
  });
  app2.patch("/api/admin/users/:id/suspend", requireAdmin, async (req, res) => {
    const parsed = adminSuspendSchema.safeParse({
      userId: String(req.params.id),
      durationDays: req.body?.durationDays ?? null,
      reason: req.body?.reason
    });
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0625\u064A\u0642\u0627\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629"
      });
      return;
    }
    try {
      const updated = await container.adminUseCases.suspendUser(
        req.adminUser.id,
        parsed.data.userId,
        parsed.data.durationDays,
        parsed.data.reason,
        { ipHash: hashIp(req.ip), userAgent: req.get("user-agent") }
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u062D\u0627\u0644\u0629 \u0627\u0644\u0625\u064A\u0642\u0627\u0641"
      });
    }
  });
  app2.get("/api/admin/reports", requireStaff, async (req, res) => {
    try {
      const rawStatus = typeof req.query.status === "string" ? req.query.status : "all";
      const statusFilter = rawStatus === "pending" || rawStatus === "in_review" || rawStatus === "resolved" || rawStatus === "dismissed" ? rawStatus : "all";
      const reports = await container.adminUseCases.listReports({ status: statusFilter });
      res.json({ ok: true, data: reports });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0628\u0644\u0627\u063A\u0627\u062A"
      });
    }
  });
  app2.patch("/api/admin/reports/:id", requireStaff, async (req, res) => {
    const parsed = reportResolutionSchema.safeParse({
      reportId: String(req.params.id),
      status: req.body?.status,
      resolutionNote: req.body?.resolutionNote
    });
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0628\u0644\u0627\u063A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629"
      });
      return;
    }
    try {
      const resolved = await container.adminUseCases.resolveReport(
        req.adminUser.id,
        parsed.data,
        { ipHash: hashIp(req.ip), userAgent: req.get("user-agent") }
      );
      res.json({ ok: true, data: resolved });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0628\u0644\u0627\u063A"
      });
    }
  });
  app2.get("/api/admin/content", requireStaff, async (req, res) => {
    try {
      const includeDrafts = req.query.includeDrafts !== "0";
      const items = await container.adminUseCases.listCuratedContent(includeDrafts);
      res.json({ ok: true, data: items });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0646\u0633\u0642"
      });
    }
  });
  app2.post("/api/admin/content", requireStaff, async (req, res) => {
    const parsed = curatedContentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0645\u0646\u0633\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629"
      });
      return;
    }
    try {
      const saved = await container.adminUseCases.upsertCuratedContent(
        req.adminUser.id,
        parsed.data,
        { ipHash: hashIp(req.ip), userAgent: req.get("user-agent") }
      );
      res.status(201).json({ ok: true, data: saved });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u0645\u062D\u062A\u0648\u0649"
      });
    }
  });
  app2.delete("/api/admin/content/:id", requireAdmin, async (req, res) => {
    try {
      await container.adminUseCases.deleteCuratedContent(
        req.adminUser.id,
        String(req.params.id),
        { ipHash: hashIp(req.ip), userAgent: req.get("user-agent") }
      );
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062D\u0630\u0641 \u0627\u0644\u0645\u062D\u062A\u0648\u0649"
      });
    }
  });
  app2.get("/api/admin/audit", requireAdmin, async (req, res) => {
    try {
      const rawLimit = Number(req.query.limit ?? 50);
      const limit = Number.isFinite(rawLimit) ? rawLimit : 50;
      const logs = await container.adminUseCases.listAuditLogs(limit);
      res.json({ ok: true, data: logs });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642"
      });
    }
  });
  app2.get("/api/posts", async (req, res) => {
    const parsed = postListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0645\u0639\u0627\u064A\u064A\u0631 \u0627\u0644\u0628\u062D\u062B \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
      });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const result = await container.forumUseCases.listPosts(parsed.data, accessToken);
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0627\u062A."
      });
    }
  });
  app2.post("/api/posts", requireAuth, async (req, res) => {
    const limitCheck = rateLimiter.consume(`forum:post:${req.adminUser.id}`, 20, 36e5);
    if (!limitCheck.allowed) {
      res.setHeader("Retry-After", String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0644\u0646\u0634\u0631 \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0627\u062A \u0641\u064A \u0627\u0644\u0633\u0627\u0639\u0629."
      });
      return;
    }
    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
      });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const created = await container.forumUseCases.createPost(parsed.data, accessToken);
      await container.auditLogger.recordEvent({
        actorId: req.adminUser.id,
        action: "forum.post_create",
        targetId: created.id,
        ipHash: hashIp(req.ip),
        userAgent: req.get("user-agent")
      });
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u0646\u0634\u0648\u0631."
      });
    }
  });
  app2.get("/api/posts/:id", async (req, res) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const post = await container.forumUseCases.getPostById(idParsed.data, accessToken);
      if (!post) {
        res.status(404).json({ ok: false, error: "\u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
        return;
      }
      res.json({ ok: true, data: post });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0645\u0646\u0634\u0648\u0631."
      });
    }
  });
  app2.patch("/api/posts/:id", requireAuth, async (req, res) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      return;
    }
    const parsed = updatePostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0639\u062F\u064A\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
      });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const updated = await container.forumUseCases.updatePost(
        idParsed.data,
        parsed.data,
        accessToken
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0645\u0646\u0634\u0648\u0631.";
      const status = msg.includes("403") || msg.includes("\u0635\u0644\u0627\u062D\u064A\u0629") ? 403 : 400;
      res.status(status).json({ ok: false, error: msg });
    }
  });
  app2.delete("/api/posts/:id", requireAuth, async (req, res) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const deleted = await container.forumUseCases.deletePost(
        idParsed.data,
        accessToken
      );
      if (!deleted) {
        res.status(404).json({ ok: false, error: "\u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0623\u0648 \u0644\u0627 \u062A\u0645\u0644\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 \u062D\u0630\u0641\u0647." });
        return;
      }
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062D\u0630\u0641 \u0627\u0644\u0645\u0646\u0634\u0648\u0631.";
      const status = msg.includes("403") || msg.includes("\u0635\u0644\u0627\u062D\u064A\u0629") ? 403 : 400;
      res.status(status).json({ ok: false, error: msg });
    }
  });
  app2.get("/api/posts/:id/comments", async (req, res) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const items = await container.forumUseCases.listComments(
        idParsed.data,
        accessToken
      );
      res.json({ ok: true, data: items });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u062A\u0639\u0644\u064A\u0642\u0627\u062A."
      });
    }
  });
  app2.post("/api/posts/:id/comments", requireAuth, async (req, res) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      return;
    }
    const limitCheck = rateLimiter.consume(`forum:comment:${req.adminUser.id}`, 60, 36e5);
    if (!limitCheck.allowed) {
      res.setHeader("Retry-After", String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0644\u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u062A\u0639\u0644\u064A\u0642\u0627\u062A \u0641\u064A \u0627\u0644\u0633\u0627\u0639\u0629."
      });
      return;
    }
    const parsed = createCommentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0646\u0635 \u0627\u0644\u062A\u0639\u0644\u064A\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D."
      });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const created = await container.forumUseCases.createComment(
        idParsed.data,
        parsed.data,
        accessToken
      );
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u062A\u0639\u0644\u064A\u0642."
      });
    }
  });
  app2.delete("/api/comments/:id", requireAuth, async (req, res) => {
    const idParsed = safeResourceIdSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({ ok: false, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u062A\u0639\u0644\u064A\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const deleted = await container.forumUseCases.deleteComment(
        idParsed.data,
        accessToken
      );
      if (!deleted) {
        res.status(404).json({ ok: false, error: "\u0627\u0644\u062A\u0639\u0644\u064A\u0642 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0623\u0648 \u0644\u0627 \u062A\u0645\u0644\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 \u062D\u0630\u0641\u0647." });
        return;
      }
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062D\u0630\u0641 \u0627\u0644\u062A\u0639\u0644\u064A\u0642.";
      const status = msg.includes("403") || msg.includes("\u0635\u0644\u0627\u062D\u064A\u0629") ? 403 : 400;
      res.status(status).json({ ok: false, error: msg });
    }
  });
  app2.post("/api/reactions", requireAuth, async (req, res) => {
    const parsed = reactionMutationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0641\u0627\u0639\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
      });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const result = await container.forumUseCases.addReaction(parsed.data, accessToken);
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062A\u0641\u0627\u0639\u0644."
      });
    }
  });
  app2.delete("/api/reactions", requireAuth, async (req, res) => {
    const parsed = reactionMutationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0641\u0627\u0639\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
      });
      return;
    }
    const accessToken = req.cookies?.[SESSION_COOKIE];
    try {
      const result = await container.forumUseCases.removeReaction(parsed.data, accessToken);
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u0627\u0639\u0644."
      });
    }
  });
  app2.post("/api/ai/mentor", async (req, res) => {
    const ipCheck = rateLimiter.consume(`mentor:ip:${hashIp(req.ip)}`, 20, 9e5);
    if (!ipCheck.allowed) {
      res.setHeader("Retry-After", String(ipCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0644\u0644\u0627\u0633\u062A\u0634\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u0642\u0646\u064A\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0644\u064A\u0644\u0627\u064B."
      });
      return;
    }
    const parsed = aiMentorQuerySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message ?? "\u0627\u0644\u0633\u0624\u0627\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D"
      });
      return;
    }
    const prompt = parsed.data.prompt;
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        ok: false,
        error: "\u062E\u062F\u0645\u0629 \u0627\u0644\u0645\u0631\u0634\u062F \u0627\u0644\u0630\u0643\u064A \u063A\u064A\u0631 \u0645\u0641\u0639\u0651\u0644\u0629 \u062D\u0627\u0644\u064A\u0627\u064B: \u064A\u0631\u062C\u0649 \u0625\u0636\u0627\u0641\u0629 \u0645\u0641\u062A\u0627\u062D GEMINI_API_KEY \u0641\u064A \u0644\u0648\u062D\u0629 Settings > Secrets."
      });
      return;
    }
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
    const systemInstruction = "\u0623\u0646\u062A \u0627\u0644\u0645\u0631\u0634\u062F \u0627\u0644\u062A\u0642\u0646\u064A \u0627\u0644\u0645\u0639\u0645\u0627\u0631\u064A \u0644\u0645\u0646\u0635\u0629 Yemen Devs (\u0645\u0644\u062A\u0642\u0649 \u0645\u0628\u0631\u0645\u062C\u064A \u0627\u0644\u064A\u0645\u0646). \u0645\u0647\u0645\u062A\u0643 \u062A\u0642\u062F\u064A\u0645 \u0627\u0633\u062A\u0634\u0627\u0631\u0627\u062A \u0647\u0646\u062F\u0633\u064A\u0629 \u0645\u062A\u0642\u062F\u0645\u0629\u060C \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0623\u0643\u0648\u0627\u062F\u060C \u0646\u0635\u0627\u0626\u062D \u0645\u0639\u0645\u0627\u0631\u064A\u0629 \u0627\u0644\u0648\u064A\u0628 \u0648\u0642\u0648\u0627\u0639\u062F \u0628\u064A\u0627\u0646\u0627\u062A PostgreSQL \u0648\u0633\u064A\u0627\u0633\u0627\u062A RLS \u0648\u062A\u0637\u0628\u064A\u0642\u0627\u062A Offline-First. \u062A\u062D\u062F\u062B \u0628\u0644\u063A\u0629 \u0639\u0631\u0628\u064A\u0629 \u062A\u0642\u0646\u064A\u0629 \u0648\u0627\u0636\u062D\u0629 \u0648\u0645\u0628\u0627\u0634\u0631\u0629 \u0645\u0639 \u0623\u0645\u062B\u0644\u0629 \u0643\u0648\u062F \u0645\u062F\u0642\u0642\u0629.";
    const maxAttempts = 2;
    const attemptTimeoutMs = 25e3;
    let lastError = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => {
        controller.abort(new Error(`Gemini request timed out after ${attemptTimeoutMs}ms`));
      }, attemptTimeoutMs);
      try {
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: prompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: controller.signal
          }
        });
        clearTimeout(timeoutHandle);
        const reply = response.text?.trim() || "\u0639\u0630\u0631\u064B\u0627\u060C \u0644\u0645 \u0623\u062A\u0645\u0643\u0646 \u0645\u0646 \u0627\u0633\u062A\u062E\u0631\u0627\u062C \u0625\u062C\u0627\u0628\u0629 \u0645\u0646\u0627\u0633\u0628\u0629 \u0641\u064A \u0627\u0644\u0648\u0642\u062A \u0627\u0644\u062D\u0627\u0644\u064A.";
        res.json({ ok: true, data: { reply, source: "gemini" } });
        return;
      } catch (err) {
        clearTimeout(timeoutHandle);
        lastError = err;
        const message = err instanceof Error ? err.message : String(err);
        const isClientConfigError = message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED") || message.includes("400") || message.includes("403") || message.includes("404");
        if (isClientConfigError || attempt === maxAttempts) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
      }
    }
    const errorMessage = lastError instanceof Error ? lastError.message : String(lastError);
    if (errorMessage.includes("API_KEY_INVALID") || errorMessage.includes("PERMISSION_DENIED")) {
      res.status(403).json({
        ok: false,
        error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u0641\u062A\u0627\u062D Gemini API. \u064A\u0631\u062C\u0649 \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0625\u0639\u062F\u0627\u062F \u0641\u064A Settings > Secrets."
      });
      return;
    }
    if (errorMessage.includes("RESOURCE_EXHAUSTED") || errorMessage.includes("429")) {
      res.status(429).json({
        ok: false,
        error: "\u062A\u0645 \u0627\u0633\u062A\u0646\u0641\u0627\u062F \u062D\u0635\u0629 \u0627\u0644\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0645\u0624\u0642\u062A\u0629 \u0644\u062E\u062F\u0645\u0629 Gemini. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F \u0642\u0644\u064A\u0644."
      });
      return;
    }
    if (errorMessage.includes("timed out") || errorMessage.includes("AbortError")) {
      res.status(504).json({
        ok: false,
        error: "\u0627\u0633\u062A\u063A\u0631\u0642 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062E\u062F\u0645\u0629 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0648\u0642\u062A\u064B\u0627 \u0623\u0637\u0648\u0644 \u0645\u0646 \u0627\u0644\u0645\u062A\u0648\u0642\u0639. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649."
      });
      return;
    }
    res.status(502).json({
      ok: false,
      error: "\u062A\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u0645\u0631\u0634\u062F \u0627\u0644\u0630\u0643\u064A \u0641\u064A \u0627\u0644\u0648\u0642\u062A \u0627\u0644\u062D\u0627\u0644\u064A. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0644\u0627\u062D\u0642\u064B\u0627."
    });
  });
  app2.use((err, req, res, _next) => {
    const errorObj = err instanceof Error ? err : new Error(String(err));
    console.error(`[API Error] ${req.method} ${req.originalUrl || req.url}:`, errorObj.message);
    if (res.headersSent) {
      return;
    }
    const message = errorObj.message || "\u062E\u0637\u0623 \u062F\u0627\u062E\u0644\u064A \u0641\u064A \u0627\u0644\u062E\u0627\u062F\u0645";
    const isAuthError = message.includes("\u063A\u064A\u0631 \u0645\u0635\u0631\u062D") || message.includes("\u062C\u0644\u0633\u0629") || message.includes("\u0635\u0644\u0627\u062D\u064A\u0629");
    const status = isAuthError ? 401 : 500;
    res.status(status).json({
      ok: false,
      error: message,
      path: req.originalUrl || req.url,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  return app2;
}

// src/vercelHandler.ts
dotenv2.config();
var app;
try {
  app = createApiApp();
} catch (bootErr) {
  console.error("[Vercel Serverless Boot Failure]", bootErr);
  app = express2();
  app.use((req, res) => {
    res.status(500).json({
      ok: false,
      error: "\u062A\u0639\u0630\u0631 \u062A\u0647\u064A\u0626\u0629 \u062E\u0627\u062F\u0645 API \u0639\u0644\u0649 Vercel. \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0645\u062A\u063A\u064A\u0631\u0627\u062A \u0627\u0644\u0628\u064A\u0626\u0629.",
      details: bootErr instanceof Error ? bootErr.message : String(bootErr),
      path: req.originalUrl || req.url,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
}
app.use((err, req, res, _next) => {
  const message = err instanceof Error ? err.message : "\u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u062A\u0648\u0642\u0639 \u0641\u064A \u0627\u0644\u062E\u0627\u062F\u0645";
  console.error("[Vercel Global Error]", message);
  if (!res.headersSent) {
    res.status(500).json({
      ok: false,
      error: message,
      path: req.originalUrl || req.url,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  }
});
var vercelHandler_default = app;
export {
  vercelHandler_default as default
};
