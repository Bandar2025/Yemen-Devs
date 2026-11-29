# استراتيجية الاختبارات ومعايير القبول — Testing Strategy (Phase 2)

## 1. هرم الاختبارات المعتمد
1. **فحص الأنواع الساكن (`npm run typecheck`)**: `tsc --noEmit` عبر TypeScript `~5.9.3`.
2. **فحص الجودة والمعمارية (`npm run lint`)**: ESLint v9+ مع قيود فرض فصل الطبقات الـ 14، ومنع `localStorage` خارج `13-persistence`/`01-device-platform`، ومنع الفئات الفيزيائية (`ml-`/`mr-`/`pl-`/`pr-`/`left-`/`right-`) في الواجهة.
3. **اختبارات الوحدة والمعمارية (`npm test`)**:
   - `tests/architecture-layers.test.ts`: فحص اتجاهات الاستيراد لجميع الطبقات الـ 14 والتأكد من حصر `@supabase/supabase-js` داخل `12-data-adapters/server/` فقط.
   - `tests/routing.test.ts`: اختبار المسارات الـ 10 الأساسية.
   - `tests/domain-usecases.test.ts`: اختبارات حالات الاستخدام للمجتمع.
   - `tests/auth-profile.test.ts`: اختبارات Zod، Magic Bytes، `AuthUseCases`، `ProfileUseCases`، مسودات السيرة الذاتية، واختبار تكامل Supabase المشروط (`skip` تلقائياً عند غياب بيئة Supabase المحلية).
4. **اختبارات E2E عبر المتصفح (`npm run test:e2e`)**:
   - `e2e/navigation.spec.ts`, `e2e/direction.spec.ts`, `e2e/theme.spec.ts`.
   - `e2e/auth-profile.spec.ts`: التوجيه عند عدم المصادقة، `404` للملفات الخاصة، دورة التسجيل والتفعيل والدخول وتعديل الملف وثبات الجلسة بعد إعادة التحميل وخلو `localStorage` من JWT، والتحقق من `429` Rate Limiting.
5. **اختبارات قاعدة البيانات RLS (`supabase/tests/rls_test.sql`)**:
   - 7 اختبارات pgTAP تُشغّل عبر `supabase test db` في بيئة تحتوي على Supabase CLI وDocker/PostgreSQL محلي.
