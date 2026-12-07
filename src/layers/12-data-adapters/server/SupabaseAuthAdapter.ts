// ==============================================================================
// Yemen Developers Community — Supabase Server Auth Adapter (Layer 12 Server)
// Runs ONLY on Express server. Never bundled into browser dist/.
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ActiveSessionItem, UserSession } from '../../08-domain';
import { normalizeUsername } from '../../08-domain';
import type {
  AuthSessionResult,
  IAuthContract,
  RefreshSessionResult,
  RegisterResult,
} from '../../11-repository-contracts';

export interface SupabaseAdapterConfig {
  readonly url: string;
  readonly anonKey: string;
  readonly serviceRoleKey: string;
  readonly appUrl: string;
}

export class SupabaseAuthAdapter implements IAuthContract {
  private readonly url: string;
  private readonly anonKey: string;
  private readonly serviceClient: SupabaseClient;
  private readonly appUrl: string;

  constructor(config: SupabaseAdapterConfig) {
    this.url = config.url;
    this.anonKey = config.anonKey;
    this.appUrl = config.appUrl;
    this.serviceClient = createClient(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  private createAnonClient(accessToken?: string): SupabaseClient {
    return createClient(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken
        ? { headers: { Authorization: `Bearer ${accessToken}` } }
        : undefined,
    });
  }

  private async mapUserSession(userId: string, fallbackEmail: string, emailVerified: boolean): Promise<UserSession> {
    const { data: profile } = await this.serviceClient
      .from('profiles')
      .select('username, display_name, avatar_url, is_admin, deleted_at')
      .eq('id', userId)
      .maybeSingle();

    if (profile?.deleted_at) {
      throw new Error('بيانات الدخول غير صحيحة');
    }

    let avatarSignedUrl: string | null = null;
    if (profile?.avatar_url) {
      const { data: signed } = await this.serviceClient.storage
        .from('avatars')
        .createSignedUrl(profile.avatar_url, 3600);
      avatarSignedUrl = signed?.signedUrl ?? null;
    }

    return {
      id: userId,
      email: fallbackEmail,
      username: profile?.username ?? normalizeUsername(fallbackEmail.split('@')[0] || 'dev'),
      displayName: profile?.display_name ?? 'مطور يمني',
      avatarUrl: avatarSignedUrl,
      isAdmin: Boolean(profile?.is_admin),
      emailVerified,
    };
  }

  async register(data: {
    email: string;
    password: string;
    username: string;
    displayName: string;
  }): Promise<RegisterResult> {
    const normalizedUsername = normalizeUsername(data.username);

    const { data: existingUsername } = await this.serviceClient
      .from('profiles')
      .select('id')
      .ilike('username', normalizedUsername)
      .maybeSingle();

    if (existingUsername) {
      throw new Error('اسم المستخدم مستخدم بالفعل');
    }

    const client = this.createAnonClient();
    const { data: signUpData, error } = await client.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo: `${this.appUrl}/verify-email`,
        data: {
          username: normalizedUsername,
          display_name: data.displayName,
        },
      },
    });

    if (error || !signUpData.user) {
      throw new Error('تعذر إتمام التسجيل. تحقق من البيانات المدخلة.');
    }

    const { error: profileError } = await this.serviceClient.from('profiles').insert({
      id: signUpData.user.id,
      username: normalizedUsername,
      display_name: data.displayName,
      email: data.email,
      is_public: true,
      is_admin: false,
    });

    if (profileError) {
      await this.serviceClient.auth.admin.deleteUser(signUpData.user.id);
      throw new Error('تعذر إنشاء الملف الشخصي، ربما اسم المستخدم مستخدم بالفعل.');
    }

    return {
      user: {
        id: signUpData.user.id,
        email: data.email,
        username: normalizedUsername,
        displayName: data.displayName,
        avatarUrl: null,
        isAdmin: false,
        emailVerified: Boolean(signUpData.user.email_confirmed_at),
      },
      requiresEmailVerification: !signUpData.session,
      accessToken: signUpData.session?.access_token,
      refreshToken: signUpData.session?.refresh_token,
    };
  }

  async login(data: { email: string; password: string }): Promise<AuthSessionResult> {
    const client = this.createAnonClient();
    const { data: signInData, error } = await client.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    if (error || !signInData.session || !signInData.user) {
      throw new Error('بيانات الدخول غير صحيحة');
    }

    if (!signInData.user.email_confirmed_at) {
      throw new Error('بيانات الدخول غير صحيحة');
    }

    const user = await this.mapUserSession(
      signInData.user.id,
      signInData.user.email ?? data.email,
      true,
    );

    return {
      user,
      accessToken: signInData.session.access_token,
      refreshToken: signInData.session.refresh_token,
    };
  }

  async refreshSession(refreshToken?: string): Promise<RefreshSessionResult> {
    if (!refreshToken) {
      return { refreshed: false };
    }
    const client = this.createAnonClient();
    const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.session) {
      return { refreshed: false };
    }
    return {
      refreshed: true,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
    };
  }

  async getCurrentUser(accessToken?: string): Promise<UserSession | null> {
    if (!accessToken) return null;
    const client = this.createAnonClient(accessToken);
    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data.user) {
      return null;
    }
    try {
      return await this.mapUserSession(
        data.user.id,
        data.user.email ?? '',
        Boolean(data.user.email_confirmed_at),
      );
    } catch {
      return null;
    }
  }

  async logout(accessToken?: string): Promise<void> {
    if (!accessToken) return;
    const client = this.createAnonClient(accessToken);
    const { data } = await client.auth.getUser(accessToken);
    if (data.user) {
      await this.serviceClient.auth.admin.signOut(accessToken);
    }
  }

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const client = this.createAnonClient();
    await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${this.appUrl}/reset-password`,
    });
    return {
      message: 'إذا كان البريد مسجلاً لدينا، فستصلك رسالة لإعادة تعيين كلمة المرور',
    };
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<void> {
    const client = this.createAnonClient();
    const { data, error: verifyError } = await client.auth.verifyOtp({
      token_hash: token,
      type: 'recovery',
    });
    if (verifyError || !data.user) {
      throw new Error('رابط استعادة كلمة المرور غير صالح أو منتهي الصلاحية');
    }
    const { error: updateErr } = await this.serviceClient.auth.admin.updateUserById(
      data.user.id,
      { password: newPassword },
    );
    if (updateErr) {
      throw new Error('تعذر تحديث كلمة المرور');
    }
  }

  async verifyEmail(token: string): Promise<{ verified: boolean }> {
    const client = this.createAnonClient();
    const { error } = await client.auth.verifyOtp({
      token_hash: token,
      type: 'signup',
    });
    if (error) {
      throw new Error('رمز التحقق غير صالح أو منتهي الصلاحية');
    }
    return { verified: true };
  }

  async getGoogleAuthUrl(redirectTo: string): Promise<string> {
    const client = this.createAnonClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error || !data.url) {
      throw new Error('تعذر بدء تسجيل الدخول عبر Google');
    }
    return data.url;
  }

  async getGitHubAuthUrl(redirectTo: string): Promise<string> {
    const client = this.createAnonClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo },
    });
    if (error || !data.url) {
      throw new Error('تعذر بدء تسجيل الدخول عبر GitHub');
    }
    return data.url;
  }

  async exchangeOAuthCode(code: string): Promise<AuthSessionResult> {
    const client = this.createAnonClient();
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.session || !data.user) {
      throw new Error('فشل التحقق من جلسة OAuth');
    }

    const email = data.user.email ?? '';
    const { data: existingProfile } = await this.serviceClient
      .from('profiles')
      .select('id')
      .eq('id', data.user.id)
      .maybeSingle();

    if (!existingProfile) {
      const base = normalizeUsername(email.split('@')[0] || 'yemeni_dev') || 'yemeni_dev';
      const suffix = data.user.id.slice(0, 6);
      const username = `${base.slice(0, 22)}_${suffix}`;
      const displayName =
        (data.user.user_metadata?.full_name as string | undefined) ||
        (data.user.user_metadata?.name as string | undefined) ||
        'مطور يمني';

      await this.serviceClient.from('profiles').insert({
        id: data.user.id,
        username,
        display_name: displayName.slice(0, 60),
        email,
        is_public: true,
        is_admin: false,
      });
    }

    const user = await this.mapUserSession(data.user.id, email, true);
    return {
      user,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
    };
  }

  async changePassword(
    currentPassword: string,
    newPassword: string,
    accessToken?: string,
  ): Promise<void> {
    const current = await this.getCurrentUser(accessToken);
    if (!current || !accessToken) {
      throw new Error('غير مصرح');
    }
    const verifyClient = this.createAnonClient();
    const { error: signInErr } = await verifyClient.auth.signInWithPassword({
      email: current.email,
      password: currentPassword,
    });
    if (signInErr) {
      throw new Error('كلمة المرور الحالية غير صحيحة');
    }
    const { error } = await this.serviceClient.auth.admin.updateUserById(current.id, {
      password: newPassword,
    });
    if (error) {
      throw new Error('تعذر تحديث كلمة المرور');
    }
  }

  async changeEmail(
    newEmail: string,
    accessToken?: string,
  ): Promise<{ pendingConfirmation: boolean }> {
    const current = await this.getCurrentUser(accessToken);
    if (!current || !accessToken) {
      throw new Error('غير مصرح');
    }
    const userClient = this.createAnonClient(accessToken);
    const { error } = await userClient.auth.updateUser({ email: newEmail });
    if (error) {
      throw new Error('تعذر طلب تغيير البريد الإلكتروني');
    }
    return { pendingConfirmation: true };
  }

  async listActiveSessions(accessToken?: string): Promise<readonly ActiveSessionItem[]> {
    const current = await this.getCurrentUser(accessToken);
    if (!current) return [];
    return [
      {
        id: 'current',
        deviceLabel: 'الجلسة الحالية (HttpOnly Session)',
        ipMasked: 'محمي',
        lastActiveAt: new Date().toISOString(),
        isCurrent: true,
      },
    ];
  }

  async revokeSession(_sessionId: string, accessToken?: string): Promise<void> {
    if (!accessToken) throw new Error('غير مصرح');
    await this.logout(accessToken);
  }

  async softDeleteAccount(accessToken?: string): Promise<void> {
    const current = await this.getCurrentUser(accessToken);
    if (!current || !accessToken) {
      throw new Error('غير مصرح');
    }
    const userClient = this.createAnonClient(accessToken);
    const { error } = await userClient
      .from('profiles')
      .update({ deleted_at: new Date().toISOString(), is_public: false })
      .eq('id', current.id);
    if (error) {
      throw new Error('تعذر حذف الحساب');
    }
    await this.logout(accessToken);
  }
}
