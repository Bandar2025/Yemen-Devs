import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button, Card } from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';

interface ReadinessCheckItem {
  readonly id: string;
  readonly categoryAr: string;
  readonly categoryEn: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly hintAr: string;
  readonly hintEn: string;
}

const CHECK_ITEMS: readonly ReadinessCheckItem[] = [
  {
    id: 'rtl-logical',
    categoryAr: 'واجهة المستخدم والاتجاه',
    categoryEn: 'UI & Localization',
    titleAr: 'استخدام الخصائص المنطقية (ps-, pe-, start-, end-) لدعم RTL و LTR',
    titleEn: 'Logical CSS properties (ps-, pe-, start-, end-) for RTL/LTR mirroring',
    hintAr: 'يمنع انكسار المحاذاة عند التبديل بين العربية والإنجليزية.',
    hintEn: 'Prevents layout drift when switching between Arabic and English.',
  },
  {
    id: 'rls-cookies',
    categoryAr: 'الأمان وقواعد البيانات',
    categoryEn: 'Security & RLS',
    titleAr: 'تفعيل سياسات Row Level Security (RLS) وملفات HttpOnly للجلسات',
    titleEn: 'PostgreSQL Row Level Security (RLS) and HttpOnly session cookies',
    hintAr: 'لا تقم بتعريض Service Role Key أو التوكنات الحساسة في المتصفح مطلقًا.',
    hintEn: 'Never expose service role keys or raw tokens in client-side storage.',
  },
  {
    id: 'offline-fallback',
    categoryAr: 'المرونة والاتصال',
    categoryEn: 'Offline Resilience',
    titleAr: 'توفير حفظ محلي (Local Fallback) عند تقطع الإنترنت أو تصفح الضيوف',
    titleEn: 'Graceful local fallback for intermittent connectivity and guest mode',
    hintAr: 'يضمن استمرار عمل المسودات وبيئات العمل حتى مع ضعف الشبكة.',
    hintEn: 'Keeps drafts and workspace configurations usable on unstable networks.',
  },
  {
    id: 'og-whatsapp',
    categoryAr: 'المشاركة ومحركات البحث',
    categoryEn: 'SEO & Social Preview',
    titleAr: 'تهيئة وسوم OpenGraph بروابط HTTPS مطلقة وأبعاد 1200×630',
    titleEn: 'OpenGraph tags with absolute HTTPS image URLs (1200×630)',
    hintAr: 'ضروري لظهور عنوان المنصة وصورتها ونبذتها عند المشاركة عبر واتساب.',
    hintEn: 'Required for rich link previews on WhatsApp, Telegram, and X.',
  },
  {
    id: 'touch-a11y',
    categoryAr: 'إمكانية الوصول والجوال',
    categoryEn: 'Mobile & Accessibility',
    titleAr: 'أهداف لمس لا تقل عن 44px وتباين ألوان واضح في الوضعين الفاتح والداكن',
    titleEn: 'Minimum 44px touch targets and WCAG contrast in Light & Dark themes',
    hintAr: 'يضمن تجربة سلسة بيد واحدة على الهواتف وقابلية قراءة مريحة.',
    hintEn: 'Ensures effortless one-handed mobile ergonomics and legibility.',
  },
  {
    id: 'layers-tests',
    categoryAr: 'المعمارية والاختبارات',
    categoryEn: 'Architecture & QA',
    titleAr: 'التحقق من حدود الطبقات (Clean Architecture) واجتياز Typecheck و Lint',
    titleEn: 'Clean Architecture layer boundaries, TypeScript, and ESLint verification',
    hintAr: 'يمنع تسرب استيرادات المتصفح إلى طبقة الأعمال والمنطق.',
    hintEn: 'Prevents DOM globals from leaking into pure application/domain layers.',
  },
];

export const ReadinessCheckerView: React.FC = () => {
  const { isRtl, notifyToast } = useCommunityState();
  const [checkedIds, setCheckedIds] = useState<ReadonlySet<string>>(
    () => new Set(['rtl-logical', 'rls-cookies', 'og-whatsapp']),
  );

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const completedCount = checkedIds.size;
  const percent = useMemo(
    () => Math.round((completedCount / CHECK_ITEMS.length) * 100),
    [completedCount],
  );

  return (
    <div className="space-y-5">
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[var(--ydc-border-strong)]">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[var(--ydc-text)]">
              {isRtl ? 'فاحص جاهزية الإنتاج (Production Readiness)' : 'Production Readiness Checker'}
            </h3>
            <p className="text-xs text-[var(--ydc-text-secondary)]">
              {isRtl
                ? 'تحقق من جاهزية مشروعك من ناحية RTL، أمان Supabase RLS، مرونة الاتصال، ومشاركة واتساب قبل الإطلاق.'
                : 'Audit RTL mirroring, Supabase RLS security, offline resilience, and social share cards before launch.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-end">
            <p className="text-lg font-extrabold font-mono-tabular text-[var(--ydc-accent-text)]">
              {percent}%
            </p>
            <p className="text-[11px] font-mono-tabular text-[var(--ydc-text-muted)]">
              {completedCount} / {CHECK_ITEMS.length}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setCheckedIds(new Set());
              notifyToast('تمت إعادة ضبط قائمة الفحص.', 'Checklist reset.');
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRtl ? 'إعادة ضبط' : 'Reset'}</span>
          </Button>
        </div>
      </Card>

      <div className="h-2 rounded-full bg-[var(--ydc-surface-muted)] overflow-hidden border border-[var(--ydc-border)]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#14b8a6] to-[#d97706] transition-all duration-200"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {CHECK_ITEMS.map((item) => {
          const checked = checkedIds.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              aria-pressed={checked}
              className={`p-4 rounded-2xl border text-start transition-colors cursor-pointer flex items-start gap-3 ${
                checked
                  ? 'bg-[var(--ydc-accent-soft)] border-[var(--ydc-border-strong)]'
                  : 'ydc-card-surface hover:border-[var(--ydc-border-strong)]'
              }`}
            >
              {checked ? (
                <CheckCircle2
                  className="w-5 h-5 text-[var(--ydc-accent-text)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="w-5 h-5 text-[var(--ydc-text-muted)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-mono-tabular font-semibold text-[var(--ydc-accent-text)]">
                  {isRtl ? item.categoryAr : item.categoryEn}
                </p>
                <p className="text-sm font-bold text-[var(--ydc-text)] leading-snug">
                  {isRtl ? item.titleAr : item.titleEn}
                </p>
                <p className="text-xs text-[var(--ydc-text-secondary)] leading-relaxed">
                  {isRtl ? item.hintAr : item.hintEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
