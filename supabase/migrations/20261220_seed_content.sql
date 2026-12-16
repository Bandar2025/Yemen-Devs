-- ==============================================================================
-- Yemen Developers Community — Seed Content Migration (Idempotent & Non-Destructive)
-- File: supabase/migrations/20261220_seed_content.sql
--
-- Adds realistic Yemeni developer community content without deleting any records:
--   1. 5 Yemeni users (auth.users + public.profiles)
--   2. 12 published Arabic technical posts across PWA, Performance, RTL,
--      PostgreSQL, AI, Security, and Engineering Teams (+ tags & post_tags)
--   3. 8 distributed community comments + initial engagement reactions
--   4. 5 Yemeni open-source / startup projects
--   5. 3 Yemeni technical groups in public.curated_content
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Seed 5 Realistic Yemeni Developers (auth.users + public.profiles)
-- ------------------------------------------------------------------------------
do $$
begin
  -- Insert deterministic auth.users rows if they do not already exist
  -- (Trigger `on_auth_user_created` also ensures safe profile creation)
  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  )
  values
    (
      '20000000-0000-4000-8000-000000000001',
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'tariq.sanaa@yemendevs.org',
      '$2a$10$7EqJtq98hPqEX7fNZaFWoO5l3P1Y5Q6kZQv1y2N9r5X4T8z0K2aGa',
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"tariq_sanaa","display_name":"طارق الصنعاني"}'::jsonb,
      now() - interval '90 days',
      now() - interval '2 days'
    ),
    (
      '20000000-0000-4000-8000-000000000002',
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'marwan.aden@yemendevs.org',
      '$2a$10$7EqJtq98hPqEX7fNZaFWoO5l3P1Y5Q6kZQv1y2N9r5X4T8z0K2aGa',
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"marwan_aden","display_name":"مروان العدني"}'::jsonb,
      now() - interval '75 days',
      now() - interval '1 day'
    ),
    (
      '20000000-0000-4000-8000-000000000003',
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'rami.taiz@yemendevs.org',
      '$2a$10$7EqJtq98hPqEX7fNZaFWoO5l3P1Y5Q6kZQv1y2N9r5X4T8z0K2aGa',
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"rami_ai_ye","display_name":"د. رامي التعزي"}'::jsonb,
      now() - interval '60 days',
      now() - interval '12 hours'
    ),
    (
      '20000000-0000-4000-8000-000000000004',
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'arwa.mukalla@yemendevs.org',
      '$2a$10$7EqJtq98hPqEX7fNZaFWoO5l3P1Y5Q6kZQv1y2N9r5X4T8z0K2aGa',
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"arwa_cs_ye","display_name":"أروى الحضرمية"}'::jsonb,
      now() - interval '30 days',
      now() - interval '5 hours'
    ),
    (
      '20000000-0000-4000-8000-000000000005',
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'yasser.ibb@yemendevs.org',
      '$2a$10$7EqJtq98hPqEX7fNZaFWoO5l3P1Y5Q6kZQv1y2N9r5X4T8z0K2aGa',
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"yasser_founder","display_name":"ياسر الإبي"}'::jsonb,
      now() - interval '14 days',
      now() - interval '2 hours'
    )
  on conflict (id) do nothing;

  -- Ensure rich public profile metadata for the 5 seeded developers
  insert into public.profiles (
    id,
    username,
    display_name,
    email,
    bio,
    location,
    github_url,
    is_public,
    is_admin,
    role,
    created_at
  )
  values
    (
      '20000000-0000-4000-8000-000000000001',
      'tariq_sanaa',
      'طارق الصنعاني',
      'tariq.sanaa@yemendevs.org',
      'مطور واجهات أمامية متخصص في أنظمة التصميم العربية (RTL)، تطبيقات PWA، وتحسين تجربة المستخدم على الشبكات المحدودة.',
      'صنعاء، اليمن',
      'https://github.com/tariq-sanaa-dev',
      true,
      false,
      'user',
      now() - interval '90 days'
    ),
    (
      '20000000-0000-4000-8000-000000000002',
      'marwan_aden',
      'مروان العدني',
      'marwan.aden@yemendevs.org',
      'مهندس أنظمة وبنى خلفية يركز على PostgreSQL، سياسات الأمان RLS، وتصميم خدمات عالية الاعتمادية.',
      'عدن، اليمن',
      'https://github.com/marwan-aden-sys',
      true,
      false,
      'moderator',
      now() - interval '75 days'
    ),
    (
      '20000000-0000-4000-8000-000000000003',
      'rami_ai_ye',
      'د. رامي التعزي',
      'rami.taiz@yemendevs.org',
      'باحث ذكاء اصطناعي ومعالجة لغة عربية (Arabic NLP) مهتم بأنظمة الاسترجاع المعزز RAG وتقييم النماذج اللغوية.',
      'تعز، اليمن',
      'https://github.com/rami-arabic-ai',
      true,
      false,
      'user',
      now() - interval '60 days'
    ),
    (
      '20000000-0000-4000-8000-000000000004',
      'arwa_cs_ye',
      'أروى الحضرمية',
      'arwa.mukalla@yemendevs.org',
      'طالبة هندسة برمجيات وباحثة عن مشاريع مفتوحة المصدر لتطبيق مبادئ TypeScript وهندسة الويب الحديثة.',
      'المكلا، حضرموت',
      'https://github.com/arwa-mukalla-cs',
      true,
      false,
      'user',
      now() - interval '30 days'
    ),
    (
      '20000000-0000-4000-8000-000000000005',
      'yasser_founder',
      'ياسر الإبي',
      'yasser.ibb@yemendevs.org',
      'مؤسس شركة تقنية ناشئة في حلول الدفع والخدمات السحابية المحلية، وأقود فرقاً هندسية موزعة في اليمن والخليج.',
      'إب، اليمن',
      'https://github.com/yasser-yemen-tech',
      true,
      false,
      'user',
      now() - interval '14 days'
    )
  on conflict (id) do update
    set
      bio = coalesce(nullif(public.profiles.bio, ''), excluded.bio),
      location = coalesce(nullif(public.profiles.location, ''), excluded.location),
      github_url = coalesce(nullif(public.profiles.github_url, ''), excluded.github_url),
      is_public = true;
