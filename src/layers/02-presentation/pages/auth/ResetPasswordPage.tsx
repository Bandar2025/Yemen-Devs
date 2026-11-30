import React, { useMemo, useState } from 'react';
import { Button, Card, Input, PasswordInput } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';

interface ResetPasswordPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { confirmPasswordReset } = useAuth();

  const initialToken = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return params.get('token') ?? params.get('token_hash') ?? '';
  }, []);

  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await confirmPasswordReset(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إعادة تعيين كلمة المرور');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-6">
      <Card className="space-y-5">
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] text-start leading-snug">
          {isRtl ? 'تعيين كلمة مرور جديدة' : 'Set New Password'}
        </h2>

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 text-start"
          >
            {error}
          </div>
        ) : null}

        {done ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-emerald-700 dark:text-emerald-300 text-start">
              {isRtl
                ? 'تم تحديث كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.'
                : 'Password updated successfully. You may now sign in.'}
            </p>
            <Button
              type="button"
              variant="primary"
              onClick={() => onNavigatePath('/login')}
            >
              {isRtl ? 'تسجيل الدخول' : 'Sign In'}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="reset-token"
              type="text"
              label={isRtl ? 'رمز الاستعادة' : 'Reset Token'}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
            <PasswordInput
              id="reset-password"
              label={isRtl ? 'كلمة المرور الجديدة' : 'New Password'}
              helperText={
                isRtl
                  ? '10 أحرف على الأقل'
                  : 'At least 10 characters'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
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
      </Card>
    </div>
  );
};
