import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

interface DockItemDescriptor {
  readonly id: RouteId | 'settings';
  readonly shortLabelAr: string;
  readonly shortLabelEn: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly descriptionAr: string;
  readonly descriptionEn: string;
  readonly count?: number;
}

function useDockItems(): readonly DockItemDescriptor[] {
  const {
    posts,
    projects,
    labTools,
    tools,
    aiUpdates,
    groups,
    learningResources,
    workspaceStacks,
    members,
  } = useCommunityState();
  const { session } = useAuth();

  return useMemo(() => {
    const routesById = new Map<RouteId, RouteMeta>(APP_ROUTES.map((r) => [r.id, r]));
    const discussionsCount = posts.filter((p) => p.kind === 'discussion').length;
    const questionsCount = posts.filter((p) => p.kind === 'question').length;

    const counts: Partial<Record<RouteId, number>> = {
      home: posts.length,
      discussions: discussionsCount,
      qa: questionsCount,
      projects: projects.length,
      lab: labTools.length,
      tools: tools.length,
      'ai-updates': aiUpdates.length,
      groups: groups.length,
      learning: learningResources.length,
      stacks: workspaceStacks.length,
      members: members.length,
    };

    const shortLabels: Record<RouteId, { ar: string; en: string }> = {
      home: { ar: 'الرئيسية', en: 'Home' },
      discussions: { ar: 'النقاشات', en: 'Discuss' },
      qa: { ar: 'الأسئلة', en: 'Q&A' },
      projects: { ar: 'المشاريع', en: 'Projects' },
      lab: { ar: 'المختبر', en: 'Lab' },
      tools: { ar: 'الأدوات', en: 'Tools' },
      'ai-updates': { ar: 'التحديثات', en: 'Updates' },
      'ai-mentor': { ar: 'المرشد', en: 'Mentor' },
      groups: { ar: 'المجموعات', en: 'Groups' },
      learning: { ar: 'التعلم', en: 'Learn' },
      stacks: { ar: 'البيئات', en: 'Stacks' },
      members: { ar: 'الأعضاء', en: 'Members' },
      profile: { ar: 'الملف', en: 'Profile' },
    };

    const orderedIds: readonly RouteId[] = [
      'home',
      'discussions',
      'qa',
      'projects',
      'lab',
      'tools',
      'ai-updates',
      'ai-mentor',
      'groups',
      'learning',
      'stacks',
      'members',
      'profile',
    ];

    const items: DockItemDescriptor[] = orderedIds.map((id) => {
      const route = routesById.get(id)!;
      return {
        id,
        shortLabelAr: shortLabels[id].ar,
        shortLabelEn: shortLabels[id].en,
        titleAr: route.labelAr,
        titleEn: route.labelEn,
        descriptionAr: route.descriptionAr,
        descriptionEn: route.descriptionEn,
        count: counts[id],
      };
    });

    items.push({
      id: 'settings',
      shortLabelAr: 'الإعدادات',
      shortLabelEn: 'Settings',
      titleAr: session.isAuthenticated ? 'إعدادات الحساب' : 'تسجيل الدخول والإعدادات',
      titleEn: session.isAuthenticated ? 'Account Settings' : 'Sign In & Settings',
      descriptionAr: session.isAuthenticated
        ? 'تعديل الملف الشخصي والأمان وتفضيلات الحساب'
        : 'سجّل الدخول لإدارة ملفك الشخصي وتفضيلاتك',
      descriptionEn: session.isAuthenticated
        ? 'Manage profile, security, and account preferences'
        : 'Sign in to manage your profile and workspace preferences',
    });

    return items;
  }, [
    posts,
    projects,
    labTools,
    tools,
    aiUpdates,
    groups,
    learningResources,
    workspaceStacks,
    members,
    session.isAuthenticated,
  ]);
}

const MiniPreviewCard: React.FC<{
  readonly item: DockItemDescriptor;
  readonly isRtl: boolean;
  readonly className?: string;
}> = ({ item, isRtl, className = '' }) => (
  <div
    role="tooltip"
    className={`ydc-mini-preview-popover rounded-2xl p-3 w-60 text-start pointer-events-none ${className}`}
  >
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-7 h-7 rounded-xl bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] border border-[var(--ydc-border-strong)] flex items-center justify-center shrink-0">
          {item.id === 'settings' ? (
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            renderRouteIcon(item.id, 'w-3.5 h-3.5')
          )}
        </span>
        <span className="text-xs font-bold text-[var(--ydc-text)] truncate">
          {isRtl ? item.titleAr : item.titleEn}
        </span>
      </div>
      {typeof item.count === 'number' ? (
        <span className="px-1.5 py-0.5 rounded-lg bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] text-[10px] font-bold font-mono-tabular shrink-0">
          {item.count}
        </span>
      ) : null}
    </div>
    <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ydc-text-secondary)] line-clamp-1">
      {isRtl ? item.descriptionAr : item.descriptionEn}
    </p>
  </div>
);

