import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FolderGit2,
  MessagesSquare,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { AuthorAvatar } from '../../03-design-system';
import { useCommunityState } from '../../04-ui-state';
import { APP_ROUTES } from '../../05-routing';
import type { CommunityPost, DeveloperProject, MemberProfile, RouteId } from '../../08-domain';
import { renderRouteIcon } from './navIcons';

interface CommandPaletteModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
}

type CommandEntry =
  | { readonly kind: 'route'; readonly routeId: RouteId; readonly label: string; readonly subtitle: string }
  | { readonly kind: 'discussion'; readonly item: CommunityPost }
  | { readonly kind: 'project'; readonly item: DeveloperProject }
  | { readonly kind: 'member'; readonly item: MemberProfile };

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  onNavigate,
  onNavigatePath,
}) => {
  const {
    isRtl,
    globalSearch,
    setGlobalSearch,
    useCases,
    posts,
    projects,
    members,
    membersById,
    setActiveThreadPostId,
    inspectMemberProfile,
    searchCommunityServer,
  } = useCommunityState();

  const [activeIndex, setActiveIndex] = useState(0);
  const [serverHits, setServerHits] = useState<{
    readonly query: string;
    readonly posts: readonly CommunityPost[];
    readonly members: readonly MemberProfile[];
  }>({ query: '', posts: [], members: [] });
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const query = globalSearch.trim();

  useEffect(() => {
    if (!open || !query) {
      setServerHits({ query: '', posts: [], members: [] });
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      searchCommunityServer(query, 4)
        .then((res) => {
          if (!cancelled) {
            setServerHits({ query, posts: res.posts, members: res.members });
          }
        })
        .catch(() => {
          if (!cancelled) {
            setServerHits({ query, posts: [], members: [] });
          }
        });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query, searchCommunityServer]);

  const matchingRoutes = useMemo(() => {
    const q = query.toLowerCase();
    return APP_ROUTES.filter((route) => {
      if (!q) return true;
      return (
        route.labelAr.toLowerCase().includes(q) ||
        route.labelEn.toLowerCase().includes(q) ||
        route.descriptionAr.toLowerCase().includes(q) ||
        route.descriptionEn.toLowerCase().includes(q)
      );
    }).slice(0, query ? 4 : 6);
  }, [query]);

  const localResults = useMemo(
    () =>
      useCases.searchCommunity({
        query: globalSearch,
        posts,
        members,
        projects,
        limitPerGroup: 4,
      }),
    [useCases, globalSearch, posts, members, projects],
  );

  const searchResults = useMemo(() => {
    const hasFresh = serverHits.query === query && query.length > 0;
    const seenPosts = new Set<string>();
    const discussions: CommunityPost[] = [];
    if (hasFresh) {
      for (const p of serverHits.posts) {
        if (!seenPosts.has(p.id)) {
          seenPosts.add(p.id);
          discussions.push(p);
        }
      }
    }
    for (const p of localResults.discussions) {
      if (!seenPosts.has(p.id)) {
        seenPosts.add(p.id);
        discussions.push(p);
      }
    }

    const seenMembers = new Set<string>();
    const mergedMembers: MemberProfile[] = [];
    if (hasFresh) {
      for (const m of serverHits.members) {
        const key = m.handle.toLowerCase();
        if (!seenMembers.has(key)) {
          seenMembers.add(key);
          mergedMembers.push(m);
        }
      }
    }
    for (const m of localResults.members) {
      const key = m.handle.toLowerCase();
      if (!seenMembers.has(key)) {
        seenMembers.add(key);
        mergedMembers.push(m);
      }
    }

    return {
      ...localResults,
      discussions: discussions.slice(0, 4),
      members: mergedMembers.slice(0, 4),
    };
  }, [localResults, query, serverHits]);

  const entries = useMemo<readonly CommandEntry[]>(() => {
    const list: CommandEntry[] = [];
    for (const route of matchingRoutes) {
      list.push({
        kind: 'route',
        routeId: route.id,
        label: isRtl ? route.labelAr : route.labelEn,
        subtitle: isRtl ? route.descriptionAr : route.descriptionEn,
      });
    }
    if (query.length > 0) {
      for (const post of searchResults.discussions) {
        list.push({ kind: 'discussion', item: post });
      }
      for (const project of searchResults.projects) {
        list.push({ kind: 'project', item: project });
      }
      for (const member of searchResults.members) {
        list.push({ kind: 'member', item: member });
      }
    }
    return list;
  }, [matchingRoutes, query.length, searchResults, isRtl]);

  useEffect(() => {
    setActiveIndex(0);
  }, [globalSearch, open]);

  if (!open) return null;

  const handleSelect = (entry: CommandEntry) => {
    onClose();
    if (entry.kind === 'route') {
      onNavigate(entry.routeId);
      return;
    }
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
      if (entry.item.origin === 'supabase-session' && onNavigatePath) {
        onNavigatePath(`/u/${encodeURIComponent(entry.item.handle)}`);
        return;
      }
      inspectMemberProfile(entry.item.id, onNavigate);
      return;
    }
    setGlobalSearch(entry.item.name);
    onNavigate('projects');
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (entries.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % entries.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? entries.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && entries[activeIndex]) {
      e.preventDefault();
      handleSelect(entries[activeIndex]);
    }
  };

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--ydc-overlay)] backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 pt-14 sm:pt-20"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? 'لوحة البحث والأوامر السريعة' : 'Global Search & Command Palette'}
    >
      <div
        className="ydc-sheet-enter ydc-elevated-surface w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--ydc-border)]">
          <Search className="w-4.5 h-4.5 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            role="searchbox"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={
              isRtl
                ? 'ابحث عن صفحة، نقاش، مشروع، أو مطور...'
                : 'Search pages, discussions, projects, or members...'
            }
            aria-label={isRtl ? 'بحث في المنصة' : 'Search platform'}
            className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] outline-none"
          />
          {globalSearch ? (
            <button
              type="button"
              onClick={() => {
                setGlobalSearch('');
                inputRef.current?.focus();
              }}
              aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
              className="min-h-[32px] min-w-[32px] rounded-lg text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق البحث' : 'Close search'}
            className="px-2 py-1 rounded-lg border border-[var(--ydc-border)] text-[11px] font-mono-tabular text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer shrink-0"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[min(64vh,460px)] overflow-y-auto divide-y divide-[var(--ydc-border)]">
          {entries.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <p className="text-sm font-semibold text-[var(--ydc-text)]">
                {isRtl ? 'لا توجد نتائج مطابقة' : 'No matching results'}
              </p>
              <p className="text-xs text-[var(--ydc-text-muted)]">
                {isRtl
                  ? 'جرّب البحث باسم القسم، تقنية برمجية، مشروع، أو عضو.'
                  : 'Try searching by section name, technology, project, or member.'}
              </p>
            </div>
          ) : (
            <div className="py-2">
              {entries.map((entry, idx) => {
                const isActive = idx === activeIndex;
                const key =
                  entry.kind === 'route'
                    ? `route-${entry.routeId}`
                    : `${entry.kind}-${entry.item.id}`;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelect(entry)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-start transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-text)]'
                        : 'hover:bg-[var(--ydc-surface-hover)] text-[var(--ydc-text)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {entry.kind === 'route' ? (
                        <span className="w-8 h-8 rounded-full bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] text-[var(--ydc-accent-text)] flex items-center justify-center shrink-0">
                          {renderRouteIcon(entry.routeId)}
                        </span>
                      ) : entry.kind === 'discussion' ? (
                        <span className="w-8 h-8 rounded-full bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] text-[var(--ydc-accent-text)] flex items-center justify-center shrink-0">
                          <MessagesSquare className="w-4 h-4" aria-hidden="true" />
                        </span>
                      ) : entry.kind === 'project' ? (
                        <span className="w-8 h-8 rounded-full bg-[var(--ydc-accent-cyan-soft)] border border-[var(--ydc-accent-cyan)]/30 text-[var(--ydc-accent-cyan)] flex items-center justify-center shrink-0">
                          <FolderGit2 className="w-4 h-4" aria-hidden="true" />
                        </span>
                      ) : (
                        <AuthorAvatar
                          name={isRtl ? entry.item.nameAr : entry.item.nameEn}
                          size="sm"
                        />
                      )}

                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold truncate">
                          {entry.kind === 'route'
                            ? entry.label
                            : entry.kind === 'discussion'
                              ? entry.item.title
                              : entry.kind === 'project'
                                ? entry.item.name
                                : isRtl
                                  ? entry.item.nameAr
                                  : entry.item.nameEn}
                        </p>
                        <p className="text-[11px] text-[var(--ydc-text-muted)] truncate">
                          {entry.kind === 'route'
                            ? entry.subtitle
                            : entry.kind === 'discussion'
                              ? `${isRtl ? entry.item.categoryAr : entry.item.categoryEn} · ${
                                  membersById.get(entry.item.authorId)
                                    ? isRtl
                                      ? membersById.get(entry.item.authorId)!.nameAr
                                      : membersById.get(entry.item.authorId)!.nameEn
                                    : 'Yemen Devs'
                                }`
                              : entry.kind === 'project'
                                ? isRtl
                                  ? entry.item.summaryAr
                                  : entry.item.summaryEn
                                : `@${entry.item.handle} · ${
                                    isRtl ? entry.item.roleTitleAr : entry.item.roleTitleEn
                                  }`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 text-[11px] text-[var(--ydc-text-muted)]">
                      <span>
                        {entry.kind === 'route'
                          ? isRtl
                            ? 'قسم'
                            : 'Page'
                          : entry.kind === 'discussion'
                            ? isRtl
                              ? 'نقاش'
                              : 'Thread'
                            : entry.kind === 'project'
                              ? isRtl
                                ? 'مشروع'
                                : 'Project'
                              : isRtl
                                ? 'عضو'
                                : 'Member'}
                      </span>
                      <ArrowIcon className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)]/45 flex items-center justify-between gap-3 text-[11px] text-[var(--ydc-text-muted)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <UserRound className="w-3.5 h-3.5 text-[var(--ydc-accent-text)]" aria-hidden="true" />
              <span>{isRtl ? 'لوحة الأوامر السريعة' : 'Command Palette'}</span>
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono-tabular" dir="ltr">
            <span>↑↓ Navigate</span>
            <span>·</span>
            <span>Enter Open</span>
            <span>·</span>
            <span>Ctrl+K / /</span>
          </div>
        </div>
      </div>
    </div>
  );
};
