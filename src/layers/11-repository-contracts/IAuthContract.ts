// ==============================================================================
// Yemen Developers Community — IAuthContract (Layer 11)
// ==============================================================================

import type { ActiveSessionItem, UserSession } from '../08-domain';

export interface AuthSessionResult {
  readonly user: UserSession;
  readonly accessToken?: string;
  readonly refreshToken?: string;
}

export interface RegisterResult {
  readonly user: UserSession;
  readonly requiresEmailVerification: boolean;
  readonly demoVerificationToken?: string;
  readonly accessToken?: string;
  readonly refreshToken?: string;
}

export interface RefreshSessionResult {
  readonly refreshed: boolean;
  readonly accessToken?: string;
  readonly refreshToken?: string;
}

export interface OAuthPkceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface VerifyEmailResult {
  readonly verified: boolean;
  readonly user?: UserSession;
  readonly accessToken?: string;
  readonly refreshToken?: string;
}

export interface IAuthContract {
  register(data: {
    email: string;
    password: string;
    username: string;
    displayName: string;
    appUrl?: string;
  }): Promise<RegisterResult>;
  login(data: { email: string; password: string }): Promise<AuthSessionResult>;
  refreshSession(refreshToken?: string): Promise<RefreshSessionResult>;
  getCurrentUser(accessToken?: string): Promise<UserSession | null>;
  logout(accessToken?: string): Promise<void>;
  requestPasswordReset(
    email: string,
    appUrl?: string,
  ): Promise<{ message: string; demoResetToken?: string }>;
  confirmPasswordReset(
    token: string,
    newPassword: string,
    accessToken?: string,
  ): Promise<void>;
  verifyEmail(token: string, type?: 'signup' | 'email'): Promise<VerifyEmailResult>;
  resendVerification?(email: string, appUrl?: string): Promise<{ message: string }>;
  establishSessionFromTokens?(
    accessToken: string,
    refreshToken?: string,
  ): Promise<AuthSessionResult>;
  completeOAuthHandoff?(handoffToken: string): Promise<AuthSessionResult>;
  getGoogleAuthUrl?(redirectTo: string, pkceStorage?: OAuthPkceStorage): Promise<string>;
  getGitHubAuthUrl?(redirectTo: string, pkceStorage?: OAuthPkceStorage): Promise<string>;
  exchangeOAuthCode?(code: string, pkceStorage?: OAuthPkceStorage): Promise<AuthSessionResult>;
  changePassword?(
    currentPassword: string,
    newPassword: string,
    accessToken?: string,
  ): Promise<void>;
  changeEmail?(
    newEmail: string,
    accessToken?: string,
  ): Promise<{ pendingConfirmation: boolean }>;
  listActiveSessions?(accessToken?: string): Promise<readonly ActiveSessionItem[]>;
  revokeSession?(sessionId: string, accessToken?: string): Promise<void>;
  softDeleteAccount?(accessToken?: string): Promise<void>;
}