/* ── Desktop & Tablet Comprehensive Glassmorphic Dock ───────────────────── */
export const DesktopAllPagesDock: React.FC<{
  readonly currentRouteId: RouteId;
  readonly standalonePath?: string | null;
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
}> = ({ currentRouteId, standalonePath, onNavigate, onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { session } = useAuth();
  const dockItems = useDockItems();
  const [hoveredId, setHoveredId] = useState<DockItemDescriptor['id'] | null>(null);

  useEffect(() => {
    if (!hoveredId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHoveredId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hoveredId]);

  const isSettingsActive = Boolean(
    standalonePath?.startsWith('/settings') || standalonePath === '/login',
  );

  const handleSelectItem = (item: DockItemDescriptor) => {
    setHoveredId(null);
    if (item.id === 'settings') {
      if (onNavigatePath) {
        onNavigatePath(session.isAuthenticated ? '/settings/profile' : '/login');
      } else {
        onNavigate('profile');
      }
      return;
    }
    onNavigate(item.id);
  };

  return (
    <div className="sticky bottom-3 z-30 hidden md:flex justify-center px-3 pb-1 pointer-events-none">
      <nav
        aria-label={isRtl ? 'شريط التنقل السريع لجميع الصفحات' : 'All-pages quick dock'}
        className="ydc-allpages-dock pointer-events-auto relative rounded-3xl px-2 py-1.5 max-w-full flex items-center flex-wrap justify-center gap-1 shadow-xl border border-white/25 dark:border-white/10"
        onMouseLeave={() => setHoveredId(null)}
      >
        {dockItems.map((item) => {
          const isActive =
            item.id === 'settings'
              ? isSettingsActive
              : !standalonePath && currentRouteId === item.id;
          const isPreviewOpen = hoveredId === item.id;
          const label = isRtl ? item.shortLabelAr : item.shortLabelEn;

          return (
            <div
              key={item.id}
              className="relative shrink-0"
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() =>
                setHoveredId((prev) => (prev === item.id ? null : prev))
              }
            >
              {isPreviewOpen ? (
                <div
                  className={`absolute bottom-full start-1/2 mb-3 z-40 ${
                    isRtl ? 'translate-x-1/2' : '-translate-x-1/2'
                  }`}
                >
                  <MiniPreviewCard item={item} isRtl={isRtl} />
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => handleSelectItem(item)}
                onFocus={() => setHoveredId(item.id)}
                onBlur={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
                aria-current={isActive ? 'page' : undefined}
                aria-label={isRtl ? item.titleAr : item.titleEn}
                className={`ydc-dock-item-3d relative min-h-[36px] px-2.5 py-1.5 rounded-2xl inline-flex items-center gap-1.5 text-[11px] whitespace-nowrap cursor-pointer transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
                  isActive
                    ? 'ydc-dock-active-pill text-[var(--ydc-accent-text)] font-bold'
                    : 'text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)]/75 font-medium border border-transparent'
                }`}
              >
                <span className="shrink-0">
                  {item.id === 'settings' ? (
                    <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    renderRouteIcon(item.id, 'w-3.5 h-3.5')
                  )}
                </span>
                <span className="hidden lg:inline">{label}</span>
              </button>
            </div>
          );
        })}
      </nav>
    </div>
  );
};

/* ── Mobile Curved Twisted Dock + Long-Press Mini Preview Popover ───────── */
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
  const dockItems = useDockItems();
  const [longPressId, setLongPressId] = useState<RouteId | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef(false);

  const clearPressTimer = useCallback(() => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!longPressId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLongPressId(null);
      }
    };
    const handlePointerDown = () => {
      setLongPressId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [longPressId]);

  useEffect(() => () => clearPressTimer(), [clearPressTimer]);

  const homeActive = !standalonePath && currentRouteId === 'home' && !moreOpen;
  const projectsActive = !standalonePath && currentRouteId === 'projects' && !moreOpen;
  const labActive = !standalonePath && currentRouteId === 'lab' && !moreOpen;
  const moreActive =
    moreOpen || Boolean(standalonePath) || !DOCK_PRIMARY_IDS.includes(currentRouteId);

  const springTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 440, damping: 32 };

  const previewItem = longPressId
    ? dockItems.find((item) => item.id === longPressId) ?? null
    : null;

  const startLongPress = (routeId: RouteId) => {
    clearPressTimer();
    didLongPressRef.current = false;
    pressTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      setLongPressId(routeId);
    }, 380);
  };

  const renderDockTab = (opts: {
    readonly key: string;
    readonly previewRouteId?: RouteId;
    readonly active: boolean;
    readonly label: string;
    readonly icon: React.ReactNode;
    readonly onClick: () => void;
    readonly ariaExpanded?: boolean;
  }) => (
    <button
      key={opts.key}
      type="button"
      onPointerDown={(e) => {
        e.stopPropagation();
        if (opts.previewRouteId) {
          startLongPress(opts.previewRouteId);
        }
      }}
      onPointerUp={clearPressTimer}
      onPointerCancel={clearPressTimer}
      onPointerLeave={clearPressTimer}
      onClick={() => {
        if (didLongPressRef.current) {
          didLongPressRef.current = false;
          return;
        }
        setLongPressId(null);
        opts.onClick();
      }}
      aria-label={opts.label}
      aria-current={opts.active && opts.ariaExpanded === undefined ? 'page' : undefined}
      aria-expanded={opts.ariaExpanded}
      className={`relative z-10 min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-2xl px-1 pt-2 pb-1 cursor-pointer transition-all duration-300 active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
        opts.active
          ? 'text-[var(--ydc-accent-text)] font-bold'
          : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] font-medium'
      }`}
    >
      {opts.active ? (
        <motion.span
          layoutId={shouldReduceMotion ? undefined : 'ydc-mobile-wave-halo'}
          transition={springTransition}
          className="absolute inset-x-1.5 top-1.5 bottom-0.5 rounded-2xl bg-[var(--ydc-accent-soft)]/85 border border-[var(--ydc-accent)]/35 shadow-[0_6px_16px_-6px_rgba(20,184,166,0.42)]"
          aria-hidden="true"
        />
      ) : null}

      <motion.span
        animate={
          shouldReduceMotion
            ? undefined
            : { y: opts.active ? -2 : 0, scale: opts.active ? 1.08 : 1 }
        }
        transition={springTransition}
        className="relative z-10 inline-flex items-center justify-center"
      >
        {opts.icon}
      </motion.span>

      <span className="relative z-10 text-[10px] leading-none truncate max-w-full whitespace-nowrap">
        {opts.label}
      </span>

      {opts.active ? (
        <motion.span
          layoutId={shouldReduceMotion ? undefined : 'ydc-mobile-wave-arc'}
          transition={springTransition}
          className="relative z-10 mt-0.5 h-[2.5px] w-5 rounded-full bg-gradient-to-r from-[#14b8a6] to-[#f59e0b]"
          aria-hidden="true"
        />
      ) : null}
    </button>
  );

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pointer-events-none">
      {previewItem ? (
        <div className="flex justify-center mb-3">
          <MiniPreviewCard item={previewItem} isRtl={isRtl} />
        </div>
      ) : null}

      <nav
        aria-label={isRtl ? 'التنقل الملتوي للجوال' : 'Curved Mobile Navigation'}
        className="ydc-curved-dock-shell pointer-events-auto relative mx-auto max-w-md h-[64px] grid grid-cols-5 items-end px-2 pb-1 gap-0.5 backdrop-blur-xl rounded-3xl"
      >
        {/* Sculpted Twisted S-Wave SVG Surface + Iridescent Teal-to-Gold Rim */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 76"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="ydc-dock-fill-light" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--ydc-surface-elevated)" />
              <stop offset="50%" stopColor="var(--ydc-surface)" />
              <stop offset="100%" stopColor="var(--ydc-surface-elevated)" />
            </linearGradient>
            <linearGradient id="ydc-dock-twist" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(20, 184, 166, 0.25)" />
              <stop offset="28%" stopColor="rgba(45, 212, 191, 0.72)" />
              <stop offset="50%" stopColor="rgba(245, 158, 11, 0.78)" />
              <stop offset="72%" stopColor="rgba(45, 212, 191, 0.72)" />
              <stop offset="100%" stopColor="rgba(20, 184, 166, 0.25)" />
            </linearGradient>
          </defs>

          <path
            d="M 24 18 C 60 4, 112 6, 148 16 C 166 21, 174 42, 200 42 C 226 42, 234 21, 252 16 C 288 6, 340 4, 376 18 C 391 23, 396 36, 396 50 C 396 64, 386 73, 372 73 L 28 73 C 14 73, 4 64, 4 50 C 4 36, 9 23, 24 18 Z"
            fill="url(#ydc-dock-fill-light)"
            stroke="var(--ydc-border-strong)"
            strokeWidth="1.2"
          />

          {/* Twisted Dual-Ribbon Wave Accent */}
          <path
            d="M 14 23 C 74 5, 134 22, 200 43 C 266 22, 326 5, 386 23"
            fill="none"
            stroke="url(#ydc-dock-twist)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 22 69 C 110 73, 290 73, 378 69"
            fill="none"
            stroke="rgba(20, 184, 166, 0.24)"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </svg>

        {renderDockTab({
          key: 'home',
          previewRouteId: 'home',
          active: homeActive,
          label: isRtl ? 'الرئيسية' : 'Home',
          icon: <Home className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />,
          onClick: () => {
            if (moreOpen) onToggleMore();
            onNavigate('home');
          },
        })}

        {renderDockTab({
          key: 'projects',
          previewRouteId: 'projects',
          active: projectsActive,
          label: isRtl ? 'المشاريع' : 'Projects',
          icon: <FolderGit2 className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />,
          onClick: () => {
            if (moreOpen) onToggleMore();
            onNavigate('projects');
          },
        })}

        {/* Center Suspended 3D Action Orb inside Wave Cradle */}
        <div className="relative z-20 flex flex-col items-center justify-end pb-1">
          <button
            type="button"
            onClick={() => {
              if (moreOpen) onToggleMore();
              onCreateNew();
            }}
            aria-label={isRtl ? 'إضافة مشاركة جديدة' : 'Create new'}
            className="ydc-curved-dock-orb -mt-6 w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-150 active:scale-90 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ydc-accent)]"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>

        {renderDockTab({
          key: 'lab',
          previewRouteId: 'lab',
          active: labActive,
          label: isRtl ? 'المختبر' : 'Dev Lab',
          icon: <FlaskConical className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />,
          onClick: () => {
            if (moreOpen) onToggleMore();
            onNavigate('lab');
          },
        })}

        {renderDockTab({
          key: 'more',
          active: moreActive,
          label: isRtl ? 'المزيد' : 'More',
          icon: <LayoutGrid className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />,
          onClick: onToggleMore,
          ariaExpanded: moreOpen,
        })}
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
    titleEn: 'Community & Discussions',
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
  const dockItems = useDockItems();

  const itemsById = useMemo(
    () => new Map<DockItemDescriptor['id'], DockItemDescriptor>(dockItems.map((i) => [i.id, i])),
    [dockItems],
  );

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
          aria-label={isRtl ? 'جميع صفحات المنصة' : 'All platform pages'}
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
            className="ydc-elevated-surface w-full rounded-t-3xl border-t border-white/15 p-4 pb-28 space-y-4 max-h-[85vh] overflow-y-auto backdrop-blur-xl"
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
                className="w-full min-h-[48px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl ydc-glass-control text-sm text-start cursor-pointer hover:border-[var(--ydc-border-strong)] transition-colors"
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
                <div key={group.id} className="space-y-2">
                  <p className="px-2 text-[11px] font-bold tracking-wide text-[var(--ydc-text-muted)]">
                    {isRtl ? group.titleAr : group.titleEn}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {group.ids.map((id) => {
                      const item = itemsById.get(id);
                      if (!item) return null;
                      const active = !standalonePath && id === currentRouteId;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            onNavigate(id);
                            onClose();
                          }}
                          aria-current={active ? 'page' : undefined}
                          className={`min-h-[56px] flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm text-start cursor-pointer transition-all duration-300 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
                            active
                              ? 'ydc-dock-active-pill text-[var(--ydc-accent-text)] font-semibold'
                              : 'ydc-glass-control text-[var(--ydc-text)] hover:border-[var(--ydc-border-strong)]'
                          }`}
                        >
                          <span
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
                                : 'bg-[var(--ydc-surface-muted)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)]'
                            }`}
                          >
                            {renderRouteIcon(id, 'w-4 h-4 shrink-0')}
                          </span>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate leading-snug font-semibold">
                                {isRtl ? item.titleAr : item.titleEn}
                              </p>
                              {typeof item.count === 'number' ? (
                                <span className="px-2 py-0.5 rounded-lg bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] text-[11px] font-bold font-mono-tabular shrink-0">
                                  {item.count}
                                </span>
                              ) : null}
                            </div>
                            <p className="truncate text-xs text-[var(--ydc-text-muted)]">
                              {isRtl ? item.descriptionAr : item.descriptionEn}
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
                    className="w-full min-h-[54px] flex items-center justify-between gap-2 rounded-2xl ydc-glass-control px-3.5 py-2.5 text-start cursor-pointer"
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
