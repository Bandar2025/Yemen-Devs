import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  BrandMark,
  Button,
  SocialAuthButtons,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { AuthLayout } from './AuthLayout';

interface AuthCallbackPageProps {
  readonly onNavigatePath: (path: string) => void;
}

type CallbackPhase = 'verifying' | 'success' | 'error';

export const AuthCallbackPage: React.FC<AuthCallbackPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { session, refreshUser, establishSessionFromTokens } = useAuth();
  const shouldReduceMotion = useReducedMotion();

  const urlState = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        errorMessage: null as string | null,
        code: '',
        accessToken: '',
        refreshToken: '',
      };
    }
    const params = new URLSearchParams(window.location.search);
    const hashRaw = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hash = new URLSearchParams(hashRaw);

    const err = params.get('error') ?? hash.get('error');
    const oauthErr = params.get('oauth');
    const description =
      params.get('error_description') ?? hash.get('error_description') ?? params.get('reason');

    let errorMessage: string | null = null;
    if (description) {
      errorMessage = description;
    } else if (err || oauthErr === 'error') {
      errorMessage = isRtl
        ? 'تم إلغاء عملية المصادقة أو تعذر إكمال التحقق مع مزود الخدمة.'
        : 'Authentication was cancelled or could not be verified with the provider.';
    } else if (oauthErr === 'demo-unavailable') {
      errorMessage = isRtl
        ? 'المصادقة عبر المزود الخارجي تتطلب إعداد Supabase الإنتاجي.'
        : 'External OAuth requires production Supabase configuration.';
    }

    return {
      errorMessage,
      code: params.get('code') ?? '',
      accessToken: hash.get('access_token') ?? '',
      refreshToken: hash.get('refresh_token') ?? '',
    };
  }, [isRtl]);

  const urlErrorMessage = urlState.errorMessage;
  const [hasRefreshed, setHasRefreshed] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [pendingProvider, setPendingProvider] = useState<'google' | 'github' | null>(null);

  useEffect(() => {
    if (urlErrorMessage || typeof window === 'undefined') return;

    if (urlState.code) {
      window.location.replace(`/api/auth/callback${window.location.search}`);
      return;
    }

    let cancelled = false;
    const finish = urlState.accessToken
      ? establishSessionFromTokens(
          urlState.accessToken,
          urlState.refreshToken || undefined,
        ).then(() => {
          window.history.replaceState(null, '', '/auth/callback');
        })
      : refreshUser();

    finish
      .then(() => {
        if (!cancelled) {
          setHasRefreshed(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setRefreshError(
            err instanceof Error
              ? err.message
              : isRtl
                ? 'تعذر التحقق من جلسة الدخول.'
                : 'Unable to verify authentication session.',
          );
          setHasRefreshed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    establishSessionFromTokens,
    isRtl,
    refreshUser,
    urlErrorMessage,
    urlState.accessToken,
    urlState.code,
    urlState.refreshToken,
  ]);

  const phase: CallbackPhase = useMemo(() => {
    if (urlErrorMessage || refreshError) return 'error';
    if (!hasRefreshed || session.loading) return 'verifying';
    if (session.isAuthenticated) return 'success';
    return 'error';
  }, [hasRefreshed, refreshError, session.isAuthenticated, session.loading, urlErrorMessage]);

  useEffect(() => {
    if (phase !== 'success') return;
    const timer = window.setTimeout(() => {
      onNavigatePath('/settings/profile');
    }, 700);
    return () => window.clearTimeout(timer);
  }, [onNavigatePath, phase]);

  const resolvedError =
    urlErrorMessage ||
    refreshError ||
    (isRtl
      ? 'لم يتم العثور على جلسة مصادقة صالحة. يمكنك إعادة المحاولة عبر Google أو GitHub أو الدخول اليدوي.'
      : 'No active authentication session was detected. Retry with Google, GitHub, or email sign-in.');

  return (
    <AuthLayout maxWidth="sm" onNavigatePath={onNavigatePath}>
      {phase === 'verifying' ? (
        <div className="py-4 text-center space-y-5" aria-live="polite" aria-busy="true">
          <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
            <span
              className={`absolute inset-0 rounded-full border-2 border-[#14b8a6]/25 border-t-[#14b8a6] border-e-[#d97706] ${
                shouldReduceMotion ? '' : 'animate-spin'
              }`}
              aria-hidden="true"
            />
            <BrandMark size="md" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-lg sm:text-xl font-extrabold text-[var(--ydc-text)]">
              {isRtl ? 'جاري إكمال تسجيل الدخول...' : 'Completing Authentication...'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
              {isRtl
                ? 'يتم الآن التحقق من الجلسة ومزامنة ملفك في تطوير اليمن.'
                : 'Verifying your OAuth session and syncing your Yemen Devs profile.'}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0f766e] dark:text-[#5eead4]">
            <Loader2
              className={`w-4 h-4 ${shouldReduceMotion ? '' : 'animate-spin'}`}
              aria-hidden="true"
            />
            <span>{isRtl ? 'تأمين الجلسة...' : 'Securing session...'}</span>
          </div>
        </div>
      ) : phase === 'success' ? (
        <div className="py-3 text-center space-y-5" role="status" aria-live="polite">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#14b8a6]/15 border border-[#14b8a6]/35 flex items-center justify-center text-[#0f766e] dark:text-[#5eead4]">
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-lg sm:text-xl font-extrabold text-[var(--ydc-text)]">
              {isRtl ? 'تم تسجيل الدخول بنجاح' : 'Authentication Successful'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
              {session.user
                ? isRtl
                  ? `مرحباً ${session.user.displayName}، جاري توجيهك إلى إعدادات ملفك الشخصي.`
                  : `Welcome ${session.user.displayName}, redirecting to your profile settings.`
                : isRtl
                  ? 'جاري توجيهك إلى إعدادات ملفك الشخصي.'
                  : 'Redirecting you to your profile settings.'}
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full ydc-cta-gradient font-bold"
            onClick={() => onNavigatePath('/settings/profile')}
          >
            <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRtl ? 'المتابعة إلى الملف الشخصي' : 'Continue to Profile'}</span>
          </Button>
        </div>
      ) : (
        <div className="space-y-5 text-start" role="alert">
          <div className="rounded-2xl border border-[var(--ydc-error-border)] bg-[var(--ydc-error-bg)] p-4 flex items-start gap-3">
            <ShieldAlert
              className="w-5 h-5 text-[var(--ydc-error-text)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h1 className="text-sm font-bold text-[var(--ydc-text)]">
                {isRtl ? 'تعذر إكمال المصادقة' : 'Could Not Complete Sign-In'}
              </h1>
              <p className="text-xs text-[var(--ydc-error-text)] leading-relaxed">
                {resolvedError}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
              {isRtl ? 'إعادة المحاولة عبر مزود المطورين' : 'Retry with developer provider'}
            </p>
            <SocialAuthButtons
              isRtl={isRtl}
              mode="signin"
              pendingProvider={pendingProvider}
              onProviderClick={(provider) => setPendingProvider(provider)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[var(--ydc-border)]">
            <Button
              type="button"
              variant="primary"
              className="w-full ydc-cta-gradient"
              onClick={() => onNavigatePath('/login')}
            >
              <span>{isRtl ? 'الدخول اليدوي بالبريد' : 'Email Sign-In'}</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => onNavigatePath('/')}
            >
              <span>{isRtl ? 'العودة للرئيسية' : 'Back to Home'}</span>
            </Button>
          </div>
        </div>
      )}
    </AuthLayout>
  );
};
