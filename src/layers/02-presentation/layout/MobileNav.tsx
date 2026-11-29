import React from 'react';
import { Menu, X } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { APP_ROUTES } from '../../05-routing';
import type { RouteId } from '../../08-domain';
import { renderRouteIcon } from './navIcons';

interface MobileBottomNavProps {
  readonly currentRouteId: RouteId;
  readonly onNavigate: (id: RouteId) => void;
  readonly moreOpen: boolean;
  readonly onToggleMore: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentRouteId,
  onNavigate,
  moreOpen,
  onToggleMore,
}) => {
  const { isRtl } = useCommunityState();
  const primaryTabs = APP_ROUTES.filter((r) => r.primaryMobileTab);

  return (
    <nav
      aria-label={isRtl ? 'التنقل السريع للجوال' : 'Mobile Quick Navigation'}
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[var(--ydc-surface)]/95 backdrop-blur-md border-t border-[var(--ydc-border)] grid grid-cols-5 items-center px-1"
    >
      {primaryTabs.map((route) => {
        const active = route.id === currentRouteId && !moreOpen;
        return (
          <button
            key={route.id}
            type="button"
            onClick={() => {
              if (moreOpen) onToggleMore();
              onNavigate(route.id);
            }}
            aria-current={active ? 'page' : undefined}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-lg px-1 cursor-pointer ${
              active ? 'text-[var(--ydc-accent-text)] font-semibold' : 'text-[var(--ydc-text-muted)]'
            }`}
          >
            {renderRouteIcon(route.id, 'w-5 h-5')}
            <span className="text-[10px] leading-none truncate max-w-full">
              {isRtl ? route.labelAr : route.labelEn}
            </span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onToggleMore}
        aria-expanded={moreOpen}
        className={`min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-lg px-1 cursor-pointer ${
          moreOpen ? 'text-[var(--ydc-accent-text)] font-semibold' : 'text-[var(--ydc-text-muted)]'
        }`}
      >
        {moreOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
        <span className="text-[10px] leading-none">{isRtl ? 'المزيد' : 'More'}</span>
      </button>
    </nav>
  );
};

export const MobileMoreSheet: React.FC<{
  readonly open: boolean;
  readonly currentRouteId: RouteId;
  readonly onNavigate: (id: RouteId) => void;
  readonly onClose: () => void;
}> = ({ open, currentRouteId, onNavigate, onClose }) => {
  const { isRtl } = useCommunityState();
  if (!open) return null;

  const secondaryRoutes = APP_ROUTES.filter((r) => !r.primaryMobileTab);

  return (
    <div
      className="md:hidden fixed inset-0 z-30 bg-black/50 backdrop-blur-xs flex items-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? 'الأقسام الإضافية' : 'More sections'}
    >
      <div
        className="w-full rounded-t-2xl bg-[var(--ydc-surface)] border-t border-[var(--ydc-border)] p-4 pb-20 space-y-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--ydc-border-strong)] mx-auto mb-3" />
        <p className="text-xs font-semibold text-[var(--ydc-text-muted)] px-2 pb-1">
          {isRtl ? 'الأقسام الأخرى في الملتقى' : 'Other Community Sections'}
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {secondaryRoutes.map((route) => {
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
                className={`min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-start cursor-pointer ${
                  active
                    ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] font-medium'
                    : 'text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)]'
                }`}
              >
                {renderRouteIcon(route.id, 'w-4 h-4 shrink-0')}
                <span>{isRtl ? route.labelAr : route.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
