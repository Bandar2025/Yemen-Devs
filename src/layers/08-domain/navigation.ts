export type TextDirection = 'rtl' | 'ltr';
export type ThemeMode = 'light' | 'dark';
export type DataOrigin = 'demo-seed' | 'local-session' | 'supabase-session';

export type RouteId =
  | 'home'
  | 'discussions'
  | 'qa'
  | 'projects'
  | 'tools'
  | 'lab'
  | 'ai-updates'
  | 'ai-mentor'
  | 'groups'
  | 'learning'
  | 'stacks'
  | 'members'
  | 'profile';

export interface RouteMeta {
  readonly id: RouteId;
  readonly path: string;
  readonly labelAr: string;
  readonly labelEn: string;
  readonly descriptionAr: string;
  readonly descriptionEn: string;
  readonly primaryMobileTab?: boolean;
}
