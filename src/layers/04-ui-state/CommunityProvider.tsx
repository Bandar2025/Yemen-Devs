import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  applyThemeAndDirectionToDom,
  getInitialDirection,
  getInitialTheme,
  safeStorage,
} from '../01-device-platform';
import { CommunityUseCases, ForumUseCases, ProfileUseCases, StacksUseCases } from '../07-application';
import {
  mapPostKindToDbType,
  toCommentItem,
  toCommunityPost,
  type AccessBoundaryState,
  type AiUpdate,
  type ChallengeProgressPayload,
  type ChallengeProgressRecord,
  type CommentItem,
  type CommunityPost,
  type CuratedSite,
  type DailyChallenge,
  type DeveloperNote,
  type DeveloperProject,
  type FocusTask,
  type InteractiveToolMeta,
  type LabToolDefinition,
  type LabToolId,
  type LanguageGuide,
  type LearningResource,
  type MemberProfile,
  type PersistenceSource,
  type Post,
  type PostAuthorSummary,
  type ProjectIdea,
  type RoadmapTrack,
  type RouteId,
  type StackCreatePayload,
  type TechGroup,
  type TechStackItem,
  type TechTool,
  type TextDirection,
  type ThemeMode,
  type UserProfile,
} from '../08-domain';
import {
  parseTags,
  validateCommentBody,
  validatePostDraft,
  type PostDraftInput,
  type ValidationResult,
} from '../10-validation';

export type ForumActionResult<T> = ValidationResult<T> & {
  readonly requiresAuth?: boolean;
};

export interface ProjectDraftInput {
  readonly name: string;
  readonly summaryAr: string;
  readonly summaryEn?: string;
  readonly stackRaw: string;
  readonly maturity: DeveloperProject['maturity'];
  readonly contributorsNeededRaw?: string;
  readonly repoUrl?: string;
}

interface CommunityContextValue {
  readonly useCases: CommunityUseCases;
  readonly accessBoundary: AccessBoundaryState;
  readonly theme: ThemeMode;
  readonly direction: TextDirection;
  readonly isRtl: boolean;
  readonly toggleTheme: () => void;
  readonly toggleDirection: () => void;
  readonly globalSearch: string;
  readonly setGlobalSearch: (value: string) => void;
  readonly posts: readonly CommunityPost[];
  readonly members: readonly MemberProfile[];
  readonly membersById: ReadonlyMap<string, MemberProfile>;
  readonly projects: readonly DeveloperProject[];
  readonly tools: readonly TechTool[];
  readonly aiUpdates: readonly AiUpdate[];
  readonly groups: readonly TechGroup[];
  readonly learningResources: readonly LearningResource[];
  readonly projectIdeas: readonly ProjectIdea[];
  readonly interactiveTools: readonly InteractiveToolMeta[];
  readonly labTools: readonly LabToolDefinition[];
  readonly favoriteLabToolIds: ReadonlySet<LabToolId>;
  readonly toggleFavoriteLabTool: (toolId: LabToolId) => void;
  readonly languageGuides: readonly LanguageGuide[];
  readonly roadmapTracks: readonly RoadmapTrack[];
  readonly dailyChallenges: readonly DailyChallenge[];
  readonly curatedSites: readonly CuratedSite[];
  readonly developerNotes: readonly DeveloperNote[];
  readonly saveDeveloperNote: (title: string, content: string, tagsRaw?: string) => ValidationResult<DeveloperNote>;
  readonly deleteDeveloperNote: (id: string) => void;
  readonly focusTasks: readonly FocusTask[];
  readonly addFocusTask: (title: string) => void;
  readonly toggleFocusTask: (id: string) => void;
  readonly deleteFocusTask: (id: string) => void;
  readonly submitLocalProject: (proj: ProjectDraftInput) => ValidationResult<DeveloperProject>;
  readonly draftProjectIdea: ProjectIdea | null;
  readonly setDraftProjectIdea: (idea: ProjectIdea | null) => void;
  readonly requestedProjectIds: ReadonlySet<string>;
  readonly toggleCollaborationRequest: (projectId: string) => void;
  readonly likedPostIds: ReadonlySet<string>;
  readonly bookmarkedIds: ReadonlySet<string>;
  readonly joinedGroupIds: ReadonlySet<string>;
  readonly completedLearningIds: ReadonlySet<string>;
  readonly activeThreadPostId: string | null;
  readonly setActiveThreadPostId: (postId: string | null) => void;
  readonly inspectedMemberId: string;
  readonly setInspectedMemberId: (memberId: string) => void;
  readonly sessionToast: string | null;
  readonly dismissToast: () => void;
  readonly notifyToast: (ar: string, en: string) => void;
  readonly workspaceStacks: readonly TechStackItem[];
  readonly workspaceStacksLoading: boolean;
  readonly workspaceStacksSource: PersistenceSource;
  readonly createWorkspaceStack: (
    payload: StackCreatePayload,
    authenticated: boolean,
  ) => Promise<void>;
  readonly deleteWorkspaceStack: (id: string, authenticated: boolean) => Promise<void>;
  readonly challengeProgress: readonly ChallengeProgressRecord[];
  readonly challengeProgressSource: PersistenceSource;
  readonly saveChallengeProgress: (
    payload: ChallengeProgressPayload,
    authenticated: boolean,
  ) => Promise<void>;
  readonly toggleLikePost: (postId: string) => void;
  readonly toggleBookmark: (itemId: string, label?: string) => void;
  readonly toggleJoinGroup: (groupId: string) => void;
  readonly toggleLearningCompleted: (resourceId: string) => void;
  readonly submitLocalPost: (input: PostDraftInput) => ValidationResult<CommunityPost>;
  readonly submitLocalComment: (postId: string, body: string) => ValidationResult<CommentItem>;
  readonly publishForumPost: (input: PostDraftInput) => Promise<ForumActionResult<CommunityPost>>;
  readonly submitForumComment: (postId: string, body: string) => Promise<ForumActionResult<CommentItem>>;
  readonly ensurePostCommentsLoaded: (postId: string) => Promise<void>;
  readonly loadMorePosts: () => Promise<void>;
  readonly forumLoading: boolean;
  readonly forumLoadingMore: boolean;
  readonly hasMorePosts: boolean;
  readonly totalPostsCount: number;
  readonly commentsLoadingPostId: string | null;
  readonly getCommentsForPost: (postId: string) => readonly CommentItem[];
  readonly extraCommentsCountByPost: ReadonlyMap<string, number>;
  readonly loadPostById: (postId: string) => Promise<CommunityPost | null>;
  readonly inspectMemberProfile: (memberId: string, navigate: (id: RouteId) => void) => void;
  readonly searchCommunityServer: (
    query: string,
    limit?: number,
  ) => Promise<{ readonly posts: readonly CommunityPost[]; readonly members: readonly MemberProfile[] }>;
}

