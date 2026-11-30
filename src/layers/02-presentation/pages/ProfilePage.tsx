import React, { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import {
  AuthorAvatar,
  Card,
  DemoNoticeBanner,
  EmptyState,
  SegmentedTabs,
} from '../../03-design-system';
import type { RouteId } from '../../08-domain';
import { PostCard } from '../components/PostCard';

type ProfileTab = 'posts' | 'projects' | 'bookmarks';

export const ProfilePage: React.FC<{ readonly onNavigate: (id: RouteId) => void }> = ({
  onNavigate,
}) => {
  const {
    isRtl,
    members,
    inspectedMemberId,
    setInspectedMemberId,
    posts,
    projects,
    tools,
    aiUpdates,
    bookmarkedIds,
  } = useCommunityState();

  const [tab, setTab] = useState<ProfileTab>('posts');

  const member = useMemo(
    () => members.find((m) => m.id === inspectedMemberId) ?? members[0],
    [members, inspectedMemberId],
  );

  const memberPosts = useMemo(
    () => posts.filter((p) => p.authorId === member.id),
    [posts, member.id],
  );

  const memberProjects = useMemo(
    () => projects.filter((p) => p.ownerId === member.id),
    [projects, member.id],
  );

  const savedPosts = useMemo(
    () => posts.filter((p) => bookmarkedIds.has(p.id)),
    [posts, bookmarkedIds],
  );
  const savedTools = useMemo(
    () => tools.filter((t) => bookmarkedIds.has(t.id)),
    [tools, bookmarkedIds],
  );
  const savedUpdates = useMemo(
    () => aiUpdates.filter((u) => bookmarkedIds.has(u.id)),
    [aiUpdates, bookmarkedIds],
  );

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        title={isRtl ? 'معاينة الملف الشخصي (بدون مصادقة)' : 'Demo Profile Preview (No Auth Active)'}
        message={
          isRtl
            ? 'هذه الصفحة تعرض ملفًا تجريبيًا للمعاينة. ستُفعّل الحسابات الفعلية وتسجيل الدخول في المرحلة الثانية.'
            : 'This page renders a demo preview profile. Real accounts and Supabase Auth begin in Phase 2.'
        }
      />

      <Card>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
            <AuthorAvatar
              name={isRtl ? member.nameAr : member.nameEn}
              size="lg"
              accent
            />
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ydc-text-muted)]">
                <span className="font-mono-tabular">@{member.handle}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {isRtl ? member.cityAr : member.cityEn}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums-data">
                  {isRtl ? `عضو منذ ${member.joinedYear}` : `Joined ${member.joinedYear}`}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
                {isRtl ? member.nameAr : member.nameEn}
              </h2>
              <p className="text-sm font-medium text-[var(--ydc-accent-text)]">
                {isRtl ? member.roleTitleAr : member.roleTitleEn}
              </p>
              <p className="text-sm text-[var(--ydc-text-secondary)] max-w-2xl leading-[1.7]">
                {isRtl ? member.bioAr : member.bioEn}
              </p>

              <p className="pt-1 text-xs font-mono-tabular text-[var(--ydc-text-muted)] break-words">
                {member.skills.join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 shrink-0 w-full md:w-64">
            <label
              htmlFor="demo-member-switcher"
              className="text-xs font-medium text-[var(--ydc-text-muted)]"
            >
              {isRtl ? 'تبديل عضو المعاينة:' : 'Switch Demo Profile:'}
            </label>
            <select
              id="demo-member-switcher"
              value={member.id}
              onChange={(e) => setInspectedMemberId(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--ydc-border)] bg-[var(--ydc-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ydc-text)] focus-visible:outline-none focus-visible:border-[var(--ydc-accent)]"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {isRtl ? `${m.nameAr} (${m.cityAr})` : `${m.nameEn} (${m.cityEn})`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <SegmentedTabs<ProfileTab>
        ariaLabel={isRtl ? 'أقسام الملف الشخصي' : 'Profile sections'}
        value={tab}
        onChange={setTab}
        options={[
          { id: 'posts', label: isRtl ? 'المنشورات' : 'Posts', count: memberPosts.length },
          { id: 'projects', label: isRtl ? 'المشاريع' : 'Projects', count: memberProjects.length },
          {
            id: 'bookmarks',
            label: isRtl ? 'المحفوظات المحلية' : 'Local Bookmarks',
            count: savedPosts.length + savedTools.length + savedUpdates.length,
          },
        ]}
      />

      {tab === 'posts' ? (
        memberPosts.length === 0 ? (
          <EmptyState
            title={isRtl ? 'لا توجد مشاركات لهذا العضو في بيانات Demo' : 'No demo posts for this member'}
            description={isRtl ? 'اختر عضوًا آخر أو أنشئ منشورًا محليًا من الرئيسية.' : 'Switch member or publish locally from Home.'}
          />
        ) : (
          <div className="space-y-4">
            {memberPosts.map((post) => (
              <PostCard key={post.id} post={post} onNavigate={onNavigate} />
            ))}
          </div>
        )
      ) : null}

      {tab === 'projects' ? (
        memberProjects.length === 0 ? (
          <EmptyState
            title={isRtl ? 'لا توجد مشاريع مسجلة في بيانات Demo' : 'No demo projects listed'}
            description={isRtl ? 'تصفح معرض المشاريع لمشاهدة كافة أعمال المجتمع.' : 'Visit the Projects page to view all builds.'}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {memberProjects.map((proj) => (
              <Card key={proj.id} className="space-y-2.5">
                <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] leading-snug">{proj.name}</h3>
                <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.7]">
                  {isRtl ? proj.summaryAr : proj.summaryEn}
                </p>
                <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]">
                  {proj.stack.join(' · ')}
                </p>
              </Card>
            ))}
          </div>
        )
      ) : null}

      {tab === 'bookmarks' ? (
        savedPosts.length + savedTools.length + savedUpdates.length === 0 ? (
          <EmptyState
            title={isRtl ? 'لا توجد محفوظات محلية بعد' : 'No local bookmarks yet'}
            description={
              isRtl
                ? 'اضغط على "حفظ" في أي منشور أو أداة لإضافتها إلى قائمة جلستك المحلية.'
                : 'Click Save on any post, tool, or update to pin it to your local session.'
            }
          />
        ) : (
          <div className="space-y-4">
            {savedPosts.map((post) => (
              <PostCard key={post.id} post={post} onNavigate={onNavigate} />
            ))}
            {savedTools.map((tool) => (
              <Card key={tool.id}>
                <p className="text-xs text-[var(--ydc-accent-text)]">
                  {isRtl ? 'أداة محفوظة محليًا' : 'Locally saved tool'} ·{' '}
                  {isRtl ? tool.categoryAr : tool.categoryEn}
                </p>
                <h3 className="mt-1 text-base font-bold text-[var(--ydc-text)]">{tool.name}</h3>
                <p className="mt-1 text-sm text-[var(--ydc-text-secondary)]">
                  {isRtl ? tool.summaryAr : tool.summaryEn}
                </p>
              </Card>
            ))}
            {savedUpdates.map((upd) => (
              <Card key={upd.id}>
                <p className="text-xs text-[var(--ydc-accent-text)]">
                  {isRtl ? 'تحديث محفوظ محليًا' : 'Locally saved update'} · {upd.sourceName}
                </p>
                <h3 className="mt-1 text-base font-bold text-[var(--ydc-text)]">
                  {isRtl ? upd.titleAr : upd.titleEn}
                </h3>
              </Card>
            ))}
          </div>
        )
      ) : null}
    </div>
  );
};