exception
  when others then
    raise notice 'Seed auth.users/profiles skipped or partial: %', sqlerrm;
end $$;

-- ------------------------------------------------------------------------------
-- 2. Seed 12 Published Arabic Posts (PWA, Performance, RTL, PostgreSQL, AI, Security, Teams)
-- ------------------------------------------------------------------------------
insert into public.posts (
  id,
  author_id,
  type,
  title,
  body_md,
  status,
  environment_stack,
  question_status,
  discussion_stance,
  category_ar,
  category_en,
  created_at
)
values
  (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'idea',
    'تصميم تطبيقات PWA تتحمل انقطاع الإنترنت في البيئة اليمنية',
    'تواجه معظم تطبيقات الويب في اليمن تحدياً حقيقياً عند تذبذب الاتصال أو الانتقال بين شبكات الجيل الثالث والواي فاي. الاعتماد على بنية Local-First مع Service Workers وIndexedDB يمنح المستخدم تجربة فورية دون فقدان البيانات.

أهم ثلاث خطوات نطبقها حالياً:
١. تخزين المسودات محلياً قبل إرسالها إلى الخادم وإعادة المحاولة تلقائياً عند عودة الاتصال.
٢. استخدام استراتيجية Stale-While-Revalidate لقوائم المنشورات والملفات الثابتة.
٣. تقليص حجم الحزمة الابتدائية لتعمل بسلاسة على الأجهزة المتوسطة والشبكات البطيئة.',
    'published',
    'React 19, Service Workers, IndexedDB',
    null,
    null,
    'تطبيقات الويب التقدمية',
    'PWA',
    now() - interval '2 hours'
  ),
  (
    '30000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000002',
    'discussion',
    'دليل عملي لبناء سياسات RLS محكمة في PostgreSQL دون التضحية بالأداء',
    'كثيراً ما يلاحظ المطورون بطئاً مفاجئاً في الاستعلامات بعد تفعيل Row Level Security، والسبب غالباً يعود إلى استدعاء دوال معقدة أو عمليات ربط متكررة لكل صف دون فهارس مناسبة.

من تجربتنا في مشاريع الإنتاج:
- لفّ دالة التحقق من المستخدم الحالي بصيغة مستقرة وتثبيت مسار البحث يمنع إعادة التقييم غير الضرورية.
- إنشاء فهارس جزئية مطابقة لشروط السياسة مثل الفهارس على حالة النشر وعدم الحذف يضاعف سرعة الجلب.
- فصل عمليات الإدارة الحساسة عبر مسارات خادم محمية يقلل تعقيد السياسات العامة.',
    'published',
    'PostgreSQL 16, Supabase RLS',
    null,
    'الأمان أولاً مع الفهرسة الذكية',
    'قواعد البيانات',
    'PostgreSQL & RLS',
    now() - interval '5 hours'
  ),
  (
    '30000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000001',
    'idea',
    'الخصائص المنطقية في CSS: كيف نبني واجهات عربية RTL خالية من الانكسار؟',
    'الاعتماد على الاتجاهات الفيزيائية مثل اليمين واليسار يضاعف الجهد عند دعم الواجهتين العربية والإنجليزية معاً. التحول الكامل إلى الخصائص المنطقية (Logical Properties) مثل البداية والنهاية في الحواشي والحدود والتنسيقات يجعل المكونات مرنة بطبيعتها.

نقطة عملية مهمة: الأرقام وجداول البيانات وعناوين البريد وأسماء المعرفات البرمجية يجب أن تحافظ على اتجاه القراءة المنضبط مع محاذاة بصرية متوازنة داخل البطاقات العربية.',
    'published',
    'Tailwind CSS v4, CSS Logical Properties',
    null,
    null,
    'الواجهات العربية',
    'RTL Design',
    now() - interval '9 hours'
  ),
  (
    '30000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000003',
    'discussion',
    'تقليل هلوسة النماذج اللغوية العربية عبر أنظمة RAG مهيكلة',
    'عند بناء مساعد ذكي يجيب عن استفسارات هندسية باللغة العربية، يميل النموذج أحياناً لتأليف تفاصيل غير دقيقة إذا اعتمد على المعرفة العامة فقط.

أفضل الممارسات التي أثبتت كفاءتها:
- تقطيع الوثائق التقنية حسب العناوين المنطقية لا حسب عدد الأحرف الثابت.
- دمج البحث النصي الدقيق للمصطلحات الإنجليزية مع البحث الدلالي للنص العربي.
- إلزام النموذج بإرجاع المصادر والتحقق من وجود الإجابة في السياق المسترجع قبل العرض.',
    'published',
    'Gemini API, pgvector, Arabic NLP',
    null,
    'الاسترجاع الهجين هو الحل العملي',
    'الذكاء الاصطناعي',
    'AI & RAG',
    now() - interval '1 day'
  ),
  (
    '30000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000004',
    'question',
    'ما أفضل طريقة لتقليل زمن التحميل الأولي (LCP) في تطبيقات React وVite؟',
    'أعمل حالياً على منصة مجتمعية تحتوي على عدة صفحات وأدوات تفاعلية، ولاحظت ارتفاع حجم حزمة جافاسكربت الأولى على هواتف الفئة المتوسطة.

هل الأفضل الاكتفاء بالتقسيم الكسول للصفحات عبر React.lazy أم يُنصح أيضاً بفصل مكتبات الأيقونات والحركة إلى حزم مستقلة مع تأجيل تحميل الصور غير المرئية؟ وما الأدوات التي تعتمدونها لقياس الأداء الفعلي؟',
    'published',
    'Vite 8, React 19, Core Web Vitals',
    'open',
    null,
    'تحسين الأداء',
    'Performance',
    now() - interval '1 day 6 hours'
  ),
  (
    '30000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000002',
    'idea',
    'تأمين واجهات برمجة التطبيقات BFF وحماية جلسات المستخدمين من الهجمات الشائعة',
    'نقل عمليات المصادقة وإدارة الرموز إلى طبقة وسيطة آمنة (BFF) باستخدام ملفات تعريف ارتباط محصنة يغلق باب سرقة الجلسات عبر المتصفح.

في مراجعاتنا الأمنية الدورية نركز على أربع ركائز:
١. التحقق الصارم من كافة المدخلات عند حدود الخادم عبر Zod قبل ملامسة قاعدة البيانات.
٢. عزل مفاتيح الخدمة السرية تماماً عن حزمة العميل.
٣. تطبيق حدود معدل الطلبات لحماية مسارات الدخول والتسجيل والذكاء الاصطناعي.
٤. تسجيل الأحداث الإدارية الحساسة في سجل تدقيق غير قابل للتعديل.',
    'published',
    'Express, Zod, HttpOnly Cookies',
    null,
    null,
    'الأمن السيبراني',
    'Security',
    now() - interval '2 days'
  ),
  (
    '30000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000005',
    'discussion',
    'كيف ندير فرق التطوير الموزعة في اليمن بكفاءة رغم تحديات الكهرباء والإنترنت؟',
    'إدارة فريق هندسي موزع بين صنعاء وعدن وتعز وحضرموت تتطلب ثقافة تواصل غير متزامن (Async-First) بدلاً من كثرة الاجتماعات المباشرة.

التجربة التي نجحت معنا في شركتنا الناشئة:
- توثيق القرارات المعمارية (ADRs) كتابياً ليعود إليها أي مهندس دون الحاجة لاجتماع مطوّل.
- تقسيم المهام إلى طلبات دمج صغيرة ومستقلة يسهل مراجعتها خلال دقائق.
- تجهيز بيئات تطوير واضحة وموثوقة تقلل الأعطال عند انتقال المبرمجين بين المهام.',
    'published',
    'Engineering Management, ADR, Git Flow',
    null,
    'التواصل غير المتزامن يرفع الإنتاجية',
    'الفرق التقنية',
    'Engineering Teams',
    now() - interval '2 days 14 hours'
  ),
  (
    '30000000-0000-4000-8000-000000000008',
    '20000000-0000-4000-8000-000000000002',
    'idea',
    'فهرسة البحث النصي العربي في PostgreSQL وتجاوز عقبات التشكيل والهمزات',
    'البحث الافتراضي في قواعد البيانات قد يغفل عن الكلمات إذا اختلفت الهمزات أو التاء المربوطة أو حروف التشكيل في المدخلات العربية.

للحصول على نتائج بحث دقيقة وسريعة:
- بناء دالة تطبيع عربية موحدة في PostgreSQL توحّد الألف والياء وتحذف التشكيل الزائد.
- إنشاء فهرس GIN على النص المطبّع لتنفيذ البحث في أجزاء من الثانية.
- دمج البحث الفوري في الواجهة مع مهلة انتظار ذكية لتخفيف الضغط على الخادم.',
    'published',
    'PostgreSQL GIN, Full-Text Search',
    null,
    null,
    'قواعد البيانات',
    'PostgreSQL Search',
    now() - interval '3 days'
  ),
  (
    '30000000-0000-4000-8000-000000000009',
    '20000000-0000-4000-8000-000000000001',
    'idea',
    'ضغط الصور وتحويلها إلى WebP وتطبيق التحميل الكسول لرفع سرعة المنصات',
    'تمثل الصور غير المضغوطة أكثر من 60% من حجم الصفحات في العديد من المشاريع الناشئة. استبدال الصور الثقيلة بصيغ حديثة وتأجيل تحميل الصور خارج نطاق الرؤية الفوري يخفض استهلاك باقة الإنترنت لدى الزائر بشكل ملموس.

كما يفضل دوماً توفير بديل بصري أنيق أو أحرف أولى عند تعذر تحميل الصورة لضمان ثبات ارتفاع البطاقة ومنع قفز المحتوى (CLS).',
    'published',
    'WebP, Lazy Loading, Sharp',
    null,
    null,
    'تحسين الأداء',
    'Performance',
    now() - interval '4 days'
  ),
  (
    '30000000-0000-4000-8000-000000000010',
    '20000000-0000-4000-8000-000000000003',
    'question',
    'ما أفضل استراتيجية لضبط سياق المرشد الذكي لمساعدة المطورين المبتدئين بالعربية؟',
    'نعمل على تطوير مساعد برمجي موجّه للطلبة والخريجين الجدد في اليمن، ونرغب في أن يشرح المفاهيم بلغة عربية سليمة ومبسطة دون إغراقهم بمصطلحات معقدة من البداية.

ما هي أفضل صيغة لتوجيه النظام (System Prompt) وما الاختبارات التي تضمن التزامه بإعطاء أمثلة عملية قصيرة وتجنب المعلومات المغلوطة؟',
    'published',
    'Gemini, Prompt Engineering, EdTech',
    'solved',
    null,
    'الذكاء الاصطناعي',
    'AI & Education',
    now() - interval '4 days 18 hours'
  ),
  (
    '30000000-0000-4000-8000-000000000011',
    '20000000-0000-4000-8000-000000000005',
    'idea',
    'قائمة تحقق عملية لمراجعة الأمان قبل إطلاق أي مشروع SaaS يمني',
    'قبل إطلاق النسخة العامة لأي منتج برمجي، نمرر المشروع على قائمة فحص سريعة تمنع معظم الثغرات المتكررة:
- التحقق من عدم وجود أي مفاتيح سرية داخل الشيفرة المرسلة للمتصفح.
- تفعيل الحماية من التعديلات غير المصرح بها على صلاحيات الحسابات عبر قواعد قاعدة البيانات.
- اختبار الاسترجاع الآمن عند امتلاء قاعدة البيانات أو تعذر الكتابة المؤقت.
- التحقق من ترويسات الأمان الأساسية ومراقبة الأخطاء دون كشف تفاصيل حساسة للمستخدم.',
    'published',
    'AppSec Checklist, SaaS Launch',
    null,
    null,
    'الأمن السيبراني',
    'Security',
    now() - interval '5 days'
  ),
  (
    '30000000-0000-4000-8000-000000000012',
    '20000000-0000-4000-8000-000000000004',
    'discussion',
    'تجربتي في الانتقال من بناء المشاريع الفردية إلى العمل ضمن فريق مفتوح المصدر',
    'أول مشاركة لي في مشروع جماعي علمتني أن كتابة شيفرة تعمل ليست كافية وحدها؛ فالتسمية الواضحة، وتقسيم الطبقات، وكتابة اختبارات لوحدات الأعمال، وتقبّل ملاحظات المراجعة البرمجية (Code Review) هي ما يصنع الفارق الحقيقي في جودة المنتج.

أنصح كل طالب وطالبة في تخصصات التقنية بالبدء بمشروع صغير ومشاركة التقدم هنا مع مجتمع المطورين للحصول على توجيه عملي.',
    'published',
    'Open Source, Clean Architecture, TypeScript',
    null,
    null,
    'الفرق التقنية',
    'Engineering Teams',
    now() - interval '6 days'
  )
