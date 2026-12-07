import React, { useEffect } from 'react';
import {
  Bell,
  FlaskConical,
  FolderGit2,
  Globe,
  Home,
  LayoutGrid,
  LogIn,
  Moon,
  Plus,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BrandLockup, Button } from '../../03-design-system';
import { useAuth, useCommunityState, useNotifications } from '../../04-ui-state';
import { APP_ROUTES } from '../../05-routing';
import type { RouteId, RouteMeta } from '../../08-domain';
import { renderRouteIcon } from './navIcons';

interface MobileBottomNavProps {
  readonly currentRouteId: RouteId;
  readonly standalonePath?: string | null;
  readonly onNavigate: (id: RouteId) => void;
  readonly moreOpen: boolean;
  readonly onToggleMore: () => void;
  readonly onCreateNew: () => void;
}

const DOCK_PRIMARY_IDS: readonly RouteId[] = ['home', 'projects', 'lab'];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentRouteId,
  standalonePath,
  onNavigate,
  moreOpen,
  onToggleMore,
  onCreateNew,
}) => {
  const { isRtl } = useCommunityState();
  const shouldReduceMotion = useReducedMotion();

  const homeActive = !standalonePath && currentRouteId === 'home' && !moreOpen;
  const projectsActive = !standalonePath && currentRouteId === 'projects' && !moreOpen;
  const labActive = !standalonePath && currentRouteId === 'lab' && !moreOpen;
  const moreActive =
    moreOpen || Boolean(standalonePath) || !DOCK_PRIMARY_IDS.includes(currentRouteId);

  const springTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 420, damping: 32 };

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pointer-events-none">
      <nav
        aria-label={isRtl ? 'التنقل العائم للجوال' : 'Floating Mobile Navigation'}
        className="pointer-events-auto mx-auto max-w-md rounded-2xl ydc-elevated-surface bg-[var(--ydc-sidebar-bg)] backdrop-blur-xl border border-[var(--ydc-border-strong)] shadow-[0_12px_34px_-10px_rgba(11,16,32,0.55)] grid grid-cols-5 items-center px-1.5 py-1.5 gap-1"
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
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 cursor-pointer transition-colors duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
            homeActive
              ? 'text-[var(--ydc-accent-text)] font-bold'
              : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] font-medium'
          }`}
        >
          {homeActive ? (
            <motion.span
              layoutId={shouldReduceMotion ? undefined : 'ydc-mobile-active-pill'}
              transition={springTransition}
              className="absolute inset-0 rounded-xl bg-[var(--ydc-accent-soft)] border border-[var(--ydc-accent)]/30"
              aria-hidden="true"
            />
          ) : null}
          <Home className="relative z-10 w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="relative z-10 text-[10.5px] leading-none truncate max-w-full whitespace-nowrap">
            {isRtl ? 'الرئيسية' : 'Home'}
          </span>
        </button>

        {/* 2. المشاريع */}
        <button
          type="button"
          onClick={() => {
            if (moreOpen) onToggleMore();
            onNavigate('projects');
          }}
          aria-label={isRtl ? 'المشاريع' : 'Projects'}
          aria-current={projectsActive ? 'page' : undefined}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 cursor-pointer transition-colors duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
            projectsActive
              ? 'text-[var(--ydc-accent-text)] font-bold'
              : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] font-medium'
          }`}
        >
          {projectsActive ? (
            <motion.span
              layoutId={shouldReduceMotion ? undefined : 'ydc-mobile-active-pill'}
              transition={springTransition}
              className="absolute inset-0 rounded-xl bg-[var(--ydc-accent-soft)] border border-[var(--ydc-accent)]/30"
              aria-hidden="true"
            />
          ) : null}
          <FolderGit2 className="relative z-10 w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="relative z-10 text-[10.5px] leading-none truncate max-w-full whitespace-nowrap">
            {isRtl ? 'المشاريع' : 'Projects'}
          </span>
        </button>

        {/* 3. إضافة (+) — زر مركزي بارز بهوية TechAtlas Teal + Gold */}
        <button
          type="button"
          onClick={() => {
            if (moreOpen) onToggleMore();
            onCreateNew();
          }}
          aria-label={isRtl ? 'إضافة مشاركة جديدة' : 'Create new'}
          className="relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-0.5 cursor-pointer transition-transform duration-150 active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
        >
          <span className="w-10 h-10 rounded-2xl ydc-cta-gradient shadow-[0_6px_18px_rgba(20,184,166,0.42)] ring-2 ring-[#d97706]/35 flex items-center justify-center">
            <Plus className="w-5 h-5" aria-hidden="true" />
          </span>
        </button>

        {/* 4. مختبر المطور */}
        <button
          type="button"
          onClick={() => {
            if (moreOpen) onToggleMore();
            onNavigate('lab');
          }}
          aria-label={isRtl ? 'مختبر المطور' : 'Dev Lab'}
          aria-current={labActive ? 'page' : undefined}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 cursor-pointer transition-colors duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
            labActive
              ? 'text-[var(--ydc-accent-text)] font-bold'
              : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] font-medium'
          }`}
        >
          {labActive ? (
            <motion.span
              layoutId={shouldReduceMotion ? undefined : 'ydc-mobile-active-pill'}
              transition={springTransition}
              className="absolute inset-0 rounded-xl bg-[var(--ydc-accent-soft)] border border-[var(--ydc-accent)]/30"
              aria-hidden="true"
            />
          ) : null}
          <FlaskConical className="relative z-10 w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="relative z-10 text-[10.5px] leading-none truncate max-w-full whitespace-nowrap">
            {isRtl ? 'المختبر' : 'Dev Lab'}
          </span>
        </button>

        {/* 5. المزيد (Drawer) */}
        <button
          type="button"
          onClick={onToggleMore}
          aria-expanded={moreOpen}
          aria-label={isRtl ? 'المزيد من الأقسام' : 'More sections'}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 cursor-pointer transition-colors duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
            moreActive
              ? 'text-[var(--ydc-accent-text)] font-bold'
              : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] font-medium'
          }`}
        >
          {moreActive ? (
            <motion.span
              layoutId={shouldReduceMotion ? undefined : 'ydc-mobile-active-pill'}
              transition={springTransition}
              className="absolute inset-0 rounded-xl bg-[var(--ydc-accent-soft)] border border-[var(--ydc-accent)]/30"
              aria-hidden="true"
            />
          ) : null}
          <LayoutGrid className="relative z-10 w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="relative z-10 text-[10.5px] leading-none truncate max-w-full whitespace-nowrap">
            {isRtl ? 'المزيد' : 'More'}
          </span>
        </button>
      </nav>
    </div>
  );
};

