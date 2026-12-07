import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  FileCheck2,
  FolderGit2,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorAlert,
  SkeletonBlock,
  StatusLabel,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import {
  isAdminRole,
  isStaffRole,
  type AdminGateway,
  type AdminStats,
  type AuditLogEntry,
  type ContentReport,
} from '../../../08-domain';
import { AdminLayout } from './AdminLayout';

interface AdminDashboardPageProps {
  readonly admin: AdminGateway;
  readonly onNavigatePath: (path: string) => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  admin,
  onNavigatePath,
}) => {
  const { isRtl } = useCommunityState();
  const { session } = useAuth();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentReports, setRecentReports] = useState<readonly ContentReport[]>([]);
  const [recentAudits, setRecentAudits] = useState<readonly AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canAccessStaff =
    !session.loading &&
    session.isAuthenticated &&
    isStaffRole(session.user?.role, session.user?.isAdmin);
  const canAccessAdmin =
    !session.loading &&
    session.isAuthenticated &&
    isAdminRole(session.user?.role, session.user?.isAdmin);

  const loadDashboard = useCallback(async () => {
    if (!canAccessStaff) return;
    setLoading(true);
    setError(null);
    try {
      const [statsRes, reportsRes, auditRes] = await Promise.all([
        admin.getStats(),
        admin.listReports({ status: 'pending' }),
        canAccessAdmin ? admin.listAuditLogs(6) : Promise.resolve([]),
      ]);
      setStats(statsRes);
      setRecentReports(reportsRes.slice(0, 5));
      setRecentAudits(auditRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات لوحة الإدارة');
    } finally {
      setLoading(false);
    }
  }, [admin, canAccessAdmin, canAccessStaff]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <AdminLayout
      activeSection="dashboard"
      requiredRole="staff"
      titleAr="نظرة عامة على المنصة"
      titleEn="Platform Governance Overview"
      subtitleAr="مؤشرات الأعضاء والمحتوى والبلاغات المعلقة وسجل التدقيق في الوقت الفعلي."
      subtitleEn="Real-time governance metrics, pending moderation reports, and audit activity."
      onNavigatePath={onNavigatePath}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => onNavigatePath('/admin/reports')}>
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRtl ? 'مراجعة البلاغات' : 'Review Reports'}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onNavigatePath('/admin/content')}>
            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRtl ? 'إدارة المحتوى المنسق' : 'Curated Content'}</span>
          </Button>
          {canAccessAdmin ? (
            <Button variant="secondary" size="sm" onClick={() => onNavigatePath('/admin/users')}>
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isRtl ? 'إدارة الصلاحيات' : 'Manage Roles'}</span>
            </Button>
          ) : null}
        </div>

        <Button variant="ghost" size="sm" onClick={() => void loadDashboard()} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isRtl ? 'تحديث' : 'Refresh'}</span>
        </Button>
      </div>

      {error ? (
        <ErrorAlert
          title={isRtl ? 'خطأ في تحميل البيانات' : 'Failed to load metrics'}
          errors={[error]}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonBlock lines={2} />
          <SkeletonBlock lines={2} />
          <SkeletonBlock lines={2} />
          <SkeletonBlock lines={2} />
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ydc-text-muted)]">
                {isRtl ? 'إجمالي الأعضاء' : 'Total Members'}
              </span>
              <Users className="w-4 h-4 text-[#14b8a6]" aria-hidden="true" />
            </div>
            <p className="text-2xl font-bold font-mono-tabular tabular-nums text-[var(--ydc-text)]">
              {stats.totalUsers}
            </p>
            <p className="text-[11px] font-mono-tabular text-[var(--ydc-text-secondary)]">
              {isRtl
                ? `مدراء ${stats.activeAdmins} · مشرفون ${stats.activeModerators} · موقوفون ${stats.suspendedUsers}`
                : `${stats.activeAdmins} admins · ${stats.activeModerators} mods · ${stats.suspendedUsers} suspended`}
            </p>
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ydc-text-muted)]">
                {isRtl ? 'المشاريع والمنشورات' : 'Posts & Projects'}
              </span>
              <FolderGit2 className="w-4 h-4 text-[#14b8a6]" aria-hidden="true" />
            </div>
            <p className="text-2xl font-bold font-mono-tabular tabular-nums text-[var(--ydc-text)]">
              {stats.totalPosts + stats.totalProjects}
            </p>
            <p className="text-[11px] font-mono-tabular text-[var(--ydc-text-secondary)]">
              {isRtl
                ? `${stats.totalPosts} منشور · ${stats.totalProjects} مشروع · ${stats.publishedCurated} منسق`
                : `${stats.totalPosts} posts · ${stats.totalProjects} projects · ${stats.publishedCurated} curated`}
            </p>
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ydc-text-muted)]">
                {isRtl ? 'بلاغات قيد المعالجة' : 'Open Reports'}
              </span>
              <AlertTriangle className="w-4 h-4 text-[#d97706]" aria-hidden="true" />
            </div>
            <p className="text-2xl font-bold font-mono-tabular tabular-nums text-[var(--ydc-text)]">
              {stats.openReports}
            </p>
            <button
              type="button"
              onClick={() => onNavigatePath('/admin/reports')}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
            >
              <span>{isRtl ? 'فتح طابور البلاغات' : 'Open queue'}</span>
              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ydc-text-muted)]">
                {isRtl ? 'أحداث التدقيق (24س)' : 'Audit Events (24h)'}
              </span>
              <Activity className="w-4 h-4 text-[#14b8a6]" aria-hidden="true" />
            </div>
            <p className="text-2xl font-bold font-mono-tabular tabular-nums text-[var(--ydc-text)]">
              {stats.auditEvents24h}
            </p>
            <p className="text-[11px] text-[var(--ydc-text-secondary)]">
              {isRtl ? 'عمليات موثقة ومراقبة' : 'Tracked security actions'}
            </p>
          </Card>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card
          className={canAccessAdmin ? 'lg:col-span-7' : 'lg:col-span-12'}
          title={isRtl ? 'أحدث البلاغات المفتوحة' : 'Latest Pending Reports'}
          headerAction={
            <Button variant="ghost" size="sm" onClick={() => onNavigatePath('/admin/reports')}>
              {isRtl ? 'عرض الكل' : 'View All'}
            </Button>
          }
        >
          {loading ? (
            <SkeletonBlock lines={3} />
          ) : recentReports.length === 0 ? (
            <EmptyState
              title={isRtl ? 'لا توجد بلاغات معلقة' : 'No pending reports'}
              description={
                isRtl
                  ? 'جميع البلاغات تمت مراجعتها وإغلاقها.'
                  : 'All submitted community reports have been triaged.'
              }
            />
          ) : (
            <div className="divide-y divide-[var(--ydc-border)]">
              {recentReports.map((report) => (
                <div
                  key={report.id}
                  className="py-3 flex flex-wrap items-start justify-between gap-3 text-start"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <StatusLabel tone="warning">{report.targetType}</StatusLabel>
                      <span className="text-xs font-bold text-[var(--ydc-text)] truncate">
                        {report.targetTitle}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ydc-text-secondary)]">
                      {report.reason}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigatePath('/admin/reports')}
                  >
                    {isRtl ? 'مراجعة' : 'Review'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {canAccessAdmin ? (
          <Card
            className="lg:col-span-5"
            title={isRtl ? 'أحدث سجلات التدقيق' : 'Recent Audit Events'}
            headerAction={
              <Button variant="ghost" size="sm" onClick={() => onNavigatePath('/admin/audit')}>
                {isRtl ? 'السجل الكامل' : 'Full Log'}
              </Button>
            }
          >
            {loading ? (
              <SkeletonBlock lines={3} />
            ) : recentAudits.length === 0 ? (
              <p className="text-xs text-[var(--ydc-text-muted)] py-4 text-start">
                {isRtl ? 'لا توجد أحداث مسجلة بعد.' : 'No audit events recorded yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[var(--ydc-border)]">
                {recentAudits.map((entry) => (
                  <div key={String(entry.id)} className="py-2.5 text-start space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono-tabular font-semibold text-[var(--ydc-accent-text)]">
                        {entry.action}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-[var(--ydc-text-muted)]">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--ydc-text-secondary)] font-mono-tabular truncate" dir="ltr">
                      {entry.targetType ?? 'system'} {entry.targetId ? `· ${entry.targetId}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ) : null}
      </div>
    </AdminLayout>
  );
};

export default AdminDashboardPage;

