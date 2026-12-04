import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Binary,
  Braces,
  CaseSensitive,
  Clock,
  FileText,
  Fingerprint,
  FlaskConical,
  Link2,
  Palette,
  Search,
  SearchCode,
  ShieldCheck,
} from 'lucide-react';
import {
  Card,
  EmptyState,
  Input,
  PageHeader,
  SegmentedTabs,
  SkeletonBlock,
} from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';
import type {
  LabToolCategory,
  LabToolDefinition,
  LabToolIconName,
  LabToolId,
} from '../../../08-domain';

const JsonFormatterTool = lazy(() =>
  import('./tools/JsonFormatterTool').then((m) => ({ default: m.JsonFormatterTool })),
);
const Base64Tool = lazy(() =>
  import('./tools/Base64Tool').then((m) => ({ default: m.Base64Tool })),
);
const UrlCodecTool = lazy(() =>
  import('./tools/UrlCodecTool').then((m) => ({ default: m.UrlCodecTool })),
);
const HashGeneratorTool = lazy(() =>
  import('./tools/HashGeneratorTool').then((m) => ({ default: m.HashGeneratorTool })),
);
const UuidGeneratorTool = lazy(() =>
  import('./tools/UuidGeneratorTool').then((m) => ({ default: m.UuidGeneratorTool })),
);
const MarkdownPreviewTool = lazy(() =>
  import('./tools/MarkdownPreviewTool').then((m) => ({ default: m.MarkdownPreviewTool })),
);
const ColorPickerTool = lazy(() =>
  import('./tools/ColorPickerTool').then((m) => ({ default: m.ColorPickerTool })),
);
const TimestampConverterTool = lazy(() =>
  import('./tools/TimestampConverterTool').then((m) => ({ default: m.TimestampConverterTool })),
);
const RegexTesterTool = lazy(() =>
  import('./tools/RegexTesterTool').then((m) => ({ default: m.RegexTesterTool })),
);
const TextCaseConverterTool = lazy(() =>
  import('./tools/TextCaseConverterTool').then((m) => ({ default: m.TextCaseConverterTool })),
);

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
  }
}

export const DevLabPage: React.FC = () => {
  const { isRtl, labTools, useCases } = useCommunityState();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<LabToolCategory | 'all'>('all');
  const [activeToolId, setActiveToolId] = useState<LabToolId | null>(null);

  const filteredTools = useMemo(
    () => useCases.filterLabTools(labTools, selectedCategory, searchQuery),
    [useCases, labTools, selectedCategory, searchQuery],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<LabToolCategory | 'all', number> = {
      all: labTools.length,
      data: 0,
      security: 0,
      web: 0,
      text: 0,
    };
    for (const tool of labTools) {
      counts[tool.category] += 1;
    }
    return counts;
  }, [labTools]);

  const activeTool = useMemo<LabToolDefinition | null>(
    () => (activeToolId ? labTools.find((t) => t.id === activeToolId) ?? null : null),
    [activeToolId, labTools],
  );

  const renderLazyTool = (tool: LabToolDefinition) => {
    const icon = renderToolIcon(tool.icon, 'w-5 h-5');
    const onBack = () => setActiveToolId(null);

    switch (tool.id) {
      case 'json-formatter':
        return <JsonFormatterTool tool={tool} icon={icon} onBack={onBack} />;
      case 'base64-codec':
        return <Base64Tool tool={tool} icon={icon} onBack={onBack} />;
      case 'url-codec':
        return <UrlCodecTool tool={tool} icon={icon} onBack={onBack} />;
      case 'hash-generator':
        return <HashGeneratorTool tool={tool} icon={icon} onBack={onBack} />;
      case 'uuid-generator':
        return <UuidGeneratorTool tool={tool} icon={icon} onBack={onBack} />;
      case 'markdown-preview':
        return <MarkdownPreviewTool tool={tool} icon={icon} onBack={onBack} />;
      case 'color-converter':
        return <ColorPickerTool tool={tool} icon={icon} onBack={onBack} />;
      case 'timestamp-converter':
        return <TimestampConverterTool tool={tool} icon={icon} onBack={onBack} />;
      case 'regex-tester':
        return <RegexTesterTool tool={tool} icon={icon} onBack={onBack} />;
      case 'text-case-converter':
        return <TextCaseConverterTool tool={tool} icon={icon} onBack={onBack} />;
    }
  };

  const ActionArrow = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<FlaskConical className="w-5 h-5" aria-hidden="true" />}
        title={isRtl ? 'مختبر المطور' : 'Developer Lab'}
        description={
          isRtl
            ? 'أدوات عملية سريعة داخل المتصفح بتصميم واضح للمبتدئين والمحترفين، دون إرسال بياناتك لأي خادم.'
            : 'Fast client-side developer utilities designed for clarity and zero server upload.'
        }
        kicker={
          isRtl
            ? `${labTools.length} أدوات تفاعلية جاهزة`
            : `${labTools.length} interactive utilities ready`
        }
      />

      {activeTool ? (
        <Suspense fallback={<SkeletonBlock lines={6} />}>
          {renderLazyTool(activeTool)}
        </Suspense>
      ) : (
        <div className="space-y-5">
          {/* Instant Search & Category Tabs */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <SegmentedTabs<LabToolCategory | 'all'>
              ariaLabel={isRtl ? 'تصنيفات مختبر المطور' : 'Developer Lab Categories'}
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={[
                { id: 'all', label: isRtl ? 'الكل' : 'All', count: categoryCounts.all },
                { id: 'data', label: isRtl ? 'البيانات' : 'Data', count: categoryCounts.data },
                { id: 'security', label: isRtl ? 'الأمان' : 'Security', count: categoryCounts.security },
                { id: 'web', label: isRtl ? 'الويب والألوان' : 'Web', count: categoryCounts.web },
                { id: 'text', label: isRtl ? 'النصوص والوقت' : 'Text & Time', count: categoryCounts.text },
              ]}
            />

            <div className="relative w-full lg:w-72">
              <Search
                className="w-4 h-4 text-[var(--ydc-text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                id="devlab-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isRtl ? 'ابحث باسم الأداة أو وظيفتها...' : 'Search tools by name or purpose...'}
                className="ps-10"
              />
            </div>
          </div>

          {/* Tools Grid */}
          {filteredTools.length === 0 ? (
            <EmptyState
              title={isRtl ? 'لا توجد أدوات مطابقة' : 'No matching tools'}
              description={
                isRtl
                  ? 'جرّب البحث بكلمة أخرى أو اختر تبويب الكل لعرض جميع الأدوات.'
                  : 'Try another search query or switch back to the All category.'
              }
              actionLabel={isRtl ? 'عرض كل الأدوات' : 'Show all tools'}
              onAction={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredTools.map((tool) => (
                <Card
                  key={tool.id}
                  as="article"
                  interactive
                  className="flex flex-col justify-between gap-4 cursor-pointer"
                  onClick={() => setActiveToolId(tool.id)}
                  title={
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg ydc-glass-control border border-[var(--ydc-border-strong)] flex items-center justify-center text-[var(--ydc-accent-text)] shrink-0">
                        {renderToolIcon(tool.icon, 'w-4 h-4')}
                      </span>
                      <span className="truncate">{isRtl ? tool.nameAr : tool.nameEn}</span>
                    </span>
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
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
