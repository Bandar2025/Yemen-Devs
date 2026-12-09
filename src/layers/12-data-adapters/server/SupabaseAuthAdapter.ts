// ==============================================================================
// Yemen Developers Community — Supabase Server Auth Adapter (Layer 12 Server)
// Runs ONLY on Express server. Never bundled into browser dist/.
// Uses user JWTs for RLS-compliant profile access + PKCE storage for OAuth.
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ActiveSessionItem, UserSession } from '../../08-domain';
import { normalizeUsername } from '../../08-domain';
import type {
  AuthSessionResult,
  IAuthContract,
  OAuthPkceStorage,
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

  private createPkceClient(pkceStorage?: OAuthPkceStorage): SupabaseClient {
    return createClient(this.url, this.anonKey, {
      auth: {
        flowType: 'pkce',
        autoRefreshToken: false,
        persistSession: Boolean(pkceStorage),
        detectSessionInUrl: false,
        storage: pkceStorage,
      },
    });
  }

  private async ensureProfileWithUserClient(
    userClient: SupabaseClient,
    userId: string,
    email: string,
    userMetadata?: Record<string, unknown>,
  ) {
    const rawUsername =
      (typeof userMetadata?.username === 'string' && userMetadata.username) ||
      normalizeUsername(email.split('@')[0] || 'yemeni_dev') ||
      'yemeni_dev';
    const suffix = userId.replace(/-/g, '').slice(0, 6);
    const candidateUsername = normalizeUsername(rawUsername) || `dev_${suffix}`;
    const displayName =
      (typeof userMetadata?.display_name === 'string' && userMetadata.display_name) ||
      (typeof userMetadata?.full_name === 'string' && userMetadata.full_name) ||
      (typeof userMetadata?.name === 'string' && userMetadata.name) ||
      'مطور يمني';

    // Try exact requested username first, fallback with suffix if already taken
    const firstAttempt = await userClient
      .from('profiles')
      .insert({
        id: userId,
        username: candidateUsername.slice(0, 30),
        display_name: displayName.slice(0, 60),
        email,
        is_public: true,
        is_admin: false,
      })
      .select('username, display_name, avatar_url, is_admin, deleted_at')
      .maybeSingle();

    if (!firstAttempt.error && firstAttempt.data) {
      return firstAttempt.data;
    }

    const fallbackUsername = `${candidateUsername.slice(0, 22)}_${suffix}`;
    const secondAttempt = await userClient
      .from('profiles')
      .insert({
        id: userId,
        username: fallbackUsername,
        display_name: displayName.slice(0, 60),
        email,
        is_public: true,
        is_admin: false,
      })
      .select('username, display_name, avatar_url, is_admin, deleted_at')
      .maybeSingle();

    return secondAttempt.data ?? null;
  }

  private async mapUserSession(
    userId: string,
    fallbackEmail: string,
    emailVerified: boolean,
    accessToken?: string,
    userMetadata?: Record<string, unknown>,
  ): Promise<UserSession> {
    const readerClient = accessToken
      ? this.createAnonClient(accessToken)
      : this.serviceClient;

    let { data: profile } = await readerClient
      .from('profiles')
      .select('username, display_name, avatar_url, is_admin, deleted_at')
      .eq('id', userId)
      .maybeSingle();

    if (!profile && accessToken) {
      profile = await this.ensureProfileWithUserClient(
        readerClient,
        userId,
        fallbackEmail,
        userMetadata,
      );
    }

    if (profile?.deleted_at) {
      throw new Error('بيانات الدخول غير صحيحة');
    }

    let avatarSignedUrl: string | null = null;
    if (profile?.avatar_url) {
      const storageClient = accessToken ? readerClient : this.serviceClient;
      const { data: signed } = await storageClient.storage
        .from('avatars')
        .createSignedUrl(profile.avatar_url, 3600);
      avatarSignedUrl = signed?.signedUrl ?? null;
    }

    const metaDisplayName =
      (typeof userMetadata?.display_name === 'string' && userMetadata.display_name) ||
      (typeof userMetadata?.full_name === 'string' && userMetadata.full_name) ||
      (typeof userMetadata?.name === 'string' && userMetadata.name);

    return {
      id: userId,
      email: fallbackEmail,
      username:
        profile?.username ??
        (typeof userMetadata?.username === 'string'
          ? normalizeUsername(userMetadata.username)
          : normalizeUsername(fallbackEmail.split('@')[0] || 'dev')),
      displayName: profile?.display_name ?? metaDisplayName ?? 'مطور يمني',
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
      const msg = error?.message?.toLowerCase() ?? '';
      if (msg.includes('already') || msg.includes('registered')) {
        throw new Error('البريد الإلكتروني مستخدم بالفعل. يمكنك تسجيل الدخول مباشرة.');
      }
      if (msg.includes('rate limit') || error?.status === 429) {
        throw new Error('تم إرسال عدد كبير من الطلبات. يرجى الانتظار قليلاً ثم المحاولة.');
      }
      throw new Error('تعذر إتمام التسجيل. تحقق من البيانات المدخلة.');
    }

    // Prefer the authenticated user session client when auto-confirm returns a session;
    // otherwise attempt serviceClient insert, gracefully deferring if service_role is absent.
    const profileWriter = signUpData.session?.access_token
      ? this.createAnonClient(signUpData.session.access_token)
      : this.serviceClient;

    const { error: profileError } = await profileWriter.from('profiles').insert({
      id: signUpData.user.id,
      username: normalizedUsername,
      display_name: data.displayName,
      email: data.email,
      is_public: true,
      is_admin: false,
    });

    if (profileError) {
      const isUniqueViolation = profileError.code === '23505';
      const isRlsWithoutServiceRole =
        !signUpData.session?.access_token &&
        (profileError.code === '42501' ||
          profileError.message.toLowerCase().includes('row-level security'));

      if (isUniqueViolation) {
        await this.serviceClient.auth.admin.deleteUser(signUpData.user.id).catch(() => undefined);
        throw new Error('اسم المستخدم مستخدم بالفعل');
      }

      if (!isRlsWithoutServiceRole) {
        await this.serviceClient.auth.admin.deleteUser(signUpData.user.id).catch(() => undefined);
        throw new Error('تعذر إنشاء الملف الشخصي، ربما اسم المستخدم مستخدم بالفعل.');
      }
      // If email verification is required and service_role isn't set, profile is hydrated on first verified login.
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
      const msg = error?.message?.toLowerCase() ?? '';
      if (msg.includes('email not confirmed')) {
        throw new Error('يرجى تأكيد بريدك الإلكتروني عبر الرابط المرسل إليك قبل تسجيل الدخول.');
      }
      throw new Error('بيانات الدخول غير صحيحة');
    }

    if (!signInData.user.email_confirmed_at) {
      throw new Error('يرجى تأكيد بريدك الإلكتروني عبر الرابط المرسل إليك قبل تسجيل الدخول.');
    }

    const user = await this.mapUserSession(
      signInData.user.id,
      signInData.user.email ?? data.email,
      true,
      signInData.session.access_token,
      signInData.user.user_metadata as Record<string, unknown> | undefined,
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
        accessToken,
        data.user.user_metadata as Record<string, unknown> | undefined,
      );
    } catch {
      return null;
    }
  }

  async logout(accessToken?: string): Promise<void> {
    if (!accessToken) return;
    const client = this.createAnonClient(accessToken);
    await client.auth.signOut().catch(() => undefined);
    await this.serviceClient.auth.admin.signOut(accessToken).catch(() => undefined);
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

  async getGoogleAuthUrl(
    redirectTo: string,
    pkceStorage?: OAuthPkceStorage,
  ): Promise<string> {
    const client = this.createPkceClient(pkceStorage);
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error || !data.url) {
      throw new Error('تعذر بدء تسجيل الدخول عبر Google');
    }
    return data.url;
  }

  async getGitHubAuthUrl(
    redirectTo: string,
    pkceStorage?: OAuthPkceStorage,
  ): Promise<string> {
    const client = this.createPkceClient(pkceStorage);
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error || !data.url) {
      throw new Error('تعذر بدء تسجيل الدخول عبر GitHub');
    }
    return data.url;
  }

  async exchangeOAuthCode(
    code: string,
    pkceStorage?: OAuthPkceStorage,
  ): Promise<AuthSessionResult> {
    const client = this.createPkceClient(pkceStorage);
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.session || !data.user) {
      throw new Error('فشل التحقق من جلسة OAuth');
    }

    const email = data.user.email ?? '';
    const user = await this.mapUserSession(
      data.user.id,
      email,
      true,
      data.session.access_token,
      data.user.user_metadata as Record<string, unknown> | undefined,
    );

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
    const userClient = this.createAnonClient(accessToken);
    const { error: userUpdateErr } = await userClient.auth.updateUser({ password: newPassword });
    if (userUpdateErr) {
      const { error } = await this.serviceClient.auth.admin.updateUserById(current.id, {
        password: newPassword,
      });
      if (error) {
        throw new Error('تعذر تحديث كلمة المرور');
      }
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