const MORE_DRAWER_GROUPS: readonly {
  readonly id: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly ids: readonly RouteId[];
}[] = [
  {
    id: 'community',
    titleAr: 'المجتمع والتواصل',
    titleEn: 'Community',
    ids: ['discussions', 'qa', 'groups', 'members'],
  },
  {
    id: 'learning-infra',
    titleAr: 'التعلم والهندسة والذكاء الاصطناعي',
    titleEn: 'Learning, Stacks & AI',
    ids: ['learning', 'stacks', 'tools', 'ai-mentor', 'ai-updates', 'profile'],
  },
];

export const MobileMoreSheet: React.FC<{
  readonly open: boolean;
  readonly currentRouteId: RouteId;
  readonly standalonePath?: string | null;
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
  readonly onOpenNotifications?: () => void;
  readonly onClose: () => void;
}> = ({
  open,
  currentRouteId,
  standalonePath,
  onNavigate,
  onNavigatePath,
  onOpenNotifications,
  onClose,
}) => {
  const { isRtl, theme, toggleTheme, toggleDirection } = useCommunityState();
  const { session } = useAuth();
  const { unreadCount } = useNotifications();
  const shouldReduceMotion = useReducedMotion();

  const routesById = new Map<RouteId, RouteMeta>(APP_ROUTES.map((r) => [r.id, r]));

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

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="ydc-more-overlay"
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="md:hidden fixed inset-0 z-30 bg-[var(--ydc-overlay)] backdrop-blur-xs flex items-end"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={isRtl ? 'المزيد من أقسام المنصة' : 'More platform sections'}
        >
          <motion.div
            key="ydc-more-sheet"
            initial={shouldReduceMotion ? { y: 0 } : { y: '100%' }}
            animate={{ y: 0 }}
            exit={shouldReduceMotion ? { y: 0 } : { y: '100%' }}
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 360, damping: 34 }
            }
            className="ydc-elevated-surface w-full rounded-t-3xl border-t border-[var(--ydc-border-strong)] p-4 pb-28 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-[var(--ydc-border-strong)] mx-auto" />

            <div className="px-2 pb-3 border-b border-[var(--ydc-border)] flex items-center justify-between gap-2">
              <BrandLockup size="sm" showSubtitle={false} />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleDirection}
                  aria-label={isRtl ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic'}
                  className="min-h-[36px] px-2.5 rounded-xl ydc-glass-control text-xs font-mono-tabular font-semibold text-[var(--ydc-text-secondary)] cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'EN' : 'عربي'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={isRtl ? 'تبديل المظهر' : 'Toggle theme'}
                  className="min-h-[36px] min-w-[36px] rounded-xl ydc-glass-control text-[var(--ydc-text-secondary)] cursor-pointer inline-flex items-center justify-center"
                >
                  {theme === 'light' ? (
                    <Moon className="w-4 h-4 text-[#0f766e]" aria-hidden="true" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  )}
                </button>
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

            {onOpenNotifications ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNotifications();
                }}
                className="w-full min-h-[48px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl ydc-glass-control text-sm text-start cursor-pointer hover:border-[var(--ydc-border-strong)] transition-colors"
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="font-semibold text-[var(--ydc-text)]">
                    {isRtl ? 'مركز الإشعارات' : 'Notifications Center'}
                  </span>
                </span>
                {unreadCount > 0 ? (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] text-xs font-bold font-mono-tabular">
                    {unreadCount}
                  </span>
                ) : null}
              </button>
            ) : null}

            <div className="space-y-4">
              {MORE_DRAWER_GROUPS.map((group) => (
                <div key={group.id} className="space-y-1.5">
                  <p className="px-2 text-[11px] font-bold tracking-wide text-[var(--ydc-text-muted)]">
                    {isRtl ? group.titleAr : group.titleEn}
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {group.ids.map((id) => {
                      const route = routesById.get(id);
                      if (!route) return null;
                      const active = !standalonePath && route.id === currentRouteId;
                      return (
                        <button
                          key={route.id}
                          type="button"
                          onClick={() => {
                            onNavigate(route.id);
                            onClose();
                          }}
                          aria-current={active ? 'page' : undefined}
                          className={`min-h-[50px] flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-start cursor-pointer transition-[background-color,color,transform] duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
                            active
                              ? 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] border border-[var(--ydc-border-strong)] font-semibold shadow-[var(--ydc-glow-accent)]'
                              : 'text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)]'
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                                : 'bg-[var(--ydc-surface-muted)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)]'
                            }`}
                          >
                            {renderRouteIcon(route.id, 'w-4 h-4 shrink-0')}
                          </span>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="truncate leading-snug">
                              {isRtl ? route.labelAr : route.labelEn}
                            </p>
                            <p className="truncate text-xs text-[var(--ydc-text-muted)]">
                              {isRtl ? route.descriptionAr : route.descriptionEn}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {onNavigatePath ? (
              <div className="pt-3 border-t border-[var(--ydc-border)]">
                {session.isAuthenticated && session.user ? (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigatePath('/settings/profile');
                      onClose();
                    }}
                    className="w-full min-h-[50px] flex items-center justify-between gap-2 rounded-xl ydc-glass-control px-3.5 py-2.5 text-start cursor-pointer"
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
                    className="w-full ydc-cta-gradient"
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
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
