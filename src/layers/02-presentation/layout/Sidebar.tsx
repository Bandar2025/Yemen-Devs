import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  PanelRightClose,
  PanelRightOpen,
  Settings,
  ShieldCheck,
} from 'lucide-react';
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
  readonly id: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly ids: readonly RouteId[];
}[] = [
  {
    id: 'community',
    titleAr: 'المجتمع',
    titleEn: 'Community',
    ids: ['home', 'discussions', 'qa', 'groups'],
  },
  {
    id: 'build-learn',
    titleAr: 'البناء والتعلم',
    titleEn: 'Build & Learn',
    ids: ['projects', 'learning'],
  },
  {
    id: 'lab-ai',
    titleAr: 'مختبر المطور والذكاء',
    titleEn: 'Lab & AI',
    ids: ['tools', 'ai-updates'],
  },
  {
    id: 'members-space',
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

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    community: true,
    'build-learn': true,
    'lab-ai': true,
    'members-space': true,
  });

  useEffect(() => {
    const activeGroup = SECTION_GROUPS.find((g) => g.ids.includes(currentRouteId));
    if (activeGroup) {
      setExpandedGroups((prev) =>
        prev[activeGroup.id] ? prev : { ...prev, [activeGroup.id]: true },
      );
    }
  }, [currentRouteId]);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  return (
    <aside
      aria-label={isRtl ? 'القائمة الرئيسية' : 'Main Navigation'}
      className={`hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--ydc-surface)] logical-sidebar-border transition-[width] duration-200 ${
        collapsed ? 'w-[76px]' : 'w-[264px]'
      }`}
    >
      <div
        className={`flex items-center h-16 border-b border-[var(--ydc-border)] ${
          collapsed ? 'justify-center px-2' : 'justify-between gap-2 px-4'
        }`}
      >
        {!collapsed ? (
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Yemen Devs"
            className="flex items-center min-w-0 text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] rounded-xl"
          >
            <BrandLockup size="sm" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Yemen Devs"
            className="flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] rounded-xl"
          >
            <BrandMark size="sm" />
          </button>
        )}

        {!collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isRtl ? 'طي القائمة الجانبية' : 'Collapse sidebar'}
            title={isRtl ? 'طي القائمة' : 'Collapse sidebar'}
            className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-lg text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] cursor-pointer shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
          >
            <PanelRightClose className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {collapsed ? (
        <div className="px-2 pt-2.5 flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isRtl ? 'توسيع القائمة الجانبية' : 'Expand sidebar'}
            title={isRtl ? 'توسيع القائمة' : 'Expand sidebar'}
            className="inline-flex items-center justify-center w-10 h-9 rounded-xl text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
          >
            <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4 no-scrollbar">
        {SECTION_GROUPS.map((group) => {
          const isGroupOpen = collapsed || (expandedGroups[group.id] ?? true);

          return (
            <div key={group.id} className="space-y-1">
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isGroupOpen}
                  className="w-full px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wide text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] rounded-lg cursor-pointer transition-colors"
                >
                  <span className="truncate">{isRtl ? group.titleAr : group.titleEn}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                      isGroupOpen ? 'rotate-0' : '-rotate-90'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ) : null}

              {isGroupOpen ? (
                <div className="space-y-1">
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
                        {!collapsed ? (
                          <span className="truncate whitespace-nowrap">{label}</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>

      {!collapsed ? (
        <div className="p-3.5 border-t border-[var(--ydc-border)]">
          {onNavigatePath ? (
            session.isAuthenticated && session.user ? (
              <button
                type="button"
                onClick={() => onNavigatePath('/settings/profile')}
                className="w-full flex items-center justify-between gap-2 rounded-xl bg-[var(--ydc-surface-muted)]/70 hover:bg-[var(--ydc-surface-muted)] px-3 py-2.5 text-start transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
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
                className="w-full flex items-center gap-2.5 rounded-xl bg-[var(--ydc-surface-muted)]/70 hover:bg-[var(--ydc-surface-muted)] px-3 py-2.5 text-start transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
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

