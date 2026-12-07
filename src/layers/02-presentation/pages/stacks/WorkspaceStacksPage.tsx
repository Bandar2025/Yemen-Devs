// ==============================================================================
// Yemen Developers Community — Workspace Stacks Page (Presentation Layer)
// ==============================================================================

import React, { useState } from 'react';
import {
  Box,
  Cpu,
  Database,
  Plus,
  Shield,
  Sparkles,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorAlert,
  Input,
  PageHeader,
  SkeletonBlock,
  Textarea,
} from '../../../03-design-system';
import { useAuth, useCommunityState } from '../../../04-ui-state';
import type { RouteId } from '../../../08-domain';

interface WorkspaceStacksPageProps {
  readonly onNavigate: (id: RouteId) => void;
}

const PRESET_TEMPLATES = [
  {
    title: 'Modern Full-Stack React + Supabase',
    category: 'Full-Stack Web',
    description: 'React, Vite, TypeScript, Tailwind CSS, and Supabase RLS backend.',
    tools: ['React', 'TypeScript', 'Tailwind CSS', 'Supabase', 'PostgreSQL', 'Vite'],
  },
  {
    title: 'AI Engineering & LLM Gateway Stack',
    category: 'Artificial Intelligence',
    description: 'Google GenAI SDK (@google/genai), Node.js Express BFF, and vector search.',
    tools: ['Gemini API', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Vector DB'],
  },
  {
    title: 'Enterprise DevOps & CI/CD Pipeline',
    category: 'DevOps & Cloud',
    description: 'Docker containerization, GitHub Actions, Vercel edge, and secure RLS.',
    tools: ['Docker', 'GitHub Actions', 'Vercel', 'PostgreSQL', 'Linux', 'Nginx'],
  },
] as const;

const AVAILABLE_TOOL_OPTIONS = [
  'React',
  'TypeScript',
  'Tailwind CSS',
  'Supabase',
  'PostgreSQL',
  'Node.js',
  'Express',
  'Gemini API',
  'Docker',
  'Vercel',
  'Next.js',
  'Python',
] as const;

export const WorkspaceStacksPage: React.FC<WorkspaceStacksPageProps> = () => {
  const {
    isRtl,
    workspaceStacks,
    workspaceStacksLoading,
    workspaceStacksSource,
    createWorkspaceStack,
    deleteWorkspaceStack,
  } = useCommunityState();
  const { session } = useAuth();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Full-Stack Web');
  const [description, setDescription] = useState('');
  const [selectedTools, setSelectedTools] = useState<string[]>([
    'React',
    'TypeScript',
    'Supabase',
  ]);
  const [isCreating, setIsCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleAddTool = (tool: string) => {
    if (!selectedTools.includes(tool)) {
      setSelectedTools((prev) => [...prev, tool]);
    }
  };

  const handleRemoveTool = (tool: string) => {
    setSelectedTools((prev) => prev.filter((t) => t !== tool));
  };

  const handleCreateStack = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim()) {
      setFormError(isRtl ? 'يرجى إدخال اسم بيئة العمل.' : 'Please enter a stack title.');
      return;
    }
    if (selectedTools.length === 0) {
      setFormError(isRtl ? 'اختر أداة تقنية واحدة على الأقل.' : 'Select at least one tool.');
      return;
    }

    setSubmitting(true);
    try {
      await createWorkspaceStack(
        {
          title: title.trim(),
          category,
          description:
            description.trim() ||
            (isRtl ? 'بيئة عمل مخصصة للمطورين' : 'Custom developer workspace stack'),
          tools: selectedTools,
          config: { createdBy: session.user?.username || 'guest' },
        },
        session.isAuthenticated,
      );
      setTitle('');
      setDescription('');
      setIsCreating(false);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'تعذر حفظ بيئة العمل'
            : 'Unable to save workspace stack',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteWorkspaceStack(id, session.isAuthenticated);
  };

  const loadTemplate = (tmpl: (typeof PRESET_TEMPLATES)[number]) => {
    setTitle(tmpl.title);
    setCategory(tmpl.category);
    setDescription(tmpl.description);
    setSelectedTools([...tmpl.tools]);
    setFormError(null);
    setIsCreating(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<Box className="w-5 h-5" aria-hidden="true" />}
        title={isRtl ? 'بيئات العمل وتكامل Supabase' : 'Workspace Stacks & Supabase RLS'}
        description={
          isRtl
            ? 'صمم بيئات التطوير الخاصة بك، وقم بمزامنتها مع Supabase RLS عند تسجيل الدخول أو حفظها محليًا للضيف.'
            : 'Architect development stacks synced to Supabase RLS when signed in, with seamless local fallback for guests.'
        }
        actions={
          <Button
            type="button"
            variant="primary"
            size="sm"
            className="ydc-cta-gradient"
            onClick={() => {
              setFormError(null);
              setIsCreating((prev) => !prev);
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>
              {isCreating
                ? isRtl
                  ? 'إغلاق النموذج'
                  : 'Cancel'
                : isRtl
                  ? 'بيئة عمل جديدة'
                  : 'New Stack'}
            </span>
          </Button>
        }
      />

      {/* Preset Templates */}
      {!isCreating ? (
        <section className="space-y-4">
          <h2 className="ydc-section-title flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span>{isRtl ? 'قوالب بيئات العمل الجاهزة' : 'Ready-Made Stack Templates'}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PRESET_TEMPLATES.map((tmpl) => (
              <Card key={tmpl.title} interactive className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-mono-tabular font-semibold text-[var(--ydc-accent-text)]">
                    {tmpl.category}
                  </p>
                  <h3 className="font-bold text-base text-[var(--ydc-text)]">{tmpl.title}</h3>
                  <p className="text-xs text-[var(--ydc-text-secondary)] leading-relaxed">
                    {tmpl.description}
                  </p>
                </div>
                <div className="space-y-3">
                  <p className="text-[11px] font-mono-tabular text-[var(--ydc-text-muted)]" dir="ltr">
                    {tmpl.tools.join(' · ')}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() => loadTemplate(tmpl)}
                  >
                    {isRtl ? 'استخدام هذا القالب' : 'Use Template'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Creation Form */}
      {isCreating ? (
        <Card className="space-y-5 ydc-sheet-enter">
          <form onSubmit={handleCreateStack} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ydc-border)] pb-3">
              <h2 className="text-base sm:text-lg font-bold flex items-center gap-2 text-[var(--ydc-text)]">
                <Cpu className="w-5 h-5 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                <span>{isRtl ? 'تكوين بيئة عمل جديدة' : 'Configure New Workspace Stack'}</span>
              </h2>
              <span className="text-xs text-[var(--ydc-success-text)] font-mono-tabular inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {session.isAuthenticated
                    ? isRtl
                      ? 'مزامنة Supabase RLS'
                      : 'Supabase RLS Sync'
                    : isRtl
                      ? 'حفظ محلي للضيف'
                      : 'Guest Local Cache'}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                id="stack-title"
                label={isRtl ? 'اسم البيئة أو المشروع' : 'Stack Title'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isRtl ? 'مثال: منصة التجارة الإلكترونية السحابية' : 'e.g., Cloud Commerce Engine'
                }
                required
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="stack-category"
                  className="block text-xs font-semibold text-[var(--ydc-text)]"
                >
                  {isRtl ? 'الفئة التقنية' : 'Category'}
                </label>
                <select
                  id="stack-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl ydc-glass-control text-sm text-[var(--ydc-text)] focus:outline-none focus:border-[var(--ydc-border-strong)]"
                >
                  <option value="Full-Stack Web">Full-Stack Web</option>
                  <option value="Artificial Intelligence">Artificial Intelligence</option>
                  <option value="DevOps & Cloud">DevOps & Cloud</option>
                  <option value="Mobile & Cross-Platform">Mobile & Cross-Platform</option>
                  <option value="Backend & Database">Backend & Database</option>
                </select>
              </div>
            </div>

            <Textarea
              id="stack-description"
              label={isRtl ? 'وصف البيئة والتقنيات المستخدمة' : 'Description'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder={
                isRtl
                  ? 'اكتب وصفاً موجزاً لمعمارية البيئة وطريقة ربط الخدمات...'
                  : 'Describe stack architecture and services integration...'
              }
            />

            <div className="space-y-2.5">
              <p className="text-xs font-bold text-[var(--ydc-text)]">
                {isRtl ? 'اختر الأدوات والتقنيات' : 'Select Tools & Technologies'}
              </p>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_TOOL_OPTIONS.map((tool) => {
                  const isSelected = selectedTools.includes(tool);
                  return (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => (isSelected ? handleRemoveTool(tool) : handleAddTool(tool))}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] font-semibold'
                          : 'bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-secondary)] border border-[var(--ydc-border)] hover:bg-[var(--ydc-surface-hover)]'
                      }`}
                    >
                      {isSelected ? `✓ ${tool}` : `+ ${tool}`}
                    </button>
                  );
                })}
              </div>
            </div>

            {formError ? (
              <ErrorAlert errors={[formError]} onDismiss={() => setFormError(null)} />
            ) : null}

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--ydc-border)]">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsCreating(false)}
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={submitting}
                className="ydc-cta-gradient"
              >
                {isRtl ? 'حفظ ونشر البيئة' : 'Save Stack'}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Saved Workspace Stacks */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="ydc-section-title flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
            <span>{isRtl ? 'بيئات العمل المحفوظة' : 'Saved Workspace Stacks'}</span>
          </h2>
          <span className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]">
            {workspaceStacksSource === 'supabase'
              ? isRtl
                ? 'متزامن: Supabase RLS'
                : 'Synced: Supabase RLS'
              : isRtl
                ? 'وضع الضيف: حفظ محلي'
                : 'Guest Mode: Local Cache'}
          </span>
        </div>

        {workspaceStacksLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonBlock lines={4} />
            <SkeletonBlock lines={4} />
          </div>
        ) : workspaceStacks.length === 0 ? (
          <EmptyState
            title={isRtl ? 'لا توجد بيئات عمل محفوظة بعد' : 'No saved workspace stacks yet'}
            description={
              isRtl
                ? 'أنشئ بيئة عمل جديدة أو اختر أحد القوالب الجاهزة للبدء.'
                : 'Create a custom stack or start from one of the production templates above.'
            }
            actionLabel={isRtl ? 'إنشاء بيئة جديدة' : 'Create Stack'}
            onAction={() => setIsCreating(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workspaceStacks.map((stack) => (
              <Card key={stack.id} interactive className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-tabular font-semibold text-[var(--ydc-accent-text)]">
                      {stack.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(stack.id)}
                      aria-label={isRtl ? 'حذف بيئة العمل' : 'Delete stack'}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[var(--ydc-error-text)] hover:bg-[var(--ydc-error-bg)] rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[var(--ydc-text)]">{stack.title}</h3>
                    <p className="text-xs text-[var(--ydc-text-secondary)] mt-1 leading-relaxed">
                      {stack.description}
                    </p>
                  </div>
                  <p className="text-[11px] font-mono-tabular text-[var(--ydc-text-muted)]" dir="ltr">
                    {stack.tools.join(' · ')}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--ydc-border)] text-[11px] font-mono-tabular text-[var(--ydc-text-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                    <span>
                      {stack.id.startsWith('local-stack-') || stack.id.startsWith('guest-stack-')
                        ? isRtl
                          ? 'محفوظ محليًا'
                          : 'Local Guest'
                        : 'RLS Protected'}
                    </span>
                  </span>
                  <span>{new Date(stack.createdAt).toLocaleDateString()}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
