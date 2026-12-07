import React, { useState } from 'react';
import { KeyRound, ShieldAlert } from 'lucide-react';
import { Button, Input } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { AuthLayout } from './AuthLayout';

interface ForgotPasswordPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email);
      setStatusMessage(res.message);
      setDemoToken(res.demoResetToken ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'تعذر إرسال الطلب'
            : 'Unable to send reset request',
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
          <KeyRound className="w-4 h-4 text-[#d97706]" aria-hidden="true" />
          <span>{isRtl ? 'استعادة الوصول' : 'Account Recovery'}</span>
        </>
      }
      title={isRtl ? 'استعادة كلمة المرور' : 'Forgot Password'}
      subtitle={
        isRtl
          ? 'أدخل بريدك الإلكتروني لإرسال رابط إعادة تعيين كلمة المرور.'
          : 'Enter your email address to receive a password reset link.'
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

      {statusMessage ? (
        <div className="flex flex-col gap-3">
          <div
            role="status"
            className="rounded-xl border border-[var(--ydc-success-border)] bg-[var(--ydc-success-bg)] px-3.5 py-3 text-xs text-[var(--ydc-success-text)] text-start leading-relaxed"
          >
            {statusMessage}
          </div>
          {demoToken ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                onNavigatePath(`/reset-password?token=${encodeURIComponent(demoToken)}`)
              }
            >
              {isRtl ? 'إكمال إعادة التعيين (Demo)' : 'Continue Reset (Demo)'}
            </Button>
          ) : null}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-start">
          <Input
            id="forgot-email"
            type="email"
            label={isRtl ? 'البريد الإلكتروني' : 'Email'}
            placeholder="developer@yemendevs.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
                ? 'جاري الإرسال...'
                : 'Sending...'
              : isRtl
                ? 'إرسال رابط الاستعادة'
                : 'Send Reset Link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};
