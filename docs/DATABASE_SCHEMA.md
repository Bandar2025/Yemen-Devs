# مخطط قاعدة البيانات المستقبلية — Database Schema (Phase 2+ Blueprint)

> **تنبيه المرحلة الأولى:** لا يوجد أي اتصال بقاعدة بيانات في المرحلة الأولى. يوثق هذا الملف المخطط العلائقي المعتمد لـ **PostgreSQL / Supabase** عند الانتقال إلى المرحلتين الثانية والثالثة.

---

## 1. مبادئ التصميم المعتمدة
- **UUID Primary Keys**: جميع الجداول تستخدم `uuid DEFAULT gen_random_uuid()`.
- **العلاقات الصريحة والفهارس**: استخدام Foreign Keys وUnique Constraints وفهارس GIN للوسوم والبحث النصي العربي.
- **Soft Delete & Timestamps**: حقول `created_at`, `updated_at`, و`deleted_at` للمحتوى القابل للاستعادة.
- **Row Level Security (RLS)**: تفعيل RLS على كافة الجداول وعدم الاعتماد على إخفاء الواجهة فقط.

---

## 2. الكيانات الرئيسية وعلاقاتها

```text
auth.users (Supabase Auth)
   │ 1:1
   ▼
profiles (id, username, full_name, city, specialty, bio, availability, created_at)
   ├──► profile_skills (profile_id, skill_id, level) ◄── skills (id, slug, name_ar, name_en)
   ├──► posts (id, author_id, kind[feed|discussion|question], title, body, status, solved_comment_id, created_at, deleted_at)
   │       ├──► comments (id, post_id, author_id, parent_id, body, is_accepted, created_at)
   │       ├──► post_tags (post_id, tag_id) ◄── tags (id, slug, label_ar, label_en)
   │       ├──► reactions (post_id, user_id, kind) [UNIQUE(post_id, user_id, kind)]
   │       └──► bookmarks (user_id, target_type, target_id) [UNIQUE(user_id, target_type, target_id)]
   ├──► projects (id, owner_id, title, summary, maturity, repo_url, demo_url, seeking_contributors, created_at)
   │       └──► project_tools (project_id, tool_id) ◄── tools (id, slug, name, category, license_type, url)
   ├──► group_memberships (group_id, user_id, role, joined_at) ◄── groups (id, slug, name, region_or_topic, is_private)
   └──► reports (id, reporter_id, target_type, target_id, reason, status, reviewed_by, created_at)
```

---

## 3. سياسات Row Level Security (RLS) المخططة
1. **`profiles`**: القراءة متاحة للعامة للملفات النشطة؛ التحديث محصور بـ `auth.uid() = id`.
2. **`posts` و`comments`**: القراءة للمنشورات غير المحذوفة (`deleted_at IS NULL`)؛ الإنشاء يتطلب `auth.uid() = author_id`؛ التعديل والحذف للمالك أو المشرف عبر دالة تحقق خادمية موثقة.
3. **`bookmarks` و`notifications`**: قراءة وكتابة خاصة بالمالك فقط (`auth.uid() = user_id`).
4. **`reports` و`audit_logs`**: محصورة بـ `reporter_id` عند الإنشاء، وللمشرفين المعتمدين فقط عند المراجعة.

---

## 4. استراتيجية الترحيل (Migrations Strategy)
- تُدار التعديلات عبر SQL Migrations متسلسلة وقابلة للتكرار (`supabase/migrations/YYYYMMDDHHMMSS_name.sql`).
- تُفصل بيانات البذرة التجريبية (`seed.sql`) عن بيانات الإنتاج ولا تُشغّل إلا في البيئات المحلية والتجريبية.
