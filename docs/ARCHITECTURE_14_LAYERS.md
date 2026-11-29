# مرجع معمارية الطبقات الأربع عشرة — 14-Layer Architecture Standard

> **توضيح جوهري:**
> تمثل **الطبقات الأربع عشرة (14 Logical Layers)** هنا **معيارًا معماريًا خاصًا بمشروع ملتقى مبرمجي اليمن**، صُمم استنادًا إلى مبادئ *Clean Architecture* و*Layered Architecture* و*Separation of Concerns* وانضباط اتجاه التبعيات. **هي ليست معيارًا عالميًا ثابتًا، ولا تعني إطلاقًا إنشاء 14 خدمة أو 14 خادمًا منفصلًا**؛ بل هي حدود برمجية منضبطة داخل Modular Monolith واحد.

---

## 1. جدول الطبقات ومسؤولياتها ومواقعها الفعلية

| # | الطبقة | المسؤولية الدقيقة | المسار الفعلي في المشروع | ما يُمنع داخلها |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Device & Platform Layer** | التعامل الآمن مع بيئة المتصفح (Viewport، `dir`، `.dark`، `localStorage`، حالة الاتصال) | `src/layers/01-device-platform/` | منطق الأعمال أو استدعاءات API |
| **2** | **Presentation Layer** | الصفحات العشر وهيكل التخطيط التفاعلي (Sidebar، Topbar، MobileNav) | `src/layers/02-presentation/` | الوصول المباشر لبيانات Demo أو قواعد التحقق الخام |
| **3** | **Design System Layer** | متغيرات CSS، الألوان، الخطوط، والـ Primitives الموحدة (Button، Card، Input، Tabs) | `src/layers/03-design-system/` + `src/index.css` | منطق التوجيه أو حالة النطاق |
| **4** | **UI State Layer** | حالة الواجهة في المتصفح (الفلاتر، القوائم المنبثقة، التبويبات، سياق الحالة المحلية) | `src/layers/04-ui-state/` | قواعد الأعمال أو الوصول المباشر لـ Supabase |
| **5** | **Routing & Entry Points Layer** | تعريف المسارات العشر ومزامنة عنوان URL عبر History API | `src/layers/05-routing/` | تفاصيل بناء البطاقات أو محولات البيانات |
| **6** | **Authentication & Authorization Layer** | بوابة الصلاحيات (في المرحلة 1: حدود Demo صريحة بلا مصادقة وهمية) | `src/layers/06-auth-boundary/` | تزوير حالة مستخدم مسجل أو تخزين أسرار |
| **7** | **Application & Use Cases Layer** | تنسيق تدفق العمليات عبر عقود Layer 11 المحقونة فقط (`ICommunityRepository`, `IDraftStorageContract`, `IAccessBoundaryContract`) | `src/layers/07-application/` | استيراد `06` أو `12` أو `13` أو React/DOM/Supabase |
| **8** | **Domain Layer** | الكيانات والأنواع الخالصة (`CommunityPost`, `DeveloperProject`, `AccessBoundaryState`, `StoredComposerDraft`, إلخ) | `src/layers/08-domain/` | **يُمنع تمامًا** استيراد React أو Express أو Supabase أو DOM |
| **9** | **Business Rules Layer** | القواعد النقية للفرز، المطابقة، حساب أولوية العرض، وقواعد النطاق | `src/layers/09-business-rules/` | أي آثار جانبية (Side Effects) أو استدعاءات شبكة/React |
| **10** | **Validation Layer** | التحقق النقي من المدخلات والمسودات وإرجاع رسائل خطأ عربية/إنجليزية واضحة | `src/layers/10-validation/` | التعديل المباشر على DOM أو التخزين |
| **11** | **Repository Contracts Layer** | عقود TypeScript النقية (`ICommunityRepository`, `IDraftStorageContract`, `IAccessBoundaryContract`) | `src/layers/11-repository-contracts/` | أي تنفيذ فعلي أو بيانات Demo أو استعلامات SQL |
| **12** | **Data Adapters Layer** | تنفيذ عقود الطبقة 11 (في المرحلة 1: `DemoCommunityAdapter` لبيانات Demo المعزولة) | `src/layers/12-data-adapters/` | تسريب تفاصيل الـ Adapter للواجهة مباشرة |
| **13** | **Persistence Layer** | محول التخزين المحلي القابل للاستبدال (`LocalStorageDraftAdapter`)؛ لاحقًا PostgreSQL | `src/layers/13-persistence/` | خلط منطق العرض مع تخزين البيانات |
| **14** | **External Integrations Layer** | حدود الخدمات الخارجية (الخطوط، ولاحقًا GitHub/Storage/AI دون كشف مفاتيح) | `src/layers/14-external-integrations/` | وضع مفاتيح سرية داخل حزمة العميل |

---

