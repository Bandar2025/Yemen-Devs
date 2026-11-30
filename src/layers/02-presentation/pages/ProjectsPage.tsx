import React, { useMemo, useState } from 'react';
import { ExternalLink, Star, Users } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { AuthorAvatar, Card, EmptyState, SegmentedTabs } from '../../03-design-system';
import type { ProjectMaturity, RouteId } from '../../08-domain';

export const ProjectsPage: React.FC<{ readonly onNavigate: (id: RouteId) => void }> = ({
  onNavigate,
}) => {
  const { isRtl, useCases, projects, membersById, globalSearch, inspectMemberProfile } =
    useCommunityState();

  const [maturity, setMaturity] = useState<ProjectMaturity | 'all'>('all');
  const [stackFilter, setStackFilter] = useState('all');

  const availableStacks = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      for (const s of p.stack) set.add(s);
    }
    return ['all', ...Array.from(set)];
  }, [projects]);

  const filteredProjects = useMemo(
    () => useCases.filterProjects(projects, maturity, stackFilter, globalSearch),
    [useCases, projects, maturity, stackFilter, globalSearch],
  );

  const maturityLabel = (m: ProjectMaturity) => {
    if (m === 'open-source') return isRtl ? 'مفتوح المصدر' : 'Open Source';
    if (m === 'prototype') return isRtl ? 'نموذج أولي' : 'Prototype';
    return isRtl ? 'قيد التطوير النشط' : 'Active Dev';
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
          {isRtl ? 'معرض المشاريع والتطبيقات اليمنية' : 'Yemeni Developer Projects Showcase'}
        </h2>
        <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
          {isRtl
            ? 'استعرض المشاريع البرمجية والأدوات المحلية، وتعرّف على احتياجات المساهمة والتقنيات المستخدمة.'
            : 'Explore open-source software and community prototypes with contributor needs.'}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedTabs<ProjectMaturity | 'all'>
          ariaLabel={isRtl ? 'حالة نضج المشروع' : 'Project maturity filter'}
          value={maturity}
          onChange={setMaturity}
          options={[
            { id: 'all', label: isRtl ? 'جميع المشاريع' : 'All' },
            { id: 'open-source', label: isRtl ? 'مفتوح المصدر' : 'Open Source' },
            { id: 'prototype', label: isRtl ? 'نموذج أولي' : 'Prototype' },
            { id: 'active-dev', label: isRtl ? 'قيد التطوير' : 'Active Dev' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {availableStacks.map((stack) => (
            <button
              key={stack}
              type="button"
              onClick={() => setStackFilter(stack)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-mono-tabular border cursor-pointer transition-colors ${
                stackFilter === stack
                  ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                  : 'bg-[var(--ydc-surface)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)] hover:text-[var(--ydc-text)]'
              }`}
            >
              {stack === 'all' ? (isRtl ? 'كل التقنيات' : 'All Stacks') : stack}
            </button>
          ))}
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد مشاريع مطابقة' : 'No matching projects'}
          description={
            isRtl
              ? 'جرّب تغيير فلتر التقنية أو حالة المشروع.'
              : 'Try clearing the stack or maturity filter.'
          }
          actionLabel={isRtl ? 'إعادة ضبط الفلاتر' : 'Reset filters'}
          onAction={() => {
            setMaturity('all');
            setStackFilter('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredProjects.map((proj) => {
            const owner = membersById.get(proj.ownerId);
            const ownerName = owner ? (isRtl ? owner.nameAr : owner.nameEn) : 'Demo';
            return (
              <Card key={proj.id} as="article" interactive className="flex flex-col justify-between gap-4 min-w-0">
                <div className="min-w-0 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--ydc-text-muted)]">
                    <span className="font-medium text-[var(--ydc-accent-text)]">
                      {maturityLabel(proj.maturity)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums-data">
                      <Star className="w-3.5 h-3.5" aria-hidden="true" />
                      {proj.starsCount}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] leading-snug">{proj.name}</h3>
                    <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.7]">
                      {isRtl ? proj.summaryAr : proj.summaryEn}
                    </p>
                  </div>

                  <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)] break-words">
                    {proj.stack.join(' · ')}
                  </p>

                  <div className="pt-3 border-t border-[var(--ydc-border)] text-xs text-[var(--ydc-text-secondary)] flex items-start gap-2">
                    <Users className="w-4 h-4 shrink-0 text-[var(--ydc-text-muted)] mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="font-medium text-[var(--ydc-text)]">
                        {isRtl ? 'مساهمات مطلوبة: ' : 'Contributors needed: '}
                      </span>
                      <span>{proj.contributorsNeeded.join(' · ')}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--ydc-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => owner && inspectMemberProfile(owner.id, onNavigate)}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--ydc-text)] hover:underline cursor-pointer"
                  >
                    <AuthorAvatar name={ownerName} size="sm" />
                    <span>{ownerName}</span>
                  </button>

                  <span className="inline-flex items-center gap-1 text-[var(--ydc-text-muted)]">
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isRtl ? 'رابط مستودع تجريبي (Demo)' : 'Demo repo URL'}</span>
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
