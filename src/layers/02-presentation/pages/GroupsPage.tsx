import React, { useMemo, useState } from 'react';
import { Calendar, MapPin, Users } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { Button, Card, EmptyState, SegmentedTabs } from '../../03-design-system';
import type { GroupScope } from '../../08-domain';

export const GroupsPage: React.FC = () => {
  const { isRtl, useCases, groups, globalSearch, joinedGroupIds, toggleJoinGroup } =
    useCommunityState();

  const [scope, setScope] = useState<GroupScope | 'all'>('all');

  const filteredGroups = useMemo(
    () => useCases.filterGroups(groups, scope, globalSearch),
    [useCases, groups, scope, globalSearch],
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
          {isRtl ? 'المجموعات والتجمعات التقنية' : 'Regional Chapters & Tech Guilds'}
        </h2>
        <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
          {isRtl
            ? 'تجمعات إقليمية في المحافظات اليمنية والمهجر ومسارات تخصصية للتعاون الأسبوعي.'
            : 'Yemeni regional chapters and specialty tracks for collaborative engineering.'}
        </p>
      </div>

      <SegmentedTabs<GroupScope | 'all'>
        ariaLabel={isRtl ? 'تصفية المجموعات' : 'Filter groups by scope'}
        value={scope}
        onChange={setScope}
        options={[
          { id: 'all', label: isRtl ? 'الكل' : 'All Groups' },
          { id: 'regional', label: isRtl ? 'تجمعات المحافظات' : 'Regional' },
          { id: 'specialty', label: isRtl ? 'مسارات تخصصية' : 'Specialty Tracks' },
        ]}
      />

      {filteredGroups.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد مجموعات مطابقة' : 'No matching groups'}
          description={isRtl ? 'جرّب تغيير نطاق البحث أو الفلتر.' : 'Try adjusting your search or scope filter.'}
          actionLabel={isRtl ? 'عرض كافة المجموعات' : 'Show all groups'}
          onAction={() => setScope('all')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredGroups.map((group) => {
            const joined = joinedGroupIds.has(group.id);
            const effectiveCount = group.membersCount + (joined ? 1 : 0);

            return (
              <Card key={group.id} as="article" interactive className="flex flex-col justify-between gap-4 min-w-0">
                <div className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ydc-text-muted)]">
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--ydc-accent-text)]">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      {isRtl ? group.regionOrTrackAr : group.regionOrTrackEn}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums-data">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      {isRtl ? `${effectiveCount} عضو` : `${effectiveCount} members`}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] leading-snug">
                      {isRtl ? group.nameAr : group.nameEn}
                    </h3>
                    <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.7]">
                      {isRtl ? group.focusAr : group.focusEn}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--ydc-border)] flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ydc-text-muted)]">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {isRtl ? group.cadenceAr : group.cadenceEn}
                  </span>

                  <Button
                    variant={joined ? 'secondary' : 'primary'}
                    size="sm"
                    onClick={() => toggleJoinGroup(group.id)}
                    aria-pressed={joined}
                  >
                    {joined
                      ? isRtl
                        ? 'منضم (معاينة محلية)'
                        : 'Joined (Local)'
                      : isRtl
                        ? 'انضمام تجريبي'
                        : 'Join Preview'}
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
