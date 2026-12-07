import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  LogIn,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Settings,
  Sun,
  UserPlus,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { BrandLockup, BrandMark } from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import { APP_ROUTES } from '../../05-routing';
import type { RouteId, RouteMeta } from '../../08-domain';
import { renderRouteIcon } from './navIcons';

interface SidebarProps {
  readonly currentRouteId: RouteId;
  readonly standalonePath?: string | null;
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
  readonly includeSettings?: boolean;
}[] = [
  {
    id: 'community',
    titleAr: 'المجتمع',
    titleEn: 'Community',
    ids: ['home', 'discussions', 'qa', 'projects', 'groups'],
  },
  {
    id: 'learn-tools',
    titleAr: 'التعلم والأدوات',
    titleEn: 'Learning & Tools',
    ids: ['learning', 'stacks', 'lab', 'tools', 'ai-mentor', 'ai-updates', 'members'],
  },
  {
    id: 'my-account',
    titleAr: 'حسابي',
    titleEn: 'My Account',
    ids: ['profile'],
    includeSettings: true,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentRouteId,
  standalonePath,
  onNavigate,
  onNavigatePath,
  collapsed,
  onToggleCollapse,
}) => {
  const { isRtl, theme, toggleTheme, labTools } = useCommunityState();
  const { session } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const routesById = new Map<RouteId, RouteMeta>(APP_ROUTES.map((r) => [r.id, r]));

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    community: true,
    'learn-tools': true,
    'my-account': true,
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

  const isSettingsActive = Boolean(
    standalonePath?.startsWith('/settings') || standalonePath === '/login',
  );

  const activeItemClasses =
    'bg-gradient-to-l from-teal-500/14 via-teal-400/8 to-amber-500/8 dark:from-[#14b8a6]/22 dark:via-[#0d9488]/14 dark:to-[#d97706]/10 text-[#0f766e] dark:text-white border border-teal-500/40 dark:border-[#14b8a6]/45 shadow-[0_6px_18px_-8px_rgba(20,184,166,0.28)] dark:shadow-[0_0_22px_-6px_rgba(20,184,166,0.38)] font-semibold';

  const inactiveItemClasses =
    'text-[var(--ydc-text-secondary)] border border-transparent hover:bg-white/60 dark:hover:bg-white/[0.05] hover:border-[var(--ydc-border)] hover:text-[var(--ydc-text)] font-medium';

  return (
    <aside
      aria-label={isRtl ? 'القائمة الرئيسية' : 'Main Navigation'}
      className={`hidden md:flex flex-col shrink-0 sticky top-0 h-screen z-20 ydc-sidebar-glass transition-[width] duration-200 ${
        collapsed ? 'w-[78px]' : 'w-[268px]'
      }`}
    >
      <div
        className={`flex items-center h-16 border-b border-[var(--ydc-sidebar-border)] ${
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
            title="Yemen Devs"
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
            <div key={group.id} className="space-y-1.5">
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isGroupOpen}
                  className="w-full px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wide text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] rounded-lg cursor-pointer transition-colors"
                >
                  <span className="truncate">{isRtl ? group.titleAr : group.titleEn}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 opacity-80 transition-transform duration-150 ${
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
                    const isActive = !standalonePath && route.id === currentRouteId;
                    const label = isRtl ? route.labelAr : route.labelEn;

                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => onNavigate(route.id)}
                        aria-current={isActive ? 'page' : undefined}
                        title={collapsed ? label : undefined}
                        className={`relative group w-full min-h-[44px] flex items-center gap-3 px-2.5 py-1.5 rounded-xl text-[13.5px] transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] ${
                          isActive ? activeItemClasses : inactiveItemClasses
                        } ${collapsed ? 'justify-center px-0' : 'justify-start'}`}
                      >
                        {isActive ? (
                          <motion.span
                            layoutId={shouldReduceMotion ? undefined : 'ydc-sidebar-active-bar'}
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute start-0 top-2.5 bottom-2.5 w-1 rounded-full bg-gradient-to-b from-[#2dd4bf] to-[#d97706]"
                            aria-hidden="true"
                          />
                        ) : null}

                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-[background-color,border-color,color,box-shadow] duration-150 ${
                            isActive
                              ? 'bg-teal-500/15 dark:bg-[#14b8a6]/22 text-[#0f766e] dark:text-[#5eead4] border border-teal-500/40 dark:border-[#14b8a6]/45'
                              : 'bg-[var(--ydc-surface-muted)]/80 text-[var(--ydc-text-secondary)] border border-[var(--ydc-border)] group-hover:border-teal-500/40 dark:group-hover:border-[#14b8a6]/40 group-hover:text-[var(--ydc-accent-text)]'
                          }`}
                        >
                          {renderRouteIcon(route.id, 'w-4 h-4 shrink-0')}
                        </span>
                        {!collapsed ? (
                          <>
                            <span className="flex-1 truncate whitespace-nowrap text-start">{label}</span>
                            {route.id === 'lab' ? (
                              <span className="text-[11px] font-mono-tabular px-1.5 py-0.5 rounded-md bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-muted)] shrink-0">
                                {labTools.length}
                              </span>
                            ) : null}
                          </>
                        ) : null}
                      </button>
                    );
                  })}

                  {group.includeSettings && onNavigatePath ? (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigatePath(session.isAuthenticated ? '/settings/profile' : '/login')
                      }
                      aria-current={isSettingsActive ? 'page' : undefined}
                      title={collapsed ? (isRtl ? 'الإعدادات' : 'Settings') : undefined}
                      className={`relative group w-full min-h-[44px] flex items-center gap-3 px-2.5 py-1.5 rounded-xl text-[13.5px] transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] ${
                        isSettingsActive ? activeItemClasses : inactiveItemClasses
                      } ${collapsed ? 'justify-center px-0' : 'justify-start'}`}
                    >
                      {isSettingsActive ? (
                        <motion.span
                          layoutId={shouldReduceMotion ? undefined : 'ydc-sidebar-active-bar'}
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute start-0 top-2.5 bottom-2.5 w-1 rounded-full bg-gradient-to-b from-[#2dd4bf] to-[#d97706]"
                          aria-hidden="true"
                        />
                      ) : null}

                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-[background-color,border-color,color,box-shadow] duration-150 ${
                          isSettingsActive
                            ? 'bg-teal-500/15 dark:bg-[#14b8a6]/22 text-[#0f766e] dark:text-[#5eead4] border border-teal-500/40 dark:border-[#14b8a6]/45'
                            : 'bg-[var(--ydc-surface-muted)]/80 text-[var(--ydc-text-secondary)] border border-[var(--ydc-border)] group-hover:border-teal-500/40 dark:group-hover:border-[#14b8a6]/40 group-hover:text-[var(--ydc-accent-text)]'
                        }`}
                      >
                        <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </span>
                      {!collapsed ? (
                        <span className="truncate whitespace-nowrap">
                          {isRtl ? 'الإعدادات' : 'Settings'}
                        </span>
                      ) : null}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>

      {!collapsed ? (
        <div className="p-3 border-t border-[var(--ydc-sidebar-border)] space-y-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full min-h-[38px] flex items-center justify-center gap-2 rounded-xl ydc-glass-control dark:bg-[#141b2d]/90 hover:border-[var(--ydc-border-strong)] px-3 py-2 text-xs font-semibold text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-[#0f766e] shrink-0" aria-hidden="true" />
                <span>{isRtl ? 'الوضع الداكن' : 'Dark Mode'}</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span>{isRtl ? 'الوضع الفاتح' : 'Light Mode'}</span>
              </>
            )}
          </button>

          {onNavigatePath ? (
            session.isAuthenticated && session.user ? (
              <button
                type="button"
                onClick={() => onNavigatePath('/settings/profile')}
                className="w-full flex items-center justify-between gap-2 rounded-xl ydc-glass-control dark:bg-[#141b2d]/90 hover:border-[var(--ydc-border-strong)] px-3 py-2.5 text-start transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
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
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigatePath('/register')}
                  className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl ydc-cta-gradient px-2.5 py-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isRtl ? 'إنشاء حساب' : 'Sign Up'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigatePath('/login')}
                  className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl ydc-glass-control dark:bg-[#141b2d] dark:hover:bg-[#19233e] hover:border-[var(--ydc-border-strong)] px-2.5 py-2 text-xs font-semibold text-[var(--ydc-text)] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
                >
                  <LogIn className="w-3.5 h-3.5 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
                  <span>{isRtl ? 'دخول' : 'Sign In'}</span>
                </button>
              </div>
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
