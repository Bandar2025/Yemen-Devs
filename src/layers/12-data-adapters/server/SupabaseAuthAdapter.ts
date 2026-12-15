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
  VerifyEmailResult,
} from '../../11-repository-contracts';
import {
  detectSupabaseKeyType,
  isReadOnlyDatabaseError,
  READ_ONLY_DB_USER_MESSAGE,
} from './supabaseErrors';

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
  private readonly hasRealServiceRole: boolean;

  constructor(config: SupabaseAdapterConfig) {
    this.url = config.url;
    this.anonKey = config.anonKey;
    this.appUrl = config.appUrl;
    const keyType = detectSupabaseKeyType(config.serviceRoleKey, config.anonKey);
    this.hasRealServiceRole = keyType === 'secret' || keyType === 'jwt';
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
      (typeof userMetadata?.user_name === 'string' && userMetadata.user_name) ||
      (typeof userMetadata?.preferred_username === 'string' && userMetadata.preferred_username) ||
      normalizeUsername(email.split('@')[0] || 'yemeni_dev') ||
      'yemeni_dev';
    const suffix = userId.replace(/-/g, '').slice(0, 6);
    const normalizedCandidate = normalizeUsername(rawUsername);
    const candidateUsername =
      normalizedCandidate.length >= 3 ? normalizedCandidate.slice(0, 30) : `dev_${suffix}`;
    const rawDisplayName =
      (typeof userMetadata?.display_name === 'string' && userMetadata.display_name) ||
      (typeof userMetadata?.full_name === 'string' && userMetadata.full_name) ||
      (typeof userMetadata?.name === 'string' && userMetadata.name) ||
      email.split('@')[0] ||
      'مطور يمني';
    const safeDisplayName =
      rawDisplayName.trim().length >= 2 ? rawDisplayName.trim().slice(0, 60) : 'مطور يمني';

    // Try exact requested username first, fallback with suffix if already taken
    const firstAttempt = await userClient
      .from('profiles')
      .upsert(
        {
          id: userId,
          username: candidateUsername,
          display_name: safeDisplayName,
          email,
          is_public: true,
          is_admin: false,
        },
        { onConflict: 'id', ignoreDuplicates: true },
      )
      .select('username, display_name, avatar_url, is_admin, deleted_at')
      .maybeSingle();

    if (!firstAttempt.error && firstAttempt.data) {
      return firstAttempt.data;
    }
    if (isReadOnlyDatabaseError(firstAttempt.error)) {
      throw new Error(READ_ONLY_DB_USER_MESSAGE);
    }

    const fallbackUsername = `${candidateUsername.slice(0, 22)}_${suffix}`;
    const secondAttempt = await userClient
      .from('profiles')
      .upsert(
        {
          id: userId,
          username: fallbackUsername,
          display_name: safeDisplayName,
          email,
          is_public: true,
          is_admin: false,
        },
        { onConflict: 'id', ignoreDuplicates: true },
      )
      .select('username, display_name, avatar_url, is_admin, deleted_at')
      .maybeSingle();

    if (secondAttempt.data) {
      return secondAttempt.data;
    }
    if (isReadOnlyDatabaseError(secondAttempt.error)) {
      throw new Error(READ_ONLY_DB_USER_MESSAGE);
    }

    const existing = await userClient
      .from('profiles')
      .select('username, display_name, avatar_url, is_admin, deleted_at')
      .eq('id', userId)
      .maybeSingle();

    return existing.data ?? null;
  }

  private async ensureProfileViaRpc(
    userId: string,
    email: string,
    accessToken?: string,
  ): Promise<boolean> {
    const rpcClient = this.hasRealServiceRole
      ? this.serviceClient
      : accessToken
        ? this.createAnonClient(accessToken)
        : null;
    if (!rpcClient) {
      return false;
    }

    const { data: rpcData, error: rpcErr } = await rpcClient.rpc('ensure_user_profile', {
      user_id: userId,
      user_email: email,
    });

    if (rpcErr) {
      if (isReadOnlyDatabaseError(rpcErr)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      return false;
    }

    const payload = rpcData as { ensured?: boolean; read_only?: boolean; code?: string } | null;
    if (payload?.read_only || payload?.code === '25006') {
      throw new Error(READ_ONLY_DB_USER_MESSAGE);
    }
    return Boolean(payload?.ensured);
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

    if (!profile && (accessToken || this.hasRealServiceRole)) {
      await this.ensureProfileViaRpc(userId, fallbackEmail, accessToken);
      const refetched = await readerClient
        .from('profiles')
        .select('username, display_name, avatar_url, is_admin, deleted_at')
        .eq('id', userId)
        .maybeSingle();
      profile = refetched.data;

      if (!profile && accessToken) {
        profile = await this.ensureProfileWithUserClient(
          readerClient,
          userId,
          fallbackEmail,
          userMetadata,
        );
      }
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
    appUrl?: string;
  }): Promise<RegisterResult> {
    const normalizedUsername = normalizeUsername(data.username);
    const targetOrigin = (data.appUrl || this.appUrl).replace(/\/+$/, '');

    // Use privacy-safe RPC if deployed, falling back to public profile query
    const rpcAvail = await this.serviceClient.rpc('is_username_available', {
      p_username: normalizedUsername,
    });

    if (!rpcAvail.error && rpcAvail.data === false) {
      throw new Error('اسم المستخدم مستخدم بالفعل');
    }

    if (rpcAvail.error) {
      if (isReadOnlyDatabaseError(rpcAvail.error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      const { data: existingUsername, error: queryErr } = await this.serviceClient
        .from('profiles')
        .select('id')
        .ilike('username', normalizedUsername)
        .maybeSingle();

      if (isReadOnlyDatabaseError(queryErr)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      if (existingUsername) {
        throw new Error('اسم المستخدم مستخدم بالفعل');
      }
    }

    const mapSignUpAuthError = (error: unknown): never => {
      if (isReadOnlyDatabaseError(error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      const errObj = error as { message?: string; status?: number; code?: string } | null;
      const msg = errObj?.message?.toLowerCase() ?? '';
      const code = errObj?.code?.toLowerCase() ?? '';
      if (msg.includes('already') || msg.includes('registered') || code === 'email_exists') {
        throw new Error('البريد الإلكتروني مستخدم بالفعل. يمكنك تسجيل الدخول مباشرة.');
      }
      if (msg.includes('rate limit') || errObj?.status === 429) {
        throw new Error(
          'تم تجاوز الحد المسموح لإرسال رسائل التحقق في Supabase حالياً. انتظر قليلاً ثم حاول مجدداً أو ادخل عبر Google / GitHub.',
        );
      }
      if (msg.includes('signups not allowed')) {
        throw new Error('تم تعطيل إنشاء الحسابات الجديدة بالبريد في إعدادات Supabase.');
      }
      if (msg.includes('invalid') && msg.includes('email')) {
        throw new Error('البريد الإلكتروني غير صالح أو غير مدعوم.');
      }
      if (msg.includes('database error') || errObj?.status === 500) {
        throw new Error(
          'تعذر حفظ بيانات المستخدم الجديد في قاعدة البيانات. يرجى تطبيق أحدث ترحيل SQL للمصادقة ثم إعادة المحاولة.',
        );
      }
      if (msg.includes('password')) {
        throw new Error('كلمة المرور لا تستوفي شروط القوة المطلوبة.');
      }
      throw new Error('تعذر إتمام التسجيل. تحقق من البيانات المدخلة وحاول مرة أخرى.');
    };

    let createdUserId = '';
    let emailConfirmedAt: string | null | undefined = null;
    let sessionTokens: { access_token: string; refresh_token: string } | null = null;

    if (this.hasRealServiceRole) {
      // App-level registrations auto-confirm immediately when valid service_role secret is configured
      const { data: adminCreated, error: adminErr } =
        await this.serviceClient.auth.admin.createUser({
          email: data.email,
          password: data.password,
          email_confirm: true,
          user_metadata: {
            username: normalizedUsername,
            display_name: data.displayName,
          },
        });

      if (adminErr || !adminCreated.user) {
        mapSignUpAuthError(adminErr);
      }

      createdUserId = adminCreated.user!.id;
      emailConfirmedAt = adminCreated.user!.email_confirmed_at ?? new Date().toISOString();

      const anonSignIn = this.createAnonClient();
      const { data: signedInData } = await anonSignIn.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });
      if (signedInData?.session) {
        sessionTokens = {
          access_token: signedInData.session.access_token,
          refresh_token: signedInData.session.refresh_token,
        };
      }
    } else {
      const client = this.createAnonClient();
      const { data: signUpData, error } = await client.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: `${targetOrigin}/verify-email`,
          data: {
            username: normalizedUsername,
            display_name: data.displayName,
          },
        },
      });

      if (error || !signUpData.user) {
        mapSignUpAuthError(error);
      }

      createdUserId = signUpData.user!.id;
      emailConfirmedAt = signUpData.user!.email_confirmed_at;
      if (signUpData.session) {
        sessionTokens = {
          access_token: signUpData.session.access_token,
          refresh_token: signUpData.session.refresh_token,
        };
      }
    }

    // Explicitly guarantee a public.profiles row exists regardless of trigger outcome
    await this.ensureProfileViaRpc(createdUserId, data.email, sessionTokens?.access_token);

    const profileWriter = sessionTokens?.access_token
      ? this.createAnonClient(sessionTokens.access_token)
      : this.serviceClient;

    const { data: existingSelf, error: selfQueryErr } = await profileWriter
      .from('profiles')
      .select('id')
      .eq('id', createdUserId)
      .maybeSingle();

    if (isReadOnlyDatabaseError(selfQueryErr)) {
      throw new Error(READ_ONLY_DB_USER_MESSAGE);
    }

    if (!existingSelf) {
      const { error: profileError } = await profileWriter
        .from('profiles')
        .upsert(
          {
            id: createdUserId,
            username: normalizedUsername,
            display_name: data.displayName,
            email: data.email,
            is_public: true,
            is_admin: false,
            role: 'user',
          },
          { onConflict: 'id', ignoreDuplicates: true },
        );

      if (profileError) {
        if (isReadOnlyDatabaseError(profileError)) {
          throw new Error(READ_ONLY_DB_USER_MESSAGE);
        }

        const isUniqueViolation = profileError.code === '23505';
        const isRlsWithoutServiceRole =
          !sessionTokens?.access_token &&
          !this.hasRealServiceRole &&
          (profileError.code === '42501' ||
            profileError.message.toLowerCase().includes('row-level security'));

        if (isUniqueViolation) {
          if (this.hasRealServiceRole) {
            await this.serviceClient.auth.admin.deleteUser(createdUserId).catch(() => undefined);
          }
          throw new Error('اسم المستخدم مستخدم بالفعل');
        }

        if (!isRlsWithoutServiceRole) {
          if (this.hasRealServiceRole) {
            await this.serviceClient.auth.admin.deleteUser(createdUserId).catch(() => undefined);
          }
          throw new Error('تعذر إنشاء الملف الشخصي، ربما اسم المستخدم مستخدم بالفعل.');
        }
      }
    }

    return {
      user: {
        id: createdUserId,
        email: data.email,
        username: normalizedUsername,
        displayName: data.displayName,
        avatarUrl: null,
        isAdmin: false,
        emailVerified: Boolean(emailConfirmedAt || sessionTokens),
      },
      requiresEmailVerification: !sessionTokens,
      accessToken: sessionTokens?.access_token,
      refreshToken: sessionTokens?.refresh_token,
    };
  }

  async login(data: { email: string; password: string }): Promise<AuthSessionResult> {
    const client = this.createAnonClient();
    const { data: signInData, error } = await client.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    if (error || !signInData.session || !signInData.user) {
      if (isReadOnlyDatabaseError(error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      const msg = error?.message?.toLowerCase() ?? '';
      const code = (error as { code?: string } | null)?.code?.toLowerCase() ?? '';
      if (msg.includes('email not confirmed') || code === 'email_not_confirmed') {
        throw new Error('يرجى تأكيد بريدك الإلكتروني عبر الرابط المرسل إليك قبل تسجيل الدخول.');
      }
      if (msg.includes('user not found') || code === 'user_not_found') {
        throw new Error('الحساب غير موجود. يمكنك إنشاء حساب مطور جديد.');
      }
      if (
        msg.includes('invalid login credentials') ||
        code === 'invalid_credentials' ||
        msg.includes('invalid_grant')
      ) {
        throw new Error('بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني وكلمة المرور.');
      }
      throw new Error('بيانات الدخول غير صحيحة');
    }

    if (!signInData.user.email_confirmed_at) {
      throw new Error('يرجى تأكيد بريدك الإلكتروني عبر الرابط المرسل إليك قبل تسجيل الدخول.');
    }

    // Ensure profile exists for manually created or legacy users before returning session
    const userClient = this.createAnonClient(signInData.session.access_token);
    const { data: existingProfile } = await userClient
      .from('profiles')
      .select('id')
      .eq('id', signInData.user.id)
      .maybeSingle();

    if (!existingProfile) {
      await this.ensureProfileViaRpc(
        signInData.user.id,
        signInData.user.email ?? data.email,
        signInData.session.access_token,
      );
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

  async requestPasswordReset(email: string, appUrl?: string): Promise<{ message: string }> {
    const targetOrigin = (appUrl || this.appUrl).replace(/\/+$/, '');
    const client = this.createAnonClient();
    await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${targetOrigin}/reset-password`,
    });
    return {
      message: 'إذا كان البريد مسجلاً لدينا، فستصلك رسالة لإعادة تعيين كلمة المرور',
    };
  }

  async confirmPasswordReset(
    token: string,
    newPassword: string,
    accessToken?: string,
  ): Promise<void> {
    if (accessToken) {
      const userClient = this.createAnonClient(accessToken);
      const { error: userUpdateErr } = await userClient.auth.updateUser({
        password: newPassword,
      });
      if (!userUpdateErr) {
        return;
      }
    }

    const client = this.createAnonClient();
    let verifiedUserId: string | undefined;
    let verifiedAccessToken: string | undefined;

    if (token) {
      const otpRes = await client.auth.verifyOtp({
        token_hash: token,
        type: 'recovery',
      });
      if (!otpRes.error && otpRes.data.user) {
        verifiedUserId = otpRes.data.user.id;
        verifiedAccessToken = otpRes.data.session?.access_token;
      } else {
        const pkceClient = this.createPkceClient();
        const codeRes = await pkceClient.auth.exchangeCodeForSession(token);
        if (!codeRes.error && codeRes.data.user) {
          verifiedUserId = codeRes.data.user.id;
          verifiedAccessToken = codeRes.data.session?.access_token;
        }
      }
    }

    if (!verifiedUserId) {
      throw new Error('رابط استعادة كلمة المرور غير صالح أو منتهي الصلاحية');
    }

    // Prefer updating via the verified user's own session JWT (works without service_role)
    if (verifiedAccessToken) {
      const sessionClient = this.createAnonClient(verifiedAccessToken);
      const { error: sessionUpdateErr } = await sessionClient.auth.updateUser({
        password: newPassword,
      });
      if (!sessionUpdateErr) {
        return;
      }
    }

    const { error: updateErr } = await this.serviceClient.auth.admin.updateUserById(
      verifiedUserId,
      { password: newPassword },
    );
    if (updateErr) {
      throw new Error('تعذر تحديث كلمة المرور. يرجى طلب رابط استعادة جديد.');
    }
  }

  async verifyEmail(
    token: string,
    preferredType: 'signup' | 'email' = 'signup',
  ): Promise<VerifyEmailResult> {
    const client = this.createAnonClient();
    const candidateTypes: readonly ('signup' | 'email')[] =
      preferredType === 'email' ? ['email', 'signup'] : ['signup', 'email'];

    for (const otpType of candidateTypes) {
      const { data, error } = await client.auth.verifyOtp({
        token_hash: token,
        type: otpType,
      });
      if (!error) {
        if (data.session && data.user) {
          const user = await this.mapUserSession(
            data.user.id,
            data.user.email ?? '',
            true,
            data.session.access_token,
            data.user.user_metadata as Record<string, unknown> | undefined,
          );
          return {
            verified: true,
            user,
            accessToken: data.session.access_token,
            refreshToken: data.session.refresh_token,
          };
        }
        return { verified: true };
      }
    }

    throw new Error('رمز التحقق غير صالح أو منتهي الصلاحية');
  }

  async resendVerification(email: string, appUrl?: string): Promise<{ message: string }> {
    const targetOrigin = (appUrl || this.appUrl).replace(/\/+$/, '');
    const client = this.createAnonClient();
    const { error } = await client.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${targetOrigin}/verify-email`,
      },
    });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('rate limit') || error.status === 429) {
        throw new Error('تم تجاوز الحد المسموح لإعادة الإرسال. يرجى الانتظار دقيقة ثم المحاولة.');
      }
      throw new Error('تعذر إعادة إرسال رابط التفعيل. تحقق من البريد الإلكتروني.');
    }
    return {
      message: 'تم إرسال رسالة تأكيد جديدة إلى بريدك الإلكتروني. تحقق من البريد الوارد أو الرسائل غير المرغوب فيها.',
    };
  }

  async establishSessionFromTokens(
    accessToken: string,
    refreshToken?: string,
  ): Promise<AuthSessionResult> {
    const client = this.createAnonClient(accessToken);
    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data.user) {
      throw new Error('انتهت صلاحية رابط التحقق أو أنه غير صالح.');
    }
    const user = await this.mapUserSession(
      data.user.id,
      data.user.email ?? '',
      Boolean(data.user.email_confirmed_at || true),
      accessToken,
      data.user.user_metadata as Record<string, unknown> | undefined,
    );
    return {
      user,
      accessToken,
      refreshToken,
    };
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
      const raw = error?.message?.toLowerCase() ?? '';
      if (raw.includes('code verifier') || raw.includes('pkce')) {
        throw new Error('انتهت جلسة التحقق المؤقتة (PKCE). يرجى إعادة الضغط على زر تسجيل الدخول.');
      }
      if (raw.includes('expired') || raw.includes('invalid')) {
        throw new Error('انتهت صلاحية رمز المصادقة. يرجى المحاولة مرة أخرى.');
      }
      throw new Error('فشل التحقق من جلسة OAuth مع المزود الخارجي.');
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
      if (isReadOnlyDatabaseError(error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      throw new Error('تعذر حذف الحساب');
    }
    await this.logout(accessToken);
  }
}
