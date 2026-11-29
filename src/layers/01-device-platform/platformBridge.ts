import type { TextDirection, ThemeMode } from '../08-domain';

export const safeStorage = {
  getItem(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore quota or privacy mode restrictions
    }
  },
  removeItem(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  },
};

export function applyThemeAndDirectionToDom(theme: ThemeMode, dir: TextDirection): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('dir', dir);
  root.setAttribute('lang', dir === 'rtl' ? 'ar' : 'en');
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function getInitialTheme(): ThemeMode {
  const stored = safeStorage.getItem('ydc_theme_v1');
  return stored === 'dark' ? 'dark' : 'light';
}

export function getInitialDirection(): TextDirection {
  const stored = safeStorage.getItem('ydc_dir_v1');
  return stored === 'ltr' ? 'ltr' : 'rtl';
}
