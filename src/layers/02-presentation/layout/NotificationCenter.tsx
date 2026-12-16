import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AtSign,
  Bell,
  Check,
  CheckCheck,
  CornerDownRight,
  Heart,
  MessageSquare,
  RefreshCw,
  Star,
  X,
} from 'lucide-react';
import { AuthorAvatar, Button, SkeletonBlock } from '../../03-design-system';
import { useAuth, useCommunityState, useNotifications } from '../../04-ui-state';
import type {
  NotificationFilter,
  NotificationItem,
  NotificationType,
  RouteId,
} from '../../08-domain';

interface NotificationCenterProps {
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
  readonly externalOpenSignal?: number;
}

function formatRelativeTime(iso: string, isRtl: boolean): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60_000) {
    return isRtl ? 'الآن' : 'Just now';
  }
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) {
    return isRtl ? `منذ ${mins} د` : `${mins}m ago`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return isRtl ? `منذ ${hours} س` : `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  return isRtl ? `منذ ${days} ي` : `${days}d ago`;
}

function renderNotificationTypeIcon(type: NotificationType) {
  switch (type) {
    case 'mention':
      return <AtSign className="w-3.5 h-3.5 text-[var(--ydc-accent-text)]" aria-hidden="true" />;
    case 'like':
      return <Heart className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />;
    case 'reply':
      return (
        <CornerDownRight
          className="w-3.5 h-3.5 text-[var(--ydc-accent-text)]"
          aria-hidden="true"
        />
      );
    case 'project_star':
      return <Star className="w-3.5 h-3.5 text-[var(--ydc-accent-text)]" aria-hidden="true" />;
    case 'comment':
    default:
      return (
        <MessageSquare className="w-3.5 h-3.5 text-[var(--ydc-accent-text)]" aria-hidden="true" />
      );
  }
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  onNavigate,
  onNavigatePath,
  externalOpenSignal = 0,
}) => {
  const { isRtl, setActiveThreadPostId, members, inspectMemberProfile, accessBoundary } =
    useCommunityState();
  const { session } = useAuth();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    isServerSynced,
    filterByTab,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (externalOpenSignal > 0) {
      setOpen(true);
    }
  }, [externalOpenSignal]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-notifications-trigger="true"]')) {
        return;
      }
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const tabCounts = useMemo(
    () => ({
      all: notifications.length,
      mentions: filterByTab('mentions').length,
      comments: filterByTab('comments').length,
      unread: unreadCount,
    }),
    [filterByTab, notifications.length, unreadCount],
  );

  const filteredItems = useMemo(
    () => filterByTab(filter),
    [filter, filterByTab],
  );

  const handleNotificationClick = (item: NotificationItem) => {
    void markAsRead(item.id);
    setOpen(false);

    if (item.targetType === 'project') {
      onNavigate('projects');
      return;
    }

    if (item.targetType === 'profile') {
      const matched = members.find(
        (m) => m.id === item.targetId || m.handle === item.targetId,
      );
      if (matched) {
        inspectMemberProfile(matched.id, onNavigate);
      } else if (onNavigatePath) {
        onNavigatePath(`/u/${encodeURIComponent(item.targetId)}`);
      }
      return;
    }

    if (item.targetType === 'discussion') {
      onNavigate('discussions');
    } else if (item.targetType === 'question') {
      onNavigate('qa');
    } else {
      onNavigate('home');
    }
    setActiveThreadPostId(item.targetId);
  };

  const unreadLabel =
    unreadCount > 0
      ? isRtl
        ? `مركز الإشعارات (${unreadCount} غير مقروء)`
        : `Notifications (${unreadCount} unread)`
      : isRtl
        ? 'مركز الإشعارات'
        : 'Notifications';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={unreadLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:border-[var(--ydc-border-strong)] hover:bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-secondary)] inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] text-[10px] font-bold font-mono-tabular inline-flex items-center justify-center shadow-xs"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={isRtl ? 'مركز الإشعارات' : 'Notification Center'}
          className="fixed inset-x-3 top-[58px] sm:absolute sm:inset-x-auto sm:top-full sm:end-0 sm:mt-2 sm:w-[400px] z-50 rounded-2xl ydc-elevated-surface overflow-hidden ydc-route-enter"
        >
          <div className="px-4 py-3.5 border-b border-[var(--ydc-border)] flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-2">
              <h2 className="text-sm font-bold text-[var(--ydc-text)] truncate">
                {isRtl ? 'الإشعارات' : 'Notifications'}
              </h2>
              {unreadCount > 0 ? (
                <span className="text-xs font-mono-tabular text-[var(--ydc-accent-text)] font-semibold">
                  {isRtl ? `${unreadCount} جديد` : `${unreadCount} new`}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={() => void markAllAsRead()}
                  className="min-h-[32px] px-2.5 rounded-lg text-xs font-medium text-[var(--ydc-accent-text)] hover:bg-[var(--ydc-accent-soft)] inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'تحديد الكل كمقروء' : 'Mark all read'}</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={isRtl ? 'إغلاق الإشعارات' : 'Close notifications'}
                className="min-h-[32px] min-w-[32px] rounded-lg text-[var(--ydc-text-muted)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="px-3.5 py-2 border-b border-[var(--ydc-border)] bg-[var(--ydc-bg)]/60 flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0"
              role="tablist"
              aria-label={isRtl ? 'تصفية الإشعارات' : 'Filter notifications'}
            >
              {(
                [
                  { id: 'all', ar: 'الكل', en: 'All' },
                  { id: 'mentions', ar: 'الإشارات', en: 'Mentions' },
                  { id: 'comments', ar: 'التعليقات', en: 'Comments' },
                  { id: 'unread', ar: 'غير مقروءة', en: 'Unread' },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                const count = tabCounts[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--ydc-surface)] text-[var(--ydc-text)] shadow-xs'
                        : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)]'
                    }`}
                  >
                    <span>{isRtl ? tab.ar : tab.en}</span>
                    <span className="font-mono-tabular text-[11px] opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>

            {isServerSynced ? (
              <button
                type="button"
                onClick={() => void refreshNotifications()}
                aria-label={isRtl ? 'تحديث الإشعارات' : 'Refresh notifications'}
                className="min-h-[30px] min-w-[30px] rounded-lg text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] hover:bg-[var(--ydc-surface)] inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            ) : null}
          </div>

          <div className="max-h-[min(62vh,400px)] overflow-y-auto divide-y divide-[var(--ydc-border)]">
            {loading && notifications.length === 0 ? (
              <div className="p-4">
                <SkeletonBlock lines={4} />
              </div>
            ) : error ? (
              <div className="p-5 text-center space-y-3">
                <p className="text-xs text-[var(--ydc-error-text)]">{error}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => void refreshNotifications()}
                >
                  {isRtl ? 'إعادة المحاولة' : 'Retry'}
                </Button>
              </div>
            ) : !session.isAuthenticated && accessBoundary.mode === 'phase-2-supabase-auth' ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'سجّل الدخول لمتابعة إشعاراتك' : 'Sign in to track your notifications'}
                </p>
                <p className="text-xs text-[var(--ydc-text-muted)] leading-relaxed">
                  {isRtl
                    ? 'ستظهر هنا التعليقات الجديدة على منشوراتك والإشارات (@username) فور تسجيل الدخول.'
                    : 'New comments on your posts and @mentions sync from Supabase once signed in.'}
                </p>
                {onNavigatePath ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setOpen(false);
                      onNavigatePath('/login');
                    }}
                  >
                    {isRtl ? 'تسجيل الدخول' : 'Sign In'}
                  </Button>
                ) : null}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-[var(--ydc-text)]">
                  {filter === 'mentions'
                    ? isRtl
                      ? 'لا توجد إشارات لك بعد'
                      : 'No mentions yet'
                    : filter === 'comments'
                      ? isRtl
                        ? 'لا توجد تعليقات أو ردود جديدة'
                        : 'No comments or replies yet'
                      : filter === 'unread'
                        ? isRtl
                          ? 'تمت قراءة جميع الإشعارات'
                          : 'All caught up'
                        : isRtl
                          ? 'لا توجد إشعارات بعد'
                          : 'No notifications yet'}
                </p>
                <p className="text-xs text-[var(--ydc-text-muted)] leading-relaxed">
                  {filter === 'mentions'
                    ? isRtl
                      ? 'عندما يذكرك أحد عبر @username في نقاش أو تعليق سيظهر هنا.'
                      : 'When someone mentions you with @username, it will appear here.'
                    : filter === 'comments'
                      ? isRtl
                        ? 'ستظهر هنا التعليقات والردود الجديدة على منشوراتك وأسئلتك.'
                        : 'New comments and replies on your posts and questions appear here.'
                      : isRtl
                        ? 'تُعرض هنا التعليقات الجديدة على منشوراتك والإشارات عبر @username.'
                        : 'Comments on your posts and @username mentions will appear here.'}
                </p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isUnread = item.readAt === null && item.isRead !== true;
                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3 px-4 py-3.5 transition-colors ${
                      isUnread
                        ? 'bg-[var(--ydc-accent-soft)]/55 hover:bg-[var(--ydc-accent-soft)]/80'
                        : 'hover:bg-[var(--ydc-surface-hover)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleNotificationClick(item)}
                      className="flex-1 min-w-0 flex items-start gap-3 text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] rounded-lg"
                    >
                      <AuthorAvatar name={item.actorName} size="sm" accent={isUnread} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs">
                          {renderNotificationTypeIcon(item.type)}
                          <span className="font-semibold text-[var(--ydc-text)] truncate">
                            {isRtl ? item.titleAr : item.titleEn}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--ydc-text-secondary)] leading-relaxed line-clamp-2">
                          {isRtl ? item.bodyAr : item.bodyEn}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-[var(--ydc-text-muted)] tabular-nums-data">
                          <span className="truncate">{item.actorName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="whitespace-nowrap">
                            {formatRelativeTime(item.createdAt, isRtl)}
                          </span>
                          {isUnread ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[var(--ydc-accent-text)]">
                                {isRtl ? 'جديد' : 'New'}
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </button>

                    {isUnread ? (
                      <button
                        type="button"
                        onClick={() => void markAsRead(item.id)}
                        aria-label={isRtl ? 'تحديد كمقروء' : 'Mark as read'}
                        title={isRtl ? 'تحديد كمقروء' : 'Mark as read'}
                        className="min-h-[32px] min-w-[32px] rounded-lg text-[var(--ydc-text-muted)] hover:text-[var(--ydc-accent-text)] hover:bg-[var(--ydc-surface)] inline-flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
