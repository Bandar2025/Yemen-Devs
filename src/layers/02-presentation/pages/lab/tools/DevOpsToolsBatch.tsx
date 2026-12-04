import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import {
  Button,
  ErrorAlert,
  Input,
  SegmentedTabs,
  Textarea,
} from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  ANDROID_ADB_COMMANDS,
  GIT_COMMANDS_CATALOG,
  SAMPLE_ALGO_NUMBERS,
  SAMPLE_CODE_METRICS,
  SAMPLE_ENV_CONTENT,
  SAMPLE_FLOWCHART_STEPS,
  analyzeCodeMetricsAndConvert,
  auditEnvVariables,
  buildDevOpsArtifact,
  buildGitIgnoreTemplate,
  buildQaChecklist,
  buildRepoDocumentation,
  calculateAndroidDensities,
  generateAlgorithmFrames,
  parseFlowchartNodes,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import {
  CopyActionButton,
  DownloadActionButton,
  MetricTileGrid,
  ReadonlyOutputBox,
  type LabToolProps,
} from './ToolWorkbenchPrimitives';

/* ── 1. Git Commands & .gitignore Helper ────────────────────────────────── */

export const GitHelperTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [presets, setPresets] = useState<('node' | 'python' | 'android' | 'macos-win')[]>(['node', 'macos-win']);

  const togglePreset = (key: 'node' | 'python' | 'android' | 'macos-win') => {
    setPresets((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const gitIgnoreOutput = useMemo(() => buildGitIgnoreTemplate(presets), [presets]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => setPresets(['node', 'python', 'macos-win'])}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {GIT_COMMANDS_CATALOG.map((item) => (
            <div
              key={item.cmd}
              className="rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)] p-3 flex items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <code className="text-xs font-bold font-mono-tabular text-[var(--ydc-accent-text)] block break-all" dir="ltr">
                  {item.cmd}
                </code>
                <p className="text-xs text-[var(--ydc-text-secondary)]">
                  {isRtl ? item.ar : item.en}
                </p>
              </div>
              <CopyActionButton text={item.cmd} copyKey={item.cmd} labelAr="نسخ" labelEn="Copy" />
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-[var(--ydc-border)] space-y-3">
          <div className="flex flex-wrap gap-2">
            {(['node', 'python', 'android', 'macos-win'] as const).map((key) => {
              const active = presets.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => togglePreset(key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--ydc-accent-soft)] border-[var(--ydc-border-strong)] text-[var(--ydc-accent-text)]'
                      : 'ydc-glass-control text-[var(--ydc-text-secondary)]'
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>
          <ReadonlyOutputBox
            id="gitignore-out"
            labelAr="محتوى ملف التجاهل (.gitignore)"
            labelEn="Generated .gitignore Template"
            value={gitIgnoreOutput}
            rows={9}
            extraAction={
              <DownloadActionButton
                content={gitIgnoreOutput}
                filename=".gitignore"
                labelAr="تنزيل"
                labelEn="Download"
              />
            }
          />
        </div>
      </div>
    </ToolShell>
  );
};

/* ── 2. DevOps Generators & .env Audit ──────────────────────────────────── */

export const DevOpsGeneratorsTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [tab, setTab] = useState<'templates' | 'env'>('templates');
  const [kind, setKind] = useState<'dockerfile' | 'compose' | 'nginx' | 'k8s'>('dockerfile');
  const [appName, setAppName] = useState('yemen-devs-service');
  const [port, setPort] = useState(3000);
  const [envText, setEnvText] = useState(SAMPLE_ENV_CONTENT);

  const templateOutput = useMemo(
    () => buildDevOpsArtifact(kind, appName, port),
    [kind, appName, port],
  );
  const envFindings = useMemo(() => auditEnvVariables(envText), [envText]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setAppName('yemen-devs-service');
        setPort(3000);
        setEnvText(SAMPLE_ENV_CONTENT);
      }}
    >
      <div className="space-y-4">
        <SegmentedTabs<'templates' | 'env'>
          ariaLabel={isRtl ? 'وضع أدوات النشر' : 'DevOps Studio Mode'}
          value={tab}
          onChange={setTab}
          options={[
            { id: 'templates', label: isRtl ? 'قوالب النشر والحاويات' : 'Container & Proxy Configs' },
            { id: 'env', label: isRtl ? 'فحص متغيرات البيئة' : '.env File Auditor' },
          ]}
        />

        {tab === 'templates' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="devops-kind" className="text-xs font-semibold text-[var(--ydc-text-secondary)] block">
                  {isRtl ? 'القالب' : 'Template'}
                </label>
                <select
                  id="devops-kind"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as 'dockerfile' | 'compose' | 'nginx' | 'k8s')}
                  className="w-full min-h-[42px] px-3 rounded-xl ydc-glass-control text-xs text-[var(--ydc-text)]"
                >
                  <option value="dockerfile">Dockerfile (Node Multi-stage)</option>
                  <option value="compose">docker-compose.yml</option>
                  <option value="nginx">Nginx Reverse Proxy</option>
                  <option value="k8s">Kubernetes Deployment</option>
                </select>
              </div>
              <Input
                id="devops-name"
                label={isRtl ? 'اسم التطبيق' : 'Service Name'}
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                dir="ltr"
              />
              <Input
                id="devops-port"
                type="number"
                label={isRtl ? 'المنفذ (Port)' : 'Port'}
                value={String(port)}
                onChange={(e) => setPort(Math.max(1, Number(e.target.value) || 3000))}
                dir="ltr"
              />
            </div>

            <ReadonlyOutputBox
              id="devops-out"
              labelAr="ملف الإعداد الجاهز"
              labelEn="Generated Config"
              value={templateOutput}
              rows={12}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <Textarea
              id="env-audit-in"
              label={isRtl ? 'محتوى ملف متغيرات البيئة' : 'Environment File Lines'}
              rows={6}
              dir="ltr"
              value={envText}
              onChange={(e) => setEnvText(e.target.value)}
              className="font-mono-tabular text-xs"
            />
            <div className="space-y-2">
              {envFindings.map((item) => (
                <div
                  key={`${item.line}-${item.key}`}
                  className="rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2" dir="ltr">
                    <span className="text-[var(--ydc-text-muted)]">L{item.line}</span>
                    <code className="font-bold text-[var(--ydc-text)]">{item.key}</code>
                  </div>
                  <span
                    className={
                      item.status === 'ok'
                        ? 'text-[var(--ydc-success-text)] font-medium'
                        : 'text-[var(--ydc-warning-text)] font-medium'
                    }
                  >
                    {isRtl ? item.messageAr : item.messageEn}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 3. Repo Docs Builder (README, MIT License, Changelog) ──────────────── */

export const RepoDocsBuilderTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [projectName, setProjectName] = useState('Yemen Devs Workbench');
  const [summary, setSummary] = useState('Open-source developer utilities and architectural tools.');
  const [author, setAuthor] = useState('Yemen Devs Community');
  const [year, setYear] = useState('2026');
  const [docType, setDocType] = useState<'readme' | 'license-mit' | 'changelog'>('readme');

  const docOutput = useMemo(
    () => buildRepoDocumentation({ projectName, summary, author, year, docType }),
    [projectName, summary, author, year, docType],
  );

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setProjectName('Yemen Devs Workbench');
        setSummary('Open-source developer utilities and architectural tools.');
        setAuthor('Yemen Devs Community');
        setYear('2026');
      }}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Input
            id="doc-name"
            label={isRtl ? 'اسم المشروع' : 'Project Name'}
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
          />
          <Input
            id="doc-author"
            label={isRtl ? 'المؤلف / الفريق' : 'Author / Org'}
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
          <Input
            id="doc-year"
            label={isRtl ? 'السنة' : 'Year'}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            dir="ltr"
          />
          <Input
            id="doc-summary"
            label={isRtl ? 'وصف مختصر' : 'Summary'}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </div>

        <SegmentedTabs<'readme' | 'license-mit' | 'changelog'>
          ariaLabel={isRtl ? 'نوع المستند' : 'Document Type'}
          value={docType}
          onChange={setDocType}
          options={[
            { id: 'readme', label: 'README.md' },
            { id: 'license-mit', label: 'MIT LICENSE' },
            { id: 'changelog', label: 'CHANGELOG.md' },
          ]}
        />

        <ReadonlyOutputBox
          id="repo-doc-out"
          labelAr="النص الناتج"
          labelEn="Generated Document"
          value={docOutput}
          rows={11}
          extraAction={
            <DownloadActionButton
              content={docOutput}
              filename={docType === 'license-mit' ? 'LICENSE' : docType === 'changelog' ? 'CHANGELOG.md' : 'README.md'}
              labelAr="تنزيل"
              labelEn="Download"
            />
          }
        />
      </div>
    </ToolShell>
  );
};

/* ── 4. Code Metrics & Import Organizer ─────────────────────────────────── */

export const CodeMetricsAstTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [code, setCode] = useState(SAMPLE_CODE_METRICS);
  const res = useMemo(() => analyzeCodeMetricsAndConvert(code), [code]);

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setCode(SAMPLE_CODE_METRICS)}>
      <div className="space-y-4">
        <Textarea
          id="metrics-code"
          label={isRtl ? 'الشيفرة البرمجية' : 'Source Code (JS / TS)'}
          rows={9}
          dir="ltr"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="font-mono-tabular text-xs"
        />

        {!res.ok ? (
          <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} />
        ) : (
          <div className="space-y-4">
            <MetricTileGrid
              items={[
                { label: isRtl ? 'عدد الأسطر' : 'Lines', value: res.data.lines },
                { label: isRtl ? 'الدوال' : 'Functions', value: res.data.functions },
                { label: isRtl ? 'درجة التشعب' : 'Complexity', value: res.data.branchComplexity },
              ]}
            />
            <ReadonlyOutputBox
              id="metrics-ts"
              labelAr="الاستيرادات المرتبة واقتراح الأنواع"
              labelEn="Sorted Imports & Typed Draft"
              value={res.data.tsSuggestion}
              rows={9}
            />
          </div>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 5. Algorithm Step Visualizer ───────────────────────────────────────── */

export const AlgorithmVisualizerTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [algo, setAlgo] = useState<'bubble-sort' | 'selection-sort' | 'binary-search'>('bubble-sort');
  const [numbersRaw, setNumbersRaw] = useState(SAMPLE_ALGO_NUMBERS);
  const [target, setTarget] = useState(29);
  const [stepIdx, setStepIdx] = useState(0);

  const framesRes = useMemo(
    () => generateAlgorithmFrames(numbersRaw, algo, target),
    [numbersRaw, algo, target],
  );

  const frames = framesRes.ok ? framesRes.data : [];
  const safeIndex = frames.length > 0 ? Math.min(stepIdx, frames.length - 1) : 0;
  const currentFrame = frames[safeIndex];
  const maxVal = currentFrame ? Math.max(...currentFrame.values, 1) : 1;

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setNumbersRaw(SAMPLE_ALGO_NUMBERS);
        setTarget(29);
        setStepIdx(0);
      }}
    >
      <div className="space-y-4">
        <SegmentedTabs<'bubble-sort' | 'selection-sort' | 'binary-search'>
          ariaLabel={isRtl ? 'اختر الخوارزمية' : 'Algorithm'}
          value={algo}
          onChange={(next) => {
            setAlgo(next);
            setStepIdx(0);
          }}
          options={[
            { id: 'bubble-sort', label: isRtl ? 'الترتيب الفقاعي' : 'Bubble Sort' },
            { id: 'selection-sort', label: isRtl ? 'الترتيب بالاختيار' : 'Selection Sort' },
            { id: 'binary-search', label: isRtl ? 'البحث الثنائي' : 'Binary Search' },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <Input
              id="algo-nums"
              label={isRtl ? 'الأرقام (مفصولة بفاصلة)' : 'Numbers (comma-separated)'}
              value={numbersRaw}
              onChange={(e) => {
                setNumbersRaw(e.target.value);
                setStepIdx(0);
              }}
              dir="ltr"
              className="font-mono-tabular text-xs"
            />
          </div>
          {algo === 'binary-search' ? (
            <div className="sm:col-span-4">
              <Input
                id="algo-target"
                type="number"
                label={isRtl ? 'الرقم المطلوب البحث عنه' : 'Target Value'}
                value={String(target)}
                onChange={(e) => {
                  setTarget(Number(e.target.value) || 0);
                  setStepIdx(0);
                }}
                dir="ltr"
              />
            </div>
          ) : null}
        </div>

        {!framesRes.ok ? (
          <ErrorAlert errors={[isRtl ? framesRes.errorAr : framesRes.errorEn]} />
        ) : currentFrame ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)] p-5">
              <div className="h-44 flex items-end justify-center gap-2 sm:gap-3" dir="ltr">
                {currentFrame.values.map((val, idx) => {
                  const isActive = currentFrame.activeIndices.includes(idx);
                  const heightPct = Math.max(18, Math.round((Math.abs(val) / maxVal) * 100));
                  return (
                    <div key={`${idx}-${val}`} className="flex flex-col items-center gap-1.5 flex-1 max-w-[54px]">
                      <span className="text-xs font-bold font-mono-tabular text-[var(--ydc-text)]">
                        {val}
                      </span>
                      <div
                        className={`w-full rounded-t-lg transition-all duration-150 ${
                          isActive
                            ? 'bg-[var(--ydc-accent)] shadow-lg'
                            : 'bg-[var(--ydc-accent-soft)] border border-[var(--ydc-border-strong)]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-center text-xs sm:text-sm font-semibold text-[var(--ydc-text)]">
                {isRtl ? currentFrame.noteAr : currentFrame.noteEn}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={safeIndex <= 0}
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                >
                  {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                  <span>{isRtl ? 'السابق' : 'Prev'}</span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={safeIndex >= frames.length - 1}
                  onClick={() => setStepIdx((i) => Math.min(frames.length - 1, i + 1))}
                >
                  <span>{isRtl ? 'التالي' : 'Next'}</span>
                  {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setStepIdx(0)}>
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'البداية' : 'Reset'}</span>
                </Button>
              </div>
              <span className="text-xs font-mono-tabular text-[var(--ydc-text-muted)]">
                {safeIndex + 1} / {frames.length}
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};

/* ── 6. Android DPI & ADB Studio ────────────────────────────────────────── */

export const AndroidApkStudioTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [val, setVal] = useState(48);
  const [unit, setUnit] = useState<'dp' | 'px' | 'sp'>('dp');
  const buckets = useMemo(() => calculateAndroidDensities(val, unit), [val, unit]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setVal(48);
        setUnit('dp');
      }}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            id="android-val"
            type="number"
            label={isRtl ? 'القيمة المرجعية' : 'Base Dimension'}
            value={String(val)}
            onChange={(e) => setVal(Math.max(1, Number(e.target.value) || 1))}
            dir="ltr"
          />
          <div className="space-y-1.5">
            <label htmlFor="android-unit" className="text-xs font-semibold text-[var(--ydc-text-secondary)] block">
              {isRtl ? 'الوحدة' : 'Unit'}
            </label>
            <select
              id="android-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as 'dp' | 'px' | 'sp')}
              className="w-full min-h-[42px] px-3 rounded-xl ydc-glass-control text-xs text-[var(--ydc-text)]"
            >
              <option value="dp">dp (Density-independent)</option>
              <option value="sp">sp (Scale-independent)</option>
              <option value="px">px (at 160 dpi)</option>
            </select>
          </div>
        </div>

        <MetricTileGrid
          items={[
            { label: 'mdpi (1x)', value: buckets.mdpi },
            { label: 'hdpi (1.5x)', value: buckets.hdpi },
            { label: 'xhdpi (2x)', value: buckets.xhdpi },
            { label: 'xxhdpi (3x)', value: buckets.xxhdpi },
            { label: 'xxxhdpi (4x)', value: buckets.xxxhdpi },
          ]}
        />

        <div className="pt-3 border-t border-[var(--ydc-border)] grid grid-cols-1 md:grid-cols-2 gap-3">
          {ANDROID_ADB_COMMANDS.map((item) => (
            <div
              key={item.cmd}
              className="rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)] p-3 flex items-start justify-between gap-2"
            >
              <div className="min-w-0 space-y-1">
                <code className="text-xs font-bold font-mono-tabular text-[var(--ydc-accent-text)] block break-all" dir="ltr">
                  {item.cmd}
                </code>
                <p className="text-xs text-[var(--ydc-text-secondary)]">{isRtl ? item.ar : item.en}</p>
              </div>
              <CopyActionButton text={item.cmd} copyKey={item.cmd} labelAr="نسخ" labelEn="Copy" />
            </div>
          ))}
        </div>
      </div>
    </ToolShell>
  );
};

/* ── 7. Flowchart & QA Checklist Studio ─────────────────────────────────── */

export const DiagramQaStudioTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [stepsText, setStepsText] = useState(SAMPLE_FLOWCHART_STEPS);
  const [featureName, setFeatureName] = useState('تسجيل الدخول وحفظ المفضلة');

  const nodes = useMemo(() => parseFlowchartNodes(stepsText), [stepsText]);
  const checklist = useMemo(() => buildQaChecklist(featureName), [featureName]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setStepsText(SAMPLE_FLOWCHART_STEPS);
        setFeatureName('مختبر المطور وحفظ المفضلة');
      }}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="flow-steps"
            label={isRtl ? 'خطوات المسار (خطوة لكل سطر)' : 'Workflow Steps (one per line)'}
            rows={6}
            value={stepsText}
            onChange={(e) => setStepsText(e.target.value)}
          />
          <div className="rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)] p-4 space-y-2">
            <p className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
              {isRtl ? 'المعاينة الانسيابية' : 'Visual Flow Preview'}
            </p>
            <div className="flex flex-col items-center gap-2 py-2">
              {nodes.map((node, idx) => (
                <React.Fragment key={`${node}-${idx}`}>
                  <div className="w-full max-w-xs rounded-xl bg-[var(--ydc-surface)] border border-[var(--ydc-border-strong)] px-4 py-2.5 text-center text-xs font-semibold text-[var(--ydc-text)] shadow-sm">
                    {idx + 1}. {node}
                  </div>
                  {idx < nodes.length - 1 ? (
                    <span className="text-xs text-[var(--ydc-accent-text)] font-bold" aria-hidden="true">
                      ↓
                    </span>
                  ) : null}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--ydc-border)] space-y-3">
          <Input
            id="qa-feature"
            label={isRtl ? 'اسم الميزة لتوليد قائمة فحص الجودة (QA)' : 'Feature Name for QA Checklist'}
            value={featureName}
            onChange={(e) => setFeatureName(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {checklist.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] p-3 text-xs text-[var(--ydc-text-secondary)]"
              >
                {isRtl ? item.ar : item.en}
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolShell>
  );
};
