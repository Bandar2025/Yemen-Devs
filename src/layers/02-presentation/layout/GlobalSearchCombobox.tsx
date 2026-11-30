import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FolderGit2, MessagesSquare, Search, UserRound, X } from 'lucide-react';
import { AuthorAvatar } from '../../03-design-system';
import { useCommunityState } from '../../04-ui-state';
import type {
  CommunityPost,
  DeveloperProject,
  GlobalSearchScope,
  MemberProfile,
  RouteId,
} from '../../08-domain';

interface GlobalSearchComboboxProps {
  readonly onNavigate: (id: RouteId) => void;
  readonly mobileOpen?: boolean;
  readonly onCloseMobile?: () => void;
  readonly inputRef?: React.RefObject<HTMLInputElement | null>;
}

type SearchFlatEntry =
  | { readonly kind: 'discussion'; readonly item: CommunityPost }
  | { readonly kind: 'member'; readonly item: MemberProfile }
  | { readonly kind: 'project'; readonly item: DeveloperProject };

export const GlobalSearchCombobox: React.FC<GlobalSearchComboboxProps> = ({
  onNavigate,
  mobileOpen = false,
  onCloseMobile,
  inputRef: externalRef,
}) => {
  const {
    isRtl,
    globalSearch,
    setGlobalSearch,
    useCases,
    posts,
    members,
    membersById,
    projects,
    setActiveThreadPostId,
    inspectMemberProfile,
  } = useCommunityState();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scope, setScope] = useState<GlobalSearchScope>('all');
  const [activeIndex, setActiveIndex] = useState(-1);

  const internalRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalRef ?? internalRef;
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const results = useMemo(
    () =>
      useCases.searchCommunity({
        query: globalSearch,
        posts,
        members,
        projects,
        limitPerGroup: scope === 'all' ? 4 : 8,
      }),
    [useCases, globalSearch, posts, members, projects, scope],
  );

  const visibleEntries = useMemo<readonly SearchFlatEntry[]>(() => {
    const list: SearchFlatEntry[] = [];
    if (scope === 'all' || scope === 'discussions') {
      for (const post of results.discussions) {
        list.push({ kind: 'discussion', item: post });
      }
    }
    if (scope === 'all' || scope === 'members') {
      for (const member of results.members) {
        list.push({ kind: 'member', item: member });
      }
    }
    if (scope === 'all' || scope === 'projects') {
      for (const project of results.projects) {
        list.push({ kind: 'project', item: project });
      }
    }
    return list;
  }, [results, scope]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [globalSearch, scope]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [dropdownOpen]);

  const showResultsPanel = dropdownOpen && globalSearch.trim().length > 0;

  const handleSelectEntry = (entry: SearchFlatEntry) => {
    setDropdownOpen(false);
    onCloseMobile?.();

    if (entry.kind === 'discussion') {
      const targetRoute: RouteId =
        entry.item.kind === 'discussion'
          ? 'discussions'
          : entry.item.kind === 'question'
            ? 'qa'
            : 'home';
      onNavigate(targetRoute);
      setActiveThreadPostId(entry.item.id);
      return;
    }

    if (entry.kind === 'member') {
      inspectMemberProfile(entry.item.id, onNavigate);
      return;
    }

    setGlobalSearch(entry.item.name);
    onNavigate('projects');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setDropdownOpen(false);
      if (mobileOpen && onCloseMobile) {
        setGlobalSearch('');
        onCloseMobile();
      }
      inputRef.current?.blur();
      return;
    }

    if (!showResultsPanel || visibleEntries.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % visibleEntries.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? visibleEntries.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && visibleEntries[activeIndex]) {
      e.preventDefault();
      handleSelectEntry(visibleEntries[activeIndex]);
    }
  };

  const showDiscussions =
    (scope === 'all' || scope === 'discussions') && results.discussions.length > 0;
  const showMembers =
    (scope === 'all' || scope === 'members') && results.members.length > 0;
  const showProjects =
    (scope === 'all' || scope === 'projects') && results.projects.length > 0;

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className="w-4 h-4 text-[var(--ydc-text-muted)] absolute start-3.5 pointer-events-none"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          role="searchbox"
          value={globalSearch}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            setGlobalSearch(e.target.value);
            setDropdownOpen(true);
          }}
          onKeyDown={handleKeyDown}
          aria-expanded={showResultsPanel}
          aria-controls="ydc-global-search-results"
          placeholder={
            isRtl
              ? 'ابحث في النقاشات، الأعضاء، المشاريع...'
              : 'Search discussions, members, projects...'
          }
          aria-label={isRtl ? 'بحث في المنصة' : 'Search platform'}
          className="w-full min-h-[40px] rounded-xl bg-[var(--ydc-bg)] border border-[var(--ydc-border)] ps-10 pe-12 py-1.5 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] transition-[background-color,border-color] duration-150 focus:bg-[var(--ydc-surface)] focus:border-[var(--ydc-accent)] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
        />
        {globalSearch ? (
          <button
            type="button"
            onClick={() => {
              setGlobalSearch('');
              inputRef.current?.focus();
            }}
            aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
            className="absolute end-2.5 p-1 text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        ) : (
          <kbd className="hidden lg:inline-flex items-center justify-center absolute end-2.5 px-1.5 py-0.5 text-[10px] font-mono-tabular text-[var(--ydc-text-muted)] bg-[var(--ydc-surface)] border border-[var(--ydc-border)] rounded-md">
            /
          </kbd>
        )}
      </div>

      {showResultsPanel ? (
        <div
          id="ydc-global-search-results"
          role="region"
          aria-label={isRtl ? 'نتائج البحث الشامل' : 'Global search results'}
          className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-0 sm:top-full sm:mt-2 z-50 rounded-2xl ydc-card-surface shadow-xl overflow-hidden ydc-route-enter"
        >
          <div className="px-3 py-2 border-b border-[var(--ydc-border)] bg-[var(--ydc-bg)]/70 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', ar: 'الكل', en: 'All', count: results.totalCount },
                {
                  id: 'discussions',
                  ar: 'النقاشات',
                  en: 'Discussions',
                  count: results.discussions.length,
                },
                { id: 'members', ar: 'الأعضاء', en: 'Members', count: results.members.length },
                { id: 'projects', ar: 'المشاريع', en: 'Projects', count: results.projects.length },
              ] as const
            ).map((tab) => {
              const active = scope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScope(tab.id)}
                  className={`min-h-[30px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--ydc-surface)] text-[var(--ydc-text)] shadow-xs'
                      : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)]'
                  }`}
                >
                  <span>{isRtl ? tab.ar : tab.en}</span>
                  <span className="font-mono-tabular text-[11px] opacity-75">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <div className="max-h-[min(60vh,420px)] overflow-y-auto divide-y divide-[var(--ydc-border)]">
            {visibleEntries.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'لا توجد نتائج مطابقة' : 'No matching results'}
                </p>
                <p className="text-xs text-[var(--ydc-text-muted)]">
                  {isRtl
                    ? 'جرّب كلمات مفتاحية أخرى أو بدّل بين النقاشات والأعضاء والمشاريع.'
                    : 'Try another keyword across discussions, members, or projects.'}
                </p>
              </div>
            ) : (
              <>
                {showDiscussions ? (
                  <div className="py-1.5">
                    <div className="px-3.5 py-1.5 flex items-center justify-between text-[11px] font-semibold text-[var(--ydc-text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <MessagesSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isRtl ? 'النقاشات والأسئلة' : 'Discussions & Threads'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          onCloseMobile?.();
                          onNavigate('discussions');
                        }}
                        className="text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                      >
                        {isRtl ? 'عرض القسم' : 'View all'}
                      </button>
                    </div>
                    {results.discussions.map((post) => {
                      const author = membersById.get(post.authorId);
                      const flatIdx = visibleEntries.findIndex(
                        (e) => e.kind === 'discussion' && e.item.id === post.id,
                      );
                      const isActive = flatIdx === activeIndex;
                      return (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() =>
                            handleSelectEntry({ kind: 'discussion', item: post })
                          }
                          className={`w-full px-3.5 py-2.5 text-start flex flex-col gap-0.5 cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-[var(--ydc-accent-soft)]'
                              : 'hover:bg-[var(--ydc-surface-hover)]'
                          }`}
                        >
                          <p className="text-xs sm:text-sm font-semibold text-[var(--ydc-text)] truncate">
                            {post.title}
                          </p>
                          <p className="text-[11px] text-[var(--ydc-text-muted)] truncate tabular-nums-data">
                            {isRtl ? post.categoryAr : post.categoryEn}
                            {' · '}
                            {author ? (isRtl ? author.nameAr : author.nameEn) : 'Demo'}
                            {' · '}
                            {isRtl ? `${post.commentsCount} ردود` : `${post.commentsCount} replies`}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {showMembers ? (
                  <div className="py-1.5">
                    <div className="px-3.5 py-1.5 flex items-center justify-between text-[11px] font-semibold text-[var(--ydc-text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <UserRound className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isRtl ? 'الأعضاء' : 'Members'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          onCloseMobile?.();
                          onNavigate('members');
                        }}
                        className="text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                      >
                        {isRtl ? 'دليل الأعضاء' : 'Directory'}
                      </button>
                    </div>
                    {results.members.map((member) => {
                      const flatIdx = visibleEntries.findIndex(
                        (e) => e.kind === 'member' && e.item.id === member.id,
                      );
                      const isActive = flatIdx === activeIndex;
                      const displayName = isRtl ? member.nameAr : member.nameEn;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() =>
                            handleSelectEntry({ kind: 'member', item: member })
                          }
                          className={`w-full px-3.5 py-2.5 text-start flex items-center gap-2.5 cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-[var(--ydc-accent-soft)]'
                              : 'hover:bg-[var(--ydc-surface-hover)]'
                          }`}
                        >
                          <AuthorAvatar name={displayName} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-semibold text-[var(--ydc-text)] truncate">
                              {displayName}
                            </p>
                            <p className="text-[11px] text-[var(--ydc-text-muted)] truncate">
                              @{member.handle}
                              {' · '}
                              {isRtl ? member.roleTitleAr : member.roleTitleEn}
                              {' · '}
                              {isRtl ? member.cityAr : member.cityEn}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {showProjects ? (
                  <div className="py-1.5">
                    <div className="px-3.5 py-1.5 flex items-center justify-between text-[11px] font-semibold text-[var(--ydc-text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <FolderGit2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isRtl ? 'المشاريع' : 'Projects'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          onCloseMobile?.();
                          onNavigate('projects');
                        }}
                        className="text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                      >
                        {isRtl ? 'معرض المشاريع' : 'Showcase'}
                      </button>
                    </div>
                    {results.projects.map((project) => {
                      const flatIdx = visibleEntries.findIndex(
                        (e) => e.kind === 'project' && e.item.id === project.id,
                      );
                      const isActive = flatIdx === activeIndex;
                      return (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() =>
                            handleSelectEntry({ kind: 'project', item: project })
                          }
                          className={`w-full px-3.5 py-2.5 text-start flex flex-col gap-0.5 cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-[var(--ydc-accent-soft)]'
                              : 'hover:bg-[var(--ydc-surface-hover)]'
                          }`}
                        >
                          <p className="text-xs sm:text-sm font-semibold text-[var(--ydc-text)] truncate">
                            {project.name}
                          </p>
                          <p className="text-[11px] text-[var(--ydc-text-muted)] truncate font-mono-tabular">
                            {project.stack.slice(0, 3).join(' · ')}
                            {' · '}
                            {project.starsCount} ★
                          </p>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