## 2. اتجاه الاعتماديات الصارم (Dependency Direction)
```text
  [Composition Root: src/compositionRoot.ts] ──(wires 06, 12, 13 into 07)──┐
                                                                           ▼
02-presentation ──► 03-design-system                                07-application
       │                                                                   │
       ├──► 04-ui-state ───────────────────────────────────────────────────┤
       ├──► 05-routing                                                     ├──► 09-business-rules ──► 08-domain
       │                                                                   ├──► 10-validation     ──► 08-domain
       └──► 01-device-platform ◄── 13-persistence (implements 11)          └──► 11-contracts      ──► 08-domain
                                   06-auth-boundary (implements 11) ───────────────▲
                                   12-data-adapters (implements 11) ───────────────┘
```

### قواعد منع تجاوز الطبقات (Anti-Bypass Rules)
1. **النواة الخالصة (Pure Core)**: الطبقات `08`، `09`، `10`، `11` لا تستورد أبدًا `react`، `react-dom`، `express`، `@supabase/*`، `window`، `document`، أو `localStorage`.
2. **منع تسرب التنفيذ إلى التطبيق (DIP)**: الطبقة `07-application` تعتمد حصريًا على عقود `11-repository-contracts` ولا تستورد `06-auth-boundary` أو `12-data-adapters` أو `13-persistence`؛ ويتم الحقن عبر `src/compositionRoot.ts`.
3. **منع اتصال العرض بالمصدر مباشرة**: الطبقة `02` (الصفحات والمكونات) و`04` (UI State) لا تستورد `06` أو `12` أو `13` نهائيًا.

---

## 3. مثال على تدفق عملية كاملة (Create Local Demo Post)
1. **Presentation (`HomeFeedPage`)**: يكتب المستخدم عنوانًا ومحتوى، ثم يضغط "معاينة النشر محليًا".
2. **UI State (`CommunityProvider`)**: يمرر المدخلات إلى دالة حالة الاستخدام في طبقة التطبيق.
3. **Auth Boundary (`06-auth-boundary`)**: يؤكد أن الجلسة تعمل في وضع `phase-1-demo-preview` وأن النشر محلي فقط.
4. **Validation (`10-validation`)**: يتحقق من طول العنوان والمحتوى والوسوم ويرجع أي خطأ بلغة واضحة.
5. **Business Rules (`09-business-rules`)**: ينشئ الكيان المعتمد وفق قواعد النطاق ويحسب ترتيب العرض.
6. **Persistence (`13-persistence`)**: يحذف المسودة المحلية المؤقتة بعد نجاح الإدراج في حالة الجلسة الحالية.
7. **Presentation**: تُعرض البطاقة فورًا مع شارة "منشور محلي تجريبي (Demo)" وتنبيه صريح بأنه غير محفوظ على خادم.

---

## 4. اختبارات الالتزام المعماري (Automated Enforcement)
يضم المشروع اختبارًا آليًا في `tests/architecture-layers.test.ts` يفحص فعليًا ملفات الطبقات `08` و`09` و`10` و`11` و`02` للتأكد من عدم وجود أي استيراد مخالف لاتجاه الاعتماديات قبل اعتماد أي مهمة.

---

## 5. عيوب المقاييس والتنازلات المعمارية (Trade-offs & Friction)

رغم أن معمارية الطبقات الأربع عشرة توفر انضباطًا هندسيًا عاليًا وعزلًا تامًا للنواة الخالصة، إلا أنها تنطوي على بعض التنازلات (Trade-offs) واحتكاك تشغيلي يجب إدراكه:

1. **احتكاك إضافة الميزات (Feature Friction / Boilerplate)**:
   - يتطلب تمرير أي بيانات جديدة أو ميزة بسيطة (مثل إضافة حقل للملف الشخصي أو مفضلة) تعديل عدة طبقات بالتتابع (Domain -> Rules -> Validation -> Contracts -> UseCases -> UI State -> Presentation)، مما يزيد من حجم الشيفرة البرمجية المبدئية مقارنة بالمشاريع المسطحة (Flat SPAs).

2. **حدود المسؤوليات بين الطبقات (06, 07, 08, 09, 10)**:
   - **الطبقة 06 (Auth Boundary)**: تفصل سياسات الجلسة والصلاحيات، مما قد يؤدي أحيانًا إلى تداخل طفيف مع منطق الاستخدام في الطبقة 07 عند محاولة تقييد الإجراءات.
   - **الطبقة 07 (Application Use Cases)**: تلعب دور المنسق المركزي (Orchestrator)، مما قد تحول ملفاتها إلى نقاط تجمع لعدة استدعاءات إذا لم يُفصل المنطق بدقة داخل الطبقة 09 (Business Rules).
   - **الطبقة 08 (Domain) مقابل 09 و 10**: الفصل الصارم بين الكيانات (08) وقواعد العمل (09) والتحقق (10) يتطلب انضباطًا ذهنيًا لتجنب تكرار التعريفات أو وضع التحقق داخل النطاق خطأً.

