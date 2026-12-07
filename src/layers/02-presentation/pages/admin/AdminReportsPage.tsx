import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Flag, RefreshCw } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorAlert,
  Modal,
  SegmentedTabs,
  Select,
  SkeletonBlock,
  StatusLabel,
  Textarea,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import {
  isStaffRole,
  type AdminGateway,
  type ContentReport,
  type ReportStatus,
} from '../../../08-domain';
import { AdminLayout } from './AdminLayout';

interface AdminReportsPageProps {
  readonly admin: AdminGateway;
  readonly onNavigatePath: (path: string) => void;
}

const STATUS_TONE: Record<ReportStatus, 'warning' | 'info' | 'success' | 'neutral'> = {
  pending: 'warning',
  in_review: 'info',
  resolved: 'success',
  dismissed: 'neutral',
};

export const AdminReportsPage: React.FC<AdminReportsPageProps> = ({
  admin,
  onNavigatePath,
}) => {
  const { isRtl } = useCommunityState();
  const { session } = useAuth();

  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'all'>('all');
  const [reports, setReports] = useState<readonly ContentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [activeReport, setActiveReport] = useState<ContentReport | null>(null);
  const [nextStatus, setNextStatus] = useState<ReportStatus>('resolved');
  const [resolutionNote, setResolutionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canAccessStaff =
    !session.loading &&
    session.isAuthenticated &&
    isStaffRole(session.user?.role, session.user?.isAdmin);

  const loadReports = useCallback(async () => {
    if (!canAccessStaff) return;
    setLoading(true);
    setError(null);
    try {
      const list = await admin.listReports({ status: statusFilter });
      setReports(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل البلاغات');
    } finally {
      setLoading(false);
    }
  }, [admin, canAccessStaff, statusFilter]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleOpenResolve = (report: ContentReport) => {
    setActiveReport(report);
    setNextStatus(report.status === 'pending' ? 'resolved' : report.status);
    setResolutionNote(report.resolutionNote ?? '');
  };

  const handleSubmitResolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session.user || !activeReport) return;
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await admin.resolveReport(session.user.id, {
        reportId: activeReport.id,
        status: nextStatus,
        resolutionNote: resolutionNote.trim() || undefined,
      });
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setFeedback(
        isRtl ? 'تم حفظ قرار مراجعة البلاغ وتوثيقه.' : 'Report moderation decision saved.',
      );
      setActiveReport(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث حالة البلاغ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout
      activeSection="reports"
      requiredRole="staff"
      titleAr="طابور البلاغات والمراجعة"
      titleEn="Moderation & Reports Queue"
      subtitleAr="مراجعة بلاغات المجتمع وتحديث حالة المعالجة مع تدوين الملاحظات الإشرافية."
      subtitleEn="Triage community reports, mark items in review, and document moderation outcomes."
      onNavigatePath={onNavigatePath}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs<ReportStatus | 'all'>
          ariaLabel={isRtl ? 'تصفية حالة البلاغات' : 'Report Status Filter'}
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { id: 'all', label: isRtl ? 'الكل' : 'All' },
            { id: 'pending', label: isRtl ? 'معلقة' : 'Pending' },
            { id: 'in_review', label: isRtl ? 'قيد المراجعة' : 'In Review' },
            { id: 'resolved', label: isRtl ? 'تمت المعالجة' : 'Resolved' },
            { id: 'dismissed', label: isRtl ? 'مرفوضة' : 'Dismissed' },
          ]}
        />

        <Button variant="ghost" size="sm" onClick={() => void loadReports()} disabled={loading}>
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
        <SkeletonBlock lines={5} />
      ) : reports.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد بلاغات في هذا التصنيف' : 'No reports in this queue'}
          description={
            isRtl
              ? 'ستظهر هنا البلاغات الواردة من المنشورات والمشاريع والمناقشات.'
              : 'Flagged posts, projects, and profiles will appear here.'
          }
        />
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <Card key={report.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 text-start min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusLabel tone={STATUS_TONE[report.status]}>{report.status}</StatusLabel>
                    <StatusLabel tone="neutral">{report.targetType}</StatusLabel>
                    <span className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]">
                      {new Date(report.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[var(--ydc-text)]">
                    {report.targetTitle}
                  </h3>
                  <p className="text-xs font-semibold text-[var(--ydc-accent-text)]">
                    {isRtl ? 'السبب:' : 'Reason:'} {report.reason}
                  </p>
                  {report.details ? (
                    <p className="text-xs text-[var(--ydc-text-secondary)] leading-relaxed">
                      {report.details}
                    </p>
                  ) : null}
                  {report.resolutionNote ? (
                    <p className="text-xs text-[var(--ydc-text-muted)] pt-1">
                      {isRtl ? 'ملاحظة المراجع:' : 'Resolution note:'} {report.resolutionNote}
                    </p>
                  ) : null}
                </div>

                <Button variant="secondary" size="sm" onClick={() => handleOpenResolve(report)}>
                  <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'اتخاذ قرار' : 'Triage'}</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(activeReport)}
        onClose={() => setActiveReport(null)}
        title={isRtl ? 'معالجة البلاغ' : 'Resolve Content Report'}
        subtitle={activeReport?.targetTitle}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmitResolution} className="space-y-4">
          <Select
            id="report-next-status"
            label={isRtl ? 'الحالة الجديدة' : 'Decision Status'}
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value as ReportStatus)}
          >
            <option value="in_review">{isRtl ? 'قيد المراجعة' : 'In Review'}</option>
            <option value="resolved">{isRtl ? 'تمت المعالجة' : 'Resolved'}</option>
            <option value="dismissed">{isRtl ? 'إغلاق / غير مخالف' : 'Dismissed'}</option>
          </Select>

          <Textarea
            id="report-resolution-note"
            label={isRtl ? 'ملاحظة القرار الإشرافي' : 'Moderation Note'}
            rows={4}
            value={resolutionNote}
            onChange={(e) => setResolutionNote(e.target.value)}
            placeholder={
              isRtl
                ? 'اذكر الإجراء المتخذ أو سبب الإغلاق...'
                : 'Document why this report was resolved or dismissed...'
            }
          />

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setActiveReport(null)}>
              {isRtl ? 'إلغاء' : 'Cancel'}
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {isRtl ? 'حفظ القرار' : 'Save Decision'}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
};

export default AdminReportsPage;

