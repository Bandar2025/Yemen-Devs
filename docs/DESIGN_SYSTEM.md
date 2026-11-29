# دليل نظام التصميم — Design System

## 1. المبادئ البصرية والهوية
- **الهوية**: `Yemen Developers Community` — **ملتقى مبرمجي اليمن**
- **الأسلوب**: Modern Professional Technology Community (بصريًا متزن وواضح، مستلهم من دقة Figma وهدوء Notion).
- **الوضع الافتراضي**: العربية `dir="rtl"` والوضع الفاتح `Light Mode`، مع دعم فوري لـ `dir="ltr"` والوضع الداكن `Dark Mode`.

---

## 2. لوحة الألوان والمتغيرات (CSS Variables)

| المتغير | Light Mode | Dark Mode | الاستخدام |
| :--- | :--- | :--- | :--- |
| `--ydc-primary` | `#172554` | `#38bdf8` | الأزرار الأساسية والعناصر القيادية |
| `--ydc-accent` | `#14B8A6` | `#2dd4bf` | المؤشرات النشطة وعناصر التمييز |
| `--ydc-bg` | `#F7F9FC` | `#0b1120` | الخلفية العامة للمنصة (60%) |
| `--ydc-surface` | `#FFFFFF` | `#111827` | أسطح البطاقات والقوائم (30%) |
| `--ydc-text` | `#111827` | `#f8fafc` | العناوين والنصوص الأساسية |
| `--ydc-border` | `#E2E8F0` | `#1e293b` | الفواصل الدقيقة والحدود (`1px`) |

---

## 3. نظام الخطوط (Typography)
- **العربية**: `IBM Plex Sans Arabic` (الأوزان `400`, `500`, `600`, `700`).
- **الإنجليزية**: `Inter`.
- **البيانات الرقمية والكود**: `IBM Plex Mono` مع `font-variant-numeric: tabular-nums` لمحاذاة الأرقام والإحصائيات بدقة.

---

## 4. التنسيق المنطقي (CSS Logical Properties)
نحظر استخدام `left` و`right` في تنسيقات البنية والهوامش الأساسية، ونعتمد حصريًا على:
- `margin-inline-start` / `margin-inline-end` (`ms-*`, `me-*`)
- `padding-inline-start` / `padding-inline-end` (`ps-*`, `pe-*`)
- `inset-inline-start` / `inset-inline-end` (`start-*`, `end-*`)
- `border-inline-start` / `border-inline-end` (`border-s`, `border-e`)
- `text-align: start` (`text-start`)

---

## 5. انضباط المكونات والواجهة (Anti-Slop Rules)
1. **Zero-Pill Metadata**: الوسوم النصية، الفئات، والتواريخ تُعرض كنصوص هادئة مفصولة بفاصل (`·`) بدل الشارات الدائرية المكدسة.
2. **عمق من مستوى واحد**: لا توجد بطاقات متداخلة داخل بطاقات بإطارات مكررة، ولا خطوط جانبية سميكة ملونة.
3. **أهداف اللمس**: لا تقل أي أزرار أو روابط تنقل على الهواتف عن `44×44px`، ولا يتجاوز مجموع ارتفاع العناصر المثبتة أعلى وأسفل الهاتف 15% من الشاشة.
4. **حالات الواجهة**: تغطية حالات التحميل الهيكلية (`Skeleton`)، حالات الفراغ (`EmptyState`)، وتنبيهات الحالة المحلية (`DemoNoticeBanner`).