on conflict (id) do nothing;

-- Seed Tags and link them to posts
insert into public.tags (name, slug)
values
  ('PWA', 'pwa'),
  ('الأداء', 'الأداء'),
  ('RTL', 'rtl'),
  ('PostgreSQL', 'postgresql'),
  ('الذكاء الاصطناعي', 'الذكاء-الاصطناعي'),
  ('الأمن', 'الأمن'),
  ('الفرق التقنية', 'الفرق-التقنية'),
  ('TypeScript', 'typescript'),
  ('React', 'react')
on conflict (slug) do nothing;

insert into public.post_tags (post_id, tag_id)
select v.post_id::uuid, t.id
from (
  values
    ('30000000-0000-4000-8000-000000000001', 'pwa'),
    ('30000000-0000-4000-8000-000000000001', 'الأداء'),
    ('30000000-0000-4000-8000-000000000001', 'react'),
    ('30000000-0000-4000-8000-000000000002', 'postgresql'),
    ('30000000-0000-4000-8000-000000000002', 'الأمن'),
    ('30000000-0000-4000-8000-000000000003', 'rtl'),
    ('30000000-0000-4000-8000-000000000003', 'react'),
    ('30000000-0000-4000-8000-000000000004', 'الذكاء-الاصطناعي'),
    ('30000000-0000-4000-8000-000000000004', 'postgresql'),
    ('30000000-0000-4000-8000-000000000005', 'الأداء'),
    ('30000000-0000-4000-8000-000000000005', 'react'),
    ('30000000-0000-4000-8000-000000000006', 'الأمن'),
    ('30000000-0000-4000-8000-000000000006', 'typescript'),
    ('30000000-0000-4000-8000-000000000007', 'الفرق-التقنية'),
    ('30000000-0000-4000-8000-000000000008', 'postgresql'),
    ('30000000-0000-4000-8000-000000000008', 'الأداء'),
    ('30000000-0000-4000-8000-000000000009', 'الأداء'),
    ('30000000-0000-4000-8000-000000000009', 'pwa'),
    ('30000000-0000-4000-8000-000000000010', 'الذكاء-الاصطناعي'),
    ('30000000-0000-4000-8000-000000000011', 'الأمن'),
    ('30000000-0000-4000-8000-000000000012', 'الفرق-التقنية'),
    ('30000000-0000-4000-8000-000000000012', 'typescript')
) as v(post_id, slug)
join public.tags t on t.slug = v.slug
join public.posts p on p.id = v.post_id::uuid
on conflict (post_id, tag_id) do nothing;

