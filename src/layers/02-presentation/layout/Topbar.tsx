import React, { useEffect, useRef, useState } from 'react';
import { Globe, LogIn, Moon, Plus, Search, Sun, X } from 'lucide-react';
import { AuthorAvatar, BrandMark } from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import type { RouteId, RouteMeta } from '../../08-domain';
import { CommandPaletteModal } from './CommandPaletteModal';
import { GlobalSearchCombobox } from './GlobalSearchCombobox';
import { NotificationCenter } from './NotificationCenter';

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
  readonly onCreateNew?: () => void;
  readonly notificationsOpenSignal?: number;
}

export const Topbar: React.FC<TopbarProps> = ({
  currentRoute,
  standaloneLabel,
  onNavigate,
  onNavigatePath,
  onCreateNew,
  notificationsOpenSignal = 0,
}) => {
  const {
    isRtl,
    theme,
    toggleTheme,
    toggleDirection,
    membersById,
    accessBoundary,
  } = useCommunityState();
  const { session } = useAuth();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const desktopSearchInputRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const previewMember = membersById.get(accessBoundary.previewProfileId);
  const headerMeta = standaloneLabel ?? currentRoute;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isPaletteShortcut = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      const activeTag = document.activeElement?.tagName;
      const isSlashShortcut =
        e.key === '/' &&
        activeTag !== 'INPUT' &&
        activeTag !== 'TEXTAREA' &&
        activeTag !== 'SELECT';

      if (isPaletteShortcut) {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (isSlashShortcut) {
        e.preventDefault();
        if (window.innerWidth >= 640 && desktopSearchInputRef.current) {
          desktopSearchInputRef.current.focus();
        } else {
          setMobileSearchOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!mobileSearchOpen) return;
    const timer = window.setTimeout(() => {
      mobileSearchInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [mobileSearchOpen]);

  return (
    <>
      <header className="sticky top-0 z-30 h-[52px] sm:h-16 ydc-topbar-glass px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label={isRtl ? 'الرئيسية — Yemen Devs' : 'Home — Yemen Devs'}
            className="inline-flex items-center gap-2 shrink-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
          >
            <BrandMark size="sm" className="w-8 h-8 sm:w-9 sm:h-9" />
            <span
              dir="ltr"
              className="ydc-font-display font-extrabold text-[15px] sm:text-base tracking-tight text-[var(--ydc-text)] whitespace-nowrap"
            >
              Yemen{' '}
              <span className="bg-gradient-to-r from-[#14b8a6] via-[#2dd4bf] to-[#f59e0b] bg-clip-text text-transparent">
                Devs
              </span>
            </span>
          </button>

          <span
            aria-hidden="true"
            className="hidden sm:inline text-[var(--ydc-text-muted)] text-sm shrink-0"
          >
            ·
          </span>
          <p className="hidden sm:block text-sm font-semibold text-[var(--ydc-text-secondary)] truncate whitespace-nowrap leading-snug">
            {isRtl ? headerMeta.labelAr : headerMeta.labelEn}
          </p>
        </div>

        {/* Live Global Search Combobox */}
        <div className="flex-1 max-w-md hidden sm:block">
          <GlobalSearchCombobox
            onNavigate={onNavigate}
            onNavigatePath={onNavigatePath}
            inputRef={desktopSearchInputRef}
          />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label={isRtl ? 'فتح البحث' : 'Open search'}
            aria-expanded={mobileSearchOpen}
            className="sm:hidden min-h-[38px] min-w-[38px] rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-[var(--ydc-text-secondary)] inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            {mobileSearchOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Search className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {onCreateNew ? (
            <button
              type="button"
              onClick={onCreateNew}
              aria-label={isRtl ? 'إضافة جديد' : 'Create new'}
              className="hidden sm:inline-flex min-h-[38px] px-3.5 rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] hover:bg-[var(--ydc-primary-hover)] hover:shadow-[var(--ydc-glow-accent)] border border-[var(--ydc-accent)]/35 text-xs font-bold items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-[background-color,box-shadow] duration-150"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isRtl ? 'إضافة جديد' : 'Create'}</span>
            </button>
          ) : null}

          <NotificationCenter
            onNavigate={onNavigate}
            onNavigatePath={onNavigatePath}
            externalOpenSignal={notificationsOpenSignal}
          />

          <button
            type="button"
            onClick={toggleDirection}
            aria-label={isRtl ? 'التبديل إلى الإنجليزية LTR' : 'Switch to Arabic RTL'}
            title={isRtl ? 'LTR Preview' : 'RTL عربي'}
            className="min-h-[38px] sm:min-h-[40px] min-w-[38px] sm:min-w-[40px] px-2 sm:px-3 rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-xs font-semibold text-[var(--ydc-text-secondary)] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{isRtl ? 'EN' : 'عربي'}</span>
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
            className="min-h-[38px] sm:min-h-[40px] min-w-[38px] sm:min-w-[40px] rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-[var(--ydc-text-secondary)] inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 text-amber-300" aria-hidden="true" />
            )}
          </button>

          {onNavigatePath ? (
            session.isAuthenticated && session.user ? (
              <button
                type="button"
                onClick={() => onNavigatePath('/settings/profile')}
                aria-label={isRtl ? 'إعدادات الملف الشخصي' : 'Profile Settings'}
                className="min-h-[38px] sm:min-h-[40px] px-1.5 sm:ps-1.5 sm:pe-3 rounded-xl border border-[var(--ydc-accent)]/40 bg-[var(--ydc-accent-soft)] hover:border-[var(--ydc-accent)] text-xs font-semibold text-[var(--ydc-text)] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <AuthorAvatar name={session.user.displayName} size="sm" accent />
                <span className="hidden lg:inline">{session.user.displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigatePath('/login')}
                aria-label={isRtl ? 'تسجيل الدخول' : 'Sign In'}
                className="min-h-[38px] sm:min-h-[40px] min-w-[38px] sm:min-w-0 px-2.5 sm:px-3.5 rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-[var(--ydc-text)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{isRtl ? 'تسجيل الدخول' : 'Sign In'}</span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label={isRtl ? 'الملف الشخصي التجريبي' : 'Demo Profile'}
              className="min-h-[38px] sm:min-h-[40px] px-1.5 sm:ps-1.5 sm:pe-3 rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-xs font-semibold text-[var(--ydc-text)] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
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

      {mobileSearchOpen ? (
        <div className="sm:hidden sticky top-[52px] z-20 px-3 py-2.5 border-b border-[var(--ydc-border)] bg-[var(--ydc-surface)]/95 backdrop-blur-md">
          <GlobalSearchCombobox
            onNavigate={onNavigate}
            onNavigatePath={onNavigatePath}
            mobileOpen={mobileSearchOpen}
            onCloseMobile={() => setMobileSearchOpen(false)}
            inputRef={mobileSearchInputRef}
          />
        </div>
      ) : null}

      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={onNavigate}
        onNavigatePath={onNavigatePath}
      />
    </>
  );
};
