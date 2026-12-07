import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  applyThemeAndDirectionToDom,
  getInitialDirection,
  getInitialTheme,
  safeStorage,
} from '../01-device-platform';
import { CommunityUseCases, StacksUseCases } from '../07-application';
import type {
  AccessBoundaryState,
  AiUpdate,
  ChallengeProgressPayload,
  ChallengeProgressRecord,
  CommentItem,
  CommunityPost,
  CuratedSite,
  DailyChallenge,
  DeveloperNote,
  DeveloperProject,
  FocusTask,
  InteractiveToolMeta,
  LabToolDefinition,
  LabToolId,
  LanguageGuide,
  LearningResource,
  MemberProfile,
  PersistenceSource,
  ProjectIdea,
  RoadmapTrack,
  RouteId,
  StackCreatePayload,
  TechGroup,
  TechStackItem,
  TechTool,
  TextDirection,
  ThemeMode,
} from '../08-domain';
import type { PostDraftInput, ValidationResult } from '../10-validation';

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
  readonly getCommentsForPost: (postId: string) => readonly CommentItem[];
  readonly extraCommentsCountByPost: ReadonlyMap<string, number>;
  readonly inspectMemberProfile: (memberId: string, navigate: (id: RouteId) => void) => void;
}

const CommunityContext = createContext<CommunityContextValue | null>(null);

export const CommunityProvider: React.FC<{
  readonly useCases: CommunityUseCases;
  readonly stacksUseCases?: StacksUseCases;
  readonly isAuthenticated?: boolean;
  readonly children: React.ReactNode;
}> = ({ useCases, stacksUseCases, isAuthenticated = false, children }) => {
  const initialSnapshot = useMemo(() => useCases.getInitialSnapshot(), [useCases]);
  const accessBoundary = useMemo(() => useCases.getAccessBoundary(), [useCases]);

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [direction, setDirection] = useState<TextDirection>(() => getInitialDirection());
  const [globalSearch, setGlobalSearch] = useState('');

  const [localPosts, setLocalPosts] = useState<readonly CommunityPost[]>([]);
  const [localComments, setLocalComments] = useState<readonly CommentItem[]>([]);
  const [localProjects, setLocalProjects] = useState<readonly DeveloperProject[]>([]);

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
    () => new Set(['post-demo-1', 'tool-demo-1']),
  );
  const [joinedGroupIds, setJoinedGroupIds] = useState<ReadonlySet<string>>(
    () => new Set(['group-demo-1']),
  );
  const [completedLearningIds, setCompletedLearningIds] = useState<ReadonlySet<string>>(
    () => new Set(['learn-demo-1']),
  );
  const [requestedProjectIds, setRequestedProjectIds] = useState<ReadonlySet<string>>(() => new Set());
  const [draftProjectIdea, setDraftProjectIdea] = useState<ProjectIdea | null>(null);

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
            'تم تسجيل إعجابك بالمنشور.',
            'Post liked.',
          );
        } else {
          next.delete(postId);
        }
        return next;
      });
    },
    [showDemoToast],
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

  const toggleBookmark = useCallback(
    (itemId: string) => {
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (next.has(itemId)) {
          next.delete(itemId);
          showDemoToast('تمت الإزالة من المحفوظات.', 'Removed from bookmarks.');
        } else {
          next.add(itemId);
          showDemoToast(
            'تم الحفظ في مساحتك الشخصية.',
            'Saved to your workspace.',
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
      members: initialSnapshot.members,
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
      getCommentsForPost,
      extraCommentsCountByPost,
      inspectMemberProfile,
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
      initialSnapshot.members,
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
      getCommentsForPost,
      extraCommentsCountByPost,
      inspectMemberProfile,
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
