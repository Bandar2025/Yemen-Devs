# ملتقى مبرمجي اليمن — Yemen Developers Community

منصة تقنية مجتمعية عربية مصممة لتكون المرجع والبيت الهندسي للمبرمجين ومهندسي البرمجيات في اليمن والمهجر.

> **حالة المشروع الحالية: المرحلة الثانية (Phase 2 — Authentication, User Profiles & Database Foundation)**
> يتضمن هذا الإصدار خادم Express BFF على المنفذ `3000`، جلسات `HttpOnly` Cookies، مصادقة البريد/كلمة المرور وGoogle OAuth، صفحات التسجيل والدخول واستعادة كلمة المرور وإعدادات الملف الشخصي والحساب، وحزم الترحيل الكاملة لـ Supabase PostgreSQL + RLS + pgTAP + Private Avatars Storage.
> يدعم النظام وضعين عبر `VITE_APP_MODE`: `"demo"` (تشغيل محلي كامل في الذاكرة عبر Express دون الحاجة لمفاتيح Supabase) و`"production"` (يتصل بـ Supabase ويفشل بصراحة عند غياب المفاتيح المطلوبة).

---

## الأوامر المتاحة

```bash
# تشغيل Express BFF + Vite على المنفذ 3000
npm run dev

# فحص TypeScript
npm run typecheck

# فحص ESLint وقواعد الطبقات الـ 14
npm run lint

# تشغيل اختبارات الوحدة والمعمارية
npm test

# تشغيل اختبارات Playwright E2E
npm run test:e2e

# بناء النسخة الإنتاجية
npm run build

# تشغيل الخادم الإنتاجي
npm start
```

---

## فهرس الوثائق الهندسية (`docs/`)

- [`docs/AUTH_FLOW.md`](docs/AUTH_FLOW.md) — تدفق المصادقة وجلسات `HttpOnly` Cookies
- [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) — مخطط PostgreSQL الفعلي وسياسات RLS وحاوية `avatars`
- [`docs/SECURITY.md`](docs/SECURITY.md) — الضوابط الأمنية، Rate Limiting، Magic Bytes، وحماية الأسرار
- [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md) — عقود Layer 11 ونقاط نهاية Express BFF
- [`docs/ARCHITECTURE_14_LAYERS.md`](docs/ARCHITECTURE_14_LAYERS.md) — المرجع التفصيلي للطبقات الأربع عشرة
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — سجل القرارات المعمارية (ADRs)
- [`docs/TESTING_STRATEGY.md`](docs/TESTING_STRATEGY.md) — استراتيجية الاختبارات ومعايير القبول
