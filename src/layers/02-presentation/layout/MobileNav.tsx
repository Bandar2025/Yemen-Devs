import React, { useEffect } from 'react';
import { Bell, Compass, Home, LogIn, Plus, Settings, User, X } from 'lucide-react';
import { BrandLockup, Button } from '../../03-design-system';
import { useAuth, useCommunityState, useNotifications } from '../../04-ui-state';
import { APP_ROUTES } from '../../05-routing';
import type { RouteId } from '../../08-domain';
import { renderRouteIcon } from './navIcons';

interface MobileBottomNavProps {
  readonly currentRouteId: RouteId;
  readonly onNavigate: (id: RouteId) => void;
  readonly moreOpen: boolean;
  readonly onToggleMore: () => void;
  readonly onCreateNew: () => void;
  readonly onOpenNotifications: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentRouteId,
  onNavigate,
  moreOpen,
  onToggleMore,
  onCreateNew,
  onOpenNotifications,
}) => {
  const { isRtl } = useCommunityState();
  const { unreadCount } = useNotifications();

  const homeActive = currentRouteId === 'home' && !moreOpen;
  const exploreActive =
    moreOpen || (currentRouteId !== 'home' && currentRouteId !== 'profile');
  const profileActive = currentRouteId === 'profile' && !moreOpen;

  return (
    <nav
      aria-label={isRtl ? 'التنقل السريع للجوال' : 'Mobile Quick Navigation'}
      className="md:hidden fixed bottom-0 inset-x-0 z-40 min-h-[66px] pb-[env(safe-area-inset-bottom)] ydc-sidebar-glass border-t border-[var(--ydc-sidebar-border)] grid grid-cols-5 items-center px-1"
    >
      {/* 1. الرئيسية */}
      <button
        type="button"
        onClick={() => {
          if (moreOpen) onToggleMore();
          onNavigate('home');
        }}
        aria-label={isRtl ? 'الرئيسية' : 'Home'}
        aria-current={homeActive ? 'page' : undefined}
        className={`relative min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1 cursor-pointer transition-[color,background-color,transform] duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
          homeActive
            ? 'text-[var(--ydc-accent-text)] bg-[var(--ydc-accent-soft)] font-semibold'
            : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)]'
        }`}
      >
        <Home className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="text-[10.5px] leading-none truncate max-w-full whitespace-nowrap">
          {isRtl ? 'الرئيسية' : 'Home'}
        </span>
      </button>

      {/* 2. استكشف */}
      <button
        type="button"
        onClick={onToggleMore}
        aria-expanded={moreOpen}
        aria-label={isRtl ? 'استكشف' : 'Explore'}
        className={`relative min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1 cursor-pointer transition-[color,background-color,transform] duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
          exploreActive
            ? 'text-[var(--ydc-accent-text)] bg-[var(--ydc-accent-soft)] font-semibold'
            : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)]'
        }`}
      >
        <Compass className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="text-[10.5px] leading-none truncate max-w-full whitespace-nowrap">
          {isRtl ? 'استكشف' : 'Explore'}
        </span>
      </button>

      {/* 3. إضافة (بارز بلون Teal) */}
      <button
        type="button"
        onClick={() => {
          if (moreOpen) onToggleMore();
          onCreateNew();
        }}
        aria-label={isRtl ? 'إضافة جديد' : 'Create'}
        className="relative min-h-[50px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1 cursor-pointer transition-transform duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
      >
        <span className="w-9 h-9 rounded-full bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] shadow-[0_0_18px_rgba(109,116,247,0.42)] flex items-center justify-center">
          <Plus className="w-5 h-5" aria-hidden="true" />
        </span>
        <span className="text-[10px] leading-none font-semibold text-[var(--ydc-accent-text)] whitespace-nowrap">
          {isRtl ? 'إضافة' : 'Add'}
        </span>
      </button>

      {/* 4. إشعارات */}
      <button
        type="button"
        data-notifications-trigger="true"
        onClick={() => {
          if (moreOpen) onToggleMore();
          onOpenNotifications();
        }}
        aria-label={isRtl ? 'الإشعارات' : 'Notifications'}
        className="relative min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1 text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer transition-[color,background-color,transform] duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
      >
        <span className="relative inline-flex">
          <Bell className="w-5 h-5 shrink-0" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 -end-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] text-[9px] font-bold font-mono-tabular inline-flex items-center justify-center"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          ) : null}
        </span>
        <span className="text-[10.5px] leading-none truncate max-w-full whitespace-nowrap">
          {isRtl ? 'إشعارات' : 'Alerts'}
        </span>
      </button>

      {/* 5. ملفي */}
      <button
        type="button"
        onClick={() => {
          if (moreOpen) onToggleMore();
          onNavigate('profile');
        }}
        aria-label={isRtl ? 'ملفي' : 'Profile'}
        aria-current={profileActive ? 'page' : undefined}
        className={`relative min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1 cursor-pointer transition-[color,background-color,transform] duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
          profileActive
            ? 'text-[var(--ydc-accent-text)] bg-[var(--ydc-accent-soft)] font-semibold'
            : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)]'
        }`}
      >
        <User className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="text-[10.5px] leading-none truncate max-w-full whitespace-nowrap">
          {isRtl ? 'ملفي' : 'Profile'}
        </span>
      </button>
    </nav>
  );
};

