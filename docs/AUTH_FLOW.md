# تدفق المصادقة والجلسات — Authentication & Session Flow (Phase 2)

## 1. البنية المعمارية للمصادقة (Express BFF + HttpOnly Cookies)

```text
Browser (React SPA)
  │  credentials: 'include' (بدون أي JWT في JSON أو localStorage)
  ▼
Express BFF (server.ts — Port 3000)
  ├── Demo Mode (VITE_APP_MODE="demo"): InMemoryDemoAuthAdapter
  └── Production Mode (VITE_APP_MODE="production"): SupabaseAuthAdapter + SupabaseProfileRepository
        │
        ▼
  Supabase Auth & PostgreSQL RLS + Private Storage (avatars)
```

## 2. مسارات المصادقة الأساسية
1. **التسجيل (`POST /api/auth/register`)**:
   - تحقق Zod (`registerSchema`: بريد صالح، اسم مستخدم `^[a-z0-9_]{3,30}$`، كلمة مرور >= 10 أحرف غير شائعة ولا تطابق البريد).
   - تفعيل التحقق الإلزامي من البريد الإلكتروني (`requiresEmailVerification: true`).
2. **تأكيد البريد (`POST /api/auth/verify-email`)**:
   - تفعيل الحساب قبل السماح بتسجيل الدخول.
3. **تسجيل الدخول (`POST /api/auth/login`)**:
   - Rate Limit: `5/min/IP` و`20/hr/email` -> `429` مع `Retry-After`.
   - رسالة خطأ موحدة (`"بيانات الدخول غير صحيحة"`) لمنع User Enumeration.
   - ضبط `yd_session` (`HttpOnly, SameSite=Lax, Path=/, Max-Age=3600`) و`yd_refresh` (`HttpOnly, SameSite=Strict, Path=/api/auth/refresh, Max-Age=604800`).
4. **تجديد الجلسة (`POST /api/auth/refresh`)**:
   - يقرأ `yd_refresh` من الكوكي ويدوّر الجلسة دون كشف أي توكن في JSON.
   - يعيد `AuthProvider` المحاولة تلقائياً مرة واحدة عند استلام `401`.
5. **تسجيل الدخول عبر Google OAuth (`GET /api/auth/google` -> `/api/auth/google/callback`)**:
   - تبادل رمز OAuth خادمياً عبر Supabase Auth، وإنشاء سجل `profiles` تلقائياً عند أول دخول، ثم التوجيه إلى `/settings/profile`.
6. **استعادة كلمة المرور (`POST /api/auth/reset-request` & `/api/auth/reset-confirm`)**:
   - رسالة رد محايدة دائماً في الطلب الأول لمنع كشف وجود البريد.
