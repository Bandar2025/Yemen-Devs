# عقود الواجهات البرمجية — API Contracts & Repository Interfaces

> **ملاحظة المرحلة الأولى:** في هذه المرحلة لا توجد نقاط نهاية API خلفية فعّالة (`/api/*`). يحدد هذا المستند عقود طبقة `11-repository-contracts` المطبقة حاليًا داخل التطبيق، وعقود الواجهات المستقبلية للمرحلتين 2 و3.

---

## 1. عقود المستودعات الحالية (Layer 11: `ICommunityRepository`)
تلتزم جميع الصفحات وحالات الاستخدام بهذه العقود بصرف النظر عن مصدر البيانات:
- `getSnapshot()`: يعيد حزمة البيانات الأولية المصنفة بوضوح كـ `source: 'demo-seed'` في المرحلة الأولى.
- `getPosts(filter)`: استعلام المنشورات والنقاشات والأسئلة.
- `getProjects(filter)`: استعلام معرض المشاريع.
- `getTools(filter)`: استعلام مكتبة الأدوات.
- `getAiUpdates(filter)`: استعلام مستجدات الذكاء الاصطناعي.
- `getGroups(filter)`: استعلام المجموعات التقنية.
- `getLearningResources(filter)`: استعلام مسارات التعلم.
- `getMembers(filter)`: استعلام دليل الأعضاء والملف الشخصي التجريبي.

---

## 2. العقود المخططة للمرحلتين 2 و3 (Future Express BFF / Supabase Endpoints)

| المسار المخطط | الطريقة | الغرض | المتطلب الأمني |
| :--- | :--- | :--- | :--- |
| `/api/v1/health` | `GET` | فحص جاهزية الخادم عند تفعيل BFF | عام |
| `/api/v1/posts` | `GET / POST` | قراءة الموجز بـ Pagination أو إنشاء منشور | جلسة موثقة + Validation + Rate Limit |
| `/api/v1/posts/:id/comments` | `GET / POST` | جلب التعليقات وإضافة تعليق | جلسة موثقة + Validation |
| `/api/v1/posts/:id/reactions` | `PUT` | تبديل تفاعل المستخدم | جلسة موثقة + Unique Constraint |
| `/api/v1/reports` | `POST` | رفع بلاغ عن مخالفة | جلسة موثقة + Rate Limit |
