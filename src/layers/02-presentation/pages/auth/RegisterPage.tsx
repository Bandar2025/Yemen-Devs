import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { BrandLockup, Button, Card, Input, PasswordInput } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';

interface RegisterPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { register } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await register({
        displayName,
        username,
        email,
        password,
      });
      const query = result.demoVerificationToken
        ? `?token=${encodeURIComponent(result.demoVerificationToken)}`
        : '';
      onNavigatePath(`/verify-email${query}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر إنشاء الحساب',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-6">
      <Card className="space-y-5">
        <div className="space-y-3 text-start">
          <BrandLockup size="md" />
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
              {isRtl ? 'إنشاء حساب مطور جديد' : 'Create Developer Account'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ydc-text-muted)] leading-relaxed">
              {isRtl
                ? 'أنشئ حسابك في Yemen Devs مع تأكيد البريد الإلكتروني.'
                : 'Create your Yemen Devs account with mandatory email verification.'}
            </p>
          </div>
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
            id="register-display-name"
            type="text"
            label={isRtl ? 'الاسم الظاهر' : 'Display Name'}
            placeholder={isRtl ? 'أحمد الصنعاني' : 'Ahmed Al-Sanaani'}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />

          <Input
            id="register-username"
            type="text"
            label={isRtl ? 'اسم المستخدم (Username)' : 'Username'}
            placeholder="ahmed_dev"
            helperText={
              isRtl
                ? 'أحرف إنجليزية صغيرة وأرقام وشرطة سفلية فقط (3–30 حرفاً)'
                : 'Lowercase letters, numbers, underscores (3-30 chars)'
            }
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <Input
            id="register-email"
            type="email"
            label={isRtl ? 'البريد الإلكتروني' : 'Email'}
            placeholder="ahmed@yemendevs.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />

          <PasswordInput
            id="register-password"
            label={isRtl ? 'كلمة المرور' : 'Password'}
            helperText={
              isRtl
                ? '10 أحرف على الأقل، وتجنب الكلمات الشائعة أو استخدام البريد'
                : 'At least 10 characters, avoid common passwords'
            }
            placeholder="••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>
              {submitting
                ? isRtl
                  ? 'جاري إنشاء الحساب...'
                  : 'Creating account...'
                : isRtl
                  ? 'إنشاء الحساب'
                  : 'Create Account'}
            </span>
          </Button>
        </form>

        <div className="text-center text-xs text-[var(--ydc-text-muted)]">
          {isRtl ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}
          <button
            type="button"
            onClick={() => onNavigatePath('/login')}
            className="text-[var(--ydc-accent)] font-medium hover:underline cursor-pointer"
          >
            {isRtl ? 'تسجيل الدخول' : 'Sign In'}
          </button>
        </div>
      </Card>
    </div>
  );
};
