import React, { memo, useMemo } from 'react';
import {
  parseMarkdownBlocks,
  type MarkdownInlineSpan,
} from '../../08-domain';

interface SafeMarkdownProps {
  readonly content: string;
  readonly className?: string;
}

function renderInlineSpans(spans: readonly MarkdownInlineSpan[]): React.ReactNode {
  return spans.map((span, idx) => {
    switch (span.type) {
      case 'bold':
        return (
          <strong key={idx} className="font-semibold text-[var(--ydc-text)]">
            {span.content}
          </strong>
        );
      case 'italic':
        return (
          <em key={idx} className="italic">
            {span.content}
          </em>
        );
      case 'code':
        return (
          <code
            key={idx}
            dir="ltr"
            className="px-1.5 py-0.5 rounded-md bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] font-mono-tabular text-[0.84em] text-[var(--ydc-accent-text)]"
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
            className="text-[var(--ydc-accent-text)] underline underline-offset-4 hover:opacity-85 break-all"
          >
            {span.label}
          </a>
        );
      case 'text':
      default:
        return <React.Fragment key={idx}>{span.content}</React.Fragment>;
    }
  });
}

const SafeMarkdownBase: React.FC<SafeMarkdownProps> = ({ content, className = '' }) => {
  const blocks = useMemo(() => parseMarkdownBlocks(content || ''), [content]);

  if (blocks.length === 0) return null;

  return (
    <div className={`space-y-2.5 text-sm leading-[1.75] text-[var(--ydc-text-secondary)] ${className}`}>
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            if (block.level === 1) {
              return (
                <h3 key={index} className="text-base sm:text-lg font-bold text-[var(--ydc-text)] pt-1">
                  {renderInlineSpans(block.spans)}
                </h3>
              );
            }
            if (block.level === 2) {
              return (
                <h4 key={index} className="text-sm sm:text-base font-bold text-[var(--ydc-text)] pt-1">
                  {renderInlineSpans(block.spans)}
                </h4>
              );
            }
            return (
              <h5 key={index} className="text-sm font-semibold text-[var(--ydc-text)]">
                {renderInlineSpans(block.spans)}
              </h5>
            );
          }
          case 'blockquote':
            return (
              <blockquote
                key={index}
                className="border-s-2 border-[var(--ydc-accent)] ps-3.5 py-1 text-[var(--ydc-text-muted)] bg-[var(--ydc-surface-muted)]/40 rounded-e-lg"
              >
                {renderInlineSpans(block.spans)}
              </blockquote>
            );
          case 'list-item':
            return (
              <div key={index} className="flex items-start gap-2 ps-1">
                <span
                  aria-hidden="true"
                  className="text-xs font-mono-tabular text-[var(--ydc-accent-text)] pt-1 shrink-0"
                >
                  {block.ordered ? `${block.index}.` : '•'}
                </span>
                <p className="min-w-0 flex-1">{renderInlineSpans(block.spans)}</p>
              </div>
            );
          case 'code-block':
            return (
              <pre
                key={index}
                dir="ltr"
                className="overflow-x-auto rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-bg)] p-3.5 text-xs font-mono-tabular text-[var(--ydc-text)] leading-relaxed text-start"
              >
                {block.language ? (
                  <div className="mb-1.5 text-[10px] uppercase tracking-wider text-[var(--ydc-text-muted)]">
                    {block.language}
                  </div>
                ) : null}
                <code>{block.code}</code>
              </pre>
            );
          case 'divider':
            return <hr key={index} className="border-[var(--ydc-border)] my-2" />;
          case 'paragraph':
          default:
            return (
              <p key={index} className="break-words">
                {renderInlineSpans(block.spans)}
              </p>
            );
        }
      })}
    </div>
  );
};

export const SafeMarkdown = memo(SafeMarkdownBase);
SafeMarkdown.displayName = 'SafeMarkdown';
