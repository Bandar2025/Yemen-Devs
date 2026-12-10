import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, MailCheck, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button, Input } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { AuthLayout } from './AuthLayout';

interface VerifyEmailPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const VerifyEmailPage: React.FC<VerifyEmailPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { verifyEmail, resendVerification, establishSessionFromTokens, session } = useAuth();

  const initialUrlState = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        token: '',
        tokenType: 'signup' as 'signup' | 'email',
        code: '',
        email: '',
        accessToken: '',
        refreshToken: '',
        errorDescription: '',
      };
    }
    const search = new URLSearchParams(window.location.search);
    const hashRaw = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hash = new URLSearchParams(hashRaw);

    const rawType = search.get('type') ?? hash.get('type');
    return {
      token: search.get('token') ?? search.get('token_hash') ?? '',
      tokenType: (rawType === 'email' ? 'email' : 'signup') as 'signup' | 'email',
      code: search.get('code') ?? '',
      email: search.get('email') ?? '',
      accessToken: hash.get('access_token') ?? '',
      refreshToken: hash.get('refresh_token') ?? '',
      errorDescription:
        search.get('error_description') ?? hash.get('error_description') ?? '',
    };
  }, []);

  const [token, setToken] = useState(initialUrlState.token);
  const [resendEmail, setResendEmail] = useState(initialUrlState.email);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    initialUrlState.errorDescription || null,
  );
  const autoAttemptedRef = useRef(false);

  useEffect(() => {
    if (autoAttemptedRef.current || typeof window === 'undefined') return;
    autoAttemptedRef.current = true;

    if (initialUrlState.errorDescription) {
      return;
    }

    if (initialUrlState.accessToken) {
      setSubmitting(true);
      establishSessionFromTokens(
        initialUrlState.accessToken,
        initialUrlState.refreshToken || undefined,
      )
        .then(() => {
          setVerified(true);
          window.history.replaceState(null, '', '/verify-email');
        })
        .catch((err) => {
          setError(
            err instanceof Error
              ? err.message
              : isRtl
                ? 'انتهت صلاحية رابط التحقق أو تم استخدامه مسبقاً.'
                : 'Verification link expired or already used.',
          );
        })
        .finally(() => setSubmitting(false));
      return;
    }

    if (initialUrlState.code) {
      window.location.replace(`/api/auth/callback${window.location.search}`);
      return;
    }

    if (initialUrlState.token) {
      setSubmitting(true);
      verifyEmail(initialUrlState.token, initialUrlState.tokenType)
        .then((ok) => {
          if (ok) {
            setVerified(true);
            window.history.replaceState(null, '', '/verify-email');
          }
        })
        .catch((err) => {
          setError(
            err instanceof Error
              ? err.message
              : isRtl
                ? 'تعذر التحقق من الرمز'
                : 'Verification failed',
          );
        })
        .finally(() => setSubmitting(false));
    }
  }, [
    establishSessionFromTokens,
    initialUrlState,
    isRtl,
    verifyEmail,
  ]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const ok = await verifyEmail(token, initialUrlState.tokenType);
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

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResendMessage(null);
    const cleaned = resendEmail.trim();
    if (!cleaned) return;

    setResending(true);
    try {
      const res = await resendVerification(cleaned);
      setResendMessage(res.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'تعذر إعادة إرسال رابط التحقق'
            : 'Could not resend verification link',
      );
    } finally {
      setResending(false);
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
          ? 'افتح رابط التأكيد المرسل إلى بريدك الإلكتروني أو أدخل رمز التفعيل يدوياً.'
          : 'Open the verification link sent to your inbox or enter your verification token below.'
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

      {resendMessage ? (
        <div
          role="status"
          className="rounded-xl border border-[var(--ydc-success-border)] bg-[var(--ydc-success-bg)] px-3.5 py-3 text-xs text-[var(--ydc-success-text)] text-start flex items-start gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-relaxed">{resendMessage}</span>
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
              {session.isAuthenticated
                ? isRtl
                  ? 'تم تأكيد البريد الإلكتروني وتسجيل دخولك بنجاح!'
                  : 'Email verified and signed in successfully!'
                : isRtl
                  ? 'تم تأكيد البريد الإلكتروني بنجاح! يمكنك الآن تسجيل الدخول.'
                  : 'Email verified successfully! You can now sign in.'}
            </span>
          </div>
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full ydc-cta-gradient font-bold"
            onClick={() => onNavigatePath(session.isAuthenticated ? '/settings/profile' : '/login')}
          >
            {session.isAuthenticated
              ? isRtl
                ? 'الانتقال إلى الملف الشخصي'
                : 'Go to Profile Settings'
              : isRtl
                ? 'الانتقال إلى تسجيل الدخول'
                : 'Go to Sign In'}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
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

          <div className="pt-4 border-t border-[var(--ydc-border)] space-y-3 text-start">
            <p className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
              {isRtl
                ? 'لم تصلك رسالة التفعيل أو انتهت صلاحيتها؟'
                : "Didn't receive the email or link expired?"}
            </p>
            <form onSubmit={handleResend} className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1">
                <Input
                  id="resend-verify-email"
                  type="email"
                  placeholder="developer@yemendevs.org"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  required
                  aria-label={isRtl ? 'البريد الإلكتروني لإعادة الإرسال' : 'Email for resend'}
                />
              </div>
              <Button
                type="submit"
                variant="secondary"
                disabled={resending || !resendEmail.trim()}
                className="shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {resending
                    ? isRtl
                      ? 'جاري الإرسال...'
                      : 'Sending...'
                    : isRtl
                      ? 'إعادة الإرسال'
                      : 'Resend'}
                </span>
              </Button>
            </form>
          </div>
        </div>
      )}
    </AuthLayout>
  );
};
