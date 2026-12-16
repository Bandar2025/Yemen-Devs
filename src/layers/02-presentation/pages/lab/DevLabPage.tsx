import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  AlignLeft,
  ArrowLeft,
  ArrowRight,
  Binary,
  Blend,
  BookOpen,
  Bot,
  Braces,
  CalendarClock,
  CaseSensitive,
  Clock,
  Code2,
  Container,
  Cpu,
  Database,
  Diff,
  FileBadge,
  FileCode,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  FlaskConical,
  Gauge,
  GitBranch,
  GitFork,
  Globe,
  GraduationCap,
  Grid3x3,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutGrid,
  Link2,
  ListFilter,
  Lock,
  Network,
  Paintbrush,
  Palette,
  Play,
  QrCode,
  Ruler,
  Search,
  SearchCode,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Table2,
  TerminalSquare,
  Wifi,
  Workflow,
  X,
} from 'lucide-react';
import {
  Card,
  EmptyState,
  Input,
  PageHeader,
  SkeletonBlock,
} from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';
import type {
  LabToolCategory,
  LabToolDefinition,
  LabToolIconName,
  LabToolId,
} from '../../../08-domain';
import type { LabToolProps } from './tools/ToolWorkbenchPrimitives';

const lazyTool = <T extends Record<string, React.ComponentType<LabToolProps>>>(
  loader: () => Promise<T>,
  exportName: keyof T,
) => lazy(() => loader().then((m) => ({ default: m[exportName] })));

/* ── Lazy Workbench Components (58 Tools across 6 Categories) ──────────── */

