import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Button, Input, PasswordInput } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { AuthLayout } from './AuthLayout';

interface ResetPasswordPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { confirmPasswordReset } = useAuth();

  const initialResetParams = useMemo(() => {
    if (typeof window === 'undefined') {
      return { token: '', accessToken: '', errorDescription: '' };
    }
    const params = new URLSearchParams(window.location.search);
    const hashRaw = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hash = new URLSearchParams(hashRaw);
    return {
      token: params.get('token') ?? params.get('token_hash') ?? params.get('code') ?? '',
      accessToken: hash.get('access_token') ?? '',
      errorDescription:
        params.get('error_description') ?? hash.get('error_description') ?? '',
    };
  }, []);

  const [token, setToken] = useState(initialResetParams.token);
  const [hashAccessToken, setHashAccessToken] = useState(initialResetParams.accessToken);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(
    initialResetParams.errorDescription || null,
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && initialResetParams.accessToken && window.location.hash) {
      window.history.replaceState(null, '', '/reset-password');
    }
  }, [initialResetParams.accessToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await confirmPasswordReset(
        token || (hashAccessToken ? 'recovery-session' : ''),
        password,
        hashAccessToken || undefined,
      );
      setDone(true);
      setHashAccessToken('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'تعذر إعادة تعيين كلمة المرور'
            : 'Unable to reset password',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      maxWidth="sm"
      onNavigatePath={onNavigatePath}
      headerBadge={
        <>
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>{isRtl ? 'تحديث الأمان' : 'Security Update'}</span>
        </>
      }
      title={isRtl ? 'تعيين كلمة مرور جديدة' : 'Set New Password'}
      subtitle={
        isRtl
          ? 'اختر كلمة مرور قوية مكونة من 10 أحرف على الأقل لحماية حسابك.'
          : 'Choose a strong password of at least 10 characters to protect your account.'
      }
      footerSwitch={
        <button
          type="button"
          onClick={() => onNavigatePath('/login')}
          className="text-[#0f766e] dark:text-[#5eead4] font-bold hover:underline cursor-pointer"
        >
          {isRtl ? 'العودة إلى تسجيل الدخول' : 'Back to Sign In'}
        </button>
      }
    >
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--ydc-error-border)] bg-[var(--ydc-error-bg)] px-3.5 py-3 text-xs text-[var(--ydc-error-text)] text-start flex items-start gap-2.5"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-relaxed">{error}</span>
        </div>
      ) : null}

      {done ? (
        <div className="flex flex-col gap-4">
          <div
            role="status"
            className="rounded-xl border border-[var(--ydc-success-border)] bg-[var(--ydc-success-bg)] px-4 py-3 text-xs text-[var(--ydc-success-text)] flex items-center gap-2.5 text-start"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isRtl
                ? 'تم تحديث كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.'
                : 'Password updated successfully. You may now sign in.'}
            </span>
          </div>
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full ydc-cta-gradient font-bold"
            onClick={() => onNavigatePath('/login')}
          >
            {isRtl ? 'تسجيل الدخول' : 'Sign In'}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-start">
          {!hashAccessToken ? (
            <Input
              id="reset-token"
              type="text"
              label={isRtl ? 'رمز الاستعادة' : 'Reset Token'}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
          ) : null}
          <PasswordInput
            id="reset-password"
            label={isRtl ? 'كلمة المرور الجديدة' : 'New Password'}
            helperText={isRtl ? '10 أحرف على الأقل' : 'At least 10 characters'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full ydc-cta-gradient font-bold"
            disabled={submitting}
          >
            {submitting
              ? isRtl
                ? 'جاري الحفظ...'
                : 'Updating...'
              : isRtl
                ? 'حفظ كلمة المرور الجديدة'
                : 'Save New Password'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};
