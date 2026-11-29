import React from 'react';
import { PanelRightClose, PanelRightOpen, TerminalSquare } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { APP_ROUTES } from '../../05-routing';
import type { RouteId } from '../../08-domain';
import { renderRouteIcon } from './navIcons';

interface SidebarProps {
  readonly currentRouteId: RouteId;
  readonly onNavigate: (id: RouteId) => void;
  readonly collapsed: boolean;
  readonly onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRouteId,
  onNavigate,
  collapsed,
  onToggleCollapse,
}) => {
  const { isRtl } = useCommunityState();

  return (
    <aside
      aria-label={isRtl ? 'القائمة الرئيسية' : 'Main Navigation'}
      className={`hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--ydc-surface)] logical-sidebar-border transition-[width] duration-200 ${
        collapsed ? 'w-[74px]' : 'w-[256px]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-4 h-16 border-b border-[var(--ydc-border)]">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 min-w-0 text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] rounded-md"
        >
          <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] shrink-0">
            <TerminalSquare className="w-5 h-5" aria-hidden="true" />
          </span>
          {!collapsed ? (
            <span className="min-w-0 truncate font-semibold text-sm text-[var(--ydc-text)]">
              {isRtl ? 'ملتقى مبرمجي اليمن' : 'Yemen Developers'}
            </span>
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
          className="hidden md:inline-flex xl:hidden items-center justify-center w-9 h-9 rounded-lg text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] cursor-pointer"
        >
          {collapsed ? (
            <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelRightClose className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {APP_ROUTES.map((route) => {
          const isActive = route.id === currentRouteId;
          const label = isRtl ? route.labelAr : route.labelEn;

          return (
            <button
              key={route.id}
              type="button"
              onClick={() => onNavigate(route.id)}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? label : undefined}
              className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] ${
                isActive
                  ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] font-medium'
                  : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)]'
              } ${collapsed ? 'justify-center' : 'justify-start'}`}
            >
              {renderRouteIcon(route.id)}
              {!collapsed ? <span className="truncate">{label}</span> : null}
            </button>
          );
        })}
      </nav>

      {!collapsed ? (
        <div className="p-4 border-t border-[var(--ydc-border)] text-xs text-[var(--ydc-text-muted)] text-start leading-relaxed">
          <p className="font-medium text-[var(--ydc-text-secondary)]">
            {isRtl ? 'المرحلة الأولى · معاينة واجهة' : 'Phase 1 · UI Preview'}
          </p>
          <p className="mt-1">
            {isRtl
              ? 'البيانات تجريبية معزولة ولا تتصل بقاعدة إنتاج.'
              : 'Isolated demo seed data. No production DB active.'}
          </p>
        </div>
      ) : null}
    </aside>
  );
};
