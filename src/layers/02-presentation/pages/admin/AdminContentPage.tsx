import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Edit3, ExternalLink, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorAlert,
  Input,
  Modal,
  SegmentedTabs,
  Select,
  SkeletonBlock,
  StatusLabel,
  Textarea,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import {
  isAdminRole,
  isStaffRole,
  type AdminGateway,
  type CuratedContentItem,
  type CuratedContentKind,
  type CuratedContentStatus,
} from '../../../08-domain';
import { AdminLayout } from './AdminLayout';

interface AdminContentPageProps {
  readonly admin: AdminGateway;
  readonly onNavigatePath: (path: string) => void;
}

type KindFilter = CuratedContentKind | 'all';

const EMPTY_FORM = {
  id: undefined as string | undefined,
  kind: 'learning' as CuratedContentKind,
  titleAr: '',
  titleEn: '',
  summaryAr: '',
  summaryEn: '',
  category: '',
  status: 'published' as CuratedContentStatus,
  featured: false,
  externalUrl: '',
};

export const AdminContentPage: React.FC<AdminContentPageProps> = ({
  admin,
  onNavigatePath,
}) => {
  const { isRtl } = useCommunityState();
  const { session } = useAuth();

  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [items, setItems] = useState<readonly CuratedContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const canAccessStaff =
    !session.loading &&
    session.isAuthenticated &&
    isStaffRole(session.user?.role, session.user?.isAdmin);
  const canDelete =
    !session.loading &&
    session.isAuthenticated &&
    isAdminRole(session.user?.role, session.user?.isAdmin);

  const loadContent = useCallback(async () => {
    if (!canAccessStaff) return;
    setLoading(true);
    setError(null);
    try {
      const list = await admin.listCuratedContent(true);
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل المحتوى المنسق');
    } finally {
      setLoading(false);
    }
  }, [admin, canAccessStaff]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  const filteredItems =
    kindFilter === 'all' ? items : items.filter((item) => item.kind === kindFilter);

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (item: CuratedContentItem) => {
    setForm({
      id: item.id,
      kind: item.kind,
      titleAr: item.titleAr,
      titleEn: item.titleEn,
      summaryAr: item.summaryAr,
      summaryEn: item.summaryEn,
      category: item.category,
      status: item.status,
      featured: item.featured,
      externalUrl: item.externalUrl ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session.user) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const saved = await admin.upsertCuratedContent(session.user.id, {
        id: form.id,
        kind: form.kind,
        titleAr: form.titleAr,
        titleEn: form.titleEn,
        summaryAr: form.summaryAr,
        summaryEn: form.summaryEn,
        category: form.category,
        status: form.status,
        featured: form.featured,
        externalUrl: form.externalUrl.trim() || null,
      });
      setItems((prev) => {
        const exists = prev.some((x) => x.id === saved.id);
        return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
      });
      setFeedback(isRtl ? 'تم حفظ العنصر بنجاح.' : 'Curated content item saved.');
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ المحتوى');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (contentId: string) => {
    if (!session.user || !canDelete) return;
    setError(null);
    setFeedback(null);
    try {
      await admin.deleteCuratedContent(session.user.id, contentId);
      setItems((prev) => prev.filter((item) => item.id !== contentId));
      setFeedback(isRtl ? 'تم حذف العنصر بنجاح.' : 'Curated content item deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف العنصر');
    }
  };

  return (
    <AdminLayout
      activeSection="content"
      requiredRole="staff"
      titleAr="المحتوى المنسق والمنظومة اليمنية"
      titleEn="Curated Content & Yemeni Ecosystem"
      subtitleAr="نشر وتحديث مسارات التعلم، أخبار الذكاء الاصطناعي، ومراكز المطورين في المحافظات."
      subtitleEn="Publish and curate Yemeni developer hubs, learning roadmaps, and AI updates."
      onNavigatePath={onNavigatePath}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs<KindFilter>
          ariaLabel={isRtl ? 'نوع المحتوى' : 'Content Kind Filter'}
          value={kindFilter}
          onChange={setKindFilter}
          options={[
            { id: 'all', label: isRtl ? 'الكل' : 'All' },
            { id: 'governorate_hub', label: isRtl ? 'مراكز المحافظات' : 'Hubs' },
            { id: 'learning', label: isRtl ? 'مسارات التعلم' : 'Learning' },
            { id: 'ai_update', label: isRtl ? 'الذكاء الاصطناعي' : 'AI Updates' },
            { id: 'project', label: isRtl ? 'مشاريع مميزة' : 'Projects' },
          ]}
        />

        <Button variant="primary" size="sm" onClick={openCreateModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{isRtl ? 'إضافة محتوى منسق' : 'Add Curated Item'}</span>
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
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد عناصر في هذا التصنيف' : 'No curated items found'}
          description={isRtl ? 'أضف أول عنصر تعليمي أو مركز تقني.' : 'Create your first curated item.'}
          actionLabel={isRtl ? 'إضافة عنصر' : 'Create Item'}
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
            <Card key={item.id} className="space-y-3 flex flex-col justify-between">
              <div className="space-y-2 text-start">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusLabel tone={item.status === 'published' ? 'success' : 'neutral'}>
                    {item.status}
                  </StatusLabel>
                  <StatusLabel tone="accent">{item.kind}</StatusLabel>
                  {item.featured ? (
                    <StatusLabel tone="warning">{isRtl ? 'مميز' : 'Featured'}</StatusLabel>
                  ) : null}
                </div>
                <h3 className="text-base font-bold text-[var(--ydc-text)]">
                  {isRtl ? item.titleAr : item.titleEn}
                </h3>
                <p className="text-xs text-[var(--ydc-text-secondary)] leading-relaxed">
                  {isRtl ? item.summaryAr : item.summaryEn}
                </p>
                <p className="text-[11px] font-mono-tabular text-[var(--ydc-text-muted)]">
                  {item.category}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--ydc-border)]">
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => openEditModal(item)}>
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isRtl ? 'تعديل' : 'Edit'}</span>
                  </Button>
                  {canDelete ? (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => void handleDelete(item.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isRtl ? 'حذف' : 'Delete'}</span>
                    </Button>
                  ) : null}
                </div>

                {item.externalUrl ? (
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline"
                  >
                    <span>{isRtl ? 'الرابط' : 'Link'}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          form.id
            ? isRtl
              ? 'تعديل المحتوى المنسق'
              : 'Edit Curated Content'
            : isRtl
              ? 'إضافة محتوى منسق جديد'
              : 'Create Curated Content'
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              id="curated-kind"
              label={isRtl ? 'التصنيف' : 'Kind'}
              value={form.kind}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, kind: e.target.value as CuratedContentKind }))
              }
            >
              <option value="governorate_hub">{isRtl ? 'مركز محافظة' : 'Governorate Hub'}</option>
              <option value="learning">{isRtl ? 'مسار تعلم' : 'Learning'}</option>
              <option value="ai_update">{isRtl ? 'تحديث ذكاء اصطناعي' : 'AI Update'}</option>
              <option value="project">{isRtl ? 'مشروع مميز' : 'Featured Project'}</option>
              <option value="discussion">{isRtl ? 'نقاش هندسي' : 'Engineering Discussion'}</option>
            </Select>

            <Select
              id="curated-status"
              label={isRtl ? 'الحالة' : 'Status'}
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  status: e.target.value as CuratedContentStatus,
                }))
              }
            >
              <option value="published">{isRtl ? 'منشور' : 'Published'}</option>
              <option value="draft">{isRtl ? 'مسودة' : 'Draft'}</option>
              <option value="archived">{isRtl ? 'مؤرشف' : 'Archived'}</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="curated-title-ar"
              label={isRtl ? 'العنوان بالعربية' : 'Arabic Title'}
              value={form.titleAr}
              onChange={(e) => setForm((prev) => ({ ...prev, titleAr: e.target.value }))}
              required
            />
            <Input
              id="curated-title-en"
              label={isRtl ? 'العنوان بالإنجليزية' : 'English Title'}
              value={form.titleEn}
              onChange={(e) => setForm((prev) => ({ ...prev, titleEn: e.target.value }))}
              required
            />
          </div>

          <Textarea
            id="curated-summary-ar"
            label={isRtl ? 'الملخص بالعربية' : 'Arabic Summary'}
            rows={3}
            value={form.summaryAr}
            onChange={(e) => setForm((prev) => ({ ...prev, summaryAr: e.target.value }))}
            required
          />

          <Textarea
            id="curated-summary-en"
            label={isRtl ? 'الملخص بالإنجليزية' : 'English Summary'}
            rows={3}
            value={form.summaryEn}
            onChange={(e) => setForm((prev) => ({ ...prev, summaryEn: e.target.value }))}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="curated-category"
              label={isRtl ? 'الفئة / الوسم' : 'Category'}
              value={form.category}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              placeholder="Sanaa / PostgreSQL / AI"
              required
            />
            <Input
              id="curated-url"
              type="url"
              label={isRtl ? 'رابط خارجي (اختياري)' : 'External URL (Optional)'}
              value={form.externalUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, externalUrl: e.target.value }))}
              placeholder="https://yemendevs.org/..."
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--ydc-text)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
              className="w-4 h-4 accent-[var(--ydc-accent)]"
            />
            <span>{isRtl ? 'إبراز العنصر في الصفحة الرئيسية' : 'Feature on homepage'}</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              {isRtl ? 'إلغاء' : 'Cancel'}
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {isRtl ? 'حفظ ونشر' : 'Save Item'}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
};

export default AdminContentPage;

