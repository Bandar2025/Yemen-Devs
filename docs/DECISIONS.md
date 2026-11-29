# سجل القرارات المعمارية — Architecture Decision Records (ADRs)

## ADR-001: اعتماد Vite 8 + React 19 + TypeScript + Express بدل Next.js App Router
- **الحالة:** معتمد ونهائي (Accepted — Binding Supervisory Decision)
- **السياق:** بيئة التشغيل الحالية مبنية على Vite `8.3.0` + React `19.0.1` + TypeScript `~5.9.3` + Express `4.21.2` على المنفذ `3000`، مع استثمار قائم في معمارية الطبقات الـ 14.
- **القرار:** الإبقاء على `Vite + React + Express BFF + Supabase + PostgreSQL RLS` دون الهجرة إلى Next.js. سيتم معالجة تحسين محركات البحث (SEO) للصفحات العامة في المرحلة الرابعة عبر طبقة Prerender منفصلة (Astro) وليس بإعادة كتابة التطبيق.
- **التبعات:** حماية الاستثمار المعماري القائم، توفير بوابة أمان خادمية عبر Express (`HttpOnly` cookies)، ومنع تسريب أسرار Supabase إلى المتصفح.

## ADR-002: اعتماد معمارية الطبقات الأربع عشرة كمعيار خاص بالمشروع
- **الحالة:** معتمد (Accepted)
- **القرار:** تقسيم الكود داخل Modular Monolith واحد إلى 14 طبقة منطقية ذات اتجاه تبعية أحادي، مع اختبار آلي (`tests/architecture-layers.test.ts`) وقواعد ESLint تمنع استيراد `13-persistence` أو `06-auth-boundary` داخل `07-application`، وتمنع استيراد React داخل `08-domain`، وتقصر استيراد `@supabase/supabase-js` على `12-data-adapters/server/` فقط.

## ADR-003: موجه مسارات خفيف الوزن فوق History API
- **الحالة:** معتمد (Accepted)
- **القرار:** تنفيذ موجه مسارات مكتوب بـ TypeScript في الطبقة `05-routing` يعتمد على `window.history.pushState` و`popstate`، مع الإبقاء على `APP_ROUTES` (10 صفحات مجتمعية) وتوسيعه لمطابقة مسارات المرحلة الثانية (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/u/:username`, `/settings/profile`, `/settings/account`).

## ADR-004: جلسات HttpOnly Cookies عبر Express BFF بدل LocalStorage JWT
- **الحالة:** معتمد (Accepted — Phase 2)
- **القرار:** يُمنع إرسال `access_token` أو `refresh_token` في استجابات JSON أو تخزينها في `localStorage`/`sessionStorage`. يدير Express ملفات تعريف الارتباط `yd_session` (`HttpOnly, SameSite=Lax, Path=/`) و`yd_refresh` (`HttpOnly, SameSite=Strict, Path=/api/auth/refresh`) ويضبط `Secure` تلقائياً عند الاتصال عبر HTTPS.

## ADR-005: فصل وضع المعاينة (`VITE_APP_MODE="demo"`) عن الإنتاج (`"production"`)
- **الحالة:** معتمد (Accepted — Phase 2)
- **القرار:** يعمل التطبيق في وضع `"demo"` باستخدام `InMemoryDemoAuthAdapter` بدون اتصال بـ Supabase. وفي وضع `"production"` يفشل الخادم والعميل بصراحة عند غياب مفاتيح Supabase المطلوبة دون أي رجوع صامت لوضع المعاينة.