export const MobileMoreSheet: React.FC<{
  readonly open: boolean;
  readonly currentRouteId: RouteId;
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
  readonly onClose: () => void;
}> = ({ open, currentRouteId, onNavigate, onNavigatePath, onClose }) => {
  const { isRtl } = useCommunityState();
  const { session } = useAuth();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const exploreRoutes = APP_ROUTES.filter((r) => r.id !== 'home' && r.id !== 'profile');

  return (
    <div
      className="md:hidden fixed inset-0 z-30 bg-[var(--ydc-overlay)] backdrop-blur-xs flex items-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? 'استكشف أقسام المنصة' : 'Explore platform sections'}
    >
      <div
        className="ydc-sheet-enter ydc-elevated-surface w-full rounded-t-3xl border-t border-[var(--ydc-border)] p-4 pb-24 space-y-4 max-h-[82vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--ydc-border-strong)] mx-auto" />
        <div className="px-2 pb-3 border-b border-[var(--ydc-border)] flex items-center justify-between gap-2">
          <BrandLockup size="sm" showSubtitle={false} />
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--ydc-accent-text)]">
              {isRtl ? 'استكشف المنصة' : 'Explore'}
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={onClose}
              aria-label={isRtl ? 'إغلاق القائمة' : 'Close menu'}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {exploreRoutes.map((route) => {
            const active = route.id === currentRouteId;
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => {
                  onNavigate(route.id);
                  onClose();
                }}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[50px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-start cursor-pointer transition-[background-color,color,transform] duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
                  active
                    ? 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] border border-[var(--ydc-border-strong)] font-semibold shadow-[var(--ydc-glow-accent)]'
                    : 'text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)]'
                }`}
              >
                <span className="w-8 h-8 rounded-full bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] flex items-center justify-center shrink-0">
                  {renderRouteIcon(route.id, 'w-4 h-4 shrink-0')}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate leading-snug">{isRtl ? route.labelAr : route.labelEn}</p>
                  <p className="truncate text-xs text-[var(--ydc-text-muted)]">
                    {isRtl ? route.descriptionAr : route.descriptionEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {onNavigatePath ? (
          <div className="pt-2 border-t border-[var(--ydc-border)]">
            {session.isAuthenticated && session.user ? (
              <button
                type="button"
                onClick={() => {
                  onNavigatePath('/settings/profile');
                  onClose();
                }}
                className="w-full min-h-[48px] flex items-center justify-between gap-2 rounded-xl ydc-glass-control px-3.5 py-2.5 text-start cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--ydc-text)] truncate">
                    {session.user.displayName}
                  </p>
                  <p className="text-[11px] text-[var(--ydc-text-muted)] truncate">
                    {isRtl ? 'إعدادات الحساب والملف الشخصي' : 'Account & profile settings'}
                  </p>
                </div>
                <Settings className="w-4 h-4 text-[var(--ydc-text-muted)] shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <Button
                type="button"
                variant="primary"
                className="w-full"
                onClick={() => {
                  onNavigatePath('/login');
                  onClose();
                }}
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>{isRtl ? 'تسجيل الدخول / إنشاء حساب' : 'Sign In / Create Account'}</span>
              </Button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
