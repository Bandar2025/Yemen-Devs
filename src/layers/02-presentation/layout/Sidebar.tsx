import React from 'react';
import { PanelRightClose, PanelRightOpen, TerminalSquare } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { APP_ROUTES } from '../../05-routing';
import type { RouteId, RouteMeta } from '../../08-domain';
import { renderRouteIcon } from './navIcons';

interface SidebarProps {
  readonly currentRouteId: RouteId;
  readonly onNavigate: (id: RouteId) => void;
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
    ids: ['home', 'discussions', 'qa', 'projects'],
  },
  {
    titleAr: 'المعرفة والأدوات',
    titleEn: 'Knowledge',
    ids: ['tools', 'ai-updates', 'groups', 'learning'],
  },
  {
    titleAr: 'الأعضاء',
    titleEn: 'People',
    ids: ['members', 'profile'],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentRouteId,
  onNavigate,
  collapsed,
  onToggleCollapse,
}) => {
  const { isRtl } = useCommunityState();
  const routesById = new Map<RouteId, RouteMeta>(APP_ROUTES.map((r) => [r.id, r]));

  return (
    <aside
      aria-label={isRtl ? 'القائمة الرئيسية' : 'Main Navigation'}
      className={`hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--ydc-surface)] logical-sidebar-border transition-[width] duration-200 ${
        collapsed ? 'w-[76px]' : 'w-[264px]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-4 h-16 border-b border-[var(--ydc-border)]">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 min-w-0 text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] rounded-lg"
        >
          <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] shrink-0">
            <TerminalSquare className="w-5 h-5" aria-hidden="true" />
          </span>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate font-bold text-sm text-[var(--ydc-text)] leading-tight">
                {isRtl ? 'ملتقى مبرمجي اليمن' : 'Yemen Devs'}
              </p>
              <p className="truncate text-[11px] text-[var(--ydc-text-muted)] font-mono-tabular">
                {isRtl ? 'Yemen Devs' : 'ملتقى مبرمجي اليمن'}
              </p>
            </div>
          ) : null}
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

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {SECTION_GROUPS.map((group) => (
          <div key={group.titleEn} className="space-y-1">
            {!collapsed ? (
              <p className="px-3 pb-1 text-[11px] font-semibold text-[var(--ydc-text-muted)]">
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
                  className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] ${
                    isActive
                      ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] font-semibold'
                      : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] font-medium'
                  } ${collapsed ? 'justify-center px-0' : 'justify-start'}`}
                >
                  {renderRouteIcon(route.id)}
                  {!collapsed ? <span className="truncate">{label}</span> : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {!collapsed ? (
        <div className="p-4 border-t border-[var(--ydc-border)] text-xs text-[var(--ydc-text-muted)] text-start leading-relaxed">
          <p className="font-semibold text-[var(--ydc-text-secondary)]">
            {isRtl ? 'المرحلة الأولى · معاينة واجهة' : 'Phase 1 · UI Preview'}
          </p>
          <p className="mt-0.5">
            {isRtl
              ? 'بيانات تجريبية معزولة دون حفظ سحابي.'
              : 'Isolated demo data. No server DB active.'}
          </p>
        </div>
      ) : null}
    </aside>
  );
};
