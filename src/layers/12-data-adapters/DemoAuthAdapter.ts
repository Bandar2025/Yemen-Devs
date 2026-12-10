// ==============================================================================
// Yemen Developers Community — Demo Auth & Profile Adapter (Layer 12)
// For unit tests and pure browser demo fallback without Express/Supabase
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
import { DEMO_COMMUNITY_SNAPSHOT } from './demoSeedData';

const DEFAULT_DEMO_USER: UserSession = {
  id: 'demo-user-1',
  email: 'demo@yemendevs.org',
  username: 'yemeni_dev',
  displayName: 'مهندس يمني تجريبي',
  avatarUrl: null,
  isAdmin: true,
  emailVerified: true,
};

const DEFAULT_DEMO_PROFILE: UserProfile = {
  id: 'demo-user-1',
  username: 'yemeni_dev',
  displayName: 'مهندس يمني تجريبي',
  email: 'demo@yemendevs.org',
  avatarUrl: null,
  bio: 'مطور برمجيات ومعماري أنظمة يعمل في بيئة المعاينة المحلية (Demo Mode).',
  location: 'صنعاء، اليمن',
  website: 'https://yemendevs.org',
  githubUrl: 'https://github.com/yemendevs',
  linkedinUrl: 'https://linkedin.com/company/yemendevs',
  isPublic: true,
  isAdmin: true,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
};

export class DemoAuthAdapter implements IAuthContract {
  private currentUser: UserSession | null = null;
  private verified = true;

  async register(data: {
    email: string;
    password: string;
    username: string;
    displayName: string;
  }): Promise<RegisterResult> {
    this.verified = false;
    const registeredUser: UserSession = {
      id: 'demo-registered-1',
      email: data.email,
      username: data.username,
      displayName: data.displayName,
      avatarUrl: null,
      isAdmin: false,
      emailVerified: false,
    };
    this.currentUser = registeredUser;
    return {
      user: registeredUser,
      requiresEmailVerification: true,
      demoVerificationToken: 'demo-verify-token',
    };
  }

  async login(data: { email: string; password: string }): Promise<AuthSessionResult> {
    if (!this.verified && this.currentUser && this.currentUser.email === data.email) {
      throw new Error('بيانات الدخول غير صحيحة');
    }
    const user: UserSession = this.currentUser ?? {
      ...DEFAULT_DEMO_USER,
      email: data.email,
    };
    this.currentUser = user;
    return { user };
  }

  async refreshSession(): Promise<RefreshSessionResult> {
    return { refreshed: Boolean(this.currentUser) };
  }

  async getCurrentUser(): Promise<UserSession | null> {
    return this.currentUser;
  }

  async logout(): Promise<void> {
    this.currentUser = null;
  }

  async requestPasswordReset(_email: string): Promise<{ message: string; demoResetToken?: string }> {
    return {
      message: 'إذا كان البريد مسجلاً لدينا، فستصلك رسالة لإعادة تعيين كلمة المرور',
      demoResetToken: 'demo-reset-token',
    };
  }

  async confirmPasswordReset(
    _token: string,
    _newPassword: string,
    _accessToken?: string,
  ): Promise<void> {
    // no-op in demo
  }

  async verifyEmail(_token: string, _type?: 'signup' | 'email'): Promise<VerifyEmailResult> {
    this.verified = true;
    if (this.currentUser) {
      this.currentUser = { ...this.currentUser, emailVerified: true };
    }
    return { verified: true, user: this.currentUser ?? undefined };
  }

  async resendVerification(_email: string): Promise<{ message: string }> {
    return {
      message: 'إذا كان الحساب غير مفعّل بعد، فسيتم إرسال رابط التأكيد إلى بريدك الإلكتروني.',
    };
  }

  async establishSessionFromTokens(
    _accessToken: string,
    _refreshToken?: string,
  ): Promise<AuthSessionResult> {
    const user = this.currentUser ?? DEFAULT_DEMO_USER;
    this.currentUser = user;
    return { user };
  }

