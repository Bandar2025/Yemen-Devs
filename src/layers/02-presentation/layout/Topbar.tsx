import React from 'react';
import { Globe, Moon, Search, Sun, TerminalSquare, User, X } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import type { RouteId, RouteMeta } from '../../08-domain';

interface TopbarProps {
  readonly currentRoute: RouteMeta;
  readonly onNavigate: (id: RouteId) => void;
}

export const Topbar: React.FC<TopbarProps> = ({ currentRoute, onNavigate }) => {
  const {
    isRtl,
    theme,
    toggleTheme,
    toggleDirection,
    globalSearch,
    setGlobalSearch,
  } = useCommunityState();

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[var(--ydc-surface)] border-b border-[var(--ydc-border)] px-3 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] shrink-0 cursor-pointer"
          aria-label={isRtl ? 'الرئيسية' : 'Home'}
        >
          <TerminalSquare className="w-4 h-4" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-semibold text-[var(--ydc-text)] truncate">
            {isRtl ? currentRoute.labelAr : currentRoute.labelEn}
          </h1>
        </div>
      </div>

      <div className="flex-1 max-w-md hidden sm:block">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-[var(--ydc-text-muted)] absolute start-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder={
              isRtl
                ? 'ابحث في المنشورات، المشاريع، الأدوات، الأعضاء...'
                : 'Search posts, projects, tools, members...'
            }
            aria-label={isRtl ? 'بحث في المنصة' : 'Search platform'}
            className="w-full min-h-[38px] rounded-lg bg-[var(--ydc-bg)] border border-[var(--ydc-border)] ps-9 pe-8 py-1.5 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
          />
          {globalSearch ? (
            <button
              type="button"
              onClick={() => setGlobalSearch('')}
              aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
              className="absolute end-2 p-1 text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleDirection}
          aria-label={isRtl ? 'التبديل إلى الإنجليزية LTR' : 'Switch to Arabic RTL'}
          title={isRtl ? 'LTR Preview' : 'RTL عربي'}
          className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:bg-[var(--ydc-surface-muted)] text-xs font-medium text-[var(--ydc-text-secondary)] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="font-mono-tabular">{isRtl ? 'EN' : 'عربي'}</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            theme === 'light'
              ? isRtl
                ? 'تفعيل الوضع الداكن'
                : 'Enable dark mode'
              : isRtl
                ? 'تفعيل الوضع الفاتح'
                : 'Enable light mode'
          }
          className="min-h-[40px] min-w-[40px] rounded-lg border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-secondary)] inline-flex items-center justify-center cursor-pointer"
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Sun className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          aria-label={isRtl ? 'الملف الشخصي التجريبي' : 'Demo Profile'}
          className="min-h-[40px] px-2.5 rounded-lg border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:bg-[var(--ydc-surface-muted)] text-xs font-medium text-[var(--ydc-text)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <User className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline">{isRtl ? 'معاينة الملف' : 'Demo Profile'}</span>
        </button>
      </div>
    </header>
  );
};
