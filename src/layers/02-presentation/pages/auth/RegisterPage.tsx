import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ShieldAlert,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  Button,
  Input,
  PasswordInput,
  SocialAuthButtons,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { AuthLayout } from './AuthLayout';

interface RegisterPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { register, session, authError, clearAuthError } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<'google' | 'github' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const prevAuthenticatedRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (session.loading) return;
    if (prevAuthenticatedRef.current === false && session.isAuthenticated) {
      setPendingProvider(null);
      onNavigatePath('/settings/profile');
    }
    prevAuthenticatedRef.current = session.isAuthenticated;
  }, [onNavigatePath, session.isAuthenticated, session.loading]);

  useEffect(() => {
    if (!authError) return;
    setPendingProvider(null);
    setError(authError);
  }, [authError]);

  const normalizedUsernamePreview = useMemo(
    () =>
      username
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, 30),
    [username],
  );

  const passwordStrength = useMemo(() => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 10) score += 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^a-zA-Z0-9]/.test(password) || password.length >= 14) score += 1;
    return score;
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    clearAuthError();

    const candidate = {
      displayName: displayName.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim(),
      password,
    };

    if (!candidate.displayName || !candidate.username || !candidate.email || !candidate.password) {
      setError(
        isRtl ? 'يرجى تعبئة جميع الحقول المطلوبة.' : 'Please complete all required fields.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await register(candidate);
      if (!result.requiresEmailVerification) {
        onNavigatePath('/settings/profile');
        return;
      }
      const nextParams = new URLSearchParams({ email: candidate.email });
      if (result.demoVerificationToken) {
        nextParams.set('token', result.demoVerificationToken);
      }
      onNavigatePath(`/verify-email?${nextParams.toString()}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'تعذر إنشاء الحساب'
            : 'Could not create account',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      maxWidth="md"
      onNavigatePath={onNavigatePath}
      title={isRtl ? 'إنشاء حساب مطور جديد' : 'Create Developer Account'}
      subtitle={
        isRtl
          ? 'انضم إلى مجتمع مهندسي اليمن عبر Google أو GitHub، أو أنشئ حسابك بالبريد الإلكتروني.'
          : 'Join Yemeni engineers instantly with Google or GitHub, or register with your email.'
      }
      footerSwitch={
        <>
          <span>{isRtl ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}</span>
          <button
            type="button"
            onClick={() => onNavigatePath('/login')}
            className="text-[#0f766e] dark:text-[#5eead4] font-bold hover:underline cursor-pointer"
          >
            {isRtl ? 'تسجيل الدخول' : 'Sign In'}
          </button>
        </>
      }
    >
      {/* Already Signed In Banner */}
      {session.isAuthenticated && session.user ? (
        <div
          role="status"
          className="rounded-2xl border border-[#14b8a6]/35 bg-[#14b8a6]/10 p-4 space-y-3 text-start"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="w-4 h-4 text-[#0f766e] dark:text-[#5eead4] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs font-semibold text-[var(--ydc-text)]">
              {isRtl
                ? `أنت مسجل الدخول بالفعل باسم ${session.user.displayName}`
                : `You are already signed in as ${session.user.displayName}`}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="primary"
            className="ydc-cta-gradient"
            onClick={() => onNavigatePath('/settings/profile')}
          >
            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRtl ? 'إدارة ملفك الشخصي' : 'Manage Profile'}</span>
          </Button>
        </div>
      ) : null}

      {/* Validation / Server Error Alert */}
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--ydc-error-border)] bg-[var(--ydc-error-bg)] px-3.5 py-3 text-xs text-[var(--ydc-error-text)] text-start flex items-start gap-2.5"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-relaxed">{error}</span>
        </div>
      ) : null}

      {/* Quick Developer OAuth: Google & GitHub */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold text-[var(--ydc-text-secondary)] text-start">
          {isRtl ? 'التسجيل السريع بحسابات المطورين' : 'Quick developer sign-up'}
        </p>
        <SocialAuthButtons
          isRtl={isRtl}
          mode="signup"
          pendingProvider={pendingProvider}
          onProviderClick={(provider) => setPendingProvider(provider)}
        />
      </div>

      {/* Hairline Divider */}
      <div className="relative flex items-center py-0.5">
        <div className="flex-grow border-t border-[var(--ydc-border)]" />
        <span className="shrink mx-3 text-xs font-medium text-[var(--ydc-text-muted)]">
          {isRtl ? 'أو التسجيل بالبريد الإلكتروني' : 'Or register with email'}
        </span>
        <div className="flex-grow border-t border-[var(--ydc-border)]" />
      </div>

      {/* Manual Registration Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-start" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            id="register-display-name"
            type="text"
            label={isRtl ? 'الاسم الظاهر' : 'Display Name'}
            placeholder={isRtl ? 'أحمد الصنعاني' : 'Ahmed Al-Sanaani'}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            autoComplete="name"
          />

          <Input
            id="register-username"
            type="text"
            label={isRtl ? 'اسم المستخدم' : 'Username'}
            placeholder="ahmed_dev"
            dir="ltr"
            helperText={
              normalizedUsernamePreview
                ? `@${normalizedUsernamePreview}`
                : isRtl
                  ? 'أحرف صغيرة، أرقام، أو _'
                  : 'a-z, 0-9, underscores'
            }
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
        </div>

        <Input
          id="register-email"
          type="email"
          label={isRtl ? 'البريد الإلكتروني' : 'Email Address'}
          placeholder="ahmed@yemendevs.org"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />

        <div className="space-y-2">
          <PasswordInput
            id="register-password"
            label={isRtl ? 'كلمة المرور' : 'Password'}
            helperText={
              isRtl
                ? '10 أحرف على الأقل، وتجنب كلمات المرور الشائعة'
                : 'At least 10 characters; avoid common passwords'
            }
            placeholder="••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />

          {password.length > 0 ? (
            <div className="grid grid-cols-4 gap-1.5 pt-0.5" aria-hidden="true">
              {[1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={`h-1 rounded-full transition-colors duration-150 ${
                    passwordStrength >= step
                      ? passwordStrength >= 3
                        ? 'bg-[#14b8a6]'
                        : 'bg-[#d97706]'
                      : 'bg-[var(--ydc-surface-muted)]'
                  }`}
                />
              ))}
            </div>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={submitting}
          className="w-full mt-1 font-bold ydc-cta-gradient shadow-md"
        >
          <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {submitting
              ? isRtl
                ? 'جاري إنشاء الحساب...'
                : 'Creating account...'
              : isRtl
                ? 'إنشاء الحساب'
                : 'Create Account'}
          </span>
        </Button>
      </form>
    </AuthLayout>
  );
};
