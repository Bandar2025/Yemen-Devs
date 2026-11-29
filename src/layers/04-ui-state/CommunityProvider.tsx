import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  applyThemeAndDirectionToDom,
  getInitialDirection,
  getInitialTheme,
  safeStorage,
} from '../01-device-platform';
import type { AccessBoundaryState } from '../06-auth-boundary';
import { CommunityUseCases } from '../07-application';
import type {
  AiUpdate,
  CommentItem,
  CommunityPost,
  DeveloperProject,
  LearningResource,
  MemberProfile,
  RouteId,
  TechGroup,
  TechTool,
  TextDirection,
  ThemeMode,
} from '../08-domain';
import type { PostDraftInput, ValidationResult } from '../10-validation';
import { DemoCommunityAdapter } from '../12-data-adapters';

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
  readonly toggleLikePost: (postId: string) => void;
  readonly toggleBookmark: (itemId: string, label?: string) => void;
  readonly toggleJoinGroup: (groupId: string) => void;
  readonly toggleLearningCompleted: (resourceId: string) => void;
  readonly submitLocalPost: (input: PostDraftInput) => ValidationResult<CommunityPost>;
  readonly submitLocalComment: (postId: string, body: string) => ValidationResult<CommentItem>;
  readonly getCommentsForPost: (postId: string) => readonly CommentItem[];
  readonly extraCommentsCountByPost: ReadonlyMap<string, number>;
  readonly inspectMemberProfile: (memberId: string, navigate: (id: RouteId) => void) => void;
}

const CommunityContext = createContext<CommunityContextValue | null>(null);

export const CommunityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const useCases = useMemo(() => new CommunityUseCases(new DemoCommunityAdapter()), []);
  const initialSnapshot = useMemo(() => useCases.getInitialSnapshot(), [useCases]);
  const accessBoundary = useMemo(() => useCases.getAccessBoundary(), [useCases]);

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [direction, setDirection] = useState<TextDirection>(() => getInitialDirection());
  const [globalSearch, setGlobalSearch] = useState('');

  const [localPosts, setLocalPosts] = useState<readonly CommunityPost[]>([]);
  const [localComments, setLocalComments] = useState<readonly CommentItem[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<ReadonlySet<string>>(() => new Set());
  const [bookmarkedIds, setBookmarkedIds] = useState<ReadonlySet<string>>(
    () => new Set(['post-demo-1', 'tool-demo-1']),
  );
  const [joinedGroupIds, setJoinedGroupIds] = useState<ReadonlySet<string>>(
    () => new Set(['group-demo-1']),
  );
  const [completedLearningIds, setCompletedLearningIds] = useState<ReadonlySet<string>>(
    () => new Set(['learn-demo-1']),
  );

  const [activeThreadPostId, setActiveThreadPostId] = useState<string | null>(null);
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

  const toggleLikePost = useCallback(
    (postId: string) => {
      setLikedPostIds((prev) => {
        const next = new Set(prev);
        const adding = !next.has(postId);
        if (adding) {
          next.add(postId);
          showDemoToast(
            'تم تسجيل الإعجاب محليًا في جلستك فقط (معاينة Demo).',
            'Liked locally in your browser session (Demo preview).',
          );
        } else {
          next.delete(postId);
        }
        return next;
      });
    },
    [showDemoToast],
  );

  const toggleBookmark = useCallback(
    (itemId: string) => {
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (next.has(itemId)) {
          next.delete(itemId);
          showDemoToast('تمت الإزالة من المحفوظات المحلية.', 'Removed from local bookmarks.');
        } else {
          next.add(itemId);
          showDemoToast(
            'تم الحفظ محليًا في جلستك (سيُربط بقاعدة البيانات في المرحلة 3).',
            'Saved locally in session (server sync arrives in Phase 3).',
          );
        }
        return next;
      });
    },
    [showDemoToast],
  );

  const toggleJoinGroup = useCallback(
    (groupId: string) => {
      setJoinedGroupIds((prev) => {
        const next = new Set(prev);
        if (next.has(groupId)) {
          next.delete(groupId);
          showDemoToast('تم إلغاء الانضمام التجريبي للمجموعة.', 'Left group preview locally.');
        } else {
          next.add(groupId);
          showDemoToast(
            'تم تسجيل انضمامك تجريبيًا في المتصفح فقط.',
            'Joined group in local browser preview.',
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
          'تمت إضافة المنشور للمعاينة المحلية فقط — لا يوجد حفظ على الخادم في المرحلة الأولى.',
          'Added to local session preview only — not saved to a server in Phase 1.',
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
          'تمت إضافة التعليق محليًا في هذه الجلسة (معاينة Demo).',
          'Comment added locally in this session (Demo preview).',
        );
      }
      return result;
    },
    [useCases, showDemoToast],
  );

  const posts = useMemo(
    () => [...localPosts, ...initialSnapshot.posts],
    [localPosts, initialSnapshot.posts],
  );

  const membersById = useMemo(() => useCases.getMembersMap(), [useCases]);

  const getCommentsForPost = useCallback(
    (postId: string): readonly CommentItem[] => {
      const seedComments = initialSnapshot.comments.filter((c) => c.postId === postId);
      const sessionComments = localComments.filter((c) => c.postId === postId);
      return [...seedComments, ...sessionComments];
    },
    [initialSnapshot.comments, localComments],
  );

  const extraCommentsCountByPost = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of localComments) {
      map.set(c.postId, (map.get(c.postId) ?? 0) + 1);
    }
    return map;
  }, [localComments]);

  const inspectMemberProfile = useCallback(
    (memberId: string, navigate: (id: RouteId) => void) => {
      setInspectedMemberId(memberId);
      navigate('profile');
    },
    [],
  );

  const value: CommunityContextValue = {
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
    members: initialSnapshot.members,
    membersById,
    projects: initialSnapshot.projects,
    tools: initialSnapshot.tools,
    aiUpdates: initialSnapshot.aiUpdates,
    groups: initialSnapshot.groups,
    learningResources: initialSnapshot.learningResources,
    likedPostIds,
    bookmarkedIds,
    joinedGroupIds,
    completedLearningIds,
    activeThreadPostId,
    setActiveThreadPostId,
    inspectedMemberId,
    setInspectedMemberId,
    sessionToast,
    dismissToast: () => setSessionToast(null),
    toggleLikePost,
    toggleBookmark,
    toggleJoinGroup,
    toggleLearningCompleted,
    submitLocalPost,
    submitLocalComment,
    getCommentsForPost,
    extraCommentsCountByPost,
    inspectMemberProfile,
  };

  return <CommunityContext.Provider value={value}>{children}</CommunityContext.Provider>;
};

export function useCommunityState(): CommunityContextValue {
  const ctx = useContext(CommunityContext);
  if (!ctx) {
    throw new Error('useCommunityState must be used inside CommunityProvider');
  }
  return ctx;
}
