# المعمارية التقنية العامة — System Architecture

## 1. القرار المعماري الأساسي: Modular Monolith
يُبنى **ملتقى مبرمجي اليمن** وفق نمط **Modular Monolith** مقسّم منطقيًا إلى **14 طبقة** خاصة بالمشروع (مفصّلة في [`ARCHITECTURE_14_LAYERS.md`](./ARCHITECTURE_14_LAYERS.md)).
نختار Modular Monolith في الإصدارات الأولى بدل Microservices للأسباب التالية:
1. تجنب تعقيد التنسيق الموزع والشبكي قبل نضج النطاق.
2. ضمان اتساق العقود والأنواع بين الوحدات داخل مستودع واحد.
3. قابلية فصل أي وحدة عالية الحمل مستقبلًا لأنها معزولة بعقود `Repository Contracts`.

---

## 2. بيئة التشغيل المعتمدة في المرحلة الأولى
- **Frontend**: `Vite ^8.3.0` + `React ^19.0.1` + `TypeScript ^7.0.2` + `Tailwind CSS ^4.3.3`
- **Icons & Motion**: `lucide-react ^0.546.0` · `motion ^12.23.24`
- **Server Runtime**: `Express ^4.21.2` (مع `tsx` للتشغيل التطويري).

### لماذا لم يُستخدم Next.js App Router هنا؟
أثبت فحص بيئة التشغيل أن Google AI Studio مهيأ تشغيليًا لبناء وتشغيل تطبيقات `Vite + React SPA` (أو `Express + vite.middlewares`) على المنفذ `3000`. استبدال Vite بـ Next.js داخل هذه البيئة يكسر مسارات البناء والمعاينة الافتراضية. ومع ذلك، فإن عزل منطق الأعمال في الطبقات 7–11 يجعل الانتقال إلى أي إطار مستقبلي محدود التأثير على الطبقتين 2 و5 فقط.

---

## 3. التوجيه في المرحلة الأولى (Client-Side Routing)
تعتمد الطبقة الخامسة (`05-routing`) على **موجه مسارات مكتوب بالـ TypeScript فوق Browser History API** (`window.history.pushState` + مستمع `popstate`) بدلاً من تحميل مكتبة توجيه خارجية ثقيلة في هذه المرحلة:
- **المسارات المعرفة مركزيًا**:
  - `/` الرئيسية
  - `/discussions` النقاشات
  - `/qa` الأسئلة والمشكلات
  - `/projects` المشاريع
  - `/tools` مكتبة الأدوات
  - `/ai-updates` الذكاء الاصطناعي والتحديثات
  - `/groups` المجموعات
  - `/learning` التعلم والموارد
  - `/members` الأعضاء
  - `/profile` الملف الشخصي
- **المزايا**: دعم زر الرجوع والتقدم في المتصفح، روابط واضحة، وصفر حجم إضافي في حزمة JS لخدمة أصحاب الإنترنت المحدود في اليمن.
- **ملاحظة الإنتاج**: عند النشر كـ SPA يجب ضبط fallback لإعادة توجيه المسارات غير الملفية إلى `index.html`.

---

## 4. حدود Express في المرحلة الأولى
في **المرحلة الأولى فقط**:
- **لا يشغّل المشروع مسارات `/api/*` تجارية أو وهمية**، ولا يعالج مصادقة أو جلسات خادم.
- يقتصر دور Vite/Express في هذه المرحلة على استضافة حزمة الواجهة وتوفير بيئة تطوير مستقرة على المنفذ `3000`.
- في المراحل 2–5، سيتحول Express (عند الحاجة لعمليات خادم حساسة) إلى **BFF / Security Gateway** مسؤول عن: Rate Limiting، التحقق الخادمي المزدوج، ربط GitHub/AI APIs دون كشف المفاتيح، وتنفيذ Webhooks.

---

## 5. خريطة الترابط بين الوحدات (Module Relationships)
```text
[Members / Profiles] ──(authorId)──► [Posts / Discussions / Q&A] ──► [Comments / Reactions / Bookmarks]
         │                                       │
         ├──(ownerId / contributors)────► [Projects Showcase] ◄──(usedTools)── [Tools Library]
         │                                       │
         └──(memberIds)─────────────────► [Tech Groups] ◄──────(relatedTags)─── [AI Updates & Learning]
```

---

## 6. خطة الانتقال إلى Supabase / PostgreSQL (Phase 2+)
تسمح طبقة `11-repository-contracts` و`12-data-adapters` بترقية المصدر دون تعديل أي صفحة أو مكون واجهة:
1. **المرحلة 1 (الحالية)**: يعمل `DemoCommunityAdapter` على بيانات تجريبية ثابتة مقترنة بحالة الجلسة المحلية ومسودات `localStorage`.
2. **المرحلة 2**: تفعيل `SupabaseAuthGuard` في الطبقة السادسة وربط ملفات الأعضاء في `PostgreSQL` عبر `SupabaseProfileAdapter` مع سياسات RLS.
3. **المرحلة 3–5**: استبدال محولات المحتوى والأدوات والمجموعات تدريجيًا بمحولات `SupabasePostgresAdapter` مع الإبقاء على `localDraftPersistence` لحفظ المسودات عند انقطاع الشبكة.
4. **المرحلة 6**: إضافة `vite-plugin-pwa` وService Worker Caching لقراءة المحتوى المخزن مؤقتًا أثناء انقطاع الإنترنت.
