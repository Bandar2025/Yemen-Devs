import React from 'react';
import { PanelRightClose, PanelRightOpen, Settings, ShieldCheck } from 'lucide-react';
import { BrandLockup, BrandMark } from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import { APP_ROUTES } from '../../05-routing';
import type { RouteId, RouteMeta } from '../../08-domain';
import { renderRouteIcon } from './navIcons';

interface SidebarProps {
  readonly currentRouteId: RouteId;
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
  readonly collapsed: boolean;
  readonly onToggleCollapse: () => void;
}

const SECTION_GROUPS: readonly {
  readonly titleAr: string;
  readonly titleEn: string;
  readonly ids: readonly RouteId[];
}[] = [
  {
    titleAr: 'المجتمع',
    titleEn: 'Community',
    ids: ['home', 'discussions', 'qa', 'groups'],
  },
  {
    titleAr: 'البناء والتعلم',
    titleEn: 'Build & Learn',
    ids: ['projects', 'learning'],
  },
  {
    titleAr: 'مختبر المطور والذكاء',
    titleEn: 'Lab & AI',
    ids: ['tools', 'ai-updates'],
  },
  {
    titleAr: 'الأعضاء ومساحتي',
    titleEn: 'Members & Space',
    ids: ['members', 'profile'],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentRouteId,
  onNavigate,
  onNavigatePath,
  collapsed,
  onToggleCollapse,
}) => {
  const { isRtl } = useCommunityState();
  const { session } = useAuth();
  const routesById = new Map<RouteId, RouteMeta>(APP_ROUTES.map((r) => [r.id, r]));

  return (
    <aside
      aria-label={isRtl ? 'القائمة الرئيسية' : 'Main Navigation'}
      className={`hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--ydc-surface)] logical-sidebar-border transition-[width] duration-200 ${
        collapsed ? 'w-[78px]' : 'w-[268px]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-4 h-16 border-b border-[var(--ydc-border)]">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Yemen Devs"
          className="flex items-center min-w-0 text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] rounded-xl"
        >
          {collapsed ? <BrandMark size="sm" /> : <BrandLockup size="sm" />}
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={
            collapsed
              ? isRtl
                ? 'توسيع القائمة الجانبية'
                : 'Expand sidebar'
              : isRtl
                ? 'طي القائمة الجانبية'
                : 'Collapse sidebar'
          }
          className="hidden md:inline-flex xl:hidden items-center justify-center w-9 h-9 rounded-lg text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] cursor-pointer shrink-0"
        >
          {collapsed ? (
            <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelRightClose className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 no-scrollbar">
        {SECTION_GROUPS.map((group) => (
          <div key={group.titleEn} className="space-y-1">
            {!collapsed ? (
              <p className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-[var(--ydc-text-muted)] text-start">
                {isRtl ? group.titleAr : group.titleEn}
              </p>
            ) : null}
            {group.ids.map((id) => {
              const route = routesById.get(id);
              if (!route) return null;
              const isActive = route.id === currentRouteId;
              const label = isRtl ? route.labelAr : route.labelEn;

              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => onNavigate(route.id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? label : undefined}
                  className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] transition-[background-color,color] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] ${
                    isActive
                      ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] font-semibold shadow-xs'
                      : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] font-medium'
                  } ${collapsed ? 'justify-center px-0' : 'justify-start'}`}
                >
                  {renderRouteIcon(route.id)}
                  {!collapsed ? <span className="truncate whitespace-nowrap">{label}</span> : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {!collapsed ? (
        <div className="p-3.5 border-t border-[var(--ydc-border)]">
          {onNavigatePath ? (
            session.isAuthenticated && session.user ? (
              <button
                type="button"
                onClick={() => onNavigatePath('/settings/profile')}
                className="w-full flex items-center justify-between gap-2 rounded-xl bg-[var(--ydc-surface-muted)]/70 hover:bg-[var(--ydc-surface-muted)] px-3 py-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--ydc-text)] truncate">
                    {session.user.displayName}
                  </p>
                  <p className="text-[11px] font-mono-tabular text-[var(--ydc-text-muted)] truncate" dir="ltr">
                    @{session.user.username}
                  </p>
                </div>
                <Settings className="w-4 h-4 text-[var(--ydc-text-muted)] shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigatePath('/login')}
                className="w-full flex items-center gap-2.5 rounded-xl bg-[var(--ydc-surface-muted)]/70 hover:bg-[var(--ydc-surface-muted)] px-3 py-2.5 text-start transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--ydc-text)] truncate">
                    {isRtl ? 'حساب المطور في Yemen Devs' : 'Yemen Devs Account'}
                  </p>
                  <p className="text-[11px] text-[var(--ydc-text-muted)] truncate">
                    {isRtl ? 'سجّل الدخول لإدارة ملفك المهني' : 'Sign in to manage your profile'}
                  </p>
                </div>
              </button>
            )
          ) : (
            <div className="px-1 text-xs text-[var(--ydc-text-muted)] text-start">
              <p className="ydc-font-display font-bold text-[var(--ydc-text)]" dir="ltr">
                Yemen Devs
              </p>
              <p className="mt-0.5 text-[11px]">
                {isRtl ? 'المنصة التقنية للمطورين اليمنيين' : 'Yemeni Engineering Community'}
              </p>
            </div>
          )}
        </div>
      ) : null}
    </aside>
  );
};