const TOOL_COMPONENTS: Record<LabToolId, React.LazyExoticComponent<React.ComponentType<LabToolProps>>> = {
  // C1 Original 10
  'json-formatter': lazyTool(() => import('./tools/JsonFormatterTool'), 'JsonFormatterTool'),
  'base64-codec': lazyTool(() => import('./tools/Base64Tool'), 'Base64Tool'),
  'url-codec': lazyTool(() => import('./tools/UrlCodecTool'), 'UrlCodecTool'),
  'hash-generator': lazyTool(() => import('./tools/HashGeneratorTool'), 'HashGeneratorTool'),
  'uuid-generator': lazyTool(() => import('./tools/UuidGeneratorTool'), 'UuidGeneratorTool'),
  'markdown-preview': lazyTool(() => import('./tools/MarkdownPreviewTool'), 'MarkdownPreviewTool'),
  'color-converter': lazyTool(() => import('./tools/ColorPickerTool'), 'ColorPickerTool'),
  'timestamp-converter': lazyTool(() => import('./tools/TimestampConverterTool'), 'TimestampConverterTool'),
  'regex-tester': lazyTool(() => import('./tools/RegexTesterTool'), 'RegexTesterTool'),
  'text-case-converter': lazyTool(() => import('./tools/TextCaseConverterTool'), 'TextCaseConverterTool'),

  // C2 Data & Formats (13)
  'json-schema-tree': lazyTool(() => import('./tools/DataToolsBatchA'), 'JsonSchemaTreeTool'),
  'json-yaml-xml': lazyTool(() => import('./tools/DataToolsBatchA'), 'JsonYamlXmlTool'),
  'json-to-ts': lazyTool(() => import('./tools/DataToolsBatchA'), 'JsonToTsTool'),
  'csv-to-json': lazyTool(() => import('./tools/DataToolsBatchA'), 'CsvToJsonTool'),
  'json-to-csv': lazyTool(() => import('./tools/DataToolsBatchA'), 'JsonToCsvTool'),
  'xml-formatter': lazyTool(() => import('./tools/DataToolsBatchA'), 'XmlFormatterTool'),
  'data-generators': lazyTool(() => import('./tools/DataToolsBatchA'), 'DataGeneratorsTool'),
  'sql-formatter': lazyTool(() => import('./tools/DataToolsBatchB'), 'SqlFormatterTool'),
  'sql-playground': lazyTool(() => import('./tools/DataToolsBatchB'), 'SqlPlaygroundTool'),
  'text-diff': lazyTool(() => import('./tools/DataToolsBatchB'), 'TextDiffTool'),
  'word-counter': lazyTool(() => import('./tools/DataToolsBatchB'), 'WordCounterTool'),
  'duplicate-lines': lazyTool(() => import('./tools/DataToolsBatchB'), 'DuplicateLinesTool'),
  'academic-citations': lazyTool(() => import('./tools/DataToolsBatchB'), 'AcademicCitationsTool'),

  // C2 Security & Auth (4)
  'jwt-decoder': lazyTool(() => import('./tools/SecurityToolsBatch'), 'JwtDecoderTool'),
  'password-generator': lazyTool(() => import('./tools/SecurityToolsBatch'), 'PasswordGeneratorTool'),
  'aes-crypto-vault': lazyTool(() => import('./tools/SecurityToolsBatch'), 'AesCryptoVaultTool'),
  'security-policy-sri': lazyTool(() => import('./tools/SecurityToolsBatch'), 'SecurityPolicySriTool'),

  // C2 Web & Design (16)
  'html-entities': lazyTool(() => import('./tools/WebCodeToolsBatch'), 'HtmlEntitiesTool'),
  'html-formatter': lazyTool(() => import('./tools/WebCodeToolsBatch'), 'HtmlFormatterTool'),
  'css-formatter': lazyTool(() => import('./tools/WebCodeToolsBatch'), 'CssFormatterTool'),
  'js-formatter': lazyTool(() => import('./tools/WebCodeToolsBatch'), 'JsFormatterTool'),
  'web-playground': lazyTool(() => import('./tools/WebCodeToolsBatch'), 'WebPlaygroundTool'),
  'css-gradient': lazyTool(() => import('./tools/WebVisualStudiosBatch'), 'CssGradientTool'),
  'css-shadow': lazyTool(() => import('./tools/WebVisualStudiosBatch'), 'CssShadowTool'),
  'css-units': lazyTool(() => import('./tools/WebVisualStudiosBatch'), 'CssUnitsTool'),
  'css-ui-effects': lazyTool(() => import('./tools/WebVisualStudiosBatch'), 'CssUiEffectsTool'),
  'css-layout-studio': lazyTool(() => import('./tools/WebVisualStudiosBatch'), 'CssLayoutStudioTool'),
  'svg-viewer': lazyTool(() => import('./tools/WebMediaToolsBatch'), 'SvgViewerTool'),
  'image-compressor': lazyTool(() => import('./tools/WebMediaToolsBatch'), 'ImageCompressorTool'),
  'qr-generator': lazyTool(() => import('./tools/WebMediaToolsBatch'), 'QrGeneratorTool'),
  'image-base64-palette': lazyTool(() => import('./tools/WebMediaToolsBatch'), 'ImagePaletteTool'),
  'seo-meta-studio': lazyTool(() => import('./tools/WebMediaToolsBatch'), 'SeoMetaStudioTool'),
  'pixel-art-studio': lazyTool(() => import('./tools/WebMediaToolsBatch'), 'PixelArtStudioTool'),

  // C2 Network & Time (7)
  'http-tester': lazyTool(() => import('./tools/NetworkToolsBatch'), 'HttpTesterTool'),
  'dns-lookup': lazyTool(() => import('./tools/NetworkToolsBatch'), 'DnsLookupTool'),
  'url-parser': lazyTool(() => import('./tools/NetworkToolsBatch'), 'UrlParserTool'),
  'curl-openapi-studio': lazyTool(() => import('./tools/NetworkToolsBatch'), 'CurlOpenApiStudioTool'),
  'network-subnet-calc': lazyTool(() => import('./tools/NetworkToolsBatch'), 'NetworkSubnetCalcTool'),
  'ssl-security-headers': lazyTool(() => import('./tools/NetworkToolsBatch'), 'SslSecurityHeadersTool'),
  'cron-helper': lazyTool(() => import('./tools/NetworkToolsBatch'), 'CronHelperTool'),

  // C2 DevOps & System (7)
  'git-helper': lazyTool(() => import('./tools/DevOpsToolsBatch'), 'GitHelperTool'),
  'devops-generators': lazyTool(() => import('./tools/DevOpsToolsBatch'), 'DevOpsGeneratorsTool'),
  'repo-docs-builder': lazyTool(() => import('./tools/DevOpsToolsBatch'), 'RepoDocsBuilderTool'),
  'code-metrics-ast': lazyTool(() => import('./tools/DevOpsToolsBatch'), 'CodeMetricsAstTool'),
  'algorithm-visualizer': lazyTool(() => import('./tools/DevOpsToolsBatch'), 'AlgorithmVisualizerTool'),
  'android-apk-studio': lazyTool(() => import('./tools/DevOpsToolsBatch'), 'AndroidApkStudioTool'),
  'diagram-qa-studio': lazyTool(() => import('./tools/DevOpsToolsBatch'), 'DiagramQaStudioTool'),

  // C2 AI Lab (1)
  'ai-code-studio': lazyTool(() => import('./tools/AiCodeStudioTool'), 'AiCodeStudioTool'),
};

