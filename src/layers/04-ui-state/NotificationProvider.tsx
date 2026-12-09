import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { NotificationUseCases } from '../07-application';
import {
  extractMentionHandles,
  type CommunityPost,
  type MemberProfile,
  type NotificationFilter,
  type NotificationItem,
} from '../08-domain';
import { useAuth } from './AuthProvider';

interface NotificationContextValue {
  readonly notifications: readonly NotificationItem[];
  readonly unreadCount: number;
  readonly loading: boolean;
  readonly error: string | null;
  readonly isServerSynced: boolean;
  readonly filterByTab: (filter: NotificationFilter) => readonly NotificationItem[];
  readonly refreshNotifications: () => Promise<void>;
  readonly markAsRead: (notificationId: string) => Promise<void>;
  readonly markAllAsRead: () => Promise<void>;
  readonly recordCommentActivity: (params: {
    readonly post: CommunityPost;
    readonly commentBody: string;
    readonly members: readonly MemberProfile[];
  }) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

const INITIAL_DEMO_PREVIEW_NOTIFICATIONS: readonly NotificationItem[] = [
  {
    id: 'preview-notif-1',
    recipientId: 'member-demo-1',
    actorId: 'member-demo-2',
    actorName: 'طارق الصنعاني',
    actorUsername: 'tariq_sanaa',
    type: 'comment',
    titleAr: 'تعليق جديد على منشورك',
    titleEn: 'New comment on your post',
    bodyAr: 'أضاف طارق تعليقًا جديدًا حول فصل قواعد الأعمال في معمارية الطبقات.',
    bodyEn: 'Tariq added a new comment on clean business-rule separation.',
    targetType: 'discussion',
    targetId: 'post-demo-1',
    readAt: null,
    createdAt: '2026-11-29T14:20:00.000Z',
    origin: 'demo-seed',
  },
  {
    id: 'preview-notif-2',
    recipientId: 'member-demo-1',
    actorId: 'member-demo-3',
    actorName: 'سارة باوزير',
    actorUsername: 'sara_aden',
    type: 'mention',
    titleAr: 'تمت الإشارة إليك في نقاش',
    titleEn: 'You were mentioned in a discussion',
    bodyAr: 'ذكرت @yemeni_dev في نقاش دعم RTL والخصائص المنطقية في Tailwind.',
    bodyEn: 'Mentioned @yemeni_dev in the RTL logical CSS discussion.',
    targetType: 'discussion',
    targetId: 'post-demo-2',
    readAt: null,
    createdAt: '2026-11-29T11:45:00.000Z',
    origin: 'demo-seed',
  },
  {
    id: 'preview-notif-3',
    recipientId: 'member-demo-1',
    actorId: 'member-demo-4',
    actorName: 'عمار الحضرمي',
    actorUsername: 'ammar_mukalla',
    type: 'reply',
    titleAr: 'رد مقترح على سؤال تقني',
    titleEn: 'Suggested solution on a question',
    bodyAr: 'شارك عمار طريقة تقسيم حزم Vite لتحسين سرعة التحميل الأولية.',
    bodyEn: 'Ammar shared a Vite manualChunks optimization guide.',
    targetType: 'question',
    targetId: 'post-demo-3',
    readAt: '2026-11-28T19:00:00.000Z',
    createdAt: '2026-11-28T17:30:00.000Z',
    origin: 'demo-seed',
  },
];

export const NotificationProvider: React.FC<{
  readonly notificationUseCases: NotificationUseCases;
  readonly isDemoMode: boolean;
  readonly children: React.ReactNode;
}> = ({ notificationUseCases, isDemoMode, children }) => {
  const { session } = useAuth();
  const [serverItems, setServerItems] = useState<readonly NotificationItem[]>([]);
  const [localPreviewItems, setLocalPreviewItems] = useState<readonly NotificationItem[]>(() =>
    isDemoMode ? INITIAL_DEMO_PREVIEW_NOTIFICATIONS : [],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const authReady = !session.loading;
  const isServerSynced = authReady && session.isAuthenticated && Boolean(session.user);

  const refreshNotifications = useCallback(async () => {
    if (!authReady || !session.isAuthenticated || !session.user) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await notificationUseCases.listNotifications(session.user.id);
      setServerItems(result.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل الإشعارات');
    } finally {
      setLoading(false);
    }
  }, [authReady, notificationUseCases, session.isAuthenticated, session.user]);

  // Strictly wait for authReady before reading Supabase/BFF notifications
  useEffect(() => {
    if (!authReady) return;
    if (!session.isAuthenticated || !session.user) {
      setServerItems([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    notificationUseCases
      .listNotifications(session.user.id)
      .then((res) => {
        if (!cancelled) {
          setServerItems(res.items);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'تعذر تحميل الإشعارات');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, notificationUseCases, session.isAuthenticated, session.user]);

  // Sync on window focus and poll silently every 30s when authenticated
  useEffect(() => {
    if (!isServerSynced || !session.user || typeof window === 'undefined') return;
    const userId = session.user.id;
    let cancelled = false;

    const silentPoll = () => {
      notificationUseCases
        .listNotifications(userId)
        .then((res) => {
          if (!cancelled) {
            setServerItems(res.items);
          }
        })
        .catch(() => {
          // Keep existing notifications intact during transient background poll errors
        });
    };

    const handleFocus = () => {
      silentPoll();
    };

    const intervalId = window.setInterval(silentPoll, 30_000);
    window.addEventListener('focus', handleFocus);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isServerSynced, notificationUseCases, session.user]);

  const notifications = useMemo(
    () => (isServerSynced ? serverItems : localPreviewItems),
    [isServerSynced, serverItems, localPreviewItems],
  );

  const unreadCount = useMemo(
    () => notificationUseCases.countUnread(notifications),
    [notificationUseCases, notifications],
  );

  const filterByTab = useCallback(
    (filter: NotificationFilter): readonly NotificationItem[] =>
      notificationUseCases.filterItems(notifications, filter),
    [notificationUseCases, notifications],
  );

  const markAsRead = useCallback(
    async (notificationId: string) => {
      const now = new Date().toISOString();
      if (isServerSynced && session.user) {
        setServerItems((prev) =>
          prev.map((item) =>
            item.id === notificationId && !item.readAt && item.isRead !== true
              ? { ...item, readAt: now, isRead: true }
              : item,
          ),
        );
        try {
          await notificationUseCases.markAsRead(session.user.id, notificationId);
        } catch {
          void refreshNotifications();
        }
        return;
      }

      setLocalPreviewItems((prev) =>
        prev.map((item) =>
          item.id === notificationId && !item.readAt && item.isRead !== true
            ? { ...item, readAt: now, isRead: true }
            : item,
        ),
      );
    },
    [isServerSynced, notificationUseCases, refreshNotifications, session.user],
  );

  const markAllAsRead = useCallback(async () => {
    const now = new Date().toISOString();
    if (isServerSynced && session.user) {
      setServerItems((prev) =>
        prev.map((item) =>
          item.readAt || item.isRead === true ? item : { ...item, readAt: now, isRead: true },
        ),
      );
      try {
        await notificationUseCases.markAllAsRead(session.user.id);
      } catch {
        void refreshNotifications();
      }
      return;
    }

    setLocalPreviewItems((prev) =>
      prev.map((item) =>
        item.readAt || item.isRead === true ? item : { ...item, readAt: now, isRead: true },
      ),
    );
  }, [isServerSynced, notificationUseCases, refreshNotifications, session.user]);

  const recordCommentActivity = useCallback(
    async (params: {
      readonly post: CommunityPost;
      readonly commentBody: string;
      readonly members: readonly MemberProfile[];
    }) => {
      const { post, commentBody, members } = params;
      const mentions = extractMentionHandles(commentBody);
      const targetType =
        post.kind === 'discussion'
          ? 'discussion'
          : post.kind === 'question'
            ? 'question'
            : 'post';
      const snippet =
        commentBody.trim().length > 96
          ? `${commentBody.trim().slice(0, 93)}...`
          : commentBody.trim();

      const actorName = session.user?.displayName ?? 'عضو المعاينة';
      const actorUsername = session.user?.username ?? 'yemeni_dev';
      const actorId = session.user?.id ?? 'member-demo-1';

      if (isServerSynced && session.user) {
        const postAuthor = members.find((m) => m.id === post.authorId);
        if (mentions.length > 0) {
          for (const handle of mentions) {
            try {
              const created = await notificationUseCases.createNotification(
                {
                  id: session.user.id,
                  displayName: session.user.displayName,
                  username: session.user.username,
                },
                {
                  recipientId:
                    handle === session.user.username.toLowerCase()
                      ? session.user.id
                      : undefined,
                  recipientUsername: handle,
                  type: 'mention',
                  titleAr: `إشارة جديدة (@${handle}) في «${post.title}»`,
                  titleEn: `New mention (@${handle}) on "${post.title}"`,
                  bodyAr: snippet,
                  bodyEn: snippet,
                  targetType,
                  targetId: post.id,
                },
              );
              if (created.recipientId === session.user.id) {
                setServerItems((prev) => [created, ...prev]);
              }
            } catch {
              // Ignore unresolved demo handles in live mode
            }
          }
        } else if (postAuthor && postAuthor.handle !== session.user.username) {
          try {
            await notificationUseCases.createNotification(
              {
                id: session.user.id,
                displayName: session.user.displayName,
                username: session.user.username,
              },
              {
                recipientUsername: postAuthor.handle,
                type: 'comment',
                titleAr: `تعليق جديد على «${post.title}»`,
                titleEn: `New comment on "${post.title}"`,
                bodyAr: snippet,
                bodyEn: snippet,
                targetType,
                targetId: post.id,
              },
            );
          } catch {
            // Post author may belong to seed data not yet registered in profiles
          }
        }
        return;
      }

      if (!isDemoMode) return;

      const createdAt = new Date().toISOString();
      const newItems: NotificationItem[] = [];

      if (mentions.length > 0) {
        for (const handle of mentions) {
          newItems.push({
            id: `local-mention-${Date.now()}-${handle}`,
            recipientId: actorId,
            actorId,
            actorName,
            actorUsername,
            type: 'mention',
            titleAr: `إشارة إلى @${handle} في «${post.title}»`,
            titleEn: `Mentioned @${handle} in "${post.title}"`,
            bodyAr: snippet,
            bodyEn: snippet,
            targetType,
            targetId: post.id,
            readAt: null,
            createdAt,
            origin: 'local-session',
          });
        }
      } else {
        newItems.push({
          id: `local-comment-${Date.now()}`,
          recipientId: actorId,
          actorId,
          actorName,
          actorUsername,
          type: 'comment',
          titleAr: `تعليق جديد على «${post.title}»`,
          titleEn: `New comment on "${post.title}"`,
          bodyAr: snippet,
          bodyEn: snippet,
          targetType,
          targetId: post.id,
          readAt: null,
          createdAt,
          origin: 'local-session',
        });
      }

      setLocalPreviewItems((prev) => [...newItems, ...prev]);
    },
    [isDemoMode, isServerSynced, notificationUseCases, session.user],
  );

  const value: NotificationContextValue = {
    notifications,
    unreadCount,
    loading,
    error,
    isServerSynced,
    filterByTab,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    recordCommentActivity,
  };

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
};

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used inside NotificationProvider');
  }
  return ctx;
}
