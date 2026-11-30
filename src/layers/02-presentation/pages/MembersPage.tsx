import React, { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { AuthorAvatar, Button, Card, EmptyState, SegmentedTabs } from '../../03-design-system';
import type { MemberAvailability, RouteId } from '../../08-domain';

export const MembersPage: React.FC<{ readonly onNavigate: (id: RouteId) => void }> = ({
  onNavigate,
}) => {
  const { isRtl, useCases, members, globalSearch, inspectMemberProfile } = useCommunityState();

  const [cityFilter, setCityFilter] = useState('all');
  const [availability, setAvailability] = useState<MemberAvailability | 'all'>('all');

  const cities = useMemo(() => {
    const unique = new Map<string, string>();
    for (const m of members) {
      unique.set(m.cityEn, isRtl ? m.cityAr : m.cityEn);
    }
    return Array.from(unique.entries());
  }, [members, isRtl]);

  const filteredMembers = useMemo(
    () => useCases.filterMembers(members, cityFilter, availability, globalSearch),
    [useCases, members, cityFilter, availability, globalSearch],
  );

  const availabilityLabel = (av: MemberAvailability) => {
    if (av === 'available') return isRtl ? 'متاح للتعاون' : 'Open to Collaborate';
    if (av === 'mentoring') return isRtl ? 'متاح للإرشاد' : 'Mentoring';
    return isRtl ? 'مشغول بمشروع' : 'Focused on Build';
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
          {isRtl ? 'دليل أعضاء ومبرمجي الملتقى' : 'Community Members Directory'}
        </h2>
        <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
          {isRtl
            ? 'تعرّف على المهندسين والمطورين بحسب المدينة والتخصص وإتاحة التعاون (بيانات Demo).'
            : 'Discover developers by city, specialty, and collaboration readiness (Demo profiles).'}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedTabs<MemberAvailability | 'all'>
          ariaLabel={isRtl ? 'إتاحة التعاون' : 'Availability filter'}
          value={availability}
          onChange={setAvailability}
          options={[
            { id: 'all', label: isRtl ? 'الجميع' : 'All' },
            { id: 'available', label: isRtl ? 'متاح للتعاون' : 'Open to Collaborate' },
            { id: 'mentoring', label: isRtl ? 'متاح للإرشاد' : 'Mentoring' },
            { id: 'focused', label: isRtl ? 'مركز على مشروع' : 'Focused' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCityFilter('all')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              cityFilter === 'all'
                ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                : 'bg-[var(--ydc-surface)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)] hover:text-[var(--ydc-text)]'
            }`}
          >
            {isRtl ? 'كل المدن' : 'All Cities'}
          </button>
          {cities.map(([cityKey, cityLabel]) => (
            <button
              key={cityKey}
              type="button"
              onClick={() => setCityFilter(cityKey)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                cityFilter === cityKey
                  ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                  : 'bg-[var(--ydc-surface)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)] hover:text-[var(--ydc-text)]'
              }`}
            >
              {cityLabel}
            </button>
          ))}
        </div>
      </div>

      {filteredMembers.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا يوجد أعضاء مطابقون' : 'No matching members'}
          description={isRtl ? 'جرّب إزالة فلتر المدينة أو الإتاحة.' : 'Clear city or availability filters to view all members.'}
          actionLabel={isRtl ? 'عرض الجميع' : 'Show all'}
          onAction={() => {
            setCityFilter('all');
            setAvailability('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filteredMembers.map((member) => (
            <Card key={member.id} as="article" interactive className="flex flex-col justify-between gap-4 min-w-0">
              <div className="min-w-0 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--ydc-text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    {isRtl ? member.cityAr : member.cityEn}
                  </span>
                  <span className="font-medium text-[var(--ydc-accent-text)]">
                    {availabilityLabel(member.availability)}
                  </span>
                </div>

                <div className="flex items-center gap-3 min-w-0">
                  <AuthorAvatar
                    name={isRtl ? member.nameAr : member.nameEn}
                    size="md"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-base font-bold text-[var(--ydc-text)] truncate leading-snug">
                      {isRtl ? member.nameAr : member.nameEn}
                    </h3>
                    <p className="text-xs font-medium text-[var(--ydc-text-secondary)] truncate">
                      {isRtl ? member.roleTitleAr : member.roleTitleEn}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.7] line-clamp-3">
                  {isRtl ? member.bioAr : member.bioEn}
                </p>

                <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)] break-words">
                  {member.skills.join(' · ')}
                </p>
              </div>

              <div className="pt-4 border-t border-[var(--ydc-border)] flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
                  {isRtl
                    ? `${member.projectsCount} مشاريع · ${member.answersCount} إجابة`
                    : `${member.projectsCount} projects · ${member.answersCount} answers`}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => inspectMemberProfile(member.id, onNavigate)}
                >
                  {isRtl ? 'معاينة الملف' : 'View Profile'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
