import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  MapPin,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
} from 'lucide-react';
import {
  AuthorAvatar,
  Button,
  Card,
  DemoNoticeBanner,
  EmptyState,
  ErrorAlert,
  Input,
  SegmentedTabs,
  Textarea,
} from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import type { PomodoroSessionState, RouteId } from '../../08-domain';
import { PostCard } from '../components/PostCard';

type ProfileTab = 'posts' | 'projects' | 'bookmarks' | 'notes' | 'focus';

const POMODORO_SECONDS: Record<PomodoroSessionState['mode'], number> = {
  work: 25 * 60,
  'short-break': 5 * 60,
  'long-break': 15 * 60,
};

export const ProfilePage: React.FC<{ readonly onNavigate: (id: RouteId) => void }> = ({
  onNavigate,
}) => {
  const {
    isRtl,
    members,
    inspectedMemberId,
    setInspectedMemberId,
    posts,
    projects,
    tools,
    aiUpdates,
    projectIdeas,
    learningResources,
    bookmarkedIds,
    completedLearningIds,
    developerNotes,
    saveDeveloperNote,
    deleteDeveloperNote,
    focusTasks,
    addFocusTask,
    toggleFocusTask,
    deleteFocusTask,
  } = useCommunityState();
  const { session } = useAuth();

  const [tab, setTab] = useState<ProfileTab>('posts');

  // Notes state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTags, setNoteTags] = useState('');
  const [noteErrors, setNoteErrors] = useState<readonly string[]>([]);

  // Focus task input
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Pomodoro Timer state
  const [pomodoro, setPomodoro] = useState<PomodoroSessionState>({
    mode: 'work',
    secondsLeft: POMODORO_SECONDS.work,
    isRunning: false,
    completedCycles: 0,
  });

  useEffect(() => {
    if (!pomodoro.isRunning) return;
    const interval = window.setInterval(() => {
      setPomodoro((prev) => {
        if (!prev.isRunning) return prev;
        if (prev.secondsLeft <= 1) {
          const nextCycles = prev.mode === 'work' ? prev.completedCycles + 1 : prev.completedCycles;
          return {
            ...prev,
            secondsLeft: 0,
            isRunning: false,
            completedCycles: nextCycles,
          };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pomodoro.isRunning]);

  const setPomodoroMode = (mode: PomodoroSessionState['mode']) => {
    setPomodoro((prev) => ({
      ...prev,
      mode,
      secondsLeft: POMODORO_SECONDS[mode],
      isRunning: false,
    }));
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const member = useMemo(
    () => members.find((m) => m.id === inspectedMemberId) ?? members[0],
    [members, inspectedMemberId],
  );

  const memberPosts = useMemo(
    () => posts.filter((p) => p.authorId === member.id),
    [posts, member.id],
  );

  const memberProjects = useMemo(
    () => projects.filter((p) => p.ownerId === member.id),
    [projects, member.id],
  );

  const savedPosts = useMemo(
    () => posts.filter((p) => bookmarkedIds.has(p.id)),
    [posts, bookmarkedIds],
  );
  const savedProjects = useMemo(
    () => projects.filter((p) => bookmarkedIds.has(p.id)),
    [projects, bookmarkedIds],
  );
  const savedTools = useMemo(
    () => tools.filter((t) => bookmarkedIds.has(t.id)),
    [tools, bookmarkedIds],
  );
  const savedIdeas = useMemo(
    () => projectIdeas.filter((idea) => bookmarkedIds.has(idea.id)),
    [projectIdeas, bookmarkedIds],
  );
  const savedResources = useMemo(
    () => learningResources.filter((res) => bookmarkedIds.has(res.id)),
    [learningResources, bookmarkedIds],
  );
  const savedUpdates = useMemo(
    () => aiUpdates.filter((u) => bookmarkedIds.has(u.id)),
    [aiUpdates, bookmarkedIds],
  );

  const totalBookmarksCount =
    savedPosts.length +
    savedProjects.length +
    savedTools.length +
    savedIdeas.length +
    savedResources.length +
    savedUpdates.length;

  const learningCompletedCount = useMemo(
    () => learningResources.filter((r) => completedLearningIds.has(r.id)).length,
    [learningResources, completedLearningIds],
  );

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveDeveloperNote(noteTitle, noteContent, noteTags);
    if (!res.ok) {
      setNoteErrors(res.errors);
      return;
    }
    setNoteTitle('');
    setNoteContent('');
    setNoteTags('');
    setNoteErrors([]);
  };

  const exportNoteAsMarkdown = (title: string, content: string, tags: readonly string[]) => {
    const md = `# ${title}\n\nTags: ${tags.join(', ')}\n\n---\n\n${content}\n`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, '-') || 'dev-note'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddFocusTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addFocusTask(newTaskTitle);
    setNewTaskTitle('');
  };

  return (
    <div className="space-y-6">
      {!session.isAuthenticated ? (
        <DemoNoticeBanner
          title={isRtl ? 'الملف الشخصي ومساحتي (تخزين محلي)' : 'Profile & Personal Space (Local Session)'}
          message={
            isRtl
              ? 'ملاحظاتك ومهام التركيز والمحفوظات تُحفظ محليًا في المتصفح حتى تسجيل الدخول بحسابك.'
              : 'Your notes, focus tasks, and bookmarks are persisted locally in your browser until you sign in.'
          }
        />
      ) : null}

      <Card>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
            <AuthorAvatar
              name={isRtl ? member.nameAr : member.nameEn}
              size="lg"
              accent
            />
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ydc-text-muted)]">
                <span className="font-mono-tabular" dir="ltr">@{member.handle}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {isRtl ? member.cityAr : member.cityEn}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums-data">
                  {isRtl ? `عضو منذ ${member.joinedYear}` : `Joined ${member.joinedYear}`}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
                {isRtl ? member.nameAr : member.nameEn}
              </h2>
              <p className="text-sm font-medium text-[var(--ydc-accent-text)]">
                {isRtl ? member.roleTitleAr : member.roleTitleEn}
              </p>
              <p className="text-sm text-[var(--ydc-text-secondary)] max-w-2xl leading-[1.7]">
                {isRtl ? member.bioAr : member.bioEn}
              </p>

              <p className="pt-1 text-xs font-mono-tabular text-[var(--ydc-text-muted)] break-words" dir="ltr">
                {member.skills.join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 shrink-0 w-full md:w-64">
            <label
              htmlFor="demo-member-switcher"
              className="text-xs font-medium text-[var(--ydc-text-muted)]"
            >
              {isRtl ? 'تبديل عضو المعاينة:' : 'Switch Demo Profile:'}
            </label>
            <select
              id="demo-member-switcher"
              value={member.id}
              onChange={(e) => setInspectedMemberId(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[var(--ydc-border)] bg-[var(--ydc-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ydc-text)] focus-visible:outline-none focus-visible:border-[var(--ydc-accent)]"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {isRtl ? `${m.nameAr} (${m.cityAr})` : `${m.nameEn} (${m.cityEn})`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <SegmentedTabs<ProfileTab>
        ariaLabel={isRtl ? 'أقسام الملف الشخصي ومساحتي' : 'Profile & Workspace Sections'}
        value={tab}
        onChange={setTab}
        options={[
          { id: 'posts', label: isRtl ? 'المنشورات' : 'Posts', count: memberPosts.length },
          { id: 'projects', label: isRtl ? 'المشاريع' : 'Projects', count: memberProjects.length },
          { id: 'bookmarks', label: isRtl ? 'المحفوظات' : 'Bookmarks', count: totalBookmarksCount },
          { id: 'notes', label: isRtl ? 'ملاحظاتي' : 'Notes', count: developerNotes.length },
          { id: 'focus', label: isRtl ? 'التركيز والتقدم' : 'Focus & Progress' },
        ]}
      />

      {/* 1. Posts */}
      {tab === 'posts' ? (
        memberPosts.length === 0 ? (
          <EmptyState
            title={isRtl ? 'لا توجد مشاركات لهذا العضو في بيانات Demo' : 'No demo posts for this member'}
            description={isRtl ? 'اختر عضوًا آخر أو أنشئ منشورًا محليًا من الرئيسية.' : 'Switch member or publish locally from Home.'}
          />
        ) : (
          <div className="space-y-4">
            {memberPosts.map((post) => (
              <PostCard key={post.id} post={post} onNavigate={onNavigate} />
            ))}
          </div>
        )
      ) : null}

      {/* 2. Projects */}
      {tab === 'projects' ? (
        memberProjects.length === 0 ? (
          <EmptyState
            title={isRtl ? 'لا توجد مشاريع مسجلة بعد' : 'No projects listed yet'}
            description={isRtl ? 'انتقل إلى معرض المشاريع لنشر مشروعك الأول.' : 'Visit Projects to publish your build.'}
            actionLabel={isRtl ? 'استعراض المشاريع' : 'Browse Projects'}
            onAction={() => onNavigate('projects')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {memberProjects.map((proj) => (
              <Card key={proj.id} className="space-y-2.5">
                <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] leading-snug">{proj.name}</h3>
                <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.7]">
                  {isRtl ? proj.summaryAr : proj.summaryEn}
                </p>
                <p className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]" dir="ltr">
                  {proj.stack.join(' · ')}
                </p>
              </Card>
            ))}
          </div>
        )
      ) : null}

      {/* 3. Unified Bookmarks */}
      {tab === 'bookmarks' ? (
        totalBookmarksCount === 0 ? (
          <EmptyState
            title={isRtl ? 'لا توجد محفوظات بعد' : 'No bookmarks yet'}
            description={
              isRtl
                ? 'اضغط على "حفظ" في أي منشور أو مشروع أو فكرة أو مورد تعليمي لتجميعها هنا.'
                : 'Click Save on any post, project, idea, tool, or learning track to organize them here.'
            }
          />
        ) : (
          <div className="space-y-4">
            {savedPosts.map((post) => (
              <PostCard key={post.id} post={post} onNavigate={onNavigate} />
            ))}

            {savedProjects.map((proj) => (
              <Card key={proj.id} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[var(--ydc-accent-text)] font-medium">
                    {isRtl ? 'مشروع محفوظ' : 'Saved Project'}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[var(--ydc-text)]">{proj.name}</h3>
                  <p className="mt-1 text-sm text-[var(--ydc-text-secondary)]">
                    {isRtl ? proj.summaryAr : proj.summaryEn}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onNavigate('projects')}>
                  {isRtl ? 'فتح' : 'Open'}
                </Button>
              </Card>
            ))}

            {savedIdeas.map((idea) => (
              <Card key={idea.id} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[var(--ydc-accent-text)] font-medium">
                    {isRtl ? 'فكرة مشروع محفوظة' : 'Saved Project Idea'} · {isRtl ? idea.domainAr : idea.domainEn}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[var(--ydc-text)]">
                    {isRtl ? idea.titleAr : idea.titleEn}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--ydc-text-secondary)]">
                    {isRtl ? idea.summaryAr : idea.summaryEn}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onNavigate('tools')}>
                  {isRtl ? 'المختبر' : 'Lab'}
                </Button>
              </Card>
            ))}

            {savedResources.map((res) => (
              <Card key={res.id} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[var(--ydc-accent-text)] font-medium">
                    {isRtl ? 'مسار تعلم محفوظ' : 'Saved Learning Resource'} · {isRtl ? res.trackAr : res.trackEn}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[var(--ydc-text)]">
                    {isRtl ? res.titleAr : res.titleEn}
                  </h3>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onNavigate('learning')}>
                  {isRtl ? 'التعلم' : 'Learn'}
                </Button>
              </Card>
            ))}

            {savedTools.map((tool) => (
              <Card key={tool.id}>
                <p className="text-xs text-[var(--ydc-accent-text)]">
                  {isRtl ? 'أداة محفوظة' : 'Saved Tool'} ·{' '}
                  {isRtl ? tool.categoryAr : tool.categoryEn}
                </p>
                <h3 className="mt-1 text-base font-bold text-[var(--ydc-text)]">{tool.name}</h3>
                <p className="mt-1 text-sm text-[var(--ydc-text-secondary)]">
                  {isRtl ? tool.summaryAr : tool.summaryEn}
                </p>
              </Card>
            ))}

            {savedUpdates.map((upd) => (
              <Card key={upd.id}>
                <p className="text-xs text-[var(--ydc-accent-text)]">
                  {isRtl ? 'تحديث محفوظ' : 'Saved Update'} · {upd.sourceName}
                </p>
                <h3 className="mt-1 text-base font-bold text-[var(--ydc-text)]">
                  {isRtl ? upd.titleAr : upd.titleEn}
                </h3>
              </Card>
            ))}
          </div>
        )
      ) : null}

      {/* 4. Developer Technical Notes */}
      {tab === 'notes' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--ydc-border)]">
              <FileText className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[var(--ydc-text)]">
                {isRtl ? 'تدوين ملاحظة هندسية جديدة' : 'New Technical Note'}
              </h3>
            </div>

            <form onSubmit={handleSaveNote} className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="note-title" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'العنوان:' : 'Title:'}
                </label>
                <Input
                  id="note-title"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder={isRtl ? 'مثال: خطوات تحسين فهارس PostgreSQL' : 'e.g. Postgres indexing notes'}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="note-content" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'المحتوى التقني:' : 'Content:'}
                </label>
                <Textarea
                  id="note-content"
                  rows={5}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder={isRtl ? 'اكتب أفكارك، أوامر CLI، أو خطوات معمارية...' : 'Write commands, architecture notes...'}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="note-tags" className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'الوسوم (اختياري):' : 'Tags (optional):'}
                </label>
                <Input
                  id="note-tags"
                  value={noteTags}
                  onChange={(e) => setNoteTags(e.target.value)}
                  placeholder="PostgreSQL, Architecture, CLI"
                />
              </div>

              <ErrorAlert
                title={isRtl ? 'تعذر حفظ الملاحظة' : 'Validation Error'}
                errors={noteErrors}
                onDismiss={() => setNoteErrors([])}
              />

              <Button type="submit" variant="primary" size="md" className="w-full">
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{isRtl ? 'حفظ الملاحظة' : 'Save Note'}</span>
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-7 space-y-4">
            {developerNotes.length === 0 ? (
              <EmptyState
                title={isRtl ? 'دفتر الملاحظات فارغ' : 'No technical notes yet'}
                description={isRtl ? 'دوّن أول ملاحظة تقنية وسيتم حفظها محليًا في مساحتك.' : 'Create your first technical note.'}
              />
            ) : (
              developerNotes.map((note) => (
                <Card key={note.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h4 className="text-base font-bold text-[var(--ydc-text)]">{note.title}</h4>
                      <p className="text-[11px] font-mono text-[var(--ydc-text-muted)]">
                        {note.tags.join(' · ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => exportNoteAsMarkdown(note.title, note.content, note.tags)}
                        title={isRtl ? 'تصدير Markdown' : 'Export Markdown'}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--ydc-border)] text-xs text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>.md</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDeveloperNote(note.id)}
                        title={isRtl ? 'حذف الملاحظة' : 'Delete note'}
                        aria-label={isRtl ? 'حذف الملاحظة' : 'Delete note'}
                        className="min-h-[34px] px-2 py-1 rounded-lg border border-[var(--ydc-border)] text-rose-500 hover:bg-rose-500/10 inline-flex items-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-[var(--ydc-text-secondary)] whitespace-pre-wrap leading-relaxed">
                    {note.content}
                  </p>
                </Card>
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* 5. Focus & Learning Progress Space */}
      {tab === 'focus' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Pomodoro Timer */}
          <Card className="lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--ydc-border)]">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--ydc-text)]">
                  {isRtl ? 'مؤقت التركيز (Pomodoro)' : 'Focus Timer (Pomodoro)'}
                </h3>
              </div>
              <span className="text-xs font-mono-tabular text-[var(--ydc-accent-text)] font-semibold">
                {isRtl ? `${pomodoro.completedCycles} جلسات` : `${pomodoro.completedCycles} cycles`}
              </span>
            </div>

            <SegmentedTabs<PomodoroSessionState['mode']>
              ariaLabel={isRtl ? 'نمط المؤقت' : 'Timer mode'}
              value={pomodoro.mode}
              onChange={setPomodoroMode}
              options={[
                { id: 'work', label: isRtl ? 'عمل (25د)' : 'Work 25m' },
                { id: 'short-break', label: isRtl ? 'راحة (5د)' : 'Break 5m' },
                { id: 'long-break', label: isRtl ? 'طويلة (15د)' : 'Long 15m' },
              ]}
            />

            <div className="py-4 text-center">
              <p
                className="text-5xl font-bold font-mono-tabular text-[var(--ydc-text)] tracking-tight"
                dir="ltr"
              >
                {formatTimer(pomodoro.secondsLeft)}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2">
              <Button
                variant="primary"
                size="md"
                onClick={() =>
                  setPomodoro((prev) => ({
                    ...prev,
                    isRunning: !prev.isRunning,
                    secondsLeft: prev.secondsLeft === 0 ? POMODORO_SECONDS[prev.mode] : prev.secondsLeft,
                  }))
                }
              >
                {pomodoro.isRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>{isRtl ? 'إيقاف مؤقت' : 'Pause'}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>{isRtl ? 'بدء التركيز' : 'Start Focus'}</span>
                  </>
                )}
              </Button>

              <Button
                variant="secondary"
                size="md"
                onClick={() => setPomodoroMode(pomodoro.mode)}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{isRtl ? 'إعادة' : 'Reset'}</span>
              </Button>
            </div>
          </Card>

          {/* Tasks Checklist & Learning Progress */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--ydc-text)]">
                  {isRtl ? 'تقدم مسارات التعلم' : 'Learning Progress'}
                </h3>
                <span className="text-xs font-mono-tabular font-semibold text-[var(--ydc-accent-text)]">
                  {learningCompletedCount} / {learningResources.length}
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[var(--ydc-surface-muted)] overflow-hidden">
                <div
                  className="h-full bg-[var(--ydc-accent)] transition-all duration-300"
                  style={{
                    width: `${
                      learningResources.length > 0
                        ? Math.round((learningCompletedCount / learningResources.length) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--ydc-text-secondary)]">
                <span>
                  {isRtl
                    ? 'واصل إتمام المسارات الهندسية لتعزيز ملفك المهني.'
                    : 'Keep completing structured courses and milestones.'}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('learning')}
                  className="text-[var(--ydc-accent-text)] font-semibold hover:underline cursor-pointer"
                >
                  {isRtl ? 'مركز التعلم' : 'Learning Hub'}
                </button>
              </div>
            </Card>

            <Card className="space-y-4">
              <h3 className="text-sm font-bold text-[var(--ydc-text)] pb-2 border-b border-[var(--ydc-border)]">
                {isRtl ? 'قائمة مهام البرمجة اليومية' : 'Daily Engineering Tasks'}
              </h3>

              <form onSubmit={handleAddFocusTask} className="flex items-center gap-2">
                <Input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder={isRtl ? 'أضف مهمة تقنية سريعة...' : 'Add a quick coding task...'}
                />
                <Button type="submit" variant="primary" size="md" disabled={!newTaskTitle.trim()}>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{isRtl ? 'إضافة' : 'Add'}</span>
                </Button>
              </form>

              <div className="divide-y divide-[var(--ydc-border)]">
                {focusTasks.map((task) => (
                  <div key={task.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleFocusTask(task.id)}
                      className="flex items-center gap-2.5 text-start flex-1 min-w-0 cursor-pointer"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          task.completed
                            ? 'text-emerald-500'
                            : 'text-[var(--ydc-text-muted)]'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={`text-sm truncate ${
                          task.completed
                            ? 'line-through text-[var(--ydc-text-muted)]'
                            : 'text-[var(--ydc-text)]'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteFocusTask(task.id)}
                      aria-label={isRtl ? 'حذف المهمة' : 'Delete task'}
                      className="text-[var(--ydc-text-muted)] hover:text-rose-500 p-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
};
