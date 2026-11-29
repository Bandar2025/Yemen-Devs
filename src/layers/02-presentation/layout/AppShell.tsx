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
  readonly onNavigate: (id: RouteId) => void;
  readonly children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentRoute,
  onNavigate,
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
        collapsed={tabletCollapsed}
        onToggleCollapse={() => setTabletCollapsed((prev) => !prev)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar currentRoute={currentRoute} onNavigate={onNavigate} />

        {/* Mobile inline search bar (scrolled with content to keep fixed sticky chrome <= 15%) */}
        <div className="sm:hidden px-4 pt-3">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[var(--ydc-text-muted)] absolute start-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder={isRtl ? 'ابحث في الملتقى...' : 'Search community...'}
              aria-label={isRtl ? 'بحث في المنصة' : 'Search platform'}
              className="w-full min-h-[42px] rounded-lg bg-[var(--ydc-surface)] border border-[var(--ydc-border)] ps-9 pe-8 py-2 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)]"
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
                className="absolute end-2 p-1 text-[var(--ydc-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <main className="flex-1 logical-pad-page pb-24 md:pb-8 max-w-[1320px] w-full mx-auto">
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
          className="fixed bottom-20 md:bottom-6 end-4 z-50 max-w-sm rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] px-4 py-3 text-xs font-medium shadow-lg flex items-center justify-between gap-3"
        >
          <span>{sessionToast}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label={isRtl ? 'إغلاق التنبيه' : 'Dismiss'}
            className="p-1 opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
};
