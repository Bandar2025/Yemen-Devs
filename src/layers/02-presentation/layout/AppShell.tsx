import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import type { RouteId, RouteMeta } from '../../08-domain';
import { ThreadDrawer } from '../components/ThreadDrawer';
import { MobileBottomNav, MobileMoreSheet } from './MobileNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface AppShellProps {
  readonly currentRoute: RouteMeta;
  readonly standaloneLabel?: { readonly labelAr: string; readonly labelEn: string; readonly descriptionAr: string; readonly descriptionEn: string } | null;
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
  const { isRtl, globalSearch, setGlobalSearch, sessionToast, dismissToast } = useCommunityState();
  const [tabletCollapsed, setTabletCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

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

        {/* Mobile inline search bar (scrolled with content to keep fixed sticky chrome compact) */}
        <div className="sm:hidden px-3.5 pt-3">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[var(--ydc-text-muted)] absolute start-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder={isRtl ? 'ابحث في المنشورات والأدوات...' : 'Search posts, tools...'}
              aria-label={isRtl ? 'بحث في المنصة' : 'Search platform'}
              className="w-full min-h-[44px] rounded-xl bg-[var(--ydc-surface)] border border-[var(--ydc-border)] ps-9 pe-9 py-2 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
                className="absolute end-2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[var(--ydc-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <main className="flex-1 min-w-0 logical-pad-page pb-24 md:pb-10 max-w-[1240px] w-full mx-auto">
          {children}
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
