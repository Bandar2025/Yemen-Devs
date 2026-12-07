import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle2, RefreshCw, Search, Shield } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorAlert,
  Input,
  Modal,
  Select,
  SkeletonBlock,
  StatusLabel,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import {
  isAdminRole,
  type AdminGateway,
  type AdminUser,
  type UserRole,
} from '../../../08-domain';
import { AdminLayout } from './AdminLayout';

interface AdminUsersPageProps {
  readonly admin: AdminGateway;
  readonly onNavigatePath: (path: string) => void;
}

export const AdminUsersPage: React.FC<AdminUsersPageProps> = ({ admin, onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { session } = useAuth();

  const [users, setUsers] = useState<readonly AdminUser[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);
  const [suspendDays, setSuspendDays] = useState<'7' | '30' | 'lift'>('7');
  const [suspendReason, setSuspendReason] = useState('');

  const canAccessAdmin =
    !session.loading &&
    session.isAuthenticated &&
    isAdminRole(session.user?.role, session.user?.isAdmin);

  const loadUsers = useCallback(async () => {
    if (!canAccessAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const list = await admin.listUsers({
        search: search.trim() || undefined,
        role: roleFilter,
      });
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل قائمة المستخدمين');
    } finally {
      setLoading(false);
    }
  }, [admin, canAccessAdmin, roleFilter, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (user: AdminUser, nextRole: UserRole) => {
    if (!session.user) return;
    setBusyUserId(user.id);
    setError(null);
    setFeedback(null);
    try {
      const updated = await admin.updateUserRole(session.user.id, user.id, nextRole);
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback(
        isRtl
          ? `تم تحديث صلاحية @${updated.username} إلى ${updated.role}.`
          : `Updated @${updated.username} role to ${updated.role}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تعديل الصلاحية');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleConfirmSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session.user || !suspendTarget) return;
    setBusyUserId(suspendTarget.id);
    setError(null);
    setFeedback(null);
    try {
      const duration = suspendDays === 'lift' ? null : Number(suspendDays);
      const updated = await admin.suspendUser(
        session.user.id,
        suspendTarget.id,
        duration,
        suspendReason.trim() || undefined,
      );
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback(
        duration === null
          ? isRtl
            ? `تم رفع الإيقاف عن @${updated.username}.`
            : `Suspension lifted for @${updated.username}.`
          : isRtl
            ? `تم إيقاف @${updated.username} لمدة ${duration} يوماً.`
            : `Suspended @${updated.username} for ${duration} days.`,
      );
      setSuspendTarget(null);
      setSuspendReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تنفيذ إجراء الإيقاف');
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <AdminLayout
      activeSection="users"
      requiredRole="admin"
      titleAr="المستخدمون والصلاحيات"
      titleEn="Users & Role Governance"
      subtitleAr="إدارة أدوار الأعضاء (user / moderator / admin) وتطبيق الإيقاف المؤقت بحماية كاملة."
      subtitleEn="Manage member roles and temporary suspensions with strict self-protection guards."
      onNavigatePath={onNavigatePath}
    >
      <Card className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-7">
            <Input
              id="admin-user-search"
              label={isRtl ? 'بحث عن عضو' : 'Search Users'}
              placeholder={
                isRtl
                  ? 'ابحث بالاسم الظاهر أو المعرّف أو البريد...'
                  : 'Search by display name, @username, or email...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              id="admin-role-filter"
              label={isRtl ? 'تصفية حسب الدور' : 'Role Filter'}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
            >
              <option value="all">{isRtl ? 'جميع الأدوار' : 'All Roles'}</option>
              <option value="admin">{isRtl ? 'مدير (Admin)' : 'Admin'}</option>
              <option value="moderator">{isRtl ? 'مشرف (Moderator)' : 'Moderator'}</option>
              <option value="user">{isRtl ? 'عضو (User)' : 'User'}</option>
            </Select>
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Button variant="secondary" size="md" className="w-full" onClick={() => void loadUsers()}>
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{isRtl ? 'تطبيق' : 'Apply'}</span>
            </Button>
          </div>
        </div>
      </Card>

      {error ? (
        <ErrorAlert
          title={isRtl ? 'تعذر إتمام العملية' : 'Operation Failed'}
          errors={[error]}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {feedback ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/40 bg-[var(--ydc-success-bg)] px-4 py-3 text-xs font-semibold text-[var(--ydc-success-text)] text-start flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {loading ? (
        <SkeletonBlock lines={6} />
      ) : users.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد نتائج مطابقة' : 'No matching users'}
          description={isRtl ? 'جرّب تغيير معايير البحث أو الدور.' : 'Adjust search query or role filter.'}
        />
      ) : (
        <Card padded={false} className="overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--ydc-border)]">
            <span className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
              {isRtl ? `عدد النتائج: ${users.length}` : `${users.length} members`}
            </span>
            <Button variant="ghost" size="sm" onClick={() => void loadUsers()}>
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isRtl ? 'تحديث' : 'Refresh'}</span>
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)]/60 text-[11px] font-semibold text-[var(--ydc-text-muted)]">
                  <th className="py-2.5 px-4 text-start">{isRtl ? 'العضو' : 'Member'}</th>
                  <th className="py-2.5 px-4 text-start">{isRtl ? 'البريد' : 'Email'}</th>
                  <th className="py-2.5 px-4 text-start">{isRtl ? 'الدور الحالي' : 'Role'}</th>
                  <th className="py-2.5 px-4 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 px-4 text-start">{isRtl ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ydc-border)] text-xs">
                {users.map((user) => {
                  const isSelf = session.user?.id === user.id;
                  const isSuspended =
                    Boolean(user.suspendedUntil) &&
                    new Date(user.suspendedUntil!).getTime() > Date.now();
                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-[var(--ydc-surface-muted)]/40 transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <div className="text-start">
                          <p className="font-bold text-[var(--ydc-text)]">{user.displayName}</p>
                          <p className="font-mono-tabular text-[11px] text-[var(--ydc-text-muted)]" dir="ltr">
                            @{user.username}
                          </p>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-[var(--ydc-text-secondary)]" dir="ltr">
                        {user.email}
                      </td>
                      <td className="py-2.5 px-4">
                        <Select
                          aria-label={`${isRtl ? 'تغيير دور' : 'Change role for'} @${user.username}`}
                          value={user.role}
                          disabled={busyUserId === user.id || isSelf}
                          onChange={(e) => void handleRoleChange(user, e.target.value as UserRole)}
                          className="min-h-[34px] py-1 text-xs w-36"
                        >
                          <option value="user">user</option>
                          <option value="moderator">moderator</option>
                          <option value="admin">admin</option>
                        </Select>
                      </td>
                      <td className="py-2.5 px-4">
                        {isSuspended ? (
                          <StatusLabel tone="error">
                            {isRtl ? 'موقوف مؤقتاً' : 'Suspended'}
                          </StatusLabel>
                        ) : (
                          <StatusLabel
                            tone={
                              user.role === 'admin'
                                ? 'accent'
                                : user.role === 'moderator'
                                  ? 'warning'
                                  : 'neutral'
                            }
                          >
                            {user.role === 'admin'
                              ? isRtl
                                ? 'مدير'
                                : 'Admin'
                              : user.role === 'moderator'
                                ? isRtl
                                  ? 'مشرف'
                                  : 'Moderator'
                                : isRtl
                                  ? 'نشط'
                                  : 'Active'}
                          </StatusLabel>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2">
                          <Button
                            variant={isSuspended ? 'secondary' : 'destructive'}
                            size="sm"
                            disabled={isSelf || busyUserId === user.id}
                            onClick={() => {
                              setSuspendTarget(user);
                              setSuspendDays(isSuspended ? 'lift' : '7');
                            }}
                          >
                            {isSuspended ? (
                              <>
                                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{isRtl ? 'رفع الإيقاف' : 'Unsuspend'}</span>
                              </>
                            ) : (
                              <>
                                <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{isRtl ? 'إيقاف' : 'Suspend'}</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title={
          isRtl
            ? `إدارة إيقاف @${suspendTarget?.username ?? ''}`
            : `Suspension Controls: @${suspendTarget?.username ?? ''}`
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleConfirmSuspend} className="space-y-4">
          <Select
            id="suspend-duration"
            label={isRtl ? 'مدة الإجراء' : 'Action Duration'}
            value={suspendDays}
            onChange={(e) => setSuspendDays(e.target.value as '7' | '30' | 'lift')}
          >
            <option value="7">{isRtl ? 'إيقاف لمدة 7 أيام' : 'Suspend for 7 days'}</option>
            <option value="30">{isRtl ? 'إيقاف لمدة 30 يوماً' : 'Suspend for 30 days'}</option>
            <option value="lift">{isRtl ? 'إلغاء الإيقاف وإعادة التفعيل' : 'Lift suspension'}</option>
          </Select>

          <Input
            id="suspend-reason"
            label={isRtl ? 'السبب (يوثق في سجل التدقيق)' : 'Reason (recorded in audit log)'}
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            placeholder={isRtl ? 'مثال: مخالفة متكررة لقواعد النشر' : 'Optional policy note'}
          />

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setSuspendTarget(null)}>
              {isRtl ? 'إلغاء' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              variant={suspendDays === 'lift' ? 'primary' : 'destructive'}
              loading={Boolean(suspendTarget && busyUserId === suspendTarget.id)}
            >
              {isRtl ? 'تأكيد الإجراء' : 'Confirm'}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
};

export default AdminUsersPage;

