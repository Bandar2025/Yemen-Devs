import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  FlaskConical,
  Wrench,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  SegmentedTabs,
  SkeletonBlock,
} from '../../03-design-system';
import { useCommunityState } from '../../04-ui-state';
import type { RouteId, ToolLicense } from '../../08-domain';

const IdeaLabView = lazy(() =>
  import('./lab/IdeaLabView').then((m) => ({ default: m.IdeaLabView })),
);
const WorkspaceBuilderView = lazy(() =>
  import('./lab/WorkspaceBuilderView').then((m) => ({ default: m.WorkspaceBuilderView })),
);
const AiMentorView = lazy(() =>
  import('./lab/AiMentorView').then((m) => ({ default: m.AiMentorView })),
);
const ReadinessCheckerView = lazy(() =>
  import('./tools/ReadinessCheckerView').then((m) => ({ default: m.ReadinessCheckerView })),
);

type LabSectionTab = 'catalog' | 'readiness' | 'ideas' | 'workspaces' | 'ai-mentor';

interface ToolsPageProps {
  readonly onNavigate?: (id: RouteId) => void;
}

export const ToolsPage: React.FC<ToolsPageProps> = ({ onNavigate }) => {
  const { isRtl, useCases, tools, labTools, globalSearch, bookmarkedIds, toggleBookmark, setDraftProjectIdea } =
    useCommunityState();

  const [activeHubTab, setActiveHubTab] = useState<LabSectionTab>('catalog');
  const [licenseFilter, setLicenseFilter] = useState<ToolLicense | 'all'>('all');

  const filteredCatalogTools = useMemo(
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
      {/* Page Header */}
      <PageHeader
        icon={<Wrench className="w-5 h-5" aria-hidden="true" />}
        title={isRtl ? 'مكتبة الأدوات والتقنيات' : 'Tech Library & Tooling Catalog'}
        description={
          isRtl
            ? 'دليل التقنيات والمكتبات الموصى بها، ومختبر أفكار المشاريع، ومنشئ بيئات العمل، والمرشد الذكي.'
            : 'Curated tech catalog, project idea incubator, stack workspace builder, and AI architecture mentor.'
        }
        actions={
          onNavigate ? (
            <Button variant="primary" size="sm" className="ydc-cta-gradient" onClick={() => onNavigate('lab')}>
              <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isRtl
                  ? `فتح مختبر المطور (${labTools.length} أداة)`
                  : `Open Developer Lab (${labTools.length})`}
              </span>
            </Button>
          ) : undefined
        }
      />

      {/* Main Hub Tabs */}
      <SegmentedTabs<LabSectionTab>
        ariaLabel={isRtl ? 'أقسام مكتبة الأدوات' : 'Tooling Library Sections'}
        value={activeHubTab}
        onChange={setActiveHubTab}
        options={[
          { id: 'catalog', label: isRtl ? 'كتالوج التقنيات' : 'Tech Catalog' },
          { id: 'readiness', label: isRtl ? 'فاحص الجاهزية' : 'Readiness' },
          { id: 'ideas', label: isRtl ? 'مختبر الأفكار' : 'Idea Lab' },
          { id: 'workspaces', label: isRtl ? 'بيئات العمل' : 'Workspaces' },
          { id: 'ai-mentor', label: isRtl ? 'المرشد الذكي' : 'AI Mentor' },
        ]}
      />

      {/* 1. Tech Catalog Tab */}
      {activeHubTab === 'catalog' ? (
        <div className="space-y-6">
          <SegmentedTabs<ToolLicense | 'all'>
            ariaLabel={isRtl ? 'تصفية حسب نوع الترخيص' : 'License filter'}
            value={licenseFilter}
            onChange={setLicenseFilter}
            options={[
              { id: 'all', label: isRtl ? 'الكل' : 'All Catalog' },
              { id: 'open-source', label: isRtl ? 'مفتوح المصدر' : 'Open Source' },
              { id: 'free-tier', label: isRtl ? 'باقة مجانية' : 'Free Tier' },
              { id: 'cloud', label: isRtl ? 'سحابي' : 'Cloud' },
            ]}
          />

          {filteredCatalogTools.length === 0 ? (
            <EmptyState
              title={isRtl ? 'لا توجد أدوات مطابقة' : 'No matching tools'}
              description={isRtl ? 'جرّب البحث باسم آخر أو إزالة فلتر الترخيص.' : 'Try another search term or license filter.'}
              actionLabel={isRtl ? 'عرض الكل' : 'Show all'}
              onAction={() => setLicenseFilter('all')}
            />
          ) : (
            <Card padded={false} className="overflow-hidden">
              <div className="divide-y divide-[var(--ydc-border)]">
                {filteredCatalogTools.map((tool) => {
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
      ) : null}

      {/* 2. Production Readiness Checker Tab */}
      {activeHubTab === 'readiness' ? (
        <Suspense fallback={<SkeletonBlock lines={5} />}>
          <ReadinessCheckerView />
        </Suspense>
      ) : null}

      {/* 3. Idea Lab Tab */}
      {activeHubTab === 'ideas' ? (
        <Suspense fallback={<SkeletonBlock lines={5} />}>
          <IdeaLabView
            onNavigate={onNavigate ?? (() => {})}
            onOpenProjectCreatorWithIdea={(idea) => {
              setDraftProjectIdea(idea);
              if (onNavigate) onNavigate('projects');
            }}
          />
        </Suspense>
      ) : null}

      {/* 4. Workspace Builder Tab */}
      {activeHubTab === 'workspaces' ? (
        <Suspense fallback={<SkeletonBlock lines={5} />}>
          <WorkspaceBuilderView />
        </Suspense>
      ) : null}

      {/* 5. AI Mentor Tab */}
      {activeHubTab === 'ai-mentor' ? (
        <Suspense fallback={<SkeletonBlock lines={5} />}>
          <AiMentorView />
        </Suspense>
      ) : null}
    </div>
  );
};

