import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Compass,
  Copy,
  ExternalLink,
  Globe,
  HelpCircle,
  Trophy,
} from 'lucide-react';
import { Button, Card, EmptyState, PageHeader, SegmentedTabs } from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import { getLocalDateKey, pickDailyChallengeIndex, type LearningLevel } from '../../08-domain';

type LearningHubTab = 'tracks' | 'languages' | 'sites' | 'challenges';

export const LearningPage: React.FC = () => {
  const {
    isRtl,
    useCases,
    learningResources,
    languageGuides,
    roadmapTracks,
    dailyChallenges,
    curatedSites,
    globalSearch,
    completedLearningIds,
    toggleLearningCompleted,
    bookmarkedIds,
    toggleBookmark,
    challengeProgress,
    challengeProgressSource,
    saveChallengeProgress,
    notifyToast,
  } = useCommunityState();
  const { session } = useAuth();

  const [hubTab, setHubTab] = useState<LearningHubTab>('tracks');

  // Tracks & Resources filters
  const [level, setLevel] = useState<LearningLevel | 'all'>('all');
  const [lang, setLang] = useState<'all' | 'ar' | 'en'>('all');
  const [expandedRoadmapId, setExpandedRoadmapId] = useState<string | null>(
    roadmapTracks[0]?.id ?? null,
  );

  // Language Guides state
  const [selectedLangId, setSelectedLangId] = useState<string>(languageGuides[0]?.id ?? 'lang-ts');
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Challenges interactive quiz state hydrated from persisted progress
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [revealedChallenges, setRevealedChallenges] = useState<Record<string, boolean>>({});
  const todayDateKey = useMemo(() => getLocalDateKey(), []);
  const featuredChallengeIndex = useMemo(
    () => pickDailyChallengeIndex(dailyChallenges.length, todayDateKey),
    [dailyChallenges.length, todayDateKey],
  );
  const featuredChallengeId = dailyChallenges[featuredChallengeIndex]?.id;

  useEffect(() => {
    if (challengeProgress.length === 0) return;
    setSelectedAnswers((prev) => {
      const next = { ...prev };
      for (const rec of challengeProgress) {
        if (next[rec.challengeId] === undefined) {
          next[rec.challengeId] = rec.selectedIndex;
        }
      }
      return next;
    });
    setRevealedChallenges((prev) => {
      const next = { ...prev };
      for (const rec of challengeProgress) {
        next[rec.challengeId] = true;
      }
      return next;
    });
  }, [challengeProgress]);

  const orderedChallenges = useMemo(() => {
    if (!featuredChallengeId) return dailyChallenges;
    const featured = dailyChallenges.filter((c) => c.id === featuredChallengeId);
    const rest = dailyChallenges.filter((c) => c.id !== featuredChallengeId);
    return [...featured, ...rest];
  }, [dailyChallenges, featuredChallengeId]);

  const handleCheckChallenge = async (challengeId: string, correctIndex: number) => {
    const picked = selectedAnswers[challengeId];
    if (picked === undefined) return;
    setRevealedChallenges((prev) => ({ ...prev, [challengeId]: true }));
    const isCorrect = picked === correctIndex;
    try {
      await saveChallengeProgress(
        {
          challengeId,
          selectedIndex: picked,
          isCorrect,
          completedDate: todayDateKey,
        },
        session.isAuthenticated,
      );
      if (isCorrect) {
        notifyToast(
          session.isAuthenticated
            ? 'أحسنت! تم تسجيل إجابتك ومزامنتها سحابيًا.'
            : 'أحسنت! تم حفظ تقدمك في التحدي اليومي.',
          session.isAuthenticated
            ? 'Great job! Challenge answer synced to Supabase.'
            : 'Great job! Challenge progress saved locally.',
        );
      }
    } catch {
      // Keep local state revealed even if remote sync fails
    }
  };

  const filteredResources = useMemo(
    () => useCases.filterLearningResources(learningResources, level, lang, globalSearch),
    [useCases, learningResources, level, lang, globalSearch],
  );

  const filteredSites = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return curatedSites;
    return curatedSites.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.descriptionAr.toLowerCase().includes(q) ||
        s.descriptionEn.toLowerCase().includes(q) ||
        s.categoryAr.toLowerCase().includes(q),
    );
  }, [curatedSites, globalSearch]);

  const activeLanguage = useMemo(
    () => languageGuides.find((l) => l.id === selectedLangId) ?? languageGuides[0],
    [languageGuides, selectedLangId],
  );

  const levelLabel = (lvl: LearningLevel) => {
    if (lvl === 'beginner') return isRtl ? 'مبتدئ' : 'Beginner';
    if (lvl === 'intermediate') return isRtl ? 'متوسط' : 'Intermediate';
    return isRtl ? 'متقدم' : 'Advanced';
  };

  const copySnippet = (id: string, code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedCodeId(id);
      window.setTimeout(() => setCopiedCodeId(null), 2000);
    });
  };

  const correctChallengesCount = useMemo(() => {
    return dailyChallenges.filter(
      (ch) => revealedChallenges[ch.id] && selectedAnswers[ch.id] === ch.correctIndex,
    ).length;
  }, [dailyChallenges, revealedChallenges, selectedAnswers]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        icon={<BookOpen className="w-5 h-5" aria-hidden="true" />}
        title={isRtl ? 'التعلم وخرائط الطريق البرمجية' : 'Learning Hub & Engineering Roadmaps'}
        description={
          isRtl
            ? 'خرائط تعلم عملية، أدلة لغات البرمجة، مراجع توثيق موثوقة، وتحديات هندسية تفاعلية.'
            : 'Structured career roadmaps, language guides, curated documentation directories, and daily challenges.'
        }
      />

      {/* Main Hub Tabs */}
      <SegmentedTabs<LearningHubTab>
        ariaLabel={isRtl ? 'أقسام مركز التعلم' : 'Learning Hub Sections'}
        value={hubTab}
        onChange={setHubTab}
        options={[
          { id: 'tracks', label: isRtl ? 'المسارات والموارد' : 'Roadmaps & Courses' },
          { id: 'languages', label: isRtl ? 'لغات البرمجة' : 'Languages' },
          { id: 'sites', label: isRtl ? 'المواقع والتوثيق' : 'Docs & Sites' },
          { id: 'challenges', label: isRtl ? 'التحديات اليومية' : 'Daily Challenges' },
        ]}
      />

      {/* 1. Roadmaps & Courses Tab */}
      {hubTab === 'tracks' ? (
        <div className="space-y-8">
          {/* Structured Roadmaps */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
              <h3 className="text-base sm:text-lg font-bold text-[var(--ydc-text)]">
                {isRtl ? 'خرائط التأهيل الهندسي (Roadmaps)' : 'Career Engineering Roadmaps'}
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {roadmapTracks.map((track) => {
                const isExpanded = expandedRoadmapId === track.id;
                return (
                  <Card key={track.id} className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ydc-text-muted)]">
                          <span className="font-semibold text-[var(--ydc-accent-text)]">
                            {isRtl ? track.targetRoleAr : track.targetRoleEn}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums-data">
                            {isRtl ? `${track.estimatedWeeks} أسابيع` : `${track.estimatedWeeks} weeks`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums-data">
                            {isRtl ? `${track.milestones.length} مراحل` : `${track.milestones.length} milestones`}
                          </span>
                        </div>
                        <h4 className="text-base sm:text-lg font-bold text-[var(--ydc-text)]">
                          {isRtl ? track.titleAr : track.titleEn}
                        </h4>
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setExpandedRoadmapId(isExpanded ? null : track.id)}
                      >
                        <span>{isExpanded ? (isRtl ? 'طي المراحل' : 'Hide Milestones') : isRtl ? 'استعراض الخريطة' : 'Explore Roadmap'}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </Button>
                    </div>

                    {isExpanded ? (
                      <div className="pt-3 border-t border-[var(--ydc-border)] space-y-3">
                        {track.milestones.map((ms, idx) => {
                          const msId = `${track.id}-ms-${idx}`;
                          const done = completedLearningIds.has(msId);
                          return (
                            <div
                              key={msId}
                              className="p-4 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)]/40 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                            >
                              <div className="space-y-2 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="w-6 h-6 rounded-full bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] text-xs font-bold inline-flex items-center justify-center shrink-0 tabular-nums-data">
                                    {idx + 1}
                                  </span>
                                  <h5 className="text-sm font-bold text-[var(--ydc-text)]">
                                    {isRtl ? ms.titleAr : ms.titleEn}
                                  </h5>
                                </div>
                                <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]" dir="ltr">
                                  {ms.skills.join(' · ')}
                                </p>
                                <p className="text-xs text-[var(--ydc-text-secondary)]">
                                  <span className="font-semibold text-[var(--ydc-text)]">
                                    {isRtl ? 'المشروع العملي: ' : 'Capstone Build: '}
                                  </span>
                                  {isRtl ? ms.projectAr : ms.projectEn}
                                </p>
                              </div>

                              <Button
                                variant={done ? 'accent' : 'secondary'}
                                size="sm"
                                onClick={() => toggleLearningCompleted(msId)}
                                className="shrink-0"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{done ? (isRtl ? 'مكتمل' : 'Done') : isRtl ? 'إتمام' : 'Mark Done'}</span>
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </Card>
                );
              })}
            </div>
          </section>

          {/* Learning Courses & Resources */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedTabs<LearningLevel | 'all'>
                ariaLabel={isRtl ? 'مستوى المسار التعليمي' : 'Learning level filter'}
                value={level}
                onChange={setLevel}
                options={[
                  { id: 'all', label: isRtl ? 'كل المستويات' : 'All Levels' },
                  { id: 'beginner', label: isRtl ? 'مبتدئ' : 'Beginner' },
                  { id: 'intermediate', label: isRtl ? 'متوسط' : 'Intermediate' },
                  { id: 'advanced', label: isRtl ? 'متقدم' : 'Advanced' },
                ]}
              />

              <SegmentedTabs<'all' | 'ar' | 'en'>
                ariaLabel={isRtl ? 'لغة المحتوى' : 'Language filter'}
                value={lang}
                onChange={setLang}
                options={[
                  { id: 'all', label: isRtl ? 'كل اللغات' : 'All Languages' },
                  { id: 'ar', label: isRtl ? 'العربية' : 'Arabic' },
                  { id: 'en', label: isRtl ? 'الإنجليزية' : 'English' },
                ]}
              />
            </div>

            {filteredResources.length === 0 ? (
              <EmptyState
                title={isRtl ? 'لا توجد مسارات مطابقة' : 'No matching learning tracks'}
                description={isRtl ? 'جرّب تعديل المستوى أو اللغة لعرض المزيد.' : 'Adjust level or language filters.'}
                actionLabel={isRtl ? 'إعادة الضبط' : 'Reset'}
                onAction={() => {
                  setLevel('all');
                  setLang('all');
                }}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {filteredResources.map((res) => {
                  const done = completedLearningIds.has(res.id);
                  const saved = bookmarkedIds.has(res.id);
                  return (
                    <Card key={res.id} as="article" interactive className="flex flex-col justify-between gap-4 min-w-0">
                      <div className="min-w-0 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ydc-text-muted)]">
                          <span className="font-medium text-[var(--ydc-accent-text)]">
                            {isRtl ? res.trackAr : res.trackEn} · {levelLabel(res.level)}
                          </span>
                          <span className="tabular-nums-data">
                            {res.language === 'ar' ? (isRtl ? 'عربي' : 'AR') : isRtl ? 'إنجليزي' : 'EN'}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] leading-snug">
                            {isRtl ? res.titleAr : res.titleEn}
                          </h3>
                          <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.7]">
                            {isRtl ? res.summaryAr : res.summaryEn}
                          </p>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-[var(--ydc-border)] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
                          <span className="inline-flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            {isRtl ? `${res.modulesCount} وحدات` : `${res.modulesCount} modules`}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            {isRtl ? `${res.estimatedHours} ساعات` : `${res.estimatedHours} hrs`}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleBookmark(res.id)}
                            aria-pressed={saved}
                            aria-label={saved ? (isRtl ? 'إزالة الحفظ' : 'Unsave') : isRtl ? 'حفظ' : 'Save'}
                            className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              saved
                                ? 'bg-[var(--ydc-accent-soft)] border-[var(--ydc-border)] text-[var(--ydc-accent-text)]'
                                : 'bg-[var(--ydc-surface)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)]'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          <Button
                            variant={done ? 'accent' : 'secondary'}
                            size="sm"
                            onClick={() => toggleLearningCompleted(res.id)}
                            aria-pressed={done}
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>
                              {done
                                ? isRtl
                                  ? 'مكتمل'
                                  : 'Completed'
                                : isRtl
                                  ? 'تحديد كمكتمل'
                                  : 'Mark Complete'}
                            </span>
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* 2. Programming Languages Guide Tab */}
      {hubTab === 'languages' && activeLanguage ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {languageGuides.map((lg) => {
              const isSelected = lg.id === activeLanguage.id;
              return (
                <button
                  key={lg.id}
                  type="button"
                  onClick={() => setSelectedLangId(lg.id)}
                  className={`p-3 rounded-xl border text-start transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent shadow-xs'
                      : 'bg-[var(--ydc-surface)] text-[var(--ydc-text)] border-[var(--ydc-border)] hover:bg-[var(--ydc-surface-hover)]'
                  }`}
                >
                  <p className="text-sm font-bold" dir="ltr">{lg.name}</p>
                  <p className={`text-xs mt-0.5 ${isSelected ? 'opacity-80' : 'text-[var(--ydc-text-muted)]'}`}>
                    {lg.nameAr}
                  </p>
                </button>
              );
            })}
          </div>

          <Card className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[var(--ydc-border)]">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[var(--ydc-accent-text)] font-semibold">
                  <Code2 className="w-4 h-4" aria-hidden="true" />
                  <span>{activeLanguage.paradigm.join(' · ')}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[var(--ydc-text)]">
                  {activeLanguage.name} ({activeLanguage.nameAr})
                </h3>
                <p className="text-sm text-[var(--ydc-text-secondary)]">
                  {isRtl ? activeLanguage.tagLineAr : activeLanguage.tagLineEn}
                </p>
              </div>

              <span className="text-xs font-medium text-[var(--ydc-text-muted)] bg-[var(--ydc-surface-muted)] px-3 py-1.5 rounded-lg border border-[var(--ydc-border)] shrink-0">
                {activeLanguage.communityDemandAr}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-[var(--ydc-text)]">
                    {isRtl ? 'أبرز الاستخدامات العملية:' : 'Key Use Cases:'}
                  </h4>
                  <ul className="space-y-1.5 text-sm text-[var(--ydc-text-secondary)]">
                    {(isRtl ? activeLanguage.useCasesAr : activeLanguage.useCasesEn).map((uc, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0 mt-0.5" />
                        <span>{uc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-[var(--ydc-text)]">
                    {isRtl ? 'أطر العمل والمكتبات الشائعة:' : 'Popular Frameworks:'}
                  </h4>
                  <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]" dir="ltr">
                    {activeLanguage.popularFrameworks.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--ydc-text)]">
                    {isRtl ? 'مثال برمجي عملي:' : 'Idiomatic Code Example:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => copySnippet(activeLanguage.id, activeLanguage.sampleCode)}
                    className="text-[var(--ydc-accent-text)] font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCodeId === activeLanguage.id ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedCodeId === activeLanguage.id
                        ? isRtl
                          ? 'تم النسخ'
                          : 'Copied'
                        : isRtl
                          ? 'نسخ الكود'
                          : 'Copy'}
                    </span>
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="p-4 rounded-xl bg-[var(--ydc-bg)] border border-[var(--ydc-border)] font-mono text-xs text-[var(--ydc-text)] overflow-x-auto leading-relaxed"
                >
                  {activeLanguage.sampleCode}
                </pre>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {/* 3. Curated Documentation & Sites Directory */}
      {hubTab === 'sites' ? (
        <div className="space-y-4">
          {filteredSites.length === 0 ? (
            <EmptyState
              title={isRtl ? 'لا توجد مواقع مطابقة' : 'No matching documentation sites'}
              description={isRtl ? 'جرّب البحث باسم آخر.' : 'Try another keyword.'}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSites.map((site) => {
                const validUrl = useCases.isSafeHttpsUrl(site.url);
                return (
                  <Card key={site.id} interactive className="flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[var(--ydc-accent-text)] flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isRtl ? site.categoryAr : site.categoryEn}</span>
                        </span>
                        <span className="text-[var(--ydc-text-muted)]">
                          {site.isFree ? (isRtl ? 'مجاني' : 'Free') : isRtl ? 'مدفوع / باقة' : 'Freemium'}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-[var(--ydc-text)]">{site.name}</h3>
                      <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
                        {isRtl ? site.descriptionAr : site.descriptionEn}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--ydc-border)] flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[var(--ydc-text-muted)] truncate" dir="ltr">
                        {site.url.replace(/^https?:\/\//, '')}
                      </span>

                      {validUrl ? (
                        <a
                          href={site.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--ydc-border)] text-xs font-semibold text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)] inline-flex items-center gap-1.5 shrink-0"
                        >
                          <span>{isRtl ? 'فتح المرجع' : 'Open Docs'}</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* 4. Interactive Daily Challenges */}
      {hubTab === 'challenges' ? (
        <div className="space-y-5">
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--ydc-text)]">
                  {isRtl ? 'التحديات التقنية اليومية' : 'Daily Engineering Challenges'}
                </h3>
                <p className="text-xs text-[var(--ydc-text-secondary)]">
                  {isRtl
                    ? 'اختبر فهمك في قواعد البيانات وهندسة البرمجيات مع شرح معماري فوري ومزامنة للتقدم.'
                    : 'Test architectural & debugging skills by local date with persistent progress sync.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1">
              <div className="text-sm font-bold text-[var(--ydc-accent-text)] tabular-nums-data">
                {isRtl
                  ? `النتيجة: ${correctChallengesCount} / ${dailyChallenges.length}`
                  : `Score: ${correctChallengesCount} / ${dailyChallenges.length}`}
              </div>
              <div className="text-[11px] font-mono-tabular text-[var(--ydc-text-muted)] inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                <span>{todayDateKey}</span>
                <span>·</span>
                <span>
                  {challengeProgressSource === 'supabase'
                    ? 'Supabase RLS'
                    : isRtl
                      ? 'حفظ محلي'
                      : 'Local'}
                </span>
              </div>
            </div>
          </Card>

          <div className="space-y-4">
            {orderedChallenges.map((ch) => {
              const picked = selectedAnswers[ch.id];
              const isRevealed = Boolean(revealedChallenges[ch.id]);
              const isCorrect = picked === ch.correctIndex;
              const isTodayFeatured = ch.id === featuredChallengeId;
              const options = isRtl ? ch.optionsAr : ch.optionsEn;

              return (
                <Card
                  key={ch.id}
                  className={`space-y-4 ${
                    isTodayFeatured ? 'border-[var(--ydc-border-strong)]' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--ydc-accent-text)] inline-flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isRtl ? ch.categoryAr : ch.categoryEn}</span>
                      {isTodayFeatured ? (
                        <span className="text-amber-600 dark:text-amber-400 font-bold">
                          · {isRtl ? 'تحدي اليوم' : "Today's Pick"}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-[var(--ydc-text-muted)] uppercase font-mono">
                      {ch.difficulty}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-base font-bold text-[var(--ydc-text)]">
                      {isRtl ? ch.titleAr : ch.titleEn}
                    </h4>
                    <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
                      {isRtl ? ch.questionAr : ch.questionEn}
                    </p>
                    {ch.codeSnippet ? (
                      <pre
                        dir="ltr"
                        className="p-3 rounded-xl bg-[var(--ydc-bg)] border border-[var(--ydc-border)] font-mono text-xs text-[var(--ydc-text)] overflow-x-auto"
                      >
                        {ch.codeSnippet}
                      </pre>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    {options.map((opt, idx) => {
                      const isOptionSelected = picked === idx;
                      const showCorrect = isRevealed && idx === ch.correctIndex;
                      const showWrong = isRevealed && isOptionSelected && idx !== ch.correctIndex;

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isRevealed}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [ch.id]: idx }))
                          }
                          className={`w-full p-3 rounded-xl border text-start text-xs sm:text-sm transition-colors cursor-pointer ${
                            showCorrect
                              ? 'bg-[var(--ydc-success-bg)] border-[var(--ydc-success-border)] text-[var(--ydc-success-text)] font-semibold'
                              : showWrong
                                ? 'bg-[var(--ydc-error-bg)] border-[var(--ydc-error-border)] text-[var(--ydc-error-text)]'
                                : isOptionSelected
                                  ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent font-medium'
                                  : 'bg-[var(--ydc-surface)] border-[var(--ydc-border)] text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={picked === undefined || isRevealed}
                      onClick={() => handleCheckChallenge(ch.id, ch.correctIndex)}
                    >
                      {isRtl ? 'التحقق من الإجابة' : 'Check Answer'}
                    </Button>

                    {isRevealed ? (
                      <span
                        className={`text-xs font-bold ${
                          isCorrect ? 'text-[var(--ydc-success-text)]' : 'text-[var(--ydc-error-text)]'
                        }`}
                      >
                        {isCorrect
                          ? isRtl
                            ? 'إجابة دقيقة!'
                            : 'Correct!'
                          : isRtl
                            ? 'إجابة غير دقيقة — راجع الشرح'
                            : 'Not quite — review explanation'}
                      </span>
                    ) : null}
                  </div>

                  {isRevealed ? (
                    <div className="p-3.5 rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] text-xs sm:text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
                      <span className="font-bold text-[var(--ydc-text)]">
                        {isRtl ? 'التفسير الهندسي: ' : 'Architectural Explanation: '}
                      </span>
                      {isRtl ? ch.explanationAr : ch.explanationEn}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
};