function renderToolIcon(iconName: LabToolIconName, className = 'w-5 h-5'): React.ReactNode {
  switch (iconName) {
    case 'braces':
      return <Braces className={className} aria-hidden="true" />;
    case 'binary':
      return <Binary className={className} aria-hidden="true" />;
    case 'link':
      return <Link2 className={className} aria-hidden="true" />;
    case 'shield-check':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'fingerprint':
      return <Fingerprint className={className} aria-hidden="true" />;
    case 'file-text':
      return <FileText className={className} aria-hidden="true" />;
    case 'palette':
      return <Palette className={className} aria-hidden="true" />;
    case 'clock':
      return <Clock className={className} aria-hidden="true" />;
    case 'search-code':
      return <SearchCode className={className} aria-hidden="true" />;
    case 'case-sensitive':
      return <CaseSensitive className={className} aria-hidden="true" />;
    case 'git-fork':
      return <GitFork className={className} aria-hidden="true" />;
    case 'file-code':
      return <FileCode className={className} aria-hidden="true" />;
    case 'file-spreadsheet':
      return <FileSpreadsheet className={className} aria-hidden="true" />;
    case 'table-2':
      return <Table2 className={className} aria-hidden="true" />;
    case 'database':
      return <Database className={className} aria-hidden="true" />;
    case 'diff':
      return <Diff className={className} aria-hidden="true" />;
    case 'align-left':
      return <AlignLeft className={className} aria-hidden="true" />;
    case 'list-filter':
      return <ListFilter className={className} aria-hidden="true" />;
    case 'graduation-cap':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'key-round':
      return <KeyRound className={className} aria-hidden="true" />;
    case 'lock':
      return <Lock className={className} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} aria-hidden="true" />;
    case 'code-2':
      return <Code2 className={className} aria-hidden="true" />;
    case 'paintbrush':
      return <Paintbrush className={className} aria-hidden="true" />;
    case 'terminal-square':
      return <TerminalSquare className={className} aria-hidden="true" />;
    case 'play':
      return <Play className={className} aria-hidden="true" />;
    case 'blend':
      return <Blend className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'ruler':
      return <Ruler className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'layout-grid':
      return <LayoutGrid className={className} aria-hidden="true" />;
    case 'image':
      return <ImageIcon className={className} aria-hidden="true" />;
    case 'qr-code':
      return <QrCode className={className} aria-hidden="true" />;
    case 'search':
      return <Search className={className} aria-hidden="true" />;
    case 'globe':
      return <Globe className={className} aria-hidden="true" />;
    case 'network':
      return <Network className={className} aria-hidden="true" />;
    case 'wifi':
      return <Wifi className={className} aria-hidden="true" />;
    case 'file-badge':
      return <FileBadge className={className} aria-hidden="true" />;
    case 'calendar-clock':
      return <CalendarClock className={className} aria-hidden="true" />;
    case 'git-branch':
      return <GitBranch className={className} aria-hidden="true" />;
    case 'container':
      return <Container className={className} aria-hidden="true" />;
    case 'book-open':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'gauge':
      return <Gauge className={className} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={className} aria-hidden="true" />;
    case 'smartphone':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'workflow':
      return <Workflow className={className} aria-hidden="true" />;
    case 'grid-3x3':
      return <Grid3x3 className={className} aria-hidden="true" />;
    case 'bot':
      return <Bot className={className} aria-hidden="true" />;
  }
}