-- ------------------------------------------------------------------------------
-- 3. Seed 8 Comments Distributed Across Posts + Initial Likes
-- ------------------------------------------------------------------------------
insert into public.comments (
  id,
  post_id,
  author_id,
  body_md,
  is_accepted_answer,
  created_at
)
values
  (
    '40000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    'طرح ممتاز يا @tariq_sanaa، تقليل حجم الحزمة الابتدائية مع حفظ المسودات محلياً فارق جوهري جداً في الاستخدام اليومي داخل اليمن.',
    false,
    now() - interval '90 minutes'
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000004',
    'جربت استراتيجية الاستجابة الفورية من الكاش في مشروع تخرجي وانخفض زمن انتظار المستخدم إلى أقل من نصف ثانية.',
    false,
    now() - interval '45 minutes'
  ),
  (
    '40000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000005',
    'الفهارس الجزئية المطابقة لشروط RLS كانت السبب المباشر في تسريع استعلامات لوحة الإدارة لدينا بأكثر من خمسة أضعاف.',
    false,
    now() - interval '4 hours'
  ),
  (
    '40000000-0000-4000-8000-000000000004',
    '30000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000004',
    'التحول إلى الخصائص المنطقية سهّل علينا كثيراً دعم اللغتين العربية والإنجليزية بنفس المكونات دون تكرار.',
    false,
    now() - interval '7 hours'
  ),
  (
    '40000000-0000-4000-8000-000000000005',
    '30000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000001',
    'الجمع بين البحث النصي للمصطلحات الإنجليزية والبحث الدلالي العربي فكرة عملية جداً لبيئة التوثيق الثنائي اللغة.',
    false,
    now() - interval '20 hours'
  ),
  (
    '40000000-0000-4000-8000-000000000006',
    '30000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000001',
    'أنصح بالبدء بـ React.lazy لجميع الصفحات الثانوية والأدوات الثقيلة، ثم ضبط التحميل الكسول للصور خارج الشاشة الأولى، ومراقبة النتائج عبر Lighthouse.',
    true,
    now() - interval '1 day 2 hours'
  ),
  (
    '40000000-0000-4000-8000-000000000007',
    '30000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000003',
    'سجل التدقيق والتحقق الصارم عند حدود الخادم خط دفاع أساسي يجب أن يبدأ من اليوم الأول لكل مشروع.',
    false,
    now() - interval '1 day 20 hours'
  ),
  (
    '40000000-0000-4000-8000-000000000008',
    '30000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000002',
    'توثيق القرارات المعمارية ADR أنقذ فريقنا مراراً عند عودة النقاش حول قرارات اتخذناها قبل أشهر.',
    false,
    now() - interval '2 days 8 hours'
  )
