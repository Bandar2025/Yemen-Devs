import React from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLockup } from '../../03-design-system';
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

const COMPACT_MOBILE_LABELS: Partial<Record<RouteId, { ar: string; en: string }>> = {
  home: { ar: 'الرئيسية', en: 'Home' },
  discussions: { ar: 'النقاشات', en: 'Discuss' },
  qa: { ar: 'الأسئلة', en: 'Q&A' },
  projects: { ar: 'المشاريع', en: 'Projects' },
};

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
      className="md:hidden fixed bottom-0 inset-x-0 z-40 min-h-[64px] pb-[env(safe-area-inset-bottom)] bg-[var(--ydc-surface)]/95 backdrop-blur-md border-t border-[var(--ydc-border)] grid grid-cols-5 items-center px-1.5"
    >
      {primaryTabs.map((route) => {
        const active = route.id === currentRouteId && !moreOpen;
        const compact = COMPACT_MOBILE_LABELS[route.id];
        const tabLabel = compact
          ? isRtl
            ? compact.ar
            : compact.en
          : isRtl
            ? route.labelAr
            : route.labelEn;

        return (
          <button
            key={route.id}
            type="button"
            onClick={() => {
              if (moreOpen) onToggleMore();
              onNavigate(route.id);
            }}
            aria-label={isRtl ? route.labelAr : route.labelEn}
            aria-current={active ? 'page' : undefined}
            className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 cursor-pointer transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
              active
                ? 'text-[var(--ydc-accent-text)] bg-[var(--ydc-accent-soft)] font-semibold'
                : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)]'
            }`}
          >
            {active ? (
              <span
                aria-hidden="true"
                className="absolute top-0.5 w-6 h-0.5 rounded-full bg-[var(--ydc-accent)]"
              />
            ) : null}
            {renderRouteIcon(route.id, 'w-5 h-5')}
            <span className="text-[11px] leading-none truncate max-w-full whitespace-nowrap">
              {tabLabel}
            </span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onToggleMore}
        aria-expanded={moreOpen}
        aria-label={isRtl ? 'المزيد من الأقسام' : 'More sections'}
        className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 cursor-pointer transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
          moreOpen
            ? 'text-[var(--ydc-accent-text)] bg-[var(--ydc-accent-soft)] font-semibold'
            : 'text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)]'
        }`}
      >
        {moreOpen ? (
          <span
            aria-hidden="true"
            className="absolute top-0.5 w-6 h-0.5 rounded-full bg-[var(--ydc-accent)]"
          />
        ) : null}
        {moreOpen ? (
          <X className="w-5 h-5" aria-hidden="true" />
        ) : (
          <Menu className="w-5 h-5" aria-hidden="true" />
        )}
        <span className="text-[11px] leading-none whitespace-nowrap">
          {isRtl ? 'المزيد' : 'More'}
        </span>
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
        className="ydc-sheet-enter w-full rounded-t-3xl bg-[var(--ydc-surface)] border-t border-[var(--ydc-border)] p-4 pb-24 space-y-4 max-h-[82vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--ydc-border-strong)] mx-auto" />
        <div className="px-2 pb-3 border-b border-[var(--ydc-border)] flex items-center justify-between">
          <BrandLockup size="sm" showSubtitle={false} />
          <span className="text-xs font-medium text-[var(--ydc-text-muted)]">
            {isRtl ? 'الأقسام الإضافية' : 'More Sections'}
          </span>
        </div>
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
                className={`min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-start cursor-pointer transition-[background-color,color,transform] duration-150 active:scale-[0.99] ${
                  active
                    ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] font-semibold'
                    : 'text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)]'
                }`}
              >
                {renderRouteIcon(route.id, 'w-4 h-4 shrink-0')}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate leading-snug">{isRtl ? route.labelAr : route.labelEn}</p>
                  <p
                    className={`truncate text-xs ${
                      active ? 'opacity-85' : 'text-[var(--ydc-text-muted)]'
                    }`}
                  >
                    {isRtl ? route.descriptionAr : route.descriptionEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