interface CategoryTileMeta {
  readonly id: LabToolCategory;
  readonly icon: LabToolIconName;
  readonly labelAr: string;
  readonly labelEn: string;
  readonly subtitleAr: string;
  readonly subtitleEn: string;
}

const LAB_CATEGORY_TILES: readonly CategoryTileMeta[] = [
  {
    id: 'data',
    icon: 'database',
    labelAr: 'البيانات والتحويلات',
    labelEn: 'Data & Formats',
    subtitleAr: 'JSON، جداول، قواعد بيانات ونصوص',
    subtitleEn: 'JSON, tables, SQL & text',
  },
  {
    id: 'security',
    icon: 'shield-check',
    labelAr: 'الأمان والتشفير',
    labelEn: 'Security & Auth',
    subtitleAr: 'بصمات، كلمات مرور وتشفير محلي',
    subtitleEn: 'Hashes, JWT, AES & CSP',
  },
  {
    id: 'web',
    icon: 'palette',
    labelAr: 'الويب والتصميم',
    labelEn: 'Web & Design',
    subtitleAr: 'ألوان، تدرجات، صور ورموز مسح',
    subtitleEn: 'CSS studios, media & SEO',
  },
  {
    id: 'network',
    icon: 'globe',
    labelAr: 'الشبكات والوقت',
    labelEn: 'Network & Time',
    subtitleAr: 'طلبات HTTP، نطاقات، شبكات وجدولة',
    subtitleEn: 'HTTP, DNS, CIDR & Cron',
  },
  {
    id: 'devops',
    icon: 'container',
    labelAr: 'العمليات والأدوات',
    labelEn: 'DevOps & System',
    subtitleAr: 'حاويات، Git، خوارزميات وموبايل',
    subtitleEn: 'Docker, Git, AST & Android',
  },
  {
    id: 'ai',
    icon: 'bot',
    labelAr: 'الذكاء الاصطناعي',
    labelEn: 'AI Lab',
    subtitleAr: 'شرح ومراجعة الكود وصياغة الأوامر',
    subtitleEn: 'Explain, review & prompts',
  },
];