on conflict (id) do nothing;

-- Seed initial likes so "Top Posts This Week" has realistic engagement ranking
insert into public.reactions (profile_id, target_type, target_id, kind)
values
  ('20000000-0000-4000-8000-000000000002', 'post', '30000000-0000-4000-8000-000000000001', 'like'),
  ('20000000-0000-4000-8000-000000000003', 'post', '30000000-0000-4000-8000-000000000001', 'like'),
  ('20000000-0000-4000-8000-000000000004', 'post', '30000000-0000-4000-8000-000000000001', 'like'),
  ('20000000-0000-4000-8000-000000000005', 'post', '30000000-0000-4000-8000-000000000001', 'like'),
  ('20000000-0000-4000-8000-000000000001', 'post', '30000000-0000-4000-8000-000000000002', 'like'),
  ('20000000-0000-4000-8000-000000000003', 'post', '30000000-0000-4000-8000-000000000002', 'like'),
  ('20000000-0000-4000-8000-000000000005', 'post', '30000000-0000-4000-8000-000000000002', 'like'),
  ('20000000-0000-4000-8000-000000000001', 'post', '30000000-0000-4000-8000-000000000004', 'like'),
  ('20000000-0000-4000-8000-000000000002', 'post', '30000000-0000-4000-8000-000000000004', 'like'),
  ('20000000-0000-4000-8000-000000000004', 'post', '30000000-0000-4000-8000-000000000003', 'like')