  async getGoogleAuthUrl(redirectTo: string): Promise<string> {
    return `${redirectTo}?code=demo_google_oauth_code`;
  }

  async getGitHubAuthUrl(redirectTo: string): Promise<string> {
    return `${redirectTo}?code=demo_github_oauth_code`;
  }

  async changePassword(): Promise<void> {
    // no-op in demo
  }

  async changeEmail(newEmail: string): Promise<{ pendingConfirmation: boolean }> {
    if (this.currentUser) {
      this.currentUser = { ...this.currentUser, email: newEmail };
    }
    return { pendingConfirmation: true };
  }

  async listActiveSessions(): Promise<readonly ActiveSessionItem[]> {
    if (!this.currentUser) return [];
    return [
      {
        id: 'demo-sess-1',
        deviceLabel: 'Demo Browser Session',
        ipMasked: '127.0.0.x',
        lastActiveAt: new Date().toISOString(),
        isCurrent: true,
      },
    ];
  }

  async revokeSession(): Promise<void> {
    // no-op in demo
  }

  async softDeleteAccount(): Promise<void> {
    this.currentUser = null;
  }
}

export class DemoProfileRepository implements IProfileRepository {
  private profile: UserProfile = { ...DEFAULT_DEMO_PROFILE };

  async getByUsername(username: string): Promise<UserProfile | null> {
    if (username.toLowerCase() === 'private_dev') {
      return null;
    }
    if (username.toLowerCase() === this.profile.username.toLowerCase()) {
      return this.profile;
    }
    const found = DEMO_COMMUNITY_SNAPSHOT.members.find(
      (m) => m.handle.toLowerCase() === username.toLowerCase(),
    );
    if (!found) return null;
    return {
      id: found.id,
      username: found.handle,
      displayName: found.nameAr,
      email: '',
      bio: found.bioAr,
      location: found.cityAr,
      isPublic: true,
      isAdmin: false,
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z',
    };
  }

  async getById(userId: string): Promise<UserProfile | null> {
    if (userId === this.profile.id) return this.profile;
    const found = DEMO_COMMUNITY_SNAPSHOT.members.find((m) => m.id === userId);
    if (!found) return null;
    return {
      id: found.id,
      username: found.handle,
      displayName: found.nameAr,
      email: '',
      bio: found.bioAr,
      location: found.cityAr,
      isPublic: true,
      isAdmin: false,
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z',
    };
  }

  async searchProfiles(query: string, limit = 8): Promise<readonly UserProfile[]> {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const results: UserProfile[] = [];
    if (
      this.profile.isPublic &&
      (this.profile.displayName.toLowerCase().includes(needle) ||
        this.profile.username.toLowerCase().includes(needle))
    ) {
      results.push({ ...this.profile, email: '' });
    }
    for (const m of DEMO_COMMUNITY_SNAPSHOT.members) {
      if (results.length >= limit) break;
      if (
        m.nameAr.toLowerCase().includes(needle) ||
        m.nameEn.toLowerCase().includes(needle) ||
        m.handle.toLowerCase().includes(needle)
      ) {
        results.push({
          id: m.id,
          username: m.handle,
          displayName: m.nameAr,
          email: '',
          bio: m.bioAr,
          location: m.cityAr,
          isPublic: true,
          isAdmin: false,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        });
      }
    }
    return results.slice(0, limit);
  }

  async updateProfile(_userId: string, data: ProfileUpdatePayload): Promise<UserProfile> {
    this.profile = { ...this.profile, ...data, updatedAt: new Date().toISOString() };
    return this.profile;
  }

  async uploadAvatarBinary(
    _userId: string,
    _payload: AvatarBinaryPayload,
  ): Promise<{ avatarUrl: string; signedUrl: string }> {
    return { avatarUrl: 'demo/avatar.webp', signedUrl: '' };
  }
}
