import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  LogIn,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  Button,
  Input,
  PasswordInput,
  SocialAuthButtons,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { AuthLayout } from './AuthLayout';

interface LoginPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { login, session, authError, clearAuthError } = useAuth();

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

  const oauthNotice = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const oauthState = params.get('oauth');
    const reason = params.get('reason')?.trim();
    if (oauthState === 'demo-unavailable') {
      return {
        tone: 'warning' as const,
        message: isRtl
          ? 'تسجيل الدخول عبر Google و GitHub يتطلب تفعيل بيئة Supabase الإنتاجية. يمكنك المتابعة الآن عبر تسجيل الدخول اليدوي.'
          : 'Google & GitHub OAuth require production Supabase configuration. Please sign in manually below.',
      };
    }
    if (oauthState === 'error') {
      return {
        tone: 'error' as const,
        message:
          reason && reason !== 'missing_oauth_code'
            ? reason
            : isRtl
              ? 'تعذر إكمال المصادقة عبر المزود الخارجي. يرجى المحاولة مجدداً أو الدخول بالبريد الإلكتروني.'
              : 'Could not complete external provider sign-in. Please retry or use email sign-in.',
      };
    }
    return null;
  }, [isRtl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    clearAuthError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError(
        isRtl
          ? 'يرجى إدخال البريد الإلكتروني وكلمة المرور.'
          : 'Please enter both your email address and password.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
      onNavigatePath('/settings/profile');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'بيانات الدخول غير صحيحة'
            : 'Invalid email or password',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      maxWidth="sm"
      onNavigatePath={onNavigatePath}
      title={isRtl ? 'تسجيل الدخول إلى تطوير اليمن' : 'Sign In to Yemen Devs'}
      subtitle={
        isRtl
          ? 'ادخل عبر حسابك في Google أو GitHub للمزامنة الفورية، أو استخدم البريد الإلكتروني.'
          : 'Sign in with Google or GitHub for instant RLS sync, or continue with your email.'
      }
      footerSwitch={
        <>
          <span>{isRtl ? 'ليس لديك حساب بعد؟ ' : "Don't have an account yet? "}</span>
          <button
            type="button"
            onClick={() => onNavigatePath('/register')}
            className="text-[#0f766e] dark:text-[#5eead4] font-bold hover:underline cursor-pointer"
          >
            {isRtl ? 'إنشاء حساب مطور' : 'Create developer account'}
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
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-xs font-bold text-[var(--ydc-text)]">
                {isRtl
                  ? `أنت مسجل الدخول حالياً باسم ${session.user.displayName}`
                  : `Signed in as ${session.user.displayName}`}
              </p>
              <p className="text-[11px] font-mono-tabular text-[var(--ydc-text-muted)] truncate" dir="ltr">
                @{session.user.username}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="primary"
              className="ydc-cta-gradient"
              onClick={() => onNavigatePath('/settings/profile')}
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isRtl ? 'الانتقال لإعدادات الملف' : 'Go to Profile Settings'}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => onNavigatePath('/')}
            >
              <span>{isRtl ? 'استعراض المنصة' : 'Browse Feed'}</span>
            </Button>
          </div>
        </div>
      ) : null}

      {/* OAuth Redirect Notice Banner */}
      {oauthNotice ? (
        <div
          role={oauthNotice.tone === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-3.5 py-3 text-xs text-start flex items-start gap-2.5 ${
            oauthNotice.tone === 'warning'
              ? 'border-[var(--ydc-warning-border)] bg-[var(--ydc-warning-bg)] text-[var(--ydc-warning-text)]'
              : 'border-[var(--ydc-error-border)] bg-[var(--ydc-error-bg)] text-[var(--ydc-error-text)]'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-relaxed">{oauthNotice.message}</span>
        </div>
      ) : null}

      {/* Validation / Auth Error Alert */}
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
          {isRtl ? 'الدخول السريع بحسابات المطورين' : 'Quick developer sign-in'}
        </p>
        <SocialAuthButtons
          isRtl={isRtl}
          mode="signin"
          pendingProvider={pendingProvider}
          onProviderClick={(provider) => setPendingProvider(provider)}
        />
      </div>

      {/* Hairline Divider */}
      <div className="relative flex items-center py-0.5">
        <div className="flex-grow border-t border-[var(--ydc-border)]" />
        <span className="shrink mx-3 text-xs font-medium text-[var(--ydc-text-muted)]">
          {isRtl ? 'أو عبر البريد الإلكتروني' : 'Or with email and password'}
        </span>
        <div className="flex-grow border-t border-[var(--ydc-border)]" />
      </div>

      {/* Manual Email & Password Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-start" noValidate>
        <Input
          id="login-email"
          type="email"
          label={isRtl ? 'البريد الإلكتروني' : 'Email Address'}
          placeholder="developer@yemendevs.org"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />

        <PasswordInput
          id="login-password"
          label={isRtl ? 'كلمة المرور' : 'Password'}
          placeholder="••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />

        <div className="flex items-center justify-between gap-2 text-xs pt-0.5">
          <button
            type="button"
            onClick={() => onNavigatePath('/forgot-password')}
            className="text-[#0f766e] dark:text-[#5eead4] hover:underline cursor-pointer font-semibold whitespace-nowrap"
          >
            {isRtl ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
          </button>
          <button
            type="button"
            onClick={() => onNavigatePath('/verify-email')}
            className="text-[var(--ydc-text-muted)] hover:text-[#d97706] dark:hover:text-[#fbbf24] hover:underline cursor-pointer font-medium whitespace-nowrap transition-colors"
          >
            {isRtl ? 'تأكيد البريد' : 'Verify email'}
          </button>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={submitting}
          className="w-full mt-1 font-bold ydc-cta-gradient shadow-md"
        >
          <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {submitting
              ? isRtl
                ? 'جاري التحقق والدخول...'
                : 'Signing in...'
              : isRtl
                ? 'تسجيل الدخول'
                : 'Sign In'}
          </span>
        </Button>
      </form>
    </AuthLayout>
  );
};