on conflict (profile_id, target_type, target_id, kind) do nothing;

-- ------------------------------------------------------------------------------
-- 4. Seed 5 Yemeni Projects (public.projects)
-- ------------------------------------------------------------------------------
insert into public.projects (
  id,
  owner_id,
  name,
  summary_ar,
  summary_en,
  stack,
  maturity,
  contributors_needed,
  repo_url,
  stars_count,
  created_at
)
values
  (
    '50000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'سند للواجهات العربية (Sanad RTL Kit)',
    'مكتبة مكونات React مفتوحة المصدر مصممة أصلاً للواجهات العربية من اليمين إلى اليسار مع دعم كامل لإمكانية الوصول.',
    'Open-source RTL-first React component kit built with CSS logical properties and WCAG accessibility.',
    array['React 19', 'TypeScript', 'Tailwind CSS'],
    'open-source',
    array['مطور واجهات', 'مصمم نظم'],
    'https://github.com/Bandar2025/sanad-rtl-kit',
    64,
    now() - interval '15 days'
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000002',
    'درع PostgreSQL (PG Guard Yemen)',
    'أداة فحص آلي لسياسات الأمان RLS وفهارس الجداول في PostgreSQL مع تقارير واضحة بالعربية للمطورين.',
    'Automated CLI and analyzer for PostgreSQL RLS policies, missing indexes, and privilege guards.',
    array['PostgreSQL', 'Node.js', 'TypeScript'],
    'open-source',
    array['مهندس قواعد بيانات'],
    'https://github.com/Bandar2025/pg-guard-yemen',
    52,
    now() - interval '12 days'
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000003',
    'مؤشر العربية (Arabic RAG Bench)',
    'معيار قياس ومجموعة بيانات مفتوحة لتقييم دقة أنظمة الاسترجاع المعزز RAG في الأسئلة الهندسية العربية.',
    'Open benchmark suite evaluating Arabic & bilingual engineering RAG retrieval accuracy.',
    array['Python', 'Gemini API', 'pgvector'],
    'active-dev',
    array['باحث لغويات', 'مهندس ML'],
    'https://github.com/Bandar2025/arabic-rag-bench',
    47,
    now() - interval '9 days'
  ),
  (
    '50000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000004',
    'مزامنة أوفلاين (Yemen Offline Sync)',
    'طبقة مزامنة خفيفة لتطبيقات الويب التقدمية تخزّن النماذج والمنشورات محلياً وتعيد رفعها تلقائياً عند استقرار الشبكة.',
    'Lightweight PWA background-sync layer built for intermittent connectivity environments.',
    array['TypeScript', 'IndexedDB', 'Service Worker'],
    'prototype',
    array['مطور PWA'],
    'https://github.com/Bandar2025/yemen-offline-sync',
    31,
    now() - interval '6 days'
  ),
  (
    '50000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000005',
    'بوابة ربط المتاجر اليمنية (Wasil Pay SDK)',
    'حزمة تطوير برمجية موحدة لربط المحافظ الإلكترونية والمدفوعات المحلية مع متاجر الويب وتطبيقات الجوال.',
    'Unified TypeScript SDK integrating local Yemeni wallets and payment flows with modern web apps.',
    array['TypeScript', 'Express', 'PostgreSQL'],
    'active-dev',
    array['مهندس تكامل API', 'مختبر أمان'],
    'https://github.com/Bandar2025/wasil-pay-sdk',
    58,
    now() - interval '3 days'
  )
