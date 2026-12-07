// ==============================================================================
// Yemen Developers Community — Domain Types & Pure Helpers: User, Profile, Session
// ==============================================================================

import type { UserRole } from './admin';

export interface UserSession {
  readonly id: string;
  readonly email: string;
  readonly username: string;
  readonly displayName: string;
  readonly avatarUrl?: string | null;
  readonly isAdmin: boolean;
  readonly role?: UserRole;
  readonly emailVerified?: boolean;
}

export interface UserProfile {
  readonly id: string;
  readonly username: string;
  readonly displayName: string;
  readonly email: string;
  readonly avatarUrl?: string | null;
  readonly bio?: string | null;
  readonly location?: string | null;
  readonly website?: string | null;
  readonly githubUrl?: string | null;
  readonly linkedinUrl?: string | null;
  readonly isPublic: boolean;
  readonly isAdmin: boolean;
  readonly role?: UserRole;
  readonly suspendedUntil?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SessionState {
  readonly isAuthenticated: boolean;
  readonly user: UserSession | null;
  readonly loading: boolean;
}

export interface ActiveSessionItem {
  readonly id: string;
  readonly deviceLabel: string;
  readonly ipMasked: string;
  readonly lastActiveAt: string;
  readonly isCurrent: boolean;
}

export interface BioDraft {
  readonly bio: string;
  readonly updatedAt: string;
}

export interface ProfileUpdatePayload {
  readonly displayName?: string;
  readonly bio?: string | null;
  readonly location?: string | null;
  readonly website?: string | null;
  readonly githubUrl?: string | null;
  readonly linkedinUrl?: string | null;
  readonly isPublic?: boolean;
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_]{3,30}$/.test(username);
}

export function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
