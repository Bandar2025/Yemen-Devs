import React, { useEffect, useState } from 'react';
import { LogOut, Monitor, Trash2 } from 'lucide-react';
import { Button, Card, Input, PasswordInput, SkeletonBlock } from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import type { ActiveSessionItem } from '../../../08-domain';

interface AccountSettingsPageProps {
  readonly onNavigatePath: (path: string) => void;
}

export const AccountSettingsPage: React.FC<AccountSettingsPageProps> = ({
  onNavigatePath,
}) => {
  const { isRtl } = useCommunityState();
  const {
    session,
    changePassword,
    changeEmail,
    listSessions,
    revokeSession,
    logout,
    deleteMyAccount,
  } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [sessions, setSessions] = useState<readonly ActiveSessionItem[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!session.loading && !session.isAuthenticated) {
      onNavigatePath('/login');
    }
  }, [session.loading, session.isAuthenticated, onNavigatePath]);

  useEffect(() => {
    if (session.isAuthenticated) {
      listSessions()
        .then(setSessions)
        .catch(() => setSessions([]));
    }
  }, [session.isAuthenticated, listSessions]);

  if (session.loading || !session.isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto py-4 sm:py-6">
        <SkeletonBlock lines={6} />
      </div>
    );
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setStatusMsg(isRtl ? 'تم تحديث كلمة المرور بنجاح.' : 'Password updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور');
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await changeEmail(newEmail);
      setNewEmail('');
      setStatusMsg(
        isRtl
          ? 'تم إرسال طلب تحديث البريد الإلكتروني.'
          : 'Email update confirmation requested.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحديث البريد');
    }
  };

  const handleLogout = async () => {
    await logout();
    onNavigatePath('/login');
  };

  const handleSoftDelete = async () => {
    await deleteMyAccount();
    onNavigatePath('/');
  };

  return (
    <div className="max-w-2xl mx-auto py-2 sm:py-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-start space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
            {isRtl ? 'إعدادات الحساب والأمان' : 'Account & Security Settings'}
          </h2>
          <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]" dir="ltr">
            {session.user?.email}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigatePath('/settings/profile')}
          >
            {isRtl ? 'إعدادات الملف الشخصي' : 'Profile Settings'}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRtl ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </Button>
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-700 dark:text-red-300 text-start"
        >
          {errorMsg}
        </div>
      ) : null}

      {statusMsg ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200 text-start"
        >
          {statusMsg}
        </div>
      ) : null}

      <Card className="space-y-4">
        <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] text-start leading-snug">
          {isRtl ? 'تغيير كلمة المرور' : 'Change Password'}
        </h3>
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <PasswordInput
            id="account-current-pw"
            label={isRtl ? 'كلمة المرور الحالية' : 'Current Password'}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <PasswordInput
            id="account-new-pw"
            label={isRtl ? 'كلمة المرور الجديدة' : 'New Password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" size="md">
            {isRtl ? 'تحديث كلمة المرور' : 'Update Password'}
          </Button>
        </form>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] text-start leading-snug">
          {isRtl ? 'تغيير البريد الإلكتروني' : 'Change Email'}
        </h3>
        <form onSubmit={handleEmailSubmit} className="space-y-4">
          <Input
            id="account-new-email"
            type="email"
            label={isRtl ? 'البريد الإلكتروني الجديد' : 'New Email Address'}
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
          />
          <Button type="submit" variant="secondary" size="md">
            {isRtl ? 'طلب تغيير البريد' : 'Update Email'}
          </Button>
        </form>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] text-start leading-snug">
          {isRtl ? 'الجلسات النشطة' : 'Active Sessions'}
        </h3>
        <div className="space-y-2.5">
          {sessions.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-[var(--ydc-border)] p-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Monitor className="w-4 h-4 text-[var(--ydc-accent)] shrink-0" aria-hidden="true" />
                <div className="min-w-0 text-start">
                  <p className="text-xs font-medium text-[var(--ydc-text)] truncate">
                    {item.deviceLabel}
                  </p>
                  <p className="text-[11px] text-[var(--ydc-text-muted)]">
                    {item.ipMasked} • {item.isCurrent ? (isRtl ? 'الجلسة الحالية' : 'Current') : ''}
                  </p>
                </div>
              </div>
              {!item.isCurrent ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await revokeSession(item.id);
                    setSessions((prev) => prev.filter((s) => s.id !== item.id));
                  }}
                >
                  {isRtl ? 'إنهاء' : 'Revoke'}
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      </Card>

      <Card className="border-red-300 dark:border-red-900 space-y-3">
        <h3 className="text-base sm:text-[17px] font-bold text-red-700 dark:text-red-400 text-start leading-snug">
          {isRtl ? 'تعطيل الحساب (Soft Delete)' : 'Delete Account'}
        </h3>
        <p className="text-xs text-[var(--ydc-text-muted)] text-start">
          {isRtl
            ? 'سيتم إخفاء ملفك الشخصي وتعطيل الجلسات النشطة فوراً.'
            : 'Your profile will be hidden and active sessions terminated immediately.'}
        </p>
        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSoftDelete}
              className="border-red-500 text-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isRtl ? 'تأكيد حذف الحساب نهائياً' : 'Confirm Delete'}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
              {isRtl ? 'إلغاء' : 'Cancel'}
            </Button>
          </div>
        ) : (
          <div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isRtl ? 'حذف الحساب' : 'Delete Account'}</span>
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};
