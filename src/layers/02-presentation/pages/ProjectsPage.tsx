import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Handshake,
  Plus,
  Rocket,
  Star,
  Users,
  X,
} from 'lucide-react';
import {
  AuthorAvatar,
  Button,
  Card,
  EmptyState,
  ErrorAlert,
  Input,
  SegmentedTabs,
  Textarea,
} from '../../03-design-system';
import { useCommunityState } from '../../04-ui-state';
import type { DeveloperProject, ProjectMaturity, RouteId } from '../../08-domain';

type ProjectScopeFilter = 'all' | 'needs-contributors' | 'saved';

export const ProjectsPage: React.FC<{ readonly onNavigate: (id: RouteId) => void }> = ({
  onNavigate,
}) => {
  const {
    isRtl,
    useCases,
    projects,
    membersById,
    globalSearch,
    inspectMemberProfile,
    bookmarkedIds,
    toggleBookmark,
    requestedProjectIds,
    toggleCollaborationRequest,
    submitLocalProject,
    draftProjectIdea,
    setDraftProjectIdea,
  } = useCommunityState();

  const [maturity, setMaturity] = useState<ProjectMaturity | 'all'>('all');
  const [scopeFilter, setScopeFilter] = useState<ProjectScopeFilter>('all');
  const [stackFilter, setStackFilter] = useState('all');

  // Project Detail Modal state
  const [selectedProject, setSelectedProject] = useState<DeveloperProject | null>(null);

  // Project Creator Form state
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [name, setName] = useState('');
  const [summaryAr, setSummaryAr] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [stackRaw, setStackRaw] = useState('React 19, TypeScript, Supabase');
  const [newMaturity, setNewMaturity] = useState<ProjectMaturity>('open-source');
  const [contributorsRaw, setContributorsRaw] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [formErrors, setFormErrors] = useState<readonly string[]>([]);

  // Pre-fill creator if navigating from Idea Lab
  useEffect(() => {
    if (!draftProjectIdea) return;
    setName(isRtl ? draftProjectIdea.titleAr : draftProjectIdea.titleEn);
    setSummaryAr(draftProjectIdea.summaryAr);
    setSummaryEn(draftProjectIdea.summaryEn);
    setStackRaw(draftProjectIdea.suggestedStack.join(', '));
    setNewMaturity('prototype');
    setContributorsRaw(
      isRtl ? 'مطور واجهات، مهندس خادم' : 'Frontend Dev, Backend Engineer',
    );
    setCreatorOpen(true);
    setDraftProjectIdea(null);
  }, [draftProjectIdea, isRtl, setDraftProjectIdea]);

  const availableStacks = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      for (const s of p.stack) set.add(s);
    }
    return ['all', ...Array.from(set)];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const base = useCases.filterProjects(projects, maturity, stackFilter, globalSearch);
    if (scopeFilter === 'needs-contributors') {
      return base.filter((p) => p.contributorsNeeded.length > 0);
    }
    if (scopeFilter === 'saved') {
      return base.filter((p) => bookmarkedIds.has(p.id));
    }
    return base;
  }, [useCases, projects, maturity, stackFilter, globalSearch, scopeFilter, bookmarkedIds]);

  const maturityLabel = (m: ProjectMaturity) => {
    if (m === 'open-source') return isRtl ? 'مفتوح المصدر' : 'Open Source';
    if (m === 'prototype') return isRtl ? 'نموذج أولي' : 'Prototype';
    return isRtl ? 'قيد التطوير النشط' : 'Active Dev';
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitLocalProject({
      name,
      summaryAr,
      summaryEn,
      stackRaw,
      maturity: newMaturity,
      contributorsNeededRaw: contributorsRaw,
      repoUrl,
    });

    if (!res.ok || !res.value) {
      setFormErrors(res.errors);
      return;
    }

    setFormErrors([]);
    setName('');
    setSummaryAr('');
    setSummaryEn('');
    setStackRaw('');
    setContributorsRaw('');
    setRepoUrl('');
    setCreatorOpen(false);
    setSelectedProject(res.value);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <FolderGit2 className="w-5 h-5 text-[var(--ydc-accent-text)]" aria-hidden="true" />
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
              {isRtl ? 'معرض المشاريع والتعاون الهندسي' : 'Yemeni Developer Projects & Collaboration'}
            </h2>
          </div>
          <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
            {isRtl
              ? 'استعرض المشاريع البرمجية والأدوات المحلية، أضف مشروعك للمجتمع، أو اطلب الانضمام للمساهمة.'
              : 'Explore open-source software, publish your own project, and collaborate with engineers.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate('tools')}
          >
            <Rocket className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'استلهم فكرة' : 'Idea Lab'}</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCreatorOpen((prev) => !prev)}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'إضافة مشروع' : 'New Project'}</span>
          </Button>
        </div>
      </div>

      {/* Expandable Project Creator */}
      {creatorOpen ? (
        <Card as="section" aria-label={isRtl ? 'نموذج إضافة مشروع' : 'Add Project Form'} className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--ydc-border)]">
            <h3 className="text-base font-bold text-[var(--ydc-text)]">
              {isRtl ? 'نشر مشروع جديد في المعرض' : 'Publish a New Project'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setCreatorOpen(false);
                setFormErrors([]);
              }}
              aria-label={isRtl ? 'إغلاق النموذج' : 'Close form'}
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--ydc-text-muted)] hover:bg-[var(--ydc-surface-muted)] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleCreateProject} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="proj-name" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'اسم المشروع:' : 'Project Name:'}
                </label>
                <Input
                  id="proj-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isRtl ? 'مثال: بوابة الدفع المحلية المفتوحة' : 'e.g. Open Local Gateway'}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-maturity" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'مرحلة المشروع:' : 'Project Stage:'}
                </label>
                <select
                  id="proj-maturity"
                  value={newMaturity}
                  onChange={(e) => setNewMaturity(e.target.value as ProjectMaturity)}
                  className="w-full min-h-[42px] rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-bg)] px-3 py-2 text-sm text-[var(--ydc-text)] focus-visible:outline-none focus-visible:border-[var(--ydc-accent)]"
                >
                  <option value="open-source">{isRtl ? 'مفتوح المصدر (Open Source)' : 'Open Source'}</option>
                  <option value="prototype">{isRtl ? 'نموذج أولي (Prototype)' : 'Prototype'}</option>
                  <option value="active-dev">{isRtl ? 'قيد التطوير النشط (Active Dev)' : 'Active Dev'}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="proj-summary-ar" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'الوصف المختصر (عربي):' : 'Summary (Arabic):'}
                </label>
                <Textarea
                  id="proj-summary-ar"
                  rows={3}
                  value={summaryAr}
                  onChange={(e) => setSummaryAr(e.target.value)}
                  placeholder={isRtl ? 'اشرح المشكلة التي يعالجها المشروع وقيمته للمستخدمين...' : 'Describe the problem and value...'}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-summary-en" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'الوصف بالإنجليزية (اختياري):' : 'Summary (English - optional):'}
                </label>
                <Textarea
                  id="proj-summary-en"
                  rows={3}
                  dir="ltr"
                  value={summaryEn}
                  onChange={(e) => setSummaryEn(e.target.value)}
                  placeholder="Brief technical overview in English..."
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="proj-stack" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'التقنيات المستخدمة (مفصولة بفاصلة):' : 'Tech Stack (comma separated):'}
                </label>
                <Input
                  id="proj-stack"
                  dir="ltr"
                  value={stackRaw}
                  onChange={(e) => setStackRaw(e.target.value)}
                  placeholder="React 19, TypeScript, PostgreSQL"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-contributors" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'المساهمون المطلوبون (اختياري):' : 'Contributors Needed (optional):'}
                </label>
                <Input
                  id="proj-contributors"
                  value={contributorsRaw}
                  onChange={(e) => setContributorsRaw(e.target.value)}
                  placeholder={isRtl ? 'مطور واجهات، مراجع أمني' : 'Frontend Dev, QA Tester'}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-repo" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'رابط المستودع (https://):' : 'Repository URL (https://):'}
                </label>
                <Input
                  id="proj-repo"
                  dir="ltr"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/..."
                />
              </div>
            </div>

            <ErrorAlert
              title={isRtl ? 'يرجى مراجعة البيانات المدخلة' : 'Validation Error'}
              errors={formErrors}
              onDismiss={() => setFormErrors([])}
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCreatorOpen(false);
                  setFormErrors([]);
                }}
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="primary" size="md">
                <Rocket className="w-4 h-4" aria-hidden="true" />
                <span>{isRtl ? 'نشر المشروع محليًا' : 'Publish Project'}</span>
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SegmentedTabs<ProjectMaturity | 'all'>
            ariaLabel={isRtl ? 'حالة نضج المشروع' : 'Project maturity filter'}
            value={maturity}
            onChange={setMaturity}
            options={[
              { id: 'all', label: isRtl ? 'جميع المشاريع' : 'All' },
              { id: 'open-source', label: isRtl ? 'مفتوح المصدر' : 'Open Source' },
              { id: 'prototype', label: isRtl ? 'نموذج أولي' : 'Prototype' },
              { id: 'active-dev', label: isRtl ? 'قيد التطوير النشط' : 'Active Dev' },
            ]}
          />

          <SegmentedTabs<ProjectScopeFilter>
            ariaLabel={isRtl ? 'نطاق العرض' : 'Scope filter'}
            value={scopeFilter}
            onChange={setScopeFilter}
            options={[
              { id: 'all', label: isRtl ? 'الكل' : 'All' },
              { id: 'needs-contributors', label: isRtl ? 'يحتاج مساهمين' : 'Needs Help' },
              { id: 'saved', label: isRtl ? 'المحفوظة' : 'Saved' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {availableStacks.map((stack) => (
            <button
              key={stack}
              type="button"
              onClick={() => setStackFilter(stack)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-mono-tabular border cursor-pointer transition-colors ${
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

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد مشاريع مطابقة' : 'No matching projects'}
          description={
            isRtl
              ? 'جرّب تغيير فلتر التقنية أو حالة المشروع، أو أضف مشروعًا جديدًا.'
              : 'Try clearing the stack or maturity filter, or publish a new project.'
          }
          actionLabel={isRtl ? 'إعادة ضبط الفلاتر' : 'Reset filters'}
          onAction={() => {
            setMaturity('all');
            setScopeFilter('all');
            setStackFilter('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredProjects.map((proj) => {
            const owner = membersById.get(proj.ownerId);
            const ownerName = owner ? (isRtl ? owner.nameAr : owner.nameEn) : 'Yemen Devs';
            const saved = bookmarkedIds.has(proj.id);
            const requested = requestedProjectIds.has(proj.id);
            const hasValidRepo = useCases.isSafeHttpsUrl(proj.repoUrl);

            return (
              <Card
                key={proj.id}
                as="article"
                interactive
                className="flex flex-col justify-between gap-4 min-w-0"
              >
                <div className="min-w-0 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--ydc-text-muted)]">
                    <span className="font-medium text-[var(--ydc-accent-text)]">
                      {maturityLabel(proj.maturity)}
                      {proj.origin === 'local-session' ? ` · ${isRtl ? 'مضاف محليًا' : 'Local'}` : ''}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums-data">
                      <Star className="w-3.5 h-3.5" aria-hidden="true" />
                      {proj.starsCount}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(proj)}
                      className="text-start text-base sm:text-[17px] font-bold text-[var(--ydc-text)] hover:text-[var(--ydc-accent-text)] transition-colors leading-snug cursor-pointer"
                    >
                      {proj.name}
                    </button>
                    <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.7] line-clamp-3">
                      {isRtl ? proj.summaryAr : proj.summaryEn}
                    </p>
                  </div>

                  <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)] break-words" dir="ltr">
                    {proj.stack.join(' · ')}
                  </p>

                  {proj.contributorsNeeded.length > 0 ? (
                    <div className="pt-3 border-t border-[var(--ydc-border)] text-xs text-[var(--ydc-text-secondary)] flex items-start gap-2">
                      <Users className="w-4 h-4 shrink-0 text-[var(--ydc-text-muted)] mt-0.5" aria-hidden="true" />
                      <div className="min-w-0">
                        <span className="font-medium text-[var(--ydc-text)]">
                          {isRtl ? 'مساهمات مطلوبة: ' : 'Contributors needed: '}
                        </span>
                        <span>{proj.contributorsNeeded.join(' · ')}</span>
                      </div>
                    </div>
                  ) : null}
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

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(proj.id)}
                      aria-pressed={saved}
                      aria-label={saved ? (isRtl ? 'إزالة الحفظ' : 'Remove bookmark') : isRtl ? 'حفظ المشروع' : 'Save project'}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        saved
                          ? 'bg-[var(--ydc-accent-soft)] border-[var(--ydc-border)] text-[var(--ydc-accent-text)]'
                          : 'bg-[var(--ydc-surface)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCollaborationRequest(proj.id)}
                      aria-pressed={requested}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        requested
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                          : 'bg-[var(--ydc-surface)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)]'
                      }`}
                    >
                      {requested ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Handshake className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {requested
                          ? isRtl
                            ? 'تم الطلب'
                            : 'Requested'
                          : isRtl
                            ? 'تعاون'
                            : 'Collaborate'}
                      </span>
                    </button>

                    <Button variant="secondary" size="sm" onClick={() => setSelectedProject(proj)}>
                      {isRtl ? 'التفاصيل' : 'Details'}
                    </Button>

                    {hasValidRepo && proj.origin !== 'demo-seed' ? (
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={isRtl ? 'فتح المستودع' : 'Open repository'}
                        className="min-h-[34px] px-2 py-1 rounded-lg border border-[var(--ydc-border)] text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] inline-flex items-center"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Project Detail Modal */}
      {selectedProject ? (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedProject.name}
          onClick={() => setSelectedProject(null)}
        >
          <Card
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--ydc-border)]">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[var(--ydc-accent-text)] font-medium">
                  <span>{maturityLabel(selectedProject.maturity)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums-data text-[var(--ydc-text-muted)]">
                    <Star className="w-3.5 h-3.5" aria-hidden="true" />
                    {selectedProject.starsCount}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[var(--ydc-text)]">
                  {selectedProject.name}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label={isRtl ? 'إغلاق التفاصيل' : 'Close details'}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[var(--ydc-text-muted)] hover:bg-[var(--ydc-surface-muted)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.8]">
                {isRtl ? selectedProject.summaryAr : selectedProject.summaryEn}
              </p>

              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-[var(--ydc-text)]">
                  {isRtl ? 'المكدس التقني (Tech Stack)' : 'Tech Stack'}
                </h4>
                <div className="flex flex-wrap gap-1.5" dir="ltr">
                  {selectedProject.stack.map((item) => (
                    <span
                      key={item}
                      className="px-2.5 py-1 rounded-lg bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] text-xs font-mono text-[var(--ydc-text)]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {selectedProject.contributorsNeeded.length > 0 ? (
                <div className="space-y-1.5 p-3.5 rounded-xl bg-[var(--ydc-surface-muted)]/60 border border-[var(--ydc-border)]">
                  <h4 className="text-xs font-bold text-[var(--ydc-text)] flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                    <span>{isRtl ? 'أدوار المساهمة المطلوبة' : 'Open Contributor Roles'}</span>
                  </h4>
                  <p className="text-xs text-[var(--ydc-text-secondary)]">
                    {selectedProject.contributorsNeeded.join(' · ')}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="pt-4 border-t border-[var(--ydc-border)] flex flex-wrap items-center justify-between gap-3">
              {(() => {
                const owner = membersById.get(selectedProject.ownerId);
                const ownerName = owner ? (isRtl ? owner.nameAr : owner.nameEn) : 'Yemen Devs';
                return (
                  <button
                    type="button"
                    onClick={() => {
                      if (owner) {
                        setSelectedProject(null);
                        inspectMemberProfile(owner.id, onNavigate);
                      }
                    }}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ydc-text)] hover:underline cursor-pointer"
                  >
                    <AuthorAvatar name={ownerName} size="sm" />
                    <span>{ownerName}</span>
                  </button>
                );
              })()}

              <div className="flex flex-wrap items-center gap-2">
                {useCases.isSafeHttpsUrl(selectedProject.repoUrl) ? (
                  <a
                    href={selectedProject.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[var(--ydc-border)] text-xs font-semibold text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)] inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {selectedProject.origin === 'demo-seed'
                        ? isRtl
                          ? 'رابط المستودع (Demo)'
                          : 'Repo (Demo)'
                        : isRtl
                          ? 'زيارة المستودع'
                          : 'Visit Repository'}
                    </span>
                  </a>
                ) : null}

                <Button
                  variant={requestedProjectIds.has(selectedProject.id) ? 'accent' : 'primary'}
                  size="sm"
                  onClick={() => toggleCollaborationRequest(selectedProject.id)}
                >
                  <Handshake className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {requestedProjectIds.has(selectedProject.id)
                      ? isRtl
                        ? 'تم تسجيل طلب المساهمة'
                        : 'Collaboration Requested'
                      : isRtl
                        ? 'طلب الانضمام للمشروع'
                        : 'Request to Collaborate'}
                  </span>
                </Button>
              </div>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
};
