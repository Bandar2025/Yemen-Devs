// ==============================================================================
// Yemen Developers Community — Client Auth & Profile Adapter (Layer 12)
// Calls Express BFF API endpoints (/api/auth/*, /api/profile/*)
// Never handles or stores JWTs directly (HttpOnly cookies managed by Express).
// ==============================================================================

import type {
  ActiveSessionItem,
  ProfileUpdatePayload,
  UserProfile,
  UserSession,
} from '../08-domain';
import type {
  AuthSessionResult,
  AvatarBinaryPayload,
  IAuthContract,
  IProfileRepository,
  RefreshSessionResult,
  RegisterResult,
  VerifyEmailResult,
} from '../11-repository-contracts';

export class AuthApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  let json: { ok?: boolean; data?: T; error?: string; message?: string };
  try {
    json = (await res.json()) as { ok?: boolean; data?: T; error?: string; message?: string };
  } catch {
    throw new AuthApiError('استجابة غير صالحة من الخادم', res.status);
  }

  if (!res.ok || !json.ok) {
    throw new AuthApiError(json.error || 'حدث خطأ أثناء الاتصال بالخادم', res.status);
  }
  return (json.data ?? json) as T;
}

export class ClientAuthAdapter implements IAuthContract {
  async register(data: {
    email: string;
    password: string;
    username: string;
    displayName: string;
  }): Promise<RegisterResult> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return parseJsonResponse<RegisterResult>(res);
  }

  async login(data: { email: string; password: string }): Promise<AuthSessionResult> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return parseJsonResponse<AuthSessionResult>(res);
  }

  async refreshSession(): Promise<RefreshSessionResult> {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });
    return parseJsonResponse<RefreshSessionResult>(res);
  }

  async getCurrentUser(): Promise<UserSession | null> {
    const res = await fetch('/api/auth/me', {
      credentials: 'include',
    });
    if (res.status === 401) {
      return null;
    }
    if (!res.ok) {
      throw new AuthApiError('تعذر التحقق من الجلسة', res.status);
    }
    const json = (await res.json()) as { ok?: boolean; data?: UserSession | null };
    return json.ok ? (json.data ?? null) : null;
  }

  async logout(): Promise<void> {
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) {
      throw new AuthApiError('تعذر تسجيل الخروج', res.status);
    }
  }

  async requestPasswordReset(email: string): Promise<{ message: string; demoResetToken?: string }> {
    const res = await fetch('/api/auth/reset-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email }),
    });
    return parseJsonResponse<{ message: string; demoResetToken?: string }>(res);
  }

  async confirmPasswordReset(
    token: string,
    newPassword: string,
    accessToken?: string,
  ): Promise<void> {
    const res = await fetch('/api/auth/reset-confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        token,
        password: newPassword,
        ...(accessToken ? { accessToken } : {}),
      }),
    });
    await parseJsonResponse(res);
  }

  async verifyEmail(token: string, type?: 'signup' | 'email'): Promise<VerifyEmailResult> {
    const res = await fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        token,
        ...(type ? { type } : {}),
      }),
    });
    return parseJsonResponse<VerifyEmailResult>(res);
  }

  async resendVerification(email: string): Promise<{ message: string }> {
    const res = await fetch('/api/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email }),
    });
    return parseJsonResponse<{ message: string }>(res);
  }

  async establishSessionFromTokens(
    accessToken: string,
    refreshToken?: string,
  ): Promise<AuthSessionResult> {
    const res = await fetch('/api/auth/session-exchange', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify({
        accessToken,
        ...(refreshToken ? { refreshToken } : {}),
      }),
    });
    return parseJsonResponse<AuthSessionResult>(res);
  }

  async completeOAuthHandoff(handoffToken: string): Promise<AuthSessionResult> {
    const res = await fetch('/api/auth/oauth-handoff', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify({ handoffToken }),
    });
    return parseJsonResponse<AuthSessionResult>(res);
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const res = await fetch('/api/auth/password', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    await parseJsonResponse(res);
  }

  async changeEmail(newEmail: string): Promise<{ pendingConfirmation: boolean }> {
    const res = await fetch('/api/auth/email', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ newEmail }),
    });
    return parseJsonResponse<{ pendingConfirmation: boolean }>(res);
  }

  async listActiveSessions(): Promise<readonly ActiveSessionItem[]> {
    const res = await fetch('/api/auth/sessions', { credentials: 'include' });
    return parseJsonResponse<readonly ActiveSessionItem[]>(res);
  }

  async revokeSession(sessionId: string): Promise<void> {
    const res = await fetch(`/api/auth/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    await parseJsonResponse(res);
  }

  async softDeleteAccount(): Promise<void> {
    const res = await fetch('/api/auth/account', {
      method: 'DELETE',
      credentials: 'include',
    });
    await parseJsonResponse(res);
  }
}

export class ClientProfileRepository implements IProfileRepository {
  async getByUsername(username: string): Promise<UserProfile | null> {
    const res = await fetch(`/api/profile/${encodeURIComponent(username)}`, {
      credentials: 'include',
    });
    if (res.status === 404) return null;
    return parseJsonResponse<UserProfile>(res);
  }

  async getById(userId: string): Promise<UserProfile | null> {
    const res = await fetch(`/api/profile/id/${encodeURIComponent(userId)}`, {
      credentials: 'include',
    });
    if (res.status === 404) return null;
    return parseJsonResponse<UserProfile>(res);
  }

  async searchProfiles(query: string, limit = 6): Promise<readonly UserProfile[]> {
    const cleaned = query.trim();
    if (!cleaned) return [];
    const params = new URLSearchParams({
      q: cleaned,
      limit: String(limit),
    });
    const res = await fetch(`/api/profiles/search?${params.toString()}`, {
      credentials: 'include',
    });
    if (!res.ok) return [];
    const data = await parseJsonResponse<{ items: readonly UserProfile[] }>(res);
    return data.items ?? [];
  }

  async listPublicProfiles(limit = 24, offset = 0): Promise<readonly UserProfile[]> {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    const res = await fetch(`/api/profiles?${params.toString()}`, {
      credentials: 'include',
    });
    if (!res.ok) return [];
    const data = await parseJsonResponse<{ items: readonly UserProfile[] }>(res);
    return data.items ?? [];
  }

  async updateProfile(_userId: string, data: ProfileUpdatePayload): Promise<UserProfile> {
    const res = await fetch('/api/profile/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return parseJsonResponse<UserProfile>(res);
  }

  async uploadAvatarBinary(
    _userId: string,
    payload: AvatarBinaryPayload,
  ): Promise<{ avatarUrl: string; signedUrl: string }> {
    const formData = new FormData();
    const bufferCopy = new Uint8Array(payload.bytes.byteLength);
    bufferCopy.set(payload.bytes);
    const blob = new Blob([bufferCopy.buffer], { type: payload.mimeType });
    formData.append('avatar', blob, payload.fileName);

    const res = await fetch('/api/profile/avatar', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    return parseJsonResponse<{ avatarUrl: string; signedUrl: string }>(res);
  }
}