export const DevLabPage: React.FC = () => {
  const {
    isRtl,
    labTools,
    useCases,
    favoriteLabToolIds,
    toggleFavoriteLabTool,
  } = useCommunityState();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<LabToolCategory | 'all' | 'favorites'>('all');
  const [activeToolId, setActiveToolId] = useState<LabToolId | null>(null);

  const filteredTools = useMemo(
    () => useCases.filterLabTools(labTools, selectedCategory, searchQuery, favoriteLabToolIds),
    [useCases, labTools, selectedCategory, searchQuery, favoriteLabToolIds],
  );

  const displayedTools = useMemo(() => {
    if (selectedCategory !== 'all' || searchQuery.trim().length > 0 || favoriteLabToolIds.size === 0) {
      return filteredTools;
    }
    const pinned: LabToolDefinition[] = [];
    const others: LabToolDefinition[] = [];
    for (const tool of filteredTools) {
      if (favoriteLabToolIds.has(tool.id)) {
        pinned.push(tool);
      } else {
        others.push(tool);
      }
    }
    return [...pinned, ...others];
  }, [filteredTools, selectedCategory, searchQuery, favoriteLabToolIds]);

  const categoryCounts = useMemo(() => {
    const counts: Record<LabToolCategory | 'all' | 'favorites', number> = {
      all: labTools.length,
      favorites: 0,
      data: 0,
      security: 0,
      web: 0,
      network: 0,
      devops: 0,
      ai: 0,
    };
    for (const tool of labTools) {
      counts[tool.category] += 1;
      if (favoriteLabToolIds.has(tool.id)) {
        counts.favorites += 1;
      }
    }
    return counts;
  }, [labTools, favoriteLabToolIds]);

  const activeTool = useMemo<LabToolDefinition | null>(
    () => (activeToolId ? labTools.find((t) => t.id === activeToolId) ?? null : null),
    [activeToolId, labTools],
  );

  const renderLazyTool = (tool: LabToolDefinition) => {
    const ToolComponent = TOOL_COMPONENTS[tool.id];
    const icon = renderToolIcon(tool.icon, 'w-5 h-5');
    return <ToolComponent tool={tool} icon={icon} onBack={() => setActiveToolId(null)} />;
  };

  const ActionArrow = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<FlaskConical className="w-5 h-5" aria-hidden="true" />}
        title={isRtl ? 'مختبر المطور الشامل' : 'Developer Lab'}
        description={
          isRtl
            ? 'أدوات هندسية متكاملة تعمل فورياً داخل المتصفح بتصميم مريح وواضح للمبتدئين والمحترفين.'
            : 'Complete browser-native engineering utilities organized for clarity, speed, and privacy.'
        }
        kicker={
          isRtl
            ? `${labTools.length} أداة تفاعلية في 6 فئات`
            : `${labTools.length} interactive tools across 6 categories`
        }
      />

      {activeTool ? (
        <Suspense fallback={<SkeletonBlock lines={6} />}>
          {renderLazyTool(activeTool)}
        </Suspense>
      ) : (
        <div className="space-y-6">
          {/* Top Bar: All + Favorites Filter & Instant Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                aria-pressed={selectedCategory === 'all'}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                  selectedCategory === 'all'
                    ? 'ydc-cta-gradient'
                    : 'ydc-glass-control text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)]'
                }`}
              >
                <span>{isRtl ? 'جميع الأدوات' : 'All Tools'}</span>
                <span className="text-[11px] font-mono-tabular opacity-85">({categoryCounts.all})</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedCategory('favorites')}
                aria-pressed={selectedCategory === 'favorites'}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                  selectedCategory === 'favorites'
                    ? 'ydc-cta-gradient'
                    : 'ydc-glass-control text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)]'
                }`}
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    selectedCategory === 'favorites'
                      ? 'fill-current'
                      : 'text-amber-500 fill-amber-400/80'
                  }`}
                  aria-hidden="true"
                />
                <span>{isRtl ? 'المفضلة' : 'Favorites'}</span>
                <span className="text-[11px] font-mono-tabular opacity-85">
                  ({categoryCounts.favorites})
                </span>
              </button>
            </div>

            <div className="relative w-full lg:w-80">
              <Search
                className="w-4 h-4 text-[var(--ydc-text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                id="devlab-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isRtl ? 'ابحث باسم الأداة أو وظيفتها...' : 'Search tools by name or purpose...'}
                className="ps-10 pe-9"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
                  className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 rounded-md text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {/* 6-Category Top Interactive Grid */}
          <div
            role="region"
            aria-label={isRtl ? 'فئات مختبر المطور الست' : 'Developer Lab Categories'}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3"
          >
            {LAB_CATEGORY_TILES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(isSelected ? 'all' : cat.id)}
                  aria-pressed={isSelected}
                  className={`rounded-2xl p-3.5 text-start transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 border focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] ${
                    isSelected
                      ? 'bg-[var(--ydc-accent-soft)] border-[var(--ydc-border-strong)] shadow-[var(--ydc-glow-accent)] -translate-y-0.5'
                      : 'ydc-card-surface hover:border-[var(--ydc-border-strong)] hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'ydc-cta-gradient'
                          : 'ydc-glass-control text-[var(--ydc-accent-text)]'
                      }`}
                    >
                      {renderToolIcon(cat.icon, 'w-4 h-4')}
                    </span>
                    <span className="text-xs font-bold font-mono-tabular px-2 py-0.5 rounded-lg bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-secondary)]">
                      {categoryCounts[cat.id]}
                    </span>
                  </div>

                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs sm:text-[13px] font-bold text-[var(--ydc-text)] truncate">
                      {isRtl ? cat.labelAr : cat.labelEn}
                    </p>
                    <p className="text-[11px] text-[var(--ydc-text-muted)] truncate">
                      {isRtl ? cat.subtitleAr : cat.subtitleEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Results Summary */}
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ydc-text-muted)]">
            <span>
              {isRtl
                ? `عرض ${filteredTools.length} من أصل ${labTools.length} أداة`
                : `Showing ${filteredTools.length} of ${labTools.length} utilities`}
            </span>
            {selectedCategory !== 'all' || searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
              >
                {isRtl ? 'إعادة عرض الكل' : 'Show all tools'}
              </button>
            ) : null}
          </div>

          {/* Tools Grid */}
          {filteredTools.length === 0 ? (
            <EmptyState
              title={
                selectedCategory === 'favorites'
                  ? isRtl
                    ? 'قائمة المفضلة فارغة حالياً'
                    : 'No favorite tools saved yet'
                  : isRtl
                    ? 'لا توجد أدوات مطابقة'
                    : 'No matching tools'
              }
              description={
                selectedCategory === 'favorites'
                  ? isRtl
                    ? 'اضغط على أيقونة النجمة في بطاقة أي أداة لحفظها هنا للوصول السريع.'
                    : 'Click the star icon on any tool card to pin it here for quick access.'
                  : isRtl
                    ? 'جرّب البحث بكلمة أخرى أو اختر جميع الأدوات.'
                    : 'Try another search query or switch back to All Tools.'
              }
              actionLabel={isRtl ? 'عرض كل الأدوات' : 'Show all tools'}
              onAction={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {displayedTools.map((tool) => {
                const isFav = favoriteLabToolIds.has(tool.id);
                return (
                  <Card
                    key={tool.id}
                    as="article"
                    interactive
                    className={`flex flex-col justify-between gap-4 cursor-pointer ${
                      isFav ? 'border-amber-400/35' : ''
                    }`}
                    onClick={() => setActiveToolId(tool.id)}
                    title={
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg ydc-glass-control border border-[var(--ydc-border-strong)] flex items-center justify-center text-[var(--ydc-accent-text)] shrink-0">
                          {renderToolIcon(tool.icon, 'w-4 h-4')}
                        </span>
                        <span className="truncate">{isRtl ? tool.nameAr : tool.nameEn}</span>
                      </span>
                    }
                    headerAction={
                      <div className="inline-flex items-center gap-1.5 shrink-0">
                        {isFav ? (
                          <span className="text-[11px] font-semibold text-amber-500">
                            {isRtl ? 'مثبتة' : 'Pinned'}
                          </span>
                        ) : null}
                        <button
                          type="button"
                          aria-pressed={isFav}
                          aria-label={
                            isFav
                              ? isRtl
                                ? `إزالة ${tool.nameAr} من المفضلة`
                                : `Remove ${tool.nameEn} from favorites`
                              : isRtl
                                ? `إضافة ${tool.nameAr} إلى المفضلة`
                                : `Add ${tool.nameEn} to favorites`
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavoriteLabTool(tool.id);
                          }}
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            isFav
                              ? 'bg-amber-500/15 border-amber-400/40 text-amber-500'
                              : 'border-transparent text-[var(--ydc-text-muted)] hover:text-amber-500 hover:bg-[var(--ydc-surface-muted)]'
                          }`}
                        >
                          <Star
                            className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    }
                    tooltip={isRtl ? tool.tooltipAr : tool.tooltipEn}
                    description={isRtl ? tool.descriptionAr : tool.descriptionEn}
                  >
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div className="text-xs text-[var(--ydc-text-muted)] truncate">
                        <span className="font-medium text-[var(--ydc-text-secondary)]">
                          {isRtl ? tool.categoryAr : tool.categoryEn}
                        </span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span>{isRtl ? tool.nameEn : tool.nameAr}</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveToolId(tool.id);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-accent-text)] hover:text-[var(--ydc-accent-hover)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)] rounded-lg px-2 py-1"
                      >
                        <span>{isRtl ? 'فتح الأداة' : 'Open Tool'}</span>
                        <ActionArrow className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
