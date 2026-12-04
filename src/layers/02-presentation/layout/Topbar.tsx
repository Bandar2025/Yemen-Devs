import React, { useEffect, useState } from 'react';
import { Globe, LogIn, Moon, Plus, Search, Sun } from 'lucide-react';
import { AuthorAvatar, BrandMark } from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import type { RouteId, RouteMeta } from '../../08-domain';
import { CommandPaletteModal } from './CommandPaletteModal';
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
    globalSearch,
    membersById,
    accessBoundary,
  } = useCommunityState();
  const { session } = useAuth();

  const [paletteOpen, setPaletteOpen] = useState(false);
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

      if (isPaletteShortcut || isSlashShortcut) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 h-14 sm:h-16 ydc-topbar-glass px-3.5 sm:px-6 flex items-center justify-between gap-2.5 sm:gap-4">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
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

        {/* Unified Glass Search Trigger opening Command Palette (Ctrl+K or /) */}
        <div className="flex-1 max-w-md hidden sm:block">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label={isRtl ? 'فتح البحث الشامل ولوحة الأوامر' : 'Open global search & command palette'}
            className="w-full min-h-[40px] rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] hover:shadow-[var(--ydc-glow-accent)] px-3.5 py-1.5 flex items-center justify-between gap-2 text-start transition-[border-color,box-shadow] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
          >
            <span className="flex items-center gap-2 min-w-0 text-xs sm:text-sm text-[var(--ydc-text-muted)]">
              <Search className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {globalSearch
                  ? globalSearch
                  : isRtl
                    ? 'بحث سريع في المنصة والأوامر...'
                    : 'Quick search & commands...'}
              </span>
            </span>
            <kbd
              dir="ltr"
              className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono-tabular text-[var(--ydc-text-muted)] bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] rounded-md shrink-0"
            >
              Ctrl+K
            </kbd>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label={isRtl ? 'فتح البحث' : 'Open search'}
            className="sm:hidden min-h-[40px] min-w-[40px] rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-[var(--ydc-text-secondary)] inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          {onCreateNew ? (
            <button
              type="button"
              onClick={onCreateNew}
              aria-label={isRtl ? 'إضافة جديد' : 'Create new'}
              className="hidden sm:inline-flex min-h-[40px] px-3.5 rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] hover:bg-[var(--ydc-primary-hover)] hover:shadow-[var(--ydc-glow-accent)] border border-[var(--ydc-accent)]/35 text-xs font-bold items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-[background-color,box-shadow] duration-150"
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
            className="min-h-[40px] min-w-[40px] px-2.5 sm:px-3 rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-xs font-semibold text-[var(--ydc-text-secondary)] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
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
            className="min-h-[40px] min-w-[40px] rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-[var(--ydc-text-secondary)] inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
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
                className="min-h-[40px] px-3 sm:px-3.5 rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-[var(--ydc-text)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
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
              className="min-h-[40px] ps-1.5 pe-3 rounded-xl ydc-glass-control hover:border-[var(--ydc-border-strong)] text-xs font-semibold text-[var(--ydc-text)] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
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

      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={onNavigate}
      />
    </>
  );
};