const CommunityContext = createContext<CommunityContextValue | null>(null);

const FORUM_PAGE_SIZE = 10;

function toMemberSummaryProfile(author: PostAuthorSummary): MemberProfile {
  return {
    id: author.id,
    handle: author.username,
    nameAr: author.displayName,
    nameEn: author.displayName,
    avatarUrl: author.avatarUrl ?? null,
    roleTitleAr: author.roleTitleAr,
    roleTitleEn: author.roleTitleEn,
    cityAr: 'اليمن',
    cityEn: 'Yemen',
    bioAr: '',
    bioEn: '',
    skills: [],
    availability: 'available',
    projectsCount: 0,
    answersCount: 0,
    joinedYear: 2026,
    isFollowedByPreview: false,
    origin: 'supabase-session',
  };
}

function toSearchedMemberProfile(profile: UserProfile): MemberProfile {
  return {
    id: profile.id,
    handle: profile.username,
    nameAr: profile.displayName,
    nameEn: profile.displayName,
    avatarUrl: profile.avatarUrl ?? null,
    roleTitleAr:
      profile.role === 'admin'
        ? 'مدير المنصة'
        : profile.role === 'moderator'
          ? 'مشرف تقني'
          : 'عضو المجتمع',
    roleTitleEn:
      profile.role === 'admin'
        ? 'Platform Admin'
        : profile.role === 'moderator'
          ? 'Moderator'
          : 'Community Member',
    cityAr: profile.location?.trim() || 'اليمن',
    cityEn: profile.location?.trim() || 'Yemen',
    bioAr: profile.bio ?? '',
    bioEn: profile.bio ?? '',
    skills: [],
    availability: 'available',
    projectsCount: 0,
    answersCount: 0,
    joinedYear: Number.parseInt(profile.createdAt.slice(0, 4), 10) || 2026,
    isFollowedByPreview: false,
    origin: 'supabase-session',
  };
}

function normalizeServerPost(post: Post): CommunityPost {
  const mapped = toCommunityPost(post);
  return {
    ...mapped,
    // PostCard adds +1 dynamically when likedPostIds.has(post.id)
    likesCount: Math.max(0, post.likesCount - (post.likedByMe ? 1 : 0)),
  };
}

