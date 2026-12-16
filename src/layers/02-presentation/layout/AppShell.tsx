import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCommunityState } from '../../04-ui-state';
import type { RouteId, RouteMeta } from '../../08-domain';
import { ThreadDrawer } from '../components/ThreadDrawer';
import { DesktopAllPagesDock, MobileBottomNav, MobileMoreSheet } from './MobileNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface AppShellProps {
  readonly currentRoute: RouteMeta;
  readonly standaloneLabel?: {
    readonly labelAr: string;
    readonly labelEn: string;
    readonly descriptionAr: string;
    readonly descriptionEn: string;
    readonly path?: string;
  } | null;
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
  readonly onCreateNew?: () => void;
  readonly children: React.ReactNode;
}

const SIDEBAR_COLLAPSE_STORAGE_KEY = 'ydc_sidebar_collapsed_v1';

export const AppShell: React.FC<AppShellProps> = ({
  currentRoute,
  standaloneLabel,
  onNavigate,
  onNavigatePath,
  onCreateNew,
  children,
}) => {
  const { isRtl, sessionToast, dismissToast } = useCommunityState();
  const shouldReduceMotion = useReducedMotion();

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
      return window.innerWidth >= 768 && window.innerWidth < 1024;
    } catch {
      return false;
    }
  });

  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [notificationsOpenSignal, setNotificationsOpenSignal] = useState(0);

  const routeTransitionKey = standaloneLabel?.path ?? currentRoute.id;
  const isFirstRenderRef = useRef(true);

  const handleToggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors in private mode
      }
      return next;
    });
  };

  useEffect(() => {
    setMobileMoreOpen(false);
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (typeof window !== 'undefined') {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [routeTransitionKey]);

  const handleCreateAction = () => {
    if (onCreateNew) {
      onCreateNew();
    } else {
      onNavigate('home');
    }
  };

  return (
    <div className="relative min-h-[100dvh] flex bg-[var(--ydc-bg)] text-[var(--ydc-text)] overflow-x-clip">
      {/* 3D Spatial Canvas Backdrop: Perspective Floor Grid + Floating Depth Planes + Atmospheric Glow */}
      <div
        aria-hidden="true"
        className="ydc-3d-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="ydc-3d-floor" />
        <div className="ydc-3d-plane ydc-3d-plane-a hidden md:block" />
        <div className="ydc-3d-plane ydc-3d-plane-b hidden md:block" />
        <div className="hidden md:block absolute -top-32 start-1/3 w-[520px] h-[360px] rounded-full bg-[#14b8a6]/12 dark:bg-[#14b8a6]/15 blur-[120px]" />
        <div className="hidden dark:md:block absolute top-1/4 -end-24 w-[380px] h-[380px] rounded-full bg-[#d97706]/11 blur-[130px]" />
      </div>

      <Sidebar
        currentRouteId={currentRoute.id}
        standalonePath={standaloneLabel?.path ?? null}
        onNavigate={onNavigate}
        onNavigatePath={onNavigatePath}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
      />

      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <Topbar
          currentRoute={currentRoute}
          standaloneLabel={standaloneLabel}
          onNavigate={onNavigate}
          onNavigatePath={onNavigatePath}
          onCreateNew={handleCreateAction}
          notificationsOpenSignal={notificationsOpenSignal}
        />

        <main className="flex-1 min-w-0 logical-pad-page pb-28 md:pb-20 max-w-[1240px] w-full mx-auto">
          <motion.div
            key={routeTransitionKey}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>

        <DesktopAllPagesDock
          currentRouteId={currentRoute.id}
          standalonePath={standaloneLabel?.path ?? null}
          onNavigate={onNavigate}
          onNavigatePath={onNavigatePath}
        />
      </div>

      <MobileBottomNav
        currentRouteId={currentRoute.id}
        standalonePath={standaloneLabel?.path ?? null}
        onNavigate={onNavigate}
        moreOpen={mobileMoreOpen}
        onToggleMore={() => setMobileMoreOpen((prev) => !prev)}
        onCreateNew={handleCreateAction}
      />

      <MobileMoreSheet
        open={mobileMoreOpen}
        currentRouteId={currentRoute.id}
        standalonePath={standaloneLabel?.path ?? null}
        onNavigate={onNavigate}
        onNavigatePath={onNavigatePath}
        onOpenNotifications={() => setNotificationsOpenSignal((n) => n + 1)}
        onClose={() => setMobileMoreOpen(false)}
      />

      <ThreadDrawer onNavigatePath={onNavigatePath} />

      {sessionToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-6 end-4 start-4 sm:start-auto z-50 sm:max-w-sm rounded-2xl ydc-elevated-surface border-[var(--ydc-border-strong)] bg-[var(--ydc-surface-elevated)] text-[var(--ydc-text)] px-4 py-3 text-xs font-semibold shadow-[var(--ydc-elevated-shadow)] flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[var(--ydc-success-text)] shrink-0" aria-hidden="true" />
            <span className="leading-relaxed">{sessionToast}</span>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            aria-label={isRtl ? 'إغلاق التنبيه' : 'Dismiss'}
            className="p-1 text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer shrink-0 rounded-lg"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
};
