import React, { useEffect, useRef } from 'react';
import { Globe, LogIn, Moon, Search, Sun, TerminalSquare, X } from 'lucide-react';
import { AuthorAvatar } from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import type { RouteId, RouteMeta } from '../../08-domain';

interface TopbarProps {
  readonly currentRoute: RouteMeta;
  readonly standaloneLabel?: { readonly labelAr: string; readonly labelEn: string; readonly descriptionAr: string; readonly descriptionEn: string } | null;
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  currentRoute,
  standaloneLabel,
  onNavigate,
  onNavigatePath,
}) => {
  const {
    isRtl,
    theme,
    toggleTheme,
    toggleDirection,
    globalSearch,
    setGlobalSearch,
    membersById,
    accessBoundary,
  } = useCommunityState();
  const { session } = useAuth();

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const previewMember = membersById.get(accessBoundary.previewProfileId);
  const headerMeta = standaloneLabel ?? currentRoute;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-30 h-14 md:h-16 bg-[var(--ydc-surface)]/95 backdrop-blur-md border-b border-[var(--ydc-border)] px-3.5 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="md:hidden flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] shrink-0 cursor-pointer"
          aria-label={isRtl ? 'الرئيسية' : 'Home'}
        >
          <TerminalSquare className="w-4 h-4" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-[var(--ydc-text)] truncate">
            {isRtl ? headerMeta.labelAr : headerMeta.labelEn}
          </h1>
          <p className="hidden lg:block text-[11px] text-[var(--ydc-text-muted)] truncate">
            {isRtl ? headerMeta.descriptionAr : headerMeta.descriptionEn}
          </p>
        </div>
      </div>

      <div className="flex-1 max-w-md hidden sm:block">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-[var(--ydc-text-muted)] absolute start-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder={
              isRtl
                ? 'ابحث في المنشورات، المشاريع، الأدوات، الأعضاء...'
                : 'Search posts, projects, tools, members...'
            }
            aria-label={isRtl ? 'بحث في المنصة' : 'Search platform'}
            className="w-full min-h-[40px] rounded-xl bg-[var(--ydc-bg)] border border-[var(--ydc-border)] ps-9 pe-12 py-1.5 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] transition-colors focus:bg-[var(--ydc-surface)] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
          />
          {globalSearch ? (
            <button
              type="button"
              onClick={() => setGlobalSearch('')}
              aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
              className="absolute end-2.5 p-1 text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="hidden lg:inline-flex items-center justify-center absolute end-2.5 px-1.5 py-0.5 text-[10px] font-mono-tabular text-[var(--ydc-text-muted)] bg-[var(--ydc-surface)] border border-[var(--ydc-border)] rounded">
              /
            </kbd>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleDirection}
          aria-label={isRtl ? 'التبديل إلى الإنجليزية LTR' : 'Switch to Arabic RTL'}
          title={isRtl ? 'LTR Preview' : 'RTL عربي'}
          className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:bg-[var(--ydc-surface-muted)] text-xs font-medium text-[var(--ydc-text-secondary)] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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
          className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-secondary)] inline-flex items-center justify-center cursor-pointer"
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Sun className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        {onNavigatePath ? (
          session.isAuthenticated && session.user ? (
            <button
              type="button"
              onClick={() => onNavigatePath('/settings/profile')}
              aria-label={isRtl ? 'إعدادات الملف الشخصي' : 'Profile Settings'}
              className="min-h-[40px] ps-1.5 pe-2.5 rounded-xl border border-[var(--ydc-accent)]/40 bg-[var(--ydc-accent)]/10 hover:bg-[var(--ydc-accent)]/20 text-xs font-medium text-[var(--ydc-text)] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <AuthorAvatar name={session.user.displayName} size="sm" accent />
              <span className="hidden lg:inline">{session.user.displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigatePath('/login')}
              aria-label={isRtl ? 'تسجيل الدخول' : 'Sign In'}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] hover:opacity-90 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{isRtl ? 'تسجيل الدخول' : 'Sign In'}</span>
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label={isRtl ? 'الملف الشخصي التجريبي' : 'Demo Profile'}
            className="min-h-[40px] ps-1.5 pe-2.5 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:bg-[var(--ydc-surface-muted)] text-xs font-medium text-[var(--ydc-text)] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <AuthorAvatar
              name={
                previewMember
                  ? isRtl
                    ? previewMember.nameAr
                    : previewMember.nameEn
                  : 'YDC'
              }
              size="sm"
              accent
            />
            <span className="hidden lg:inline">
              {previewMember ? (isRtl ? previewMember.nameAr : previewMember.nameEn) : 'Demo'}
            </span>
          </button>
        )}
      </div>
    </header>
  );
};
