# عقود الواجهات البرمجية — API Contracts & Repository Interfaces (Phase 2)

## 1. عقود المستودعات في الطبقة 11 (`src/layers/11-repository-contracts`)
- `IAuthContract`: التسجيل، تسجيل الدخول، التحقق من البريد، تجديد الجلسة، استعادة كلمة المرور، تغيير كلمة المرور والبريد، الجلسات النشطة، وحذف الحساب منطقياً.
- `IProfileRepository`: قراءة الملف العام/الخاص (`getByUsername`, `getById`)، التحديث الآمن (`updateProfile`)، ورفع الصورة الثنائية (`uploadAvatarBinary`).
- `IBioDraftStorageContract`: حفظ وقراءة ومسح مسودة النبذة التعريفية محلياً عند انقطاع الشبكة.
- `IAuditLoggerContract`: تسجيل أحداث الأمان والتدقيق.

---

## 2. نقاط نهاية Express BFF الفعلية (Phase 2)

| المسار | الطريقة | الغرض | الضوابط الأمنية |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | فحص جاهزية الخادم ووضع التشغيل | عام |
| `/api/auth/register` | `POST` | تسجيل حساب جديد مع تحقق البريد | Zod + Rate Limit `5/min/IP` |
| `/api/auth/verify-email` | `POST` | تأكيد البريد الإلكتروني | Zod + رمز تفعيل |
| `/api/auth/login` | `POST` | تسجيل الدخول وإصدار `HttpOnly` cookies | Rate Limit + خطأ موحد `401` |
| `/api/auth/logout` | `POST` | تسجيل الخروج ومسح الكوكيز | مسح `yd_session` & `yd_refresh` |
| `/api/auth/refresh` | `POST` | تدوير الجلسة عبر `yd_refresh` | `SameSite=Strict` + مسار مقيد |
| `/api/auth/me` | `GET` | جلب بيانات المستخدم الحالي | `yd_session` cookie |
| `/api/auth/reset-request` | `POST` | طلب استعادة كلمة المرور | Rate Limit + استجابة محايدة |
| `/api/auth/reset-confirm` | `POST` | تعيين كلمة مرور جديدة | Zod password policy |
| `/api/auth/google` & `/callback` | `GET` | مصادقة Google OAuth عبر الخادم | OAuth code exchange + profile provisioning |
| `/api/auth/password` | `PATCH` | تغيير كلمة المرور | `yd_session` + تحقق الحالية |
| `/api/auth/email` | `PATCH` | طلب تغيير البريد الإلكتروني | `yd_session` |
| `/api/auth/sessions` & `/:id` | `GET / DELETE` | عرض وإنهاء الجلسات النشطة | `yd_session` |
| `/api/auth/account` | `DELETE` | تعطيل الحساب (`deleted_at`) | `yd_session` + مسح الكوكيز |
| `/api/profile/:username` | `GET` | عرض الملف الشخصي | `404` موحد للملفات الخاصة/المحذوفة |
| `/api/profile/me` | `PATCH` | تحديث حقول الملف الشخصي المسموحة | `yd_session` + Whitelist Zod + `30/hr` |
| `/api/profile/avatar` | `POST` | رفع ومعالجة الصورة الشخصية | Magic Bytes + `sharp` WebP + `5/hr` |
