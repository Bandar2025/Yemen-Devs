// ==============================================================================
// Yemen Developers Community — Server In-Memory Demo Auth/Profile Adapter (Layer 12 Server)
// Used by Express BFF when VITE_APP_MODE === "demo" so all /api/auth/* & /api/profile/*
// routes and HttpOnly cookie sessions run cleanly without connecting to Supabase.
// ==============================================================================

import crypto from 'node:crypto';
import type {
  ActiveSessionItem,
  ProfileUpdatePayload,
  UserProfile,
  UserSession,
} from '../../08-domain';
import { normalizeUsername } from '../../08-domain';
import type {
  AuditEventInput,
  AuthSessionResult,
  AvatarBinaryPayload,
  IAuditLoggerContract,
  IAuthContract,
  IProfileRepository,
  RefreshSessionResult,
  RegisterResult,
} from '../../11-repository-contracts';
import { DEMO_COMMUNITY_SNAPSHOT } from '../demoSeedData';

interface DemoAccountRecord {
  id: string;
  email: string;
  passwordHash: string;
  username: string;
  displayName: string;
  emailVerified: boolean;
  isAdmin: boolean;
  isPublic: boolean;
  bio: string | null;
  location: string | null;
  website: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  avatarUrl: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SessionEntry {
  readonly sessionId: string;
  readonly userId: string;
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly lastActiveAt: string;
}

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(`ydc_demo_salt:${password}`).digest('hex');
}

