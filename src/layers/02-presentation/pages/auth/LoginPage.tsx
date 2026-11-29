import React, { useState } from 'react';
import { LogIn, ShieldCheck } from 'lucide-react';
import { Button, Card, Input, PasswordInput } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';

interface LoginPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      onNavigatePath('/settings/profile');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'بيانات الدخول غير صحيحة',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <Card className="p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5 text-start">
          <div className="inline-flex items-center gap-2 text-[var(--ydc-accent)] text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'بوابة المصادقة الآمنة' : 'Secure Auth Gateway'}</span>
          </div>
          <h2 className="text-xl font-bold text-[var(--ydc-text)]">
            {isRtl ? 'تسجيل الدخول' : 'Sign In'}
          </h2>
          <p className="text-xs text-[var(--ydc-text-muted)] leading-relaxed">
            {isRtl
              ? 'أدخل بريدك الإلكتروني وكلمة المرور للوصول إلى ملفك الشخصي وإعدادات حسابك.'
              : 'Enter your email and password to access your developer profile and settings.'}
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 text-start"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <Input
            id="login-email"
            type="email"
            label={isRtl ? 'البريد الإلكتروني' : 'Email'}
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

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => onNavigatePath('/forgot-password')}
              className="text-[var(--ydc-accent)] hover:underline cursor-pointer"
            >
              {isRtl ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
            </button>
            <button
              type="button"
              onClick={() => onNavigatePath('/register')}
              className="text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] hover:underline cursor-pointer"
            >
              {isRtl ? 'إنشاء حساب جديد' : 'Create account'}
            </button>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>
              {submitting
                ? isRtl
                  ? 'جاري تسجيل الدخول...'
                  : 'Signing in...'
                : isRtl
                  ? 'تسجيل الدخول'
                  : 'Sign In'}
            </span>
          </Button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--ydc-border)]" />
          <span className="shrink mx-3 text-[11px] text-[var(--ydc-text-muted)]">
            {isRtl ? 'أو' : 'OR'}
          </span>
          <div className="flex-grow border-t border-[var(--ydc-border)]" />
        </div>

        <a
          href="/api/auth/google"
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:bg-[var(--ydc-surface-muted)] text-sm font-medium text-[var(--ydc-text)] transition-colors"
        >
          <span>{isRtl ? 'المتابعة باستخدام Google' : 'Continue with Google'}</span>
        </a>
      </Card>
    </div>
  );
};
