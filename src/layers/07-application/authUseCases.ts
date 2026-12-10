// ==============================================================================
// Yemen Developers Community — Auth Use Cases (Layer 07 Application)
// Pure application orchestration relying strictly on contracts & validation.
// ==============================================================================

import type { ActiveSessionItem, UserSession } from '../08-domain';
import { normalizeUsername } from '../08-domain';
import {
  changeEmailSchema,
  changePasswordSchema,
  loginSchema,
  registerSchema,
  resetConfirmSchema,
  resetRequestSchema,
  verifyEmailSchema,
} from '../10-validation';
import type {
  AuthSessionResult,
  IAuditLoggerContract,
  IAuthContract,
  RefreshSessionResult,
  RegisterResult,
  VerifyEmailResult,
} from '../11-repository-contracts';

export interface AuthUseCasesDeps {
  readonly authContract: IAuthContract;
  readonly auditLogger?: IAuditLoggerContract;
}

export class AuthUseCases {
  private readonly auth: IAuthContract;
  private readonly auditLogger?: IAuditLoggerContract;

  constructor(deps: AuthUseCasesDeps) {
    this.auth = deps.authContract;
    this.auditLogger = deps.auditLogger;
  }

  async register(input: {
    email: string;
    password: string;
    username: string;
    displayName: string;
    appUrl?: string;
  }): Promise<RegisterResult> {
    const parsed = registerSchema.safeParse({
      email: input.email,
      password: input.password,
      username: normalizeUsername(input.username),
      displayName: input.displayName,
    });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات التسجيل غير صالحة');
    }

    const result = await this.auth.register({
      ...parsed.data,
      appUrl: input.appUrl,
    });
    await this.auditLogger?.recordEvent({
      actorId: result.user.id,
      action: 'auth.register',
      targetType: 'user',
      targetId: result.user.id,
    });
    return result;
  }

  async login(input: { email: string; password: string }): Promise<AuthSessionResult> {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error('بيانات الدخول غير صحيحة');
    }

    const session = await this.auth.login(parsed.data);
    await this.auditLogger?.recordEvent({
      actorId: session.user.id,
      action: 'auth.login',
      targetType: 'user',
      targetId: session.user.id,
    });
    return session;
  }

  async refreshSession(refreshToken?: string): Promise<RefreshSessionResult> {
    return this.auth.refreshSession(refreshToken);
  }

  async getCurrentUser(accessToken?: string): Promise<UserSession | null> {
    return this.auth.getCurrentUser(accessToken);
  }

  async logout(accessToken?: string): Promise<void> {
    await this.auth.logout(accessToken);
  }

  async requestPasswordReset(
    email: string,
    appUrl?: string,
  ): Promise<{ message: string; demoResetToken?: string }> {
    const parsed = resetRequestSchema.safeParse({ email });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'البريد الإلكتروني غير صالح');
    }
    return this.auth.requestPasswordReset(parsed.data.email, appUrl);
  }

  async confirmPasswordReset(
    token: string,
    newPassword: string,
    accessToken?: string,
  ): Promise<void> {
    const parsed = resetConfirmSchema.safeParse({ token, accessToken, password: newPassword });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات إعادة التعيين غير صالحة');
    }
    await this.auth.confirmPasswordReset(
      parsed.data.token,
      parsed.data.password,
      parsed.data.accessToken,
    );
  }

  async verifyEmail(
    token: string,
    type?: 'signup' | 'email',
  ): Promise<VerifyEmailResult> {
    const parsed = verifyEmailSchema.safeParse({ token, type });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'رمز التحقق مطلوب');
    }
    return this.auth.verifyEmail(parsed.data.token, parsed.data.type);
  }

  async resendVerification(email: string, appUrl?: string): Promise<{ message: string }> {
    const parsed = resetRequestSchema.safeParse({ email });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'البريد الإلكتروني غير صالح');
    }
    if (!this.auth.resendVerification) {
      return {
        message: 'إذا كان الحساب غير مفعّل بعد، فسيتم إرسال رابط التأكيد إلى بريدك الإلكتروني.',
      };
    }
    return this.auth.resendVerification(parsed.data.email, appUrl);
  }

  async establishSessionFromTokens(
    accessToken: string,
    refreshToken?: string,
  ): Promise<AuthSessionResult> {
    if (!this.auth.establishSessionFromTokens) {
      throw new Error('تبادل الجلسة غير مدعوم في هذا الوضع');
    }
    return this.auth.establishSessionFromTokens(accessToken, refreshToken);
  }

  async completeOAuthHandoff(handoffToken: string): Promise<AuthSessionResult> {
    if (!this.auth.completeOAuthHandoff) {
      throw new Error('تسليم جلسة المصادقة غير مدعوم في هذا الوضع');
    }
    const session = await this.auth.completeOAuthHandoff(handoffToken);
    await this.auditLogger?.recordEvent({
      actorId: session.user.id,
      action: 'auth.oauth_handoff',
      targetType: 'user',
      targetId: session.user.id,
    });
    return session;
  }

  async changePassword(
    currentPassword: string,
    newPassword: string,
    accessToken?: string,
  ): Promise<void> {
    if (!this.auth.changePassword) {
      throw new Error('تغيير كلمة المرور غير مدعوم في هذا الوضع');
    }
    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'كلمة المرور غير مستوفية للشروط');
    }
    await this.auth.changePassword(
      parsed.data.currentPassword,
      parsed.data.newPassword,
      accessToken,
    );
  }

  async changeEmail(
    newEmail: string,
    accessToken?: string,
  ): Promise<{ pendingConfirmation: boolean }> {
    if (!this.auth.changeEmail) {
      throw new Error('تغيير البريد الإلكتروني غير مدعوم في هذا الوضع');
    }
    const parsed = changeEmailSchema.safeParse({ newEmail });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'البريد الإلكتروني غير صالح');
    }
    return this.auth.changeEmail(parsed.data.newEmail, accessToken);
  }

  async listActiveSessions(accessToken?: string): Promise<readonly ActiveSessionItem[]> {
    if (!this.auth.listActiveSessions) return [];
    return this.auth.listActiveSessions(accessToken);
  }

  async revokeSession(sessionId: string, accessToken?: string): Promise<void> {
    if (!this.auth.revokeSession) return;
    await this.auth.revokeSession(sessionId, accessToken);
  }

  async softDeleteAccount(accessToken?: string): Promise<void> {
    if (!this.auth.softDeleteAccount) {
      throw new Error('حذف الحساب غير مدعوم في هذا الوضع');
    }
    await this.auth.softDeleteAccount(accessToken);
  }
}
