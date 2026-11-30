import React, { useMemo, useState } from 'react';
import { Bookmark, Sparkles } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { Card, EmptyState, SegmentedTabs } from '../../03-design-system';
import type { AiUpdateImpact } from '../../08-domain';

export const AiUpdatesPage: React.FC = () => {
  const { isRtl, useCases, aiUpdates, globalSearch, bookmarkedIds, toggleBookmark } =
    useCommunityState();

  const [impact, setImpact] = useState<AiUpdateImpact | 'all'>('all');

  const filteredUpdates = useMemo(
    () => useCases.filterAiUpdates(aiUpdates, impact, globalSearch),
    [useCases, aiUpdates, impact, globalSearch],
  );

  const impactLabel = (itemImpact: AiUpdateImpact) => {
    switch (itemImpact) {
      case 'models':
        return isRtl ? 'النماذج اللغوية' : 'Models';
      case 'dev-tools':
        return isRtl ? 'أدوات البرمجة' : 'Dev Tooling';
      case 'infrastructure':
        return isRtl ? 'البنية والاستدلال' : 'Infrastructure';
      case 'research':
        return isRtl ? 'أبحاث وتقييم' : 'Research';
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
          {isRtl ? 'مستجدات الذكاء الاصطناعي والتقنيات الحديثة' : 'AI & Modern Tech Updates'}
        </h2>
        <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
          {isRtl
            ? 'متابعة مركزة لإصدارات النماذج مفتوحة المصدر وأبحاث العربية وأدوات الهندسة الذكية.'
            : 'Curated engineering takeaways on open-weight models, Arabic benchmarks, and tooling.'}
        </p>
      </div>

      <SegmentedTabs<AiUpdateImpact | 'all'>
        ariaLabel={isRtl ? 'تصنيف مستجدات الذكاء الاصطناعي' : 'AI updates impact filter'}
        value={impact}
        onChange={setImpact}
        options={[
          { id: 'all', label: isRtl ? 'جميع المستجدات' : 'All Updates' },
          { id: 'models', label: isRtl ? 'النماذج' : 'Models' },
          { id: 'dev-tools', label: isRtl ? 'أدوات البرمجة' : 'Dev Tools' },
          { id: 'infrastructure', label: isRtl ? 'البنية التحتية' : 'Infra' },
          { id: 'research', label: isRtl ? 'أبحاث' : 'Research' },
        ]}
      />

      {filteredUpdates.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد تحديثات مطابقة' : 'No matching updates'}
          description={isRtl ? 'أعد ضبط التصنيف لعرض كافة المستجدات.' : 'Reset the category filter to view all updates.'}
          actionLabel={isRtl ? 'عرض الكل' : 'Show all'}
          onAction={() => setImpact('all')}
        />
      ) : (
        <div className="space-y-4">
          {filteredUpdates.map((item) => {
            const saved = bookmarkedIds.has(item.id);
            return (
              <Card key={item.id} as="article" interactive className="min-w-0 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ydc-text-muted)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[var(--ydc-accent-text)]">
                      {impactLabel(item.impact)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.sourceName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{isRtl ? item.publishedLabelAr : item.publishedLabelEn}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(item.id)}
                    aria-pressed={saved}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      saved
                        ? 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)]'
                        : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{saved ? (isRtl ? 'محفوظ' : 'Saved') : isRtl ? 'حفظ' : 'Save'}</span>
                  </button>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-[var(--ydc-text)] leading-snug">
                  {isRtl ? item.titleAr : item.titleEn}
                </h3>

                <div className="rounded-xl bg-[var(--ydc-bg)] border border-[var(--ydc-border)] p-4 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.7]">
                    <span className="font-semibold text-[var(--ydc-text)]">
                      {isRtl ? 'الخلاصة الهندسية: ' : 'Engineering takeaway: '}
                    </span>
                    {isRtl ? item.takeawayAr : item.takeawayEn}
                  </p>
                </div>

                <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]">
                  {item.tags.map((t) => `#${t}`).join(' · ')}
                </p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
