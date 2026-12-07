import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorAlert,
  Input,
  SkeletonBlock,
  StatusLabel,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import { isAdminRole, type AdminGateway, type AuditLogEntry } from '../../../08-domain';
import { AdminLayout } from './AdminLayout';

interface AdminAuditPageProps {
  readonly admin: AdminGateway;
  readonly onNavigatePath: (path: string) => void;
}

export const AdminAuditPage: React.FC<AdminAuditPageProps> = ({ admin, onNavigatePath }) => {
  const { isRtl } = useCommunityState();
  const { session } = useAuth();

  const [logs, setLogs] = useState<readonly AuditLogEntry[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canAccessAdmin =
    !session.loading &&
    session.isAuthenticated &&
    isAdminRole(session.user?.role, session.user?.isAdmin);

  const loadLogs = useCallback(async () => {
    if (!canAccessAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const entries = await admin.listAuditLogs(80);
      setLogs(entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل سجل التدقيق');
    } finally {
      setLoading(false);
    }
  }, [admin, canAccessAdmin]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (item) =>
        item.action.toLowerCase().includes(q) ||
        (item.targetType ?? '').toLowerCase().includes(q) ||
        (item.targetId ?? '').toLowerCase().includes(q) ||
        (item.actorId ?? '').toLowerCase().includes(q),
    );
  }, [logs, query]);

  return (
    <AdminLayout
      activeSection="audit"
      requiredRole="admin"
      titleAr="سجل التدقيق الأمني"
      titleEn="Security Audit Logs"
      subtitleAr="تتبع الإجراءات الحساسة وتعديلات الصلاحيات وعمليات الإشراف والنشر."
      subtitleEn="Inspect privileged role changes, suspensions, moderation decisions, and security events."
      onNavigatePath={onNavigatePath}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full sm:max-w-sm">
          <Input
            id="audit-filter"
            label={isRtl ? 'تصفية السجل' : 'Filter Audit Events'}
            placeholder="admin.role.update, report.resolve..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <Button variant="ghost" size="sm" onClick={() => void loadLogs()} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isRtl ? 'تحديث' : 'Refresh'}</span>
        </Button>
      </div>

      {error ? (
        <ErrorAlert
          title={isRtl ? 'خطأ' : 'Error'}
          errors={[error]}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {loading ? (
        <SkeletonBlock lines={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد أحداث مطابقة' : 'No audit events'}
          description={isRtl ? 'لم تُسجل أحداث مطابقة لعامل التصفية.' : 'No events match your filter.'}
        />
      ) : (
        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)]/60 text-[11px] font-semibold text-[var(--ydc-text-muted)]">
                  <th className="py-2.5 px-4 text-start">{isRtl ? 'التوقيت' : 'Timestamp'}</th>
                  <th className="py-2.5 px-4 text-start">{isRtl ? 'الإجراء' : 'Action'}</th>
                  <th className="py-2.5 px-4 text-start">{isRtl ? 'المنفذ' : 'Actor'}</th>
                  <th className="py-2.5 px-4 text-start">{isRtl ? 'الهدف' : 'Target'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ydc-border)] text-xs">
                {filtered.map((entry) => (
                  <tr key={String(entry.id)} className="hover:bg-[var(--ydc-surface-muted)]/40">
                    <td className="py-2.5 px-4 font-mono-tabular tabular-nums text-[var(--ydc-text-secondary)] whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusLabel tone="accent">{entry.action}</StatusLabel>
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-[var(--ydc-text)]" dir="ltr">
                      {entry.actorUsername ? `@${entry.actorUsername}` : entry.actorId ?? 'system'}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-[var(--ydc-text-muted)]" dir="ltr">
                      {entry.targetType ?? '—'} {entry.targetId ? `(${entry.targetId})` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </AdminLayout>
  );
};

export default AdminAuditPage;