export const CommunityProvider: React.FC<{
  readonly useCases: CommunityUseCases;
  readonly stacksUseCases?: StacksUseCases;
  readonly forumUseCases?: ForumUseCases;
  readonly profileUseCases?: ProfileUseCases;
  readonly isAuthenticated?: boolean;
  readonly children: React.ReactNode;
}> = ({
  useCases,
  stacksUseCases,
  forumUseCases,
  profileUseCases,
  isAuthenticated = false,
  children,
}) => {
  const initialSnapshot = useMemo(() => useCases.getInitialSnapshot(), [useCases]);
  const accessBoundary = useMemo(() => useCases.getAccessBoundary(), [useCases]);

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [direction, setDirection] = useState<TextDirection>(() => getInitialDirection());
  const [globalSearch, setGlobalSearch] = useState('');

  const [localPosts, setLocalPosts] = useState<readonly CommunityPost[]>([]);
  const [localComments, setLocalComments] = useState<readonly CommentItem[]>([]);
  const [localProjects, setLocalProjects] = useState<readonly DeveloperProject[]>([]);

  const [forumPosts, setForumPosts] = useState<readonly CommunityPost[]>([]);
  const [forumTotal, setForumTotal] = useState(0);
  const [forumHasMore, setForumHasMore] = useState(false);
  const [forumLoading, setForumLoading] = useState(Boolean(forumUseCases));
  const [forumLoadingMore, setForumLoadingMore] = useState(false);
  const [commentsByPostId, setCommentsByPostId] = useState<ReadonlyMap<string, readonly CommentItem[]>>(
    () => new Map(),
  );
  const [commentsLoadingPostId, setCommentsLoadingPostId] = useState<string | null>(null);
  const [forumAuthorsById, setForumAuthorsById] = useState<ReadonlyMap<string, MemberProfile>>(
    () => new Map(),
  );
  const [publicProfiles, setPublicProfiles] = useState<readonly MemberProfile[]>([]);

  const [developerNotes, setDeveloperNotes] = useState<readonly DeveloperNote[]>(() => {
    const raw = safeStorage.getItem('ydc_dev_notes_v1');
    if (!raw) {
      return [
        {
          id: 'note-default-1',
          title: 'ملاحظات معمارية: تطبيقات الويب للاتصال المتقطع',
          content: '1. بناء واجهات تعتمد على التخزين المحلي أولاً (Local-First).\n2. مزامنة البيانات عبر Webhooks وService Workers.\n3. تجنب تحميل مكتبات ضخمة في حزمة العميل (Bundle Size).',
          tags: ['معمارية', 'TypeScript', 'Offline'],
          updatedAtIso: new Date().toISOString(),
          origin: 'local-session',
        },
      ];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  });

  const [focusTasks, setFocusTasks] = useState<readonly FocusTask[]>(() => {
    const raw = safeStorage.getItem('ydc_focus_tasks_v1');
    if (!raw) {
      return [
        {
          id: 'focus-task-1',
          title: 'فحص سياسات الأمان وقواعد RLS في PostgreSQL',
          completed: true,
          createdAtIso: new Date().toISOString(),
        },
        {
          id: 'focus-task-2',
          title: 'إكمال التحدي التقني اليومي في هندسة النظم',
          completed: false,
          createdAtIso: new Date().toISOString(),
        },
      ];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  });

  const projectIdeas = useMemo(() => useCases.getProjectIdeas(), [useCases]);
  const interactiveTools = useMemo(() => useCases.getInteractiveTools(), [useCases]);
  const labTools = useMemo(() => useCases.getLabTools(), [useCases]);
  const languageGuides = useMemo(() => useCases.getLanguageGuides(), [useCases]);
  const roadmapTracks = useMemo(() => useCases.getRoadmapTracks(), [useCases]);
  const dailyChallenges = useMemo(() => useCases.getDailyChallenges(), [useCases]);
  const curatedSites = useMemo(() => useCases.getCuratedSites(), [useCases]);

  const [likedPostIds, setLikedPostIds] = useState<ReadonlySet<string>>(() => new Set());
  const [favoriteLabToolIds, setFavoriteLabToolIds] = useState<ReadonlySet<LabToolId>>(
    () => new Set(useCases.loadFavoriteLabTools()),
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<ReadonlySet<string>>(
    () => new Set(['post-demo-1', 'post-demo-3', 'proj-demo-1', 'tool-demo-1']),
  );
  const [joinedGroupIds, setJoinedGroupIds] = useState<ReadonlySet<string>>(
    () => new Set(['group-demo-1']),
  );
  const [completedLearningIds, setCompletedLearningIds] = useState<ReadonlySet<string>>(
    () => new Set(['learn-demo-1']),
  );
  const [requestedProjectIds, setRequestedProjectIds] = useState<ReadonlySet<string>>(() => new Set());
  const [draftProjectIdea, setDraftProjectIdea] = useState<ProjectIdea | null>(null);

  const [activeThreadPostId, setActiveThreadPostId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const param = new URLSearchParams(window.location.search).get('post');
      return param && param.trim().length > 0 ? param.trim() : null;
    } catch {
      return null;
    }
  });
  const [inspectedMemberId, setInspectedMemberId] = useState<string>(
    initialSnapshot.previewProfileId,
  );
  const [sessionToast, setSessionToast] = useState<string | null>(null);

  useEffect(() => {
    applyThemeAndDirectionToDom(theme, direction);
    safeStorage.setItem('ydc_theme_v1', theme);
    safeStorage.setItem('ydc_dir_v1', direction);
  }, [theme, direction]);

  useEffect(() => {
    if (!sessionToast) return;
    const timer = window.setTimeout(() => setSessionToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [sessionToast]);

  const showDemoToast = useCallback((arMsg: string, enMsg: string) => {
    setSessionToast(direction === 'rtl' ? arMsg : enMsg);
  }, [direction]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleDirection = useCallback(() => {
    setDirection((prev) => (prev === 'rtl' ? 'ltr' : 'rtl'));
  }, []);

  const mergeForumAuthors = useCallback((authors: readonly (PostAuthorSummary | undefined)[]) => {
    const valid = authors.filter((a): a is PostAuthorSummary => Boolean(a && a.id));
    if (valid.length === 0) return;
    setForumAuthorsById((prev) => {
      const next = new Map(prev);
      for (const author of valid) {
        next.set(author.id, toMemberSummaryProfile(author));
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!forumUseCases) {
      setForumLoading(false);
      return;
    }

    let cancelled = false;
    setForumLoading(true);

    forumUseCases
      .listPosts({ limit: FORUM_PAGE_SIZE, offset: 0 })
      .then((res) => {
        if (cancelled) return;
        mergeForumAuthors(res.items.map((item) => item.author));
        const normalized = res.items.map(normalizeServerPost);
        setForumPosts(normalized);
        setForumTotal(res.total);
        setForumHasMore(res.hasMore);

        if (res.items.length > 0) {
          setLikedPostIds((prev) => {
            const next = new Set(prev);
            for (const item of res.items) {
              if (item.likedByMe) next.add(item.id);
              else next.delete(item.id);
            }
            return next;
          });
          setBookmarkedIds((prev) => {
            const next = new Set(prev);
            for (const item of res.items) {
              if (item.bookmarkedByMe) next.add(item.id);
              else if (isAuthenticated) next.delete(item.id);
            }
            return next;
          });
        }
      })
      .catch(() => {
        // Fallback gracefully to bundled snapshot when BFF is unreachable in offline/test environments
      })
      .finally(() => {
        if (!cancelled) setForumLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [forumUseCases, isAuthenticated, mergeForumAuthors]);

  useEffect(() => {
    if (!profileUseCases?.listPublicProfiles) return;
    let cancelled = false;
    profileUseCases
      .listPublicProfiles(20, 0)
      .then((profiles) => {
        if (cancelled || profiles.length === 0) return;
        const mapped = profiles.map(toSearchedMemberProfile);
        setPublicProfiles(mapped);
        setForumAuthorsById((prev) => {
          const next = new Map(prev);
          for (const member of mapped) {
            const existing = next.get(member.id);
            if (!existing || (!existing.avatarUrl && member.avatarUrl)) {
              next.set(member.id, existing ? { ...existing, ...member, roleTitleAr: existing.roleTitleAr || member.roleTitleAr, roleTitleEn: existing.roleTitleEn || member.roleTitleEn } : member);
            }
          }
          return next;
        });
      })
      .catch(() => {
        // Fallback gracefully to bundled demo members
      });
    return () => {
      cancelled = true;
    };
  }, [profileUseCases]);

  const loadMorePosts = useCallback(async () => {
    if (!forumUseCases || forumLoadingMore || !forumHasMore) return;
    setForumLoadingMore(true);
    try {
      const res = await forumUseCases.listPosts({
        limit: FORUM_PAGE_SIZE,
        offset: forumPosts.length,
      });
      mergeForumAuthors(res.items.map((item) => item.author));
      const normalized = res.items.map(normalizeServerPost);
      setForumPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const appended = normalized.filter((p) => !seen.has(p.id));
        return [...prev, ...appended];
      });
      setForumTotal(res.total);
      setForumHasMore(res.hasMore);
      setLikedPostIds((prev) => {
        const next = new Set(prev);
        for (const item of res.items) {
          if (item.likedByMe) next.add(item.id);
        }
        return next;
      });
    } catch {
      showDemoToast(
        'تعذر تحميل المزيد من المنشورات حاليًا.',
        'Unable to load more posts right now.',
      );
    } finally {
      setForumLoadingMore(false);
    }
  }, [forumUseCases, forumLoadingMore, forumHasMore, forumPosts.length, mergeForumAuthors, showDemoToast]);

  const ensurePostCommentsLoaded = useCallback(
    async (postId: string) => {
      if (!forumUseCases || commentsByPostId.has(postId)) return;
      setCommentsLoadingPostId(postId);
      try {
        const items = await forumUseCases.listComments(postId);
        mergeForumAuthors(items.map((c) => c.author));
        setCommentsByPostId((prev) => {
          const next = new Map(prev);
          next.set(postId, items.map(toCommentItem));
          return next;
        });
      } catch {
        // Keep seed fallback if backend fails
      } finally {
        setCommentsLoadingPostId((curr) => (curr === postId ? null : curr));
      }
    },
    [forumUseCases, commentsByPostId, mergeForumAuthors],
  );

  const toggleLikePost = useCallback(
    (postId: string) => {
      if (forumUseCases && !isAuthenticated) {
        showDemoToast(
          'يرجى تسجيل الدخول لتسجيل الإعجاب بالمنشورات.',
          'Please sign in to like posts.',
        );
        return;
      }

      const wasLiked = likedPostIds.has(postId);
      setLikedPostIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) {
          next.delete(postId);
        } else {
          next.add(postId);
          showDemoToast('تم تسجيل إعجابك بالمنشور.', 'Post liked.');
        }
        return next;
      });

      if (forumUseCases && isAuthenticated) {
        const payload = { targetType: 'post' as const, targetId: postId, kind: 'like' as const };
        const op = wasLiked
          ? forumUseCases.removeReaction(payload)
          : forumUseCases.addReaction(payload);
        op.catch(() => {
          setLikedPostIds((prev) => {
            const reverted = new Set(prev);
            if (wasLiked) reverted.add(postId);
            else reverted.delete(postId);
            return reverted;
          });
          showDemoToast('تعذر حفظ الإعجاب في قاعدة البيانات.', 'Could not save reaction.');
        });
      }
    },
    [forumUseCases, isAuthenticated, likedPostIds, showDemoToast],
  );

  const toggleFavoriteLabTool = useCallback(
    (toolId: LabToolId) => {
      setFavoriteLabToolIds((prev) => {
        const next = new Set(prev);
        if (next.has(toolId)) {
          next.delete(toolId);
          showDemoToast('تمت إزالة الأداة من المفضلة.', 'Removed tool from favorites.');
        } else {
          next.add(toolId);
          showDemoToast('تمت إضافة الأداة إلى المفضلة.', 'Added tool to favorites.');
        }
        useCases.saveFavoriteLabTools([...next]);
        return next;
      });
    },
    [showDemoToast, useCases],
  );

  const posts = useMemo(() => {
    if (forumPosts.length > 0) {
      const seen = new Set(forumPosts.map((p) => p.id));
      const extraLocal = localPosts.filter((p) => !seen.has(p.id));
      return [...extraLocal, ...forumPosts];
    }
    return [...localPosts, ...initialSnapshot.posts];
  }, [forumPosts, localPosts, initialSnapshot.posts]);

  const loadPostById = useCallback(
    async (postId: string): Promise<CommunityPost | null> => {
      const existing = posts.find((p) => p.id === postId);
      if (existing && (existing.origin !== 'demo-seed' || !forumUseCases)) {
        return existing;
      }
      if (forumUseCases) {
        try {
          const fetched = await forumUseCases.getPostById(postId);
          if (fetched) {
            mergeForumAuthors([fetched.author]);
            const normalized = normalizeServerPost(fetched);
            setForumPosts((prev) => {
              if (prev.some((p) => p.id === normalized.id)) return prev;
              return [...prev, normalized];
            });
            return normalized;
          }
        } catch {
          // Fall back to snapshot if server fetch fails
        }
      }
      return existing ?? null;
    },
    [posts, forumUseCases, mergeForumAuthors],
  );

  const toggleBookmark = useCallback(
    (itemId: string) => {
      const isForumPost = posts.some((p) => p.id === itemId);
      if (forumUseCases && isForumPost && !isAuthenticated) {
        showDemoToast(
          'يرجى تسجيل الدخول لحفظ المنشورات في حسابك.',
          'Please sign in to bookmark posts.',
        );
        return;
      }

      const wasSaved = bookmarkedIds.has(itemId);
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) {
          next.delete(itemId);
          showDemoToast('تمت الإزالة من المحفوظات.', 'Removed from bookmarks.');
        } else {
          next.add(itemId);
          showDemoToast('تم الحفظ في مساحتك الشخصية.', 'Saved to your workspace.');
        }
        return next;
      });

      if (forumUseCases && isForumPost && isAuthenticated) {
        const payload = { targetType: 'post' as const, targetId: itemId, kind: 'bookmark' as const };
        const op = wasSaved
          ? forumUseCases.removeReaction(payload)
          : forumUseCases.addReaction(payload);
        op.catch(() => {
          setBookmarkedIds((prev) => {
            const reverted = new Set(prev);
            if (wasSaved) reverted.add(itemId);
            else reverted.delete(itemId);
            return reverted;
          });
          showDemoToast('تعذر حفظ العلامة المرجعية.', 'Could not save bookmark.');
        });
      }
    },
    [posts, forumUseCases, isAuthenticated, bookmarkedIds, showDemoToast],
  );

  const toggleJoinGroup = useCallback(
    (groupId: string) => {
      setJoinedGroupIds((prev) => {
        const next = new Set(prev);
        if (next.has(groupId)) {
          next.delete(groupId);
          showDemoToast('تمت مغادرة المجموعة.', 'Left group.');
        } else {
          next.add(groupId);
          showDemoToast(
            'تم انضمامك إلى المجموعة بنجاح.',
            'Joined group successfully.',
          );
        }
        return next;
      });
    },
    [showDemoToast],
  );

  const toggleLearningCompleted = useCallback((resourceId: string) => {
    setCompletedLearningIds((prev) => {
      const next = new Set(prev);
      if (next.has(resourceId)) {
        next.delete(resourceId);
      } else {
        next.add(resourceId);
      }
      return next;
    });
  }, []);

  const submitLocalPost = useCallback(
    (input: PostDraftInput): ValidationResult<CommunityPost> => {
      const result = useCases.createLocalDemoPost(input);
      if (result.ok && result.value) {
        setLocalPosts((prev) => [result.value!, ...prev]);
        showDemoToast(
          'تم نشر مشاركتك في الملتقى بنجاح.',
          'Post published to the community feed.',
        );
      }
      return result;
    },
    [useCases, showDemoToast],
  );

  const submitLocalComment = useCallback(
    (postId: string, body: string): ValidationResult<CommentItem> => {
      const result = useCases.createLocalDemoComment(postId, body);
      if (result.ok && result.value) {
        setLocalComments((prev) => [...prev, result.value!]);
        showDemoToast(
          'تمت إضافة تعليقك بنجاح.',
          'Comment posted successfully.',
        );
      }
      return result;
    },
    [useCases, showDemoToast],
  );

  const publishForumPost = useCallback(
    async (input: PostDraftInput): Promise<ForumActionResult<CommunityPost>> => {
      const validated = validatePostDraft(input);
      if (!validated.ok || !validated.value) {
        return { ok: false, errors: validated.errors };
      }

      if (!forumUseCases) {
        return submitLocalPost(input);
      }

      if (!isAuthenticated) {
        showDemoToast(
          'يرجى تسجيل الدخول للنشر في المنتدى (تم حفظ مسودتك).',
          'Please sign in to publish (your draft is saved).',
        );
        return {
          ok: false,
          requiresAuth: true,
          errors: [
            direction === 'rtl'
              ? 'يرجى تسجيل الدخول للنشر في المنتدى. تم حفظ مسودتك تلقائيًا دون فقدان.'
              : 'Please sign in to publish to the forum. Your draft is safely preserved.',
          ],
        };
      }

      try {
        const created = await forumUseCases.createPost({
          type: mapPostKindToDbType(input.kind),
          title: validated.value.title,
          bodyMd: validated.value.body,
          tags: parseTags(input.tagsRaw).length > 0 ? parseTags(input.tagsRaw) : validated.value.tags,
          environmentStack: validated.value.environmentStack,
        });
        mergeForumAuthors([created.author]);
        const communityPost = normalizeServerPost(created);
        setForumPosts((prev) => [communityPost, ...prev.filter((p) => p.id !== communityPost.id)]);
        setForumTotal((prev) => prev + 1);
        useCases.clearSavedDraft();
        showDemoToast(
          'تم نشر مشاركتك وحفظها في قاعدة البيانات بنجاح.',
          'Post published and saved to database.',
        );
        return { ok: true, errors: [], value: communityPost };
      } catch (err) {
        const status = (err as { status?: number })?.status;
        const message = err instanceof Error ? err.message : 'تعذر نشر المشاركة حاليًا.';
        if (status === 401) {
          return {
            ok: false,
            requiresAuth: true,
            errors: [
              direction === 'rtl'
                ? 'انتهت جلستك أو لم تسجل الدخول. يرجى تسجيل الدخول (مسودتك محفوظة).'
                : 'Session expired. Please sign in (your draft is preserved).',
            ],
          };
        }
        return { ok: false, errors: [message] };
      }
    },
    [forumUseCases, isAuthenticated, direction, submitLocalPost, mergeForumAuthors, useCases, showDemoToast],
  );

  const submitForumComment = useCallback(
    async (postId: string, body: string): Promise<ForumActionResult<CommentItem>> => {
      const validated = validateCommentBody(body);
      if (!validated.ok || !validated.value) {
        return { ok: false, errors: validated.errors };
      }

      if (!forumUseCases) {
        return submitLocalComment(postId, body);
      }

      if (!isAuthenticated) {
        showDemoToast(
          'يرجى تسجيل الدخول لإضافة تعليق (تم الاحتفاظ بنص تعليقك).',
          'Please sign in to comment (your reply text is preserved).',
        );
        return {
          ok: false,
          requiresAuth: true,
          errors: [
            direction === 'rtl'
              ? 'يرجى تسجيل الدخول لإضافة تعليقك. سيبقى النص الذي كتبته محفوظًا.'
              : 'Please sign in to post your comment. Your draft text is preserved.',
          ],
        };
      }

      try {
        const created = await forumUseCases.createComment(postId, {
          bodyMd: validated.value,
        });
        mergeForumAuthors([created.author]);
        const commentItem = toCommentItem(created);
        setCommentsByPostId((prev) => {
          const next = new Map(prev);
          const existing = next.get(postId) ?? [];
          next.set(postId, [...existing, commentItem]);
          return next;
        });
        setForumPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p,
          ),
        );
        showDemoToast('تمت إضافة تعليقك بنجاح.', 'Comment posted successfully.');
        return { ok: true, errors: [], value: commentItem };
      } catch (err) {
        const status = (err as { status?: number })?.status;
        const message = err instanceof Error ? err.message : 'تعذر إضافة التعليق حاليًا.';
        if (status === 401) {
          return {
            ok: false,
            requiresAuth: true,
            errors: [
              direction === 'rtl'
                ? 'يرجى تسجيل الدخول لإضافة التعليق (النص محفوظ).'
                : 'Please sign in to comment (text preserved).',
            ],
          };
        }
        return { ok: false, errors: [message] };
      }
    },
    [forumUseCases, isAuthenticated, direction, submitLocalComment, mergeForumAuthors, showDemoToast],
  );

  const members = useMemo(() => {
    if (publicProfiles.length === 0) {
      return initialSnapshot.members;
    }
    const seenIds = new Set(publicProfiles.map((m) => m.id));
    const seenHandles = new Set(publicProfiles.map((m) => m.handle.toLowerCase()));
    const fallback = initialSnapshot.members.filter(
      (m) => !seenIds.has(m.id) && !seenHandles.has(m.handle.toLowerCase()),
    );
    return [...publicProfiles, ...fallback];
  }, [publicProfiles, initialSnapshot.members]);

  const membersById = useMemo(() => {
    const base = new Map(useCases.getMembersMap());
    for (const member of publicProfiles) {
      base.set(member.id, member);
    }
    for (const [id, profile] of forumAuthorsById.entries()) {
      const existing = base.get(id);
      if (!existing) {
        base.set(id, profile);
      } else if (!existing.avatarUrl && profile.avatarUrl) {
        base.set(id, { ...existing, avatarUrl: profile.avatarUrl });
      }
    }
    return base;
  }, [useCases, publicProfiles, forumAuthorsById]);

  const getCommentsForPost = useCallback(
    (postId: string): readonly CommentItem[] => {
      const serverComments = commentsByPostId.get(postId);
      if (serverComments) {
        const seen = new Set(serverComments.map((c) => c.id));
        const extra = localComments.filter((c) => c.postId === postId && !seen.has(c.id));
        return [...serverComments, ...extra];
      }
      const seedComments = initialSnapshot.comments.filter((c) => c.postId === postId);
      const sessionComments = localComments.filter((c) => c.postId === postId);
      return [...seedComments, ...sessionComments];
    },
    [commentsByPostId, initialSnapshot.comments, localComments],
  );

  const extraCommentsCountByPost = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of localComments) {
      map.set(c.postId, (map.get(c.postId) ?? 0) + 1);
    }
    return map;
  }, [localComments]);

  const saveDeveloperNote = useCallback(
    (title: string, content: string, tagsRaw = ''): ValidationResult<DeveloperNote> => {
      const result = useCases.createLocalDeveloperNote({ title, content, tagsRaw });
      if (result.ok && result.value) {
        setDeveloperNotes((prev) => {
          const next = [result.value!, ...prev];
          safeStorage.setItem('ydc_dev_notes_v1', JSON.stringify(next));
          return next;
        });
        showDemoToast('تم حفظ الملاحظة محليًا في مساحتك.', 'Note saved to your local workspace.');
      }
      return result;
    },
    [useCases, showDemoToast],
  );

  const deleteDeveloperNote = useCallback(
    (id: string) => {
      setDeveloperNotes((prev) => {
        const next = prev.filter((n) => n.id !== id);
        safeStorage.setItem('ydc_dev_notes_v1', JSON.stringify(next));
        return next;
      });
      showDemoToast('تم حذف الملاحظة.', 'Note deleted.');
    },
    [showDemoToast],
  );

  const addFocusTask = useCallback((title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const newTask: FocusTask = {
      id: `task-${Date.now()}`,
      title: trimmed,
      completed: false,
      createdAtIso: new Date().toISOString(),
    };
    setFocusTasks((prev) => {
      const next = [...prev, newTask];
      safeStorage.setItem('ydc_focus_tasks_v1', JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleFocusTask = useCallback((id: string) => {
    setFocusTasks((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
      safeStorage.setItem('ydc_focus_tasks_v1', JSON.stringify(next));
      return next;
    });
  }, []);

  const deleteFocusTask = useCallback((id: string) => {
    setFocusTasks((prev) => {
      const next = prev.filter((t) => t.id !== id);
      safeStorage.setItem('ydc_focus_tasks_v1', JSON.stringify(next));
      return next;
    });
  }, []);

  const submitLocalProject = useCallback(
    (proj: ProjectDraftInput): ValidationResult<DeveloperProject> => {
      const result = useCases.createLocalDemoProject(proj);
      if (result.ok && result.value) {
        setLocalProjects((prev) => [result.value!, ...prev]);
        showDemoToast(
          'تمت إضافة المشروع بنجاح إلى معرض المشاريع!',
          'Project successfully added to showcase!',
        );
      }
      return result;
    },
    [useCases, showDemoToast],
  );

  const projects = useMemo(
    () => [...localProjects, ...initialSnapshot.projects],
    [localProjects, initialSnapshot.projects],
  );

  const toggleCollaborationRequest = useCallback(
    (projectId: string) => {
      setRequestedProjectIds((prev) => {
        const next = new Set(prev);
        if (next.has(projectId)) {
          next.delete(projectId);
          showDemoToast('تم سحب طلب المساهمة.', 'Collaboration request withdrawn.');
        } else {
          next.add(projectId);
          showDemoToast(
            'تم تسجيل طلب المساهمة في المشروع.',
            'Collaboration request recorded.',
          );
        }
        return next;
      });
    },
    [showDemoToast],
  );

  const inspectMemberProfile = useCallback(
    (memberId: string, navigate: (id: RouteId) => void) => {
      setInspectedMemberId(memberId);
      navigate('profile');
    },
    [],
  );

  const searchCommunityServer = useCallback(
    async (
      query: string,
      limit = 6,
    ): Promise<{ readonly posts: readonly CommunityPost[]; readonly members: readonly MemberProfile[] }> => {
      const cleaned = query.trim();
      if (!cleaned) {
        return { posts: [], members: [] };
      }

      const [postsRes, profilesRes] = await Promise.allSettled([
        forumUseCases ? forumUseCases.searchPosts(cleaned, limit) : Promise.resolve([]),
        profileUseCases ? profileUseCases.searchProfiles(cleaned, limit) : Promise.resolve([]),
      ]);

      const rawPosts = postsRes.status === 'fulfilled' ? postsRes.value : [];
      const rawProfiles = profilesRes.status === 'fulfilled' ? profilesRes.value : [];

      if (rawPosts.length > 0) {
        mergeForumAuthors(rawPosts.map((p) => p.author));
      }

      const mappedMembers = rawProfiles.map(toSearchedMemberProfile);
      if (mappedMembers.length > 0) {
        setForumAuthorsById((prev) => {
          const next = new Map(prev);
          for (const member of mappedMembers) {
            next.set(member.id, member);
          }
          return next;
        });
      }

      return {
        posts: rawPosts.map(normalizeServerPost),
        members: mappedMembers,
      };
    },
    [forumUseCases, profileUseCases, mergeForumAuthors],
  );

  const [workspaceStacks, setWorkspaceStacks] = useState<readonly TechStackItem[]>([]);
  const [workspaceStacksLoading, setWorkspaceStacksLoading] = useState<boolean>(Boolean(stacksUseCases));
  const [workspaceStacksSource, setWorkspaceStacksSource] = useState<PersistenceSource>('local');
  const [challengeProgress, setChallengeProgress] = useState<readonly ChallengeProgressRecord[]>([]);
  const [challengeProgressSource, setChallengeProgressSource] = useState<PersistenceSource>('local');

  useEffect(() => {
    if (!stacksUseCases) {
      setWorkspaceStacksLoading(false);
      return;
    }
    let cancelled = false;
    setWorkspaceStacksLoading(true);

    Promise.all([
      stacksUseCases.listStacks(),
      stacksUseCases.listChallengeProgress(),
    ])
      .then(([stacksRes, progressRes]) => {
        if (cancelled) return;
        setWorkspaceStacks(stacksRes.items);
        setWorkspaceStacksSource(stacksRes.source);
        setChallengeProgress(progressRes.items);
        setChallengeProgressSource(progressRes.source);
      })
      .finally(() => {
        if (!cancelled) setWorkspaceStacksLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [stacksUseCases, isAuthenticated]);

  const createWorkspaceStack = useCallback(
    async (payload: StackCreatePayload, authenticated: boolean) => {
      if (!stacksUseCases) return;
      const res = await stacksUseCases.createStack(payload, { authenticated });
      setWorkspaceStacks((prev) => [res.item, ...prev.filter((s) => s.id !== res.item.id)]);
      setWorkspaceStacksSource(res.source);
      showDemoToast(
        res.source === 'supabase'
          ? 'تم حفظ بيئة العمل ومزامنتها سحابيًا (RLS).'
          : 'تم حفظ بيئة العمل محليًا كضيف.',
        res.source === 'supabase'
          ? 'Workspace stack synced to Supabase (RLS).'
          : 'Workspace stack saved locally for guest session.',
      );
    },
    [stacksUseCases, showDemoToast],
  );

  const deleteWorkspaceStack = useCallback(
    async (id: string, authenticated: boolean) => {
      if (!stacksUseCases) return;
      await stacksUseCases.deleteStack(id, { authenticated });
      setWorkspaceStacks((prev) => prev.filter((s) => s.id !== id));
      showDemoToast('تم حذف بيئة العمل.', 'Workspace stack deleted.');
    },
    [stacksUseCases, showDemoToast],
  );

  const saveChallengeProgress = useCallback(
    async (payload: ChallengeProgressPayload, authenticated: boolean) => {
      if (!stacksUseCases) return;
      const res = await stacksUseCases.saveChallengeProgress(payload, { authenticated });
      setChallengeProgress((prev) => [
        res.record,
        ...prev.filter((p) => p.challengeId !== res.record.challengeId),
      ]);
      setChallengeProgressSource(res.source);
    },
    [stacksUseCases],
  );

  const dismissToast = useCallback(() => {
    setSessionToast(null);
  }, []);

  const value = useMemo<CommunityContextValue>(
    () => ({
      useCases,
      accessBoundary,
      theme,
      direction,
      isRtl: direction === 'rtl',
      toggleTheme,
      toggleDirection,
      globalSearch,
      setGlobalSearch,
      posts,
      members,
      membersById,
      projects,
      tools: initialSnapshot.tools,
      aiUpdates: initialSnapshot.aiUpdates,
      groups: initialSnapshot.groups,
      learningResources: initialSnapshot.learningResources,
      projectIdeas,
      interactiveTools,
      labTools,
      favoriteLabToolIds,
      toggleFavoriteLabTool,
      languageGuides,
      roadmapTracks,
      dailyChallenges,
      curatedSites,
      developerNotes,
      saveDeveloperNote,
      deleteDeveloperNote,
      focusTasks,
      addFocusTask,
      toggleFocusTask,
      deleteFocusTask,
      submitLocalProject,
      draftProjectIdea,
      setDraftProjectIdea,
      requestedProjectIds,
      toggleCollaborationRequest,
      likedPostIds,
      bookmarkedIds,
      joinedGroupIds,
      completedLearningIds,
      activeThreadPostId,
      setActiveThreadPostId,
      inspectedMemberId,
      setInspectedMemberId,
      sessionToast,
      dismissToast,
      notifyToast: showDemoToast,
      workspaceStacks,
      workspaceStacksLoading,
      workspaceStacksSource,
      createWorkspaceStack,
      deleteWorkspaceStack,
      challengeProgress,
      challengeProgressSource,
      saveChallengeProgress,
      toggleLikePost,
      toggleBookmark,
      toggleJoinGroup,
      toggleLearningCompleted,
      submitLocalPost,
      submitLocalComment,
      publishForumPost,
      submitForumComment,
      ensurePostCommentsLoaded,
      loadMorePosts,
      forumLoading,
      forumLoadingMore,
      hasMorePosts: forumHasMore,
      totalPostsCount: forumTotal || posts.length,
      commentsLoadingPostId,
      getCommentsForPost,
      extraCommentsCountByPost,
      loadPostById,
      inspectMemberProfile,
      searchCommunityServer,
    }),
    [
      useCases,
      accessBoundary,
      theme,
      direction,
      toggleTheme,
      toggleDirection,
      globalSearch,
      posts,
      members,
      membersById,
      projects,
      initialSnapshot.tools,
      initialSnapshot.aiUpdates,
      initialSnapshot.groups,
      initialSnapshot.learningResources,
      projectIdeas,
      interactiveTools,
      labTools,
      favoriteLabToolIds,
      toggleFavoriteLabTool,
      languageGuides,
      roadmapTracks,
      dailyChallenges,
      curatedSites,
      developerNotes,
      saveDeveloperNote,
      deleteDeveloperNote,
      focusTasks,
      addFocusTask,
      toggleFocusTask,
      deleteFocusTask,
      submitLocalProject,
      draftProjectIdea,
      requestedProjectIds,
      toggleCollaborationRequest,
      likedPostIds,
      bookmarkedIds,
      joinedGroupIds,
      completedLearningIds,
      activeThreadPostId,
      inspectedMemberId,
      sessionToast,
      dismissToast,
      showDemoToast,
      workspaceStacks,
      workspaceStacksLoading,
      workspaceStacksSource,
      createWorkspaceStack,
      deleteWorkspaceStack,
      challengeProgress,
      challengeProgressSource,
      saveChallengeProgress,
      toggleLikePost,
      toggleBookmark,
      toggleJoinGroup,
      toggleLearningCompleted,
      submitLocalPost,
      submitLocalComment,
      publishForumPost,
      submitForumComment,
      ensurePostCommentsLoaded,
      loadMorePosts,
      forumLoading,
      forumLoadingMore,
      forumHasMore,
      forumTotal,
      commentsLoadingPostId,
      getCommentsForPost,
      extraCommentsCountByPost,
      loadPostById,
      inspectMemberProfile,
      searchCommunityServer,
    ],
  );

  return <CommunityContext.Provider value={value}>{children}</CommunityContext.Provider>;
};

export function useCommunityState(): CommunityContextValue {
  const ctx = useContext(CommunityContext);
  if (!ctx) {
    throw new Error('useCommunityState must be used inside CommunityProvider');
  }
  return ctx;
}
