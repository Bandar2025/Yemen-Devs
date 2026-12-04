import React, { useMemo, useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import { Button, Textarea } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_MARKDOWN_INPUT,
  parseMarkdownBlocks,
  type LabToolDefinition,
  type MarkdownBlock,
  type MarkdownInlineSpan,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { useClipboardCopy } from './useClipboardCopy';

interface MarkdownPreviewToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

function renderInlineSpans(spans: readonly MarkdownInlineSpan[]): React.ReactNode {
  return spans.map((span, idx) => {
    switch (span.type) {
      case 'bold':
        return (
          <strong key={idx} className="font-bold text-[var(--ydc-text)]">
            {span.content}
          </strong>
        );
      case 'italic':
        return (
          <em key={idx} className="italic text-[var(--ydc-text)]">
            {span.content}
          </em>
        );
      case 'code':
        return (
          <code
            key={idx}
            dir="ltr"
            className="px-1.5 py-0.5 rounded bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] font-mono-tabular text-[11px] text-[var(--ydc-accent-text)]"
          >
            {span.content}
          </code>
        );
      case 'link':
        return (
          <a
            key={idx}
            href={span.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--ydc-accent-text)] underline underline-offset-2 hover:text-[var(--ydc-accent-hover)]"
          >
            {span.label}
          </a>
        );
      case 'text':
        return <React.Fragment key={idx}>{span.content}</React.Fragment>;
    }
  });
}

function renderMarkdownBlock(block: MarkdownBlock, idx: number): React.ReactNode {
  switch (block.type) {
    case 'heading':
      if (block.level === 1) {
        return (
          <h2
            key={idx}
            className="text-lg font-bold text-[var(--ydc-text)] pb-1.5 border-b border-[var(--ydc-border)]"
          >
            {renderInlineSpans(block.spans)}
          </h2>
        );
      }
      if (block.level === 2) {
        return (
          <h3 key={idx} className="text-base font-bold text-[var(--ydc-text)] pt-2">
            {renderInlineSpans(block.spans)}
          </h3>
        );
      }
      return (
        <h4 key={idx} className="text-sm font-bold text-[var(--ydc-text)] pt-1.5">
          {renderInlineSpans(block.spans)}
        </h4>
      );
    case 'blockquote':
      return (
        <blockquote
          key={idx}
          className="border-s-2 border-[var(--ydc-accent)] bg-[var(--ydc-surface-muted)] rounded-e-xl px-3.5 py-2 text-xs sm:text-sm text-[var(--ydc-text-secondary)]"
        >
          {renderInlineSpans(block.spans)}
        </blockquote>
      );
    case 'list-item':
      return (
        <div key={idx} className="flex items-start gap-2 ps-2 text-xs sm:text-sm">
          <span className="text-[var(--ydc-accent-text)] font-bold shrink-0 tabular-nums-data">
            {block.ordered ? `${block.index}.` : '•'}
          </span>
          <span className="text-[var(--ydc-text-secondary)]">{renderInlineSpans(block.spans)}</span>
        </div>
      );
    case 'code-block':
      return (
        <pre
          key={idx}
          dir="ltr"
          className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3 font-mono-tabular text-xs text-[var(--ydc-text)] overflow-x-auto leading-relaxed"
        >
          <code>{block.code}</code>
        </pre>
      );
    case 'divider':
      return <hr key={idx} className="border-[var(--ydc-border)] my-2" />;
    case 'paragraph':
      return (
        <p key={idx} className="text-xs sm:text-sm leading-relaxed text-[var(--ydc-text-secondary)]">
          {renderInlineSpans(block.spans)}
        </p>
      );
  }
}

export const MarkdownPreviewTool: React.FC<MarkdownPreviewToolProps> = ({
  tool,
  icon,
  onBack,
}) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();

  const [source, setSource] = useState('');
  const blocks = useMemo(() => parseMarkdownBlocks(source), [source]);

  const handleLoadSample = () => {
    setSource(SAMPLE_MARKDOWN_INPUT);
  };

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="markdown-source-input"
            label={isRtl ? 'محرر النص المنسق' : 'Markdown Input'}
            rows={12}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder={
              isRtl
                ? 'اكتب النص هنا أو اضغط "تجربة مثال جاهز" لمعاينة العناوين والقوائم...'
                : 'Write Markdown here or click Try Sample...'
            }
            className="font-mono-tabular text-xs"
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
                {isRtl ? 'المعاينة المباشرة' : 'Live Preview'}
              </span>

              {source ? (
                <button
                  type="button"
                  onClick={() => copyText(source, 'md')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                >
                  {copiedKey === 'md' ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copiedKey === 'md'
                      ? isRtl
                        ? 'تم النسخ'
                        : 'Copied'
                      : isRtl
                        ? 'نسخ النص'
                        : 'Copy Source'}
                  </span>
                </button>
              ) : null}
            </div>

            <div className="rounded-xl ydc-glass-control p-4 min-h-[270px] space-y-2.5 text-start overflow-y-auto">
              {blocks.length === 0 ? (
                <p className="text-xs text-[var(--ydc-text-muted)]">
                  {isRtl
                    ? 'ستظهر معاينة العناوين والفقرات والقوائم هنا مباشرة أثناء الكتابة.'
                    : 'Your formatted document preview will appear here as you type.'}
                </p>
              ) : (
                blocks.map((block, idx) => renderMarkdownBlock(block, idx))
              )}
            </div>
          </div>
        </div>

        {source ? (
          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" size="sm" onClick={() => setSource('')}>
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isRtl ? 'مسح المحرر' : 'Clear Editor'}</span>
            </Button>

            <span className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
              {isRtl ? `${blocks.length} عناصر منسقة` : `${blocks.length} blocks rendered`}
            </span>
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};
