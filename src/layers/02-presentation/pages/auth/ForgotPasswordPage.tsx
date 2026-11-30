import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Button, Card, Input } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';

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
      setError(err instanceof Error ? err.message : 'تعذر إرسال الطلب');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-6">
      <Card className="space-y-5">
        <div className="space-y-1.5 text-start">
          <div className="inline-flex items-center gap-2 text-[var(--ydc-accent)] text-xs font-semibold">
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'استعادة الوصول' : 'Account Recovery'}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
            {isRtl ? 'استعادة كلمة المرور' : 'Forgot Password'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ydc-text-muted)] leading-relaxed">
            {isRtl
              ? 'أدخل بريدك الإلكتروني لإرسال رابط إعادة تعيين كلمة المرور.'
              : 'Enter your email address to receive a password reset link.'}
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

        {statusMessage ? (
          <div className="flex flex-col gap-3">
            <div
              role="status"
              className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-3 text-xs text-emerald-800 dark:text-emerald-200 text-start"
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
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="forgot-email"
              type="email"
              label={isRtl ? 'البريد الإلكتروني' : 'Email'}
              placeholder="developer@yemendevs.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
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

        <button
          type="button"
          onClick={() => onNavigatePath('/login')}
          className="text-xs text-[var(--ydc-accent)] hover:underline text-start cursor-pointer"
        >
          {isRtl ? 'العودة إلى تسجيل الدخول' : 'Back to Sign In'}
        </button>
      </Card>
    </div>
  );
};
