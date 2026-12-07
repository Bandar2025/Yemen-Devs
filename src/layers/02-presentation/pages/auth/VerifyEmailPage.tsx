import React, { useMemo, useState } from 'react';
import { CheckCircle2, MailCheck, ShieldAlert } from 'lucide-react';
import { Button, Input } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { AuthLayout } from './AuthLayout';

interface VerifyEmailPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const VerifyEmailPage: React.FC<VerifyEmailPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { verifyEmail } = useAuth();

  const initialToken = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return params.get('token') ?? params.get('token_hash') ?? '';
  }, []);

  const [token, setToken] = useState(initialToken);
  const [verified, setVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const ok = await verifyEmail(token);
      setVerified(ok);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'تعذر التحقق من الرمز'
            : 'Verification failed',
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
          <MailCheck className="w-4 h-4" aria-hidden="true" />
          <span>{isRtl ? 'التحقق من البريد الإلكتروني' : 'Email Verification'}</span>
        </>
      }
      title={isRtl ? 'تأكيد البريد الإلكتروني' : 'Confirm Your Email'}
      subtitle={
        isRtl
          ? 'أدخل رمز التفعيل المرسل إلى بريدك الإلكتروني لتفعيل حسابك قبل تسجيل الدخول.'
          : 'Enter the verification token sent to your email to activate your account before signing in.'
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

      {verified ? (
        <div className="flex flex-col gap-4">
          <div
            role="status"
            className="rounded-xl border border-[var(--ydc-success-border)] bg-[var(--ydc-success-bg)] px-4 py-3 text-xs text-[var(--ydc-success-text)] flex items-center gap-2.5 text-start"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isRtl
                ? 'تم تأكيد البريد الإلكتروني بنجاح! يمكنك الآن تسجيل الدخول.'
                : 'Email verified successfully! You can now sign in.'}
            </span>
          </div>
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full ydc-cta-gradient font-bold"
            onClick={() => onNavigatePath('/login')}
          >
            {isRtl ? 'الانتقال إلى تسجيل الدخول' : 'Go to Sign In'}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleVerify} className="flex flex-col gap-4 text-start">
          <Input
            id="verify-token"
            type="text"
            label={isRtl ? 'رمز التحقق' : 'Verification Token'}
            placeholder="verify_..."
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full ydc-cta-gradient font-bold"
            disabled={submitting || !token.trim()}
          >
            {submitting
              ? isRtl
                ? 'جاري التأكيد...'
                : 'Verifying...'
              : isRtl
                ? 'تأكيد البريد الإلكتروني'
                : 'Verify Email'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};
