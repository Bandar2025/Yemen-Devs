# ملتقى مبرمجي اليمن — Yemen Developers Community

منصة تقنية مجتمعية عربية مصممة لتكون المرجع والبيت الهندسي للمبرمجين ومهندسي البرمجيات وطلاب تقنية المعلومات والمهتمين بالذكاء الاصطناعي وتطوير الأنظمة الحديثة داخل اليمن وفي المهجر.

> **حالة المشروع الحالية: المرحلة الأولى (Phase 1 — Foundation & Design System)**
> يركز هذا الإصدار على التحقق من بيئة التشغيل، وبناء نظام التصميم الموحد (RTL/LTR، Light/Dark)، والهيكل المتجاوب، والصفحات العشر الأساسية ببيانات تجريبية معزولة (`Demo Preview`)، إضافة إلى حزمة الوثائق الهندسية الكاملة وفق معمارية الطبقات الأربع عشرة الخاصة بالمشروع.
> **لا توجد في هذه المرحلة أي مصادقة إنتاجية أو اتصال بقاعدة بيانات أو APIs خلفية وهمية.**

---

## نتائج فحص بيئة التطوير (Environment Audit)

- **Node.js**: `v22.23.5`
- **npm**: `10.9.9`
- **Frontend Framework & Bundler**: `Vite ^8.3.0` + `React ^19.0.1`
- **Language**: `TypeScript ^7.0.2`
- **Styling**: `Tailwind CSS ^4.3.3` (`@tailwindcss/vite`)
- **Icons & Motion**: `lucide-react ^0.546.0` · `motion ^12.23.24`
- **Server Runtime (جاهز للمراحل اللاحقة)**: `Express ^4.21.2` + `tsx ^4.21.0`
- **PWA Readiness**: متوافقة مع Vite عبر `vite-plugin-pwa` في المرحلة السادسة (`docs/ROADMAP.md`).
- **قرار الإطار**: تم الحفاظ على `Vite + React 19 + TypeScript + Express` لأنها البيئة الأصلية المدعومة في Google AI Studio، مع عزل طبقة التوجيه والنطاق بحيث تبقى المنصة نظيفة وقابلة للتوسع.

---

## المعمارية: Modular Monolith بـ 14 طبقة منطقية

يعتمد المشروع **معيار الطبقات الأربع عشرة** كنظام تنظيمي خاص بالمشروع (مستلهم من Clean Architecture وSeparation of Concerns، وليس معيارًا عالميًا ثابتًا ولا 14 خادمًا منفصلًا). راجع التفاصيل الكاملة وقواعد التبعيات في [`docs/ARCHITECTURE_14_LAYERS.md`](docs/ARCHITECTURE_14_LAYERS.md).

---

## الأوامر المتاحة

```bash
# تشغيل بيئة التطوير على المنفذ 3000
npm run dev

# فحص أنواع TypeScript (أُعيدت تسميته إلى typecheck بدل lint لعدم دعم typescript-eslint لـ TS 7.0 بعد)
npm run typecheck

# بناء النسخة الإنتاجية
npm run build

# تشغيل اختبارات الالتزام المعماري والتوجيه وقواعد الأعمال
npm test
```

---

## فهرس الوثائق الهندسية (`docs/`)

- [`docs/PROJECT_CHARTER.md`](docs/PROJECT_CHARTER.md) — ميثاق المشروع والرؤية والحدود
- [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md) — المتطلبات الوظيفية وغير الوظيفية ونطاق MVP
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — المعمارية العامة، التوجيه، وحدود Express وخطة الانتقال إلى Supabase
- [`docs/ARCHITECTURE_14_LAYERS.md`](docs/ARCHITECTURE_14_LAYERS.md) — المرجع التفصيلي للطبقات الأربع عشرة وقواعد منع التجاوز
- [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) — مخطط PostgreSQL المستقبلي وعلاقات الجداول وسياسات RLS
- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — الهوية البصرية، متغيرات CSS، المنطقية RTL/LTR، والمكونات
- [`docs/SECURITY.md`](docs/SECURITY.md) — الضوابط الأمنية، الحماية من XSS/CSRF، وإدارة الجلسات والصلاحيات
- [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md) — عقود الواجهات البرمجية المستقبلية وتدفقات الطلبات
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — خارطة الطريق من المرحلة 0 حتى المرحلة 7
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — سجل القرارات المعمارية (ADR)
- [`docs/TESTING_STRATEGY.md`](docs/TESTING_STRATEGY.md) — استراتيجية الاختبارات ومعايير القبول
