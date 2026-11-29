# المعايير الأمنية — Security Baseline (Phase 2)

## 1. إدارة الجلسات والأسرار
- **عزل الأسرار**: مفاتيح `SUPABASE_SERVICE_ROLE_KEY` و`GOOGLE_CLIENT_SECRET` و`DATABASE_URL` تعمل حصراً على خادم Express في `src/layers/12-data-adapters/server/` ولا تُربط بأي بادئة `VITE_` ولا تدخل في حزمة المتصفح `dist/`.
- **منع تسريب JWT للمتصفح**: لا ترسل نقاط `/api/auth/*` أي `access_token` أو `refresh_token` في JSON، ولا يُخزّن أي توكن في `localStorage` أو `sessionStorage`. تُدار الجلسات بالكامل عبر `HttpOnly` Cookies (`yd_session`, `yd_refresh`).

## 2. الحماية من الهجمات الشائعة
- **منع User Enumeration**:
  - فشل تسجيل الدخول يرجع دائماً خطأً موحداً `"بيانات الدخول غير صحيحة"` (`401`).
  - طلب استعادة كلمة المرور يرجع دائماً استجابة محايدة (`200`).
  - الملفات الخاصة (`is_public = false`) أو المحذوفة تعيد `404` موحداً لغير المالك أو المشرف.
- **Rate Limiting**:
  - محاولات الدخول والتسجيل والاستعادة: `5/min/IP` و`20/hr/email` (`429` + `Retry-After`).
  - تحديث الملف الشخصي: `30/hr/user`.
  - رفع الصورة الشخصية: `5/hr/user`.
- **أمان رفع الصور (`POST /api/profile/avatar`)**:
  - التحقق من الحد الأقصى (`2MB`) وفحص **Magic Bytes** الحقيقية للملف (`JPEG`/`PNG`/`WebP`) وليس الامتداد فقط.
  - إعادة المعالجة عبر `sharp` إلى `512x512 WebP` مع إزالة بيانات EXIF بالكامل، وحفظها في حاوية `avatars` الخاصة (`public = false`) والوصول عبر Signed URLs فقط.
- **منع Mass Assignment & Privilege Escalation**:
  - استخدام `profileUpdateSchema` (Zod) لتبييض الحقول المسموح بتحديثها في `PATCH /api/profile/me` ومنع تعديل `is_admin` أو `deleted_at` أو `suspended_until`.
- **سجل التدقيق (`audit_log`)**:
  - تسجيل أحداث التسجيل والدخول وتغيير كلمة المرور وتعديل الملف وحذف الحساب مع `sha256(ip + serverSalt)`.
