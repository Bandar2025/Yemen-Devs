import React, { useMemo, useState } from 'react';
import { Bookmark, ExternalLink } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { Card, EmptyState, SegmentedTabs } from '../../03-design-system';
import type { ToolLicense } from '../../08-domain';

export const ToolsPage: React.FC = () => {
  const { isRtl, useCases, tools, globalSearch, bookmarkedIds, toggleBookmark } =
    useCommunityState();
  const [licenseFilter, setLicenseFilter] = useState<ToolLicense | 'all'>('all');

  const filteredTools = useMemo(
    () => useCases.filterTools(tools, licenseFilter, globalSearch),
    [useCases, tools, licenseFilter, globalSearch],
  );

  const licenseLabel = (license: ToolLicense) => {
    if (license === 'open-source') return isRtl ? 'مفتوح المصدر' : 'Open Source';
    if (license === 'free-tier') return isRtl ? 'باقة مجانية' : 'Free Tier';
    return isRtl ? 'خدمة سحابية' : 'Cloud Service';
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
          {isRtl ? 'مكتبة الأدوات والخدمات التقنية' : 'Developer Tools Library'}
        </h2>
        <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
          {isRtl
            ? 'دليل منظم للأدوات وقواعد البيانات وخدمات الاختبار المختبرة في المشاريع الحديثة.'
            : 'Structured catalog of databases, auth, testing, and local AI tooling.'}
        </p>
      </div>

      <SegmentedTabs<ToolLicense | 'all'>
        ariaLabel={isRtl ? 'تصفية حسب نوع الترخيص' : 'License filter'}
        value={licenseFilter}
        onChange={setLicenseFilter}
        options={[
          { id: 'all', label: isRtl ? 'الكل' : 'All Tools' },
          { id: 'open-source', label: isRtl ? 'مفتوح المصدر' : 'Open Source' },
          { id: 'free-tier', label: isRtl ? 'باقة مجانية' : 'Free Tier' },
          { id: 'cloud', label: isRtl ? 'سحابي' : 'Cloud' },
        ]}
      />

      {filteredTools.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد أدوات مطابقة' : 'No matching tools'}
          description={isRtl ? 'جرّب البحث باسم آخر أو إزالة فلتر الترخيص.' : 'Try another search term or license filter.'}
          actionLabel={isRtl ? 'عرض الكل' : 'Show all'}
          onAction={() => setLicenseFilter('all')}
        />
      ) : (
        <Card padded={false} className="overflow-hidden">
          <div className="divide-y divide-[var(--ydc-border)]">
            {filteredTools.map((tool) => {
              const saved = bookmarkedIds.has(tool.id);
              return (
                <div
                  key={tool.id}
                  className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--ydc-surface-hover)] transition-colors"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ydc-text-muted)]">
                      <span className="font-medium text-[var(--ydc-accent-text)]">
                        {licenseLabel(tool.license)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{isRtl ? tool.categoryAr : tool.categoryEn}</span>
                    </div>
                    <h3 className="text-base font-bold text-[var(--ydc-text)]">{tool.name}</h3>
                    <p className="text-sm text-[var(--ydc-text-secondary)]">
                      {isRtl ? tool.summaryAr : tool.summaryEn}
                    </p>
                    <p className="text-xs text-[var(--ydc-text-muted)]">
                      <span className="font-medium text-[var(--ydc-text-secondary)]">
                        {isRtl ? 'مناسب لـ: ' : 'Best for: '}
                      </span>
                      {isRtl ? tool.bestForAr : tool.bestForEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(tool.id)}
                      aria-pressed={saved}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        saved
                          ? 'bg-[var(--ydc-accent-soft)] border-[var(--ydc-border)] text-[var(--ydc-accent-text)]'
                          : 'bg-[var(--ydc-surface)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)]'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                      <span>{saved ? (isRtl ? 'محفوظ' : 'Saved') : isRtl ? 'حفظ' : 'Save'}</span>
                    </button>

                    <a
                      href={tool.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--ydc-border)] text-xs font-medium text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <span>{isRtl ? 'الموقع الرسمي' : 'Docs'}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
};
