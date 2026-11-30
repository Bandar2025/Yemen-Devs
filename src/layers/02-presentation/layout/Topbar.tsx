import React, { useEffect, useRef, useState } from 'react';
import { Globe, LogIn, Moon, Search, Sun, X } from 'lucide-react';
import { AuthorAvatar, BrandMark } from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import type { RouteId, RouteMeta } from '../../08-domain';

interface TopbarProps {
  readonly currentRoute: RouteMeta;
  readonly standaloneLabel?: {
    readonly labelAr: string;
    readonly labelEn: string;
    readonly descriptionAr: string;
    readonly descriptionEn: string;
  } | null;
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

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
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
        if (window.innerWidth < 640) {
          setMobileSearchOpen(true);
          window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
        } else {
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showMobileSearchRow = mobileSearchOpen || globalSearch.length > 0;

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[var(--ydc-surface)]/92 backdrop-blur-md border-b border-[var(--ydc-border)] px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-4">
      {showMobileSearchRow ? (
        <div className="sm:hidden flex-1 flex items-center gap-2 ydc-route-enter">
          <div className="relative flex-1 flex items-center">
            <Search
              className="w-4 h-4 text-[var(--ydc-text-muted)] absolute start-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={mobileSearchInputRef}
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder={
                isRtl
                  ? 'ابحث في المنشورات، المشاريع، الأدوات...'
                  : 'Search posts, projects, tools...'
              }
              aria-label={isRtl ? 'بحث في المنصة' : 'Search platform'}
              className="w-full min-h-[40px] rounded-xl bg-[var(--ydc-bg)] border border-[var(--ydc-border)] ps-9 pe-9 py-1.5 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] focus:bg-[var(--ydc-surface)] focus:border-[var(--ydc-accent)] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
                className="absolute end-1.5 min-w-[32px] min-h-[32px] inline-flex items-center justify-center text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => {
              setGlobalSearch('');
              setMobileSearchOpen(false);
            }}
            aria-label={isRtl ? 'إغلاق البحث' : 'Close search'}
            className="min-h-[40px] px-2.5 rounded-xl text-xs font-semibold text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] cursor-pointer whitespace-nowrap shrink-0"
          >
            {isRtl ? 'إلغاء' : 'Cancel'}
          </button>
        </div>
      ) : null}

      <div className={`${showMobileSearchRow ? 'hidden sm:flex' : 'flex'} items-center gap-3 min-w-0`}>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label={isRtl ? 'الرئيسية — Yemen Devs' : 'Home — Yemen Devs'}
          className="md:hidden inline-flex items-center justify-center shrink-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
        >
          <BrandMark size="sm" />
        </button>
        <div className="min-w-0 text-start">
          <h1 className="text-sm sm:text-base font-bold text-[var(--ydc-text)] truncate whitespace-nowrap leading-snug">
            {isRtl ? headerMeta.labelAr : headerMeta.labelEn}
          </h1>
          <p className="hidden lg:block text-xs text-[var(--ydc-text-muted)] truncate">
            {isRtl ? headerMeta.descriptionAr : headerMeta.descriptionEn}
          </p>
        </div>
      </div>

      <div className="flex-1 max-w-md hidden sm:block">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-[var(--ydc-text-muted)] absolute start-3.5 pointer-events-none"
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
            className="w-full min-h-[40px] rounded-xl bg-[var(--ydc-bg)] border border-[var(--ydc-border)] ps-10 pe-12 py-1.5 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] transition-[background-color,border-color] duration-150 focus:bg-[var(--ydc-surface)] focus:border-[var(--ydc-accent)] focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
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
            <kbd className="hidden lg:inline-flex items-center justify-center absolute end-2.5 px-1.5 py-0.5 text-[10px] font-mono-tabular text-[var(--ydc-text-muted)] bg-[var(--ydc-surface)] border border-[var(--ydc-border)] rounded-md">
              /
            </kbd>
          )}
        </div>
      </div>

      <div className={`${showMobileSearchRow ? 'hidden sm:flex' : 'flex'} items-center gap-1.5 sm:gap-2 shrink-0`}>
        <button
          type="button"
          onClick={() => {
            setMobileSearchOpen(true);
            window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
          }}
          aria-label={isRtl ? 'فتح البحث' : 'Open search'}
          className="sm:hidden min-h-[40px] min-w-[40px] rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:border-[var(--ydc-border-strong)] hover:bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-secondary)] inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={toggleDirection}
          aria-label={isRtl ? 'التبديل إلى الإنجليزية LTR' : 'Switch to Arabic RTL'}
          title={isRtl ? 'LTR Preview' : 'RTL عربي'}
          className="min-h-[40px] min-w-[40px] px-2.5 sm:px-3 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:border-[var(--ydc-border-strong)] hover:bg-[var(--ydc-surface-muted)] text-xs font-semibold text-[var(--ydc-text-secondary)] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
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
          className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:border-[var(--ydc-border-strong)] hover:bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-secondary)] inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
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
              className="min-h-[40px] ps-1.5 pe-2.5 sm:pe-3 rounded-xl border border-[var(--ydc-accent)]/40 bg-[var(--ydc-accent-soft)] hover:border-[var(--ydc-accent)] text-xs font-semibold text-[var(--ydc-text)] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <AuthorAvatar name={session.user.displayName} size="sm" accent />
              <span className="hidden lg:inline">{session.user.displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigatePath('/login')}
              aria-label={isRtl ? 'تسجيل الدخول' : 'Sign In'}
              className="min-h-[40px] px-3 sm:px-4 rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] hover:bg-[var(--ydc-primary-hover)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-xs transition-colors"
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
            className="min-h-[40px] ps-1.5 pe-3 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:bg-[var(--ydc-surface-muted)] text-xs font-semibold text-[var(--ydc-text)] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <AuthorAvatar
              name={
                previewMember
                  ? isRtl
                    ? previewMember.nameAr
                    : previewMember.nameEn
                  : 'YD'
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
