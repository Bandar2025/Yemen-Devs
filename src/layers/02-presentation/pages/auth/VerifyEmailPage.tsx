import React, { useMemo, useState } from 'react';
import { CheckCircle2, MailCheck } from 'lucide-react';
import { Button, Card, Input } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';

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
        err instanceof Error ? err.message : 'تعذر التحقق من الرمز',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-6">
      <Card className="space-y-5">
        <div className="space-y-1.5 text-start">
          <div className="inline-flex items-center gap-2 text-[var(--ydc-accent)] text-xs font-semibold">
            <MailCheck className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'التحقق من البريد الإلكتروني' : 'Email Verification'}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
            {isRtl ? 'تأكيد البريد الإلكتروني' : 'Confirm Your Email'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ydc-text-muted)] leading-relaxed">
            {isRtl
              ? 'أرسلنا رمز التفعيل إلى بريدك الإلكتروني. أدخل الرمز أو اضغط تأكيد لتفعيل الحساب قبل تسجيل الدخول.'
              : 'Enter the verification token sent to your email to activate your account before signing in.'}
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

        {verified ? (
          <div className="flex flex-col gap-4">
            <div
              role="status"
              className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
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
              onClick={() => onNavigatePath('/login')}
            >
              {isRtl ? 'الانتقال إلى تسجيل الدخول' : 'Go to Sign In'}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="flex flex-col gap-4">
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
      </Card>
    </div>
  );
};