on conflict (id) do nothing;

-- ------------------------------------------------------------------------------
-- 5. Seed 3 Yemeni Tech Groups (public.curated_content)
-- ------------------------------------------------------------------------------
insert into public.curated_content (
  id,
  kind,
  title_ar,
  title_en,
  summary_ar,
  summary_en,
  category,
  status,
  featured,
  author_id
)
values
  (
    '60000000-0000-4000-8000-000000000001',
    'governorate_hub',
    'مبرمجو صنعاء',
    'Sanaa Developers Guild',
    'تجمع مطوري صنعاء لتبادل الخبرات في تطوير الويب، واجهات RTL، وتطبيقات العمل دون اتصال، مع لقاءات أسبوعية لمراجعة المشاريع.',
    'Sanaa engineering circle focused on web architecture, RTL systems, and offline-first applications.',
    'regional',
    'published',
    true,
    '20000000-0000-4000-8000-000000000001'
  ),
  (
    '60000000-0000-4000-8000-000000000002',
    'governorate_hub',
    'مهندسو عدن',
    'Aden Systems Engineers',
    'مجموعة هندسية لمطوري عدن والمناطق المجاورة تركز على البنى السحابية، قواعد بيانات PostgreSQL، والأمن السيبراني للتطبيقات.',
    'Aden technical group centered around cloud backends, PostgreSQL RLS, and application security.',
    'regional',
    'published',
    true,
    '20000000-0000-4000-8000-000000000002'
  ),
  (
    '60000000-0000-4000-8000-000000000003',
    'governorate_hub',
    'باحثو الذكاء الاصطناعي',
    'Yemen AI Researchers',
    'دائرة تخصصية تجمع الباحثين والمهندسين المهتمين بمعالجة اللغة العربية، أنظمة RAG، وتوظيف النماذج اللغوية في المنتجات المحلية.',
    'Specialty track for Arabic NLP researchers and engineers building production AI tooling.',
    'specialty',
    'published',
    true,
    '20000000-0000-4000-8000-000000000003'
  )
on conflict (id) do nothing;
