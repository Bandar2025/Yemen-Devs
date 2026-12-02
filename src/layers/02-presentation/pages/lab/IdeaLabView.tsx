import React, { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, ChevronDown, ChevronUp, Rocket } from 'lucide-react';
import { Button, Card, EmptyState, SegmentedTabs } from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';
import type { IdeaDifficulty, IdeaDomain, ProjectIdea, RouteId } from '../../../08-domain';

interface IdeaLabViewProps {
  readonly onNavigate: (id: RouteId) => void;
  readonly onOpenProjectCreatorWithIdea?: (idea: ProjectIdea) => void;
}

export const IdeaLabView: React.FC<IdeaLabViewProps> = ({
  onNavigate,
  onOpenProjectCreatorWithIdea,
}) => {
  const { isRtl, useCases, projectIdeas, globalSearch, bookmarkedIds, toggleBookmark } =
    useCommunityState();

  const [domainFilter, setDomainFilter] = useState<IdeaDomain | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<IdeaDifficulty | 'all'>('all');
  const [expandedIdeaId, setExpandedIdeaId] = useState<string | null>(null);

  const filteredIdeas = useMemo(
    () =>
      useCases.filterProjectIdeas(projectIdeas, domainFilter, difficultyFilter, globalSearch),
    [useCases, projectIdeas, domainFilter, difficultyFilter, globalSearch],
  );

  const difficultyLabel = (diff: IdeaDifficulty) => {
    if (diff === 'beginner') return isRtl ? 'مبتدئ' : 'Beginner';
    if (diff === 'intermediate') return isRtl ? 'متوسط' : 'Intermediate';
    return isRtl ? 'متقدم' : 'Advanced';
  };

  const difficultyBadgeStyle = (diff: IdeaDifficulty) => {
    if (diff === 'beginner') return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
    if (diff === 'intermediate') return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
    return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-lg sm:text-xl font-bold text-[var(--ydc-text)]">
            {isRtl ? 'مختبر الأفكار ومشاريع المطورين' : 'Project Ideas & Architecture Lab'}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--ydc-text-secondary)]">
            {isRtl
              ? 'أفكار مشاريع تقنية واقعية تلبي احتياجات محلية، مصنفة حسب الصعوبة مع مراحل تنفيذ مقترحة.'
              : 'Curated real-world project ideas solving practical regional challenges with roadmap stages.'}
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => onNavigate('projects')}
          className="shrink-0"
        >
          <Rocket className="w-4 h-4" />
          <span>{isRtl ? 'معرض المشاريع القائمة' : 'Live Projects'}</span>
        </Button>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedTabs<IdeaDomain | 'all'>
          ariaLabel={isRtl ? 'المجال التقني' : 'Idea Domain'}
          value={domainFilter}
          onChange={setDomainFilter}
          options={[
            { id: 'all', label: isRtl ? 'كل المجالات' : 'All Domains' },
            { id: 'web', label: isRtl ? 'الويب وAPIs' : 'Web & APIs' },
            { id: 'mobile', label: isRtl ? 'الجوال والـ PWA' : 'Mobile / PWA' },
            { id: 'ai', label: isRtl ? 'الذكاء الاصطناعي' : 'AI & NLP' },
            { id: 'open-source', label: isRtl ? 'مفتوح المصدر' : 'Open Source' },
          ]}
        />

        <SegmentedTabs<IdeaDifficulty | 'all'>
          ariaLabel={isRtl ? 'مستوى الصعوبة' : 'Difficulty'}
          value={difficultyFilter}
          onChange={setDifficultyFilter}
          options={[
            { id: 'all', label: isRtl ? 'كل المستويات' : 'All Levels' },
            { id: 'beginner', label: isRtl ? 'مبتدئ' : 'Beginner' },
            { id: 'intermediate', label: isRtl ? 'متوسط' : 'Intermediate' },
            { id: 'advanced', label: isRtl ? 'متقدم' : 'Advanced' },
          ]}
        />
      </div>

      {/* Ideas Grid */}
      {filteredIdeas.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد أفكار مطابقة للفلاتر' : 'No matching ideas found'}
          description={isRtl ? 'جرّب إعادة ضبط فلاتر المجال أو الصعوبة.' : 'Try adjusting domain or difficulty filters.'}
          actionLabel={isRtl ? 'عرض كل الأفكار' : 'Show all'}
          onAction={() => {
            setDomainFilter('all');
            setDifficultyFilter('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredIdeas.map((idea) => {
            const isExpanded = expandedIdeaId === idea.id;
            const isSaved = bookmarkedIds.has(idea.id);

            return (
              <Card key={idea.id} as="article" className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${difficultyBadgeStyle(
                        idea.difficulty,
                      )}`}
                    >
                      {difficultyLabel(idea.difficulty)}
                    </span>
                    <span className="text-xs text-[var(--ydc-text-muted)]">
                      {isRtl ? idea.domainAr : idea.domainEn}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-base font-bold text-[var(--ydc-text)] leading-snug">
                      {isRtl ? idea.titleAr : idea.titleEn}
                    </h4>
                    <p className="text-xs sm:text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
                      {isRtl ? idea.summaryAr : idea.summaryEn}
                    </p>
                  </div>

                  {/* Stack chips */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {idea.suggestedStack.map((tech) => (
                      <span
                        key={tech}
                        className="px-2 py-0.5 rounded-md bg-[var(--ydc-surface-muted)] text-[11px] font-mono text-[var(--ydc-text-muted)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  {/* Expandable Stages */}
                  {isExpanded ? (
                    <div className="pt-3 border-t border-[var(--ydc-border)] space-y-2 text-xs">
                      <p className="font-semibold text-[var(--ydc-text)]">
                        {isRtl ? 'مراحل التنفيذ المقترحة:' : 'Implementation Stages:'}
                      </p>
                      <ul className="space-y-1.5">
                        {(isRtl ? idea.stagesAr : idea.stagesEn).map((stage, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-[var(--ydc-text-secondary)]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--ydc-accent-text)] shrink-0 mt-0.5" />
                            <span>{stage}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="pt-2 text-[11px] text-[var(--ydc-text-muted)]">
                        <span className="font-medium text-[var(--ydc-text-secondary)]">
                          {isRtl ? 'الجمهور المستهدف: ' : 'Target audience: '}
                        </span>
                        {isRtl ? idea.targetAudienceAr : idea.targetAudienceEn}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="pt-3 border-t border-[var(--ydc-border)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedIdeaId(isExpanded ? null : idea.id)}
                    className="text-xs text-[var(--ydc-accent-text)] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{isExpanded ? (isRtl ? 'إخفاء المراحل' : 'Hide stages') : isRtl ? 'عرض مراحل التنفيذ' : 'Show stages'}</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(idea.id)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        isSaved
                          ? 'bg-[var(--ydc-accent-soft)] border-[var(--ydc-border)] text-[var(--ydc-accent-text)]'
                          : 'bg-[var(--ydc-surface)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{isSaved ? (isRtl ? 'محفوظ' : 'Saved') : isRtl ? 'حفظ' : 'Save'}</span>
                    </button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (onOpenProjectCreatorWithIdea) {
                          onOpenProjectCreatorWithIdea(idea);
                        } else {
                          onNavigate('projects');
                        }
                      }}
                    >
                      <Rocket className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'ابدأ المشروع' : 'Start Build'}</span>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
