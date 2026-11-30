import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { Button, Card, EmptyState, SegmentedTabs } from '../../03-design-system';
import type { LearningLevel } from '../../08-domain';

export const LearningPage: React.FC = () => {
  const {
    isRtl,
    useCases,
    learningResources,
    globalSearch,
    completedLearningIds,
    toggleLearningCompleted,
  } = useCommunityState();

  const [level, setLevel] = useState<LearningLevel | 'all'>('all');
  const [lang, setLang] = useState<'all' | 'ar' | 'en'>('all');

  const filtered = useMemo(
    () => useCases.filterLearningResources(learningResources, level, lang, globalSearch),
    [useCases, learningResources, level, lang, globalSearch],
  );

  const levelLabel = (lvl: LearningLevel) => {
    if (lvl === 'beginner') return isRtl ? 'مبتدئ' : 'Beginner';
    if (lvl === 'intermediate') return isRtl ? 'متوسط' : 'Intermediate';
    return isRtl ? 'متقدم' : 'Advanced';
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
          {isRtl ? 'التعلم ومسارات التأهيل الهندسي' : 'Learning Paths & Engineering Resources'}
        </h2>
        <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
          {isRtl
            ? 'مسارات مركزة بالعربية والإنجليزية لبناء الأساس المعماري وهندسة البيانات.'
            : 'Structured Arabic and English tracks for architecture, databases, and AI engineering.'}
        </p>
      </div>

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

      {filtered.length === 0 ? (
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
          {filtered.map((res) => {
            const done = completedLearningIds.has(res.id);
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
                          ? 'مكتمل (تتبع محلي)'
                          : 'Completed (Local)'
                        : isRtl
                          ? 'تحديد كمكتمل محليًا'
                          : 'Mark Complete'}
                    </span>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