export class InMemoryDemoAuthAdapter
  implements IAuthContract, IProfileRepository, IAuditLoggerContract
{
  private readonly accounts = new Map<string, DemoAccountRecord>();
  private readonly sessionsByAccess = new Map<string, SessionEntry>();
  private readonly sessionsByRefresh = new Map<string, SessionEntry>();
  private readonly verificationTokens = new Map<string, string>();
  private readonly resetTokens = new Map<string, string>();
  private readonly avatarBuffers = new Map<string, Uint8Array>();
  public readonly auditEvents: AuditEventInput[] = [];

  constructor() {
    const now = '2025-01-01T00:00:00.000Z';
    this.seedAccount({
      id: 'demo-user-1',
      email: 'demo@yemendevs.org',
      passwordHash: hashPassword('YemenDevsDemo2026!'),
      username: 'yemeni_dev',
      displayName: 'مهندس يمني تجريبي',
      emailVerified: true,
      isAdmin: true,
      isPublic: true,
      bio: 'مطور برمجيات ومعماري أنظمة في ملتقى مبرمجي اليمن (Demo Mode).',
      location: 'صنعاء، اليمن',
      website: 'https://yemendevs.org',
      githubUrl: 'https://github.com/yemendevs',
      linkedinUrl: 'https://linkedin.com/company/yemendevs',
      avatarUrl: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    this.seedAccount({
      id: 'demo-private-user',
      email: 'private@yemendevs.org',
      passwordHash: hashPassword('PrivateDev2026!'),
      username: 'private_dev',
      displayName: 'مطور بملف خاص',
      emailVerified: true,
      isAdmin: false,
      isPublic: false,
      bio: 'حساب خاص لا يجب أن يظهر للعامة.',
      location: 'عدن، اليمن',
      website: null,
      githubUrl: null,
      linkedinUrl: null,
      avatarUrl: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    for (const member of DEMO_COMMUNITY_SNAPSHOT.members) {
      if (!this.findAccountByUsername(member.handle)) {
        this.seedAccount({
          id: member.id,
          email: `${member.handle}@yemendevs.org`,
          passwordHash: hashPassword('MemberDemo2026!'),
          username: member.handle,
          displayName: member.nameAr,
          emailVerified: true,
          isAdmin: false,
          isPublic: true,
          bio: member.bioAr,
          location: member.cityAr,
          website: null,
          githubUrl: null,
          linkedinUrl: null,
          avatarUrl: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
  }

  private seedAccount(account: DemoAccountRecord): void {
    this.accounts.set(account.id, account);
  }

  private findAccountByEmail(email: string): DemoAccountRecord | undefined {
    const normalized = email.trim().toLowerCase();
    for (const acc of this.accounts.values()) {
      if (acc.email.toLowerCase() === normalized) return acc;
    }
    return undefined;
  }

  private findAccountByUsername(username: string): DemoAccountRecord | undefined {
    const normalized = username.trim().toLowerCase();
    for (const acc of this.accounts.values()) {
      if (acc.username.toLowerCase() === normalized) return acc;
    }
    return undefined;
  }

  private createSession(userId: string): SessionEntry {
    const entry: SessionEntry = {
      sessionId: `sess_${crypto.randomUUID()}`,
      userId,
      accessToken: `demo_acc_${crypto.randomUUID()}`,
      refreshToken: `demo_ref_${crypto.randomUUID()}`,
      lastActiveAt: new Date().toISOString(),
    };
    this.sessionsByAccess.set(entry.accessToken, entry);
    this.sessionsByRefresh.set(entry.refreshToken, entry);
    return entry;
  }

  private toUserSession(acc: DemoAccountRecord): UserSession {
    return {
      id: acc.id,
      email: acc.email,
      username: acc.username,
      displayName: acc.displayName,
      avatarUrl: acc.avatarUrl,
      isAdmin: acc.isAdmin,
      emailVerified: acc.emailVerified,
    };
  }

  private toUserProfile(acc: DemoAccountRecord, includeEmail: boolean): UserProfile {
    return {
      id: acc.id,
      username: acc.username,
      displayName: acc.displayName,
      email: includeEmail ? acc.email : '',
      avatarUrl: acc.avatarUrl,
      bio: acc.bio,
      location: acc.location,
      website: acc.website,
      githubUrl: acc.githubUrl,
      linkedinUrl: acc.linkedinUrl,
      isPublic: acc.isPublic,
      isAdmin: acc.isAdmin,
      createdAt: acc.createdAt,
      updatedAt: acc.updatedAt,
    };
  }

  async register(data: {
    email: string;
    password: string;
    username: string;
    displayName: string;
  }): Promise<RegisterResult> {
    const username = normalizeUsername(data.username);
    if (this.findAccountByUsername(username)) {
      throw new Error('اسم المستخدم مستخدم بالفعل');
    }
    if (this.findAccountByEmail(data.email)) {
      throw new Error('تعذر إتمام التسجيل بهذا البريد الإلكتروني');
    }

    const now = new Date().toISOString();
    const account: DemoAccountRecord = {
      id: `user_${crypto.randomUUID()}`,
      email: data.email.trim().toLowerCase(),
      passwordHash: hashPassword(data.password),
      username,
      displayName: data.displayName.trim(),
      emailVerified: false,
      isAdmin: false,
      isPublic: true,
      bio: null,
      location: null,
      website: null,
      githubUrl: null,
      linkedinUrl: null,
      avatarUrl: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.accounts.set(account.id, account);

    const token = `verify_${crypto.randomUUID()}`;
    this.verificationTokens.set(token, account.id);

    return {
      user: this.toUserSession(account),
      requiresEmailVerification: true,
      demoVerificationToken: token,
    };
  }

  async login(data: { email: string; password: string }): Promise<AuthSessionResult> {
    const account = this.findAccountByEmail(data.email);
    if (
      !account ||
      account.deletedAt !== null ||
      !account.emailVerified ||
      account.passwordHash !== hashPassword(data.password)
    ) {
      throw new Error('بيانات الدخول غير صحيحة');
    }

    const session = this.createSession(account.id);
    return {
      user: this.toUserSession(account),
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    };
  }

  async refreshSession(refreshToken?: string): Promise<RefreshSessionResult> {
    if (!refreshToken) return { refreshed: false };
    const existing = this.sessionsByRefresh.get(refreshToken);
    if (!existing) return { refreshed: false };

    const account = this.accounts.get(existing.userId);
    if (!account || account.deletedAt !== null) {
      return { refreshed: false };
    }

    this.sessionsByAccess.delete(existing.accessToken);
    this.sessionsByRefresh.delete(existing.refreshToken);
    const rotated = this.createSession(account.id);
    return {
      refreshed: true,
      accessToken: rotated.accessToken,
      refreshToken: rotated.refreshToken,
    };
  }

  async getCurrentUser(accessToken?: string): Promise<UserSession | null> {
    if (!accessToken) return null;
    const session = this.sessionsByAccess.get(accessToken);
    if (!session) return null;
    const account = this.accounts.get(session.userId);
    if (!account || account.deletedAt !== null) return null;
    return this.toUserSession(account);
  }

  async logout(accessToken?: string): Promise<void> {
    if (!accessToken) return;
    const session = this.sessionsByAccess.get(accessToken);
    if (session) {
      this.sessionsByAccess.delete(session.accessToken);
      this.sessionsByRefresh.delete(session.refreshToken);
    }
  }

  async requestPasswordReset(
    email: string,
  ): Promise<{ message: string; demoResetToken?: string }> {
    const account = this.findAccountByEmail(email);
    let demoResetToken: string | undefined;
    if (account && account.deletedAt === null) {
      demoResetToken = `reset_${crypto.randomUUID()}`;
      this.resetTokens.set(demoResetToken, account.id);
    }
    return {
      message: 'إذا كان البريد مسجلاً لدينا، فستصلك رسالة لإعادة تعيين كلمة المرور',
      demoResetToken,
    };
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<void> {
    const userId = this.resetTokens.get(token);
    if (!userId) {
      throw new Error('رابط استعادة كلمة المرور غير صالح أو منتهي الصلاحية');
    }
    const account = this.accounts.get(userId);
    if (!account) {
      throw new Error('الحساب غير موجود');
    }
    account.passwordHash = hashPassword(newPassword);
    account.updatedAt = new Date().toISOString();
    this.resetTokens.delete(token);
  }

  async verifyEmail(token: string): Promise<{ verified: boolean }> {
    const userId = this.verificationTokens.get(token);
    if (!userId) {
      throw new Error('رمز التحقق غير صالح أو منتهي الصلاحية');
    }
    const account = this.accounts.get(userId);
    if (!account) {
      throw new Error('الحساب غير موجود');
    }
    account.emailVerified = true;
    account.updatedAt = new Date().toISOString();
    this.verificationTokens.delete(token);
    return { verified: true };
  }

  async changePassword(
    currentPassword: string,
    newPassword: string,
    accessToken?: string,
  ): Promise<void> {
    const user = await this.getCurrentUser(accessToken);
    if (!user) throw new Error('غير مصرح');
    const account = this.accounts.get(user.id);
    if (!account || account.passwordHash !== hashPassword(currentPassword)) {
      throw new Error('كلمة المرور الحالية غير صحيحة');
    }
    account.passwordHash = hashPassword(newPassword);
    account.updatedAt = new Date().toISOString();
  }

  async changeEmail(
    newEmail: string,
    accessToken?: string,
  ): Promise<{ pendingConfirmation: boolean }> {
    const user = await this.getCurrentUser(accessToken);
    if (!user) throw new Error('غير مصرح');
    const account = this.accounts.get(user.id);
    if (!account) throw new Error('غير مصرح');
    account.email = newEmail.trim().toLowerCase();
    account.updatedAt = new Date().toISOString();
    return { pendingConfirmation: true };
  }

  async listActiveSessions(accessToken?: string): Promise<readonly ActiveSessionItem[]> {
    const current = accessToken ? this.sessionsByAccess.get(accessToken) : undefined;
    if (!current) return [];
    const items: ActiveSessionItem[] = [];
    for (const entry of this.sessionsByAccess.values()) {
      if (entry.userId === current.userId) {
        items.push({
          id: entry.sessionId,
          deviceLabel: 'Express HttpOnly Session (Demo)',
          ipMasked: '127.0.0.x',
          lastActiveAt: entry.lastActiveAt,
          isCurrent: entry.sessionId === current.sessionId,
        });
      }
    }
    return items;
  }

  async revokeSession(sessionId: string, accessToken?: string): Promise<void> {
    const current = accessToken ? this.sessionsByAccess.get(accessToken) : undefined;
    if (!current) throw new Error('غير مصرح');
    for (const entry of this.sessionsByAccess.values()) {
      if (entry.sessionId === sessionId && entry.userId === current.userId) {
        this.sessionsByAccess.delete(entry.accessToken);
        this.sessionsByRefresh.delete(entry.refreshToken);
        return;
      }
    }
  }

  async softDeleteAccount(accessToken?: string): Promise<void> {
    const current = accessToken ? this.sessionsByAccess.get(accessToken) : undefined;
    if (!current) throw new Error('غير مصرح');
    const account = this.accounts.get(current.userId);
    if (account) {
      account.deletedAt = new Date().toISOString();
      account.isPublic = false;
    }
    for (const entry of [...this.sessionsByAccess.values()]) {
      if (entry.userId === current.userId) {
        this.sessionsByAccess.delete(entry.accessToken);
        this.sessionsByRefresh.delete(entry.refreshToken);
      }
    }
  }

  async getByUsername(username: string, accessToken?: string): Promise<UserProfile | null> {
    const account = this.findAccountByUsername(username);
    if (!account || account.deletedAt !== null) return null;

    const viewer = await this.getCurrentUser(accessToken);
    const isOwnerOrAdmin =
      viewer !== null && (viewer.id === account.id || viewer.isAdmin);
    if (!account.isPublic && !isOwnerOrAdmin) {
      return null;
    }

    return this.toUserProfile(account, viewer?.id === account.id);
  }

  async getById(userId: string, accessToken?: string): Promise<UserProfile | null> {
    const account = this.accounts.get(userId);
    if (!account || account.deletedAt !== null) return null;
    const viewer = await this.getCurrentUser(accessToken);
    const isOwnerOrAdmin =
      viewer !== null && (viewer.id === account.id || viewer.isAdmin);
    if (!account.isPublic && !isOwnerOrAdmin) {
      return null;
    }
    return this.toUserProfile(account, viewer?.id === account.id);
  }

  async updateProfile(
    userId: string,
    data: ProfileUpdatePayload,
    accessToken?: string,
  ): Promise<UserProfile> {
    const viewer = await this.getCurrentUser(accessToken);
    if (!viewer || (viewer.id !== userId && !viewer.isAdmin)) {
      throw new Error('غير مصرح');
    }
    const account = this.accounts.get(userId);
    if (!account || account.deletedAt !== null) {
      throw new Error('الملف الشخصي غير موجود');
    }

    if (data.displayName !== undefined) account.displayName = data.displayName;
    if (data.bio !== undefined) account.bio = data.bio;
    if (data.location !== undefined) account.location = data.location;
    if (data.website !== undefined) account.website = data.website || null;
    if (data.githubUrl !== undefined) account.githubUrl = data.githubUrl || null;
    if (data.linkedinUrl !== undefined) account.linkedinUrl = data.linkedinUrl || null;
    if (data.isPublic !== undefined) account.isPublic = data.isPublic;
    account.updatedAt = new Date().toISOString();

    return this.toUserProfile(account, true);
  }

  async uploadAvatarBinary(
    userId: string,
    payload: AvatarBinaryPayload,
  ): Promise<{ avatarUrl: string; signedUrl: string }> {
    const account = this.accounts.get(userId);
    if (!account) throw new Error('الملف الشخصي غير موجود');
    this.avatarBuffers.set(userId, payload.bytes);
    const url = `/api/profile/demo-avatar/${encodeURIComponent(userId)}?v=${Date.now()}`;
    account.avatarUrl = url;
    account.updatedAt = new Date().toISOString();
    return { avatarUrl: url, signedUrl: url };
  }

  getDemoAvatarBytes(userId: string): Uint8Array | null {
    return this.avatarBuffers.get(userId) ?? null;
  }

  async recordEvent(event: AuditEventInput): Promise<void> {
    this.auditEvents.push(event);
  }
}
