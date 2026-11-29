# مخطط قاعدة البيانات — Database Schema (Phase 2: Supabase PostgreSQL + RLS)

## 1. الكيانات المعتمدة في الترحيل `20261129000000_profiles_and_audit.sql`

```text
auth.users (Supabase Auth)
   │ 1:1 (id references auth.users(id) on delete cascade)
   ▼
public.profiles
  - id (uuid PK)
  - username (text UNIQUE NOT NULL, ^[a-z0-9_]{3,30}$)
  - display_name (text NOT NULL, 2..60 chars)
  - email (text NOT NULL)
  - avatar_url (text, private storage path "<uid>/avatar.webp")
  - bio (text, <= 500 chars)
  - location (text, <= 100 chars)
  - website, github_url, linkedin_url (text)
  - is_public (boolean DEFAULT true)
  - is_admin (boolean DEFAULT false)
  - suspended_until (timestamptz)
  - deleted_at (timestamptz — Soft Delete)
  - created_at, updated_at (timestamptz + touch_updated_at trigger)

public.audit_log
  - id (bigserial PK)
  - actor_id (uuid -> auth.users.id)
  - action (text NOT NULL)
  - target_type (text)
  - target_id (uuid)
  - ip_hash (text — sha256(ip + serverSalt))
  - user_agent (text)
  - metadata (jsonb)
  - created_at (timestamptz DEFAULT now())
```

---

## 2. سياسات الأمان على مستوى الصفوف (Row Level Security)

- دالة مساعدة غير تكرارية: `public.is_admin_user()` (`SECURITY DEFINER`, `STABLE`, `SET search_path = public`) لتفادي خطأ PostgreSQL `42P17` (Infinite Recursion) عند استعلام `profiles` داخل سياسات RLS.
- **`profiles_select_public`**: القراءة متاحة إذا كان `deleted_at IS NULL` و(`is_public = true` أو `id = auth.uid()` أو `public.is_admin_user()`).
- **`profiles_insert_self`**: الإنشاء فقط لـ `id = auth.uid()`.
- **`profiles_update_self`**: التحديث فقط لـ `id = auth.uid()` أو `public.is_admin_user()`.
- **`profiles_no_delete`**: منع الحذف الفيزيائي (`DELETE USING (false)`) والاعتماد على Soft Delete عبر `deleted_at`.
- **`audit_log_admin_only`**: القراءة محصورة بـ `public.is_admin_user()` والكتابة عبر `service_role` من خادم Express.

---

## 3. حاوية التخزين الخاصة للصور (`storage.buckets: avatars`)

- `public = false`، الحد الأقصى `2MB` (`2097152` بايت)، الصيغ المسموحة `image/jpeg`, `image/png`, `image/webp`.
- سياسات `storage.objects`: محصورة بمسار المجلد الأول `(storage.foldername(name))[1] = auth.uid()::text`.
- يقوم Express بتحويل الصور المرفوعة إلى `512x512 WebP` مع تجريد EXIF عبر `sharp` وإصدار روابط موقعة مؤقتة (`Signed URL`).

---

## 4. التحقق عبر pgTAP

ملف الاختبارات: `supabase/tests/rls_test.sql` ويغطي 7 اختبارات:
1. منع القراءة المجهولة للملف الخاص (`is_public = false`).
2. السماح بالقراءة المجهولة للملف العام (`is_public = true`).
3. السماح للمالك بقراءة ملفه الخاص.
4. منع المستخدم من تعديل ملف مستخدم آخر.
5. السماح للمستخدم بتعديل ملفه الشخصي.
6. منع المستخدم العادي من قراءة `audit_log`.
7. إخفاء الحسابات المحذوفة منطقياً (`deleted_at IS NOT NULL`).
