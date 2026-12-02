import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import type { RouteId, RouteMeta } from '../../08-domain';
import { ThreadDrawer } from '../components/ThreadDrawer';
import { MobileBottomNav, MobileMoreSheet } from './MobileNav';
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
  readonly children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentRoute,
  standaloneLabel,
  onNavigate,
  onNavigatePath,
  children,
}) => {
  const { isRtl, sessionToast, dismissToast } = useCommunityState();
  const [tabletCollapsed, setTabletCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const routeTransitionKey = standaloneLabel?.path ?? currentRoute.id;
  const isFirstRenderRef = useRef(true);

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

  return (
    <div className="min-h-screen flex bg-[var(--ydc-bg)] text-[var(--ydc-text)]">
      <Sidebar
        currentRouteId={currentRoute.id}
        onNavigate={onNavigate}
        onNavigatePath={onNavigatePath}
        collapsed={tabletCollapsed}
        onToggleCollapse={() => setTabletCollapsed((prev) => !prev)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          currentRoute={currentRoute}
          standaloneLabel={standaloneLabel}
          onNavigate={onNavigate}
          onNavigatePath={onNavigatePath}
        />

        <main className="flex-1 min-w-0 logical-pad-page pb-24 md:pb-10 max-w-[1240px] w-full mx-auto">
          <div key={routeTransitionKey} className="ydc-route-enter">
            {children}
          </div>
        </main>
      </div>

      <MobileBottomNav
        currentRouteId={currentRoute.id}
        onNavigate={onNavigate}
        moreOpen={mobileMoreOpen}
        onToggleMore={() => setMobileMoreOpen((prev) => !prev)}
      />

      <MobileMoreSheet
        open={mobileMoreOpen}
        currentRouteId={currentRoute.id}
        onNavigate={onNavigate}
        onNavigatePath={onNavigatePath}
        onClose={() => setMobileMoreOpen(false)}
      />

      <ThreadDrawer />

      {sessionToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 end-4 start-4 sm:start-auto z-50 sm:max-w-sm rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] px-4 py-3 text-xs font-medium shadow-lg flex items-center justify-between gap-3"
        >
          <span className="leading-relaxed">{sessionToast}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label={isRtl ? 'إغلاق التنبيه' : 'Dismiss'}
            className="p-1 opacity-80 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
};
