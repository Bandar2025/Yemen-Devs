import React from 'react';

export type StatusTone = 'neutral' | 'accent' | 'success' | 'warning' | 'error' | 'info';

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)]',
  accent: 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] border-[var(--ydc-accent)]/25',
  success: 'bg-[var(--ydc-success-bg)] text-[var(--ydc-success-text)] border-[var(--ydc-success-border)]',
  warning: 'bg-[var(--ydc-warning-bg)] text-[var(--ydc-warning-text)] border-[var(--ydc-warning-border)]',
  error: 'bg-[var(--ydc-error-bg)] text-[var(--ydc-error-text)] border-[var(--ydc-error-border)]',
  info: 'bg-[var(--ydc-info-bg)] text-[var(--ydc-info-text)] border-[var(--ydc-info-border)]',
};

interface StatusLabelProps {
  readonly tone?: StatusTone;
  readonly icon?: React.ReactNode;
  readonly children: React.ReactNode;
  readonly className?: string;
}

export const StatusLabel: React.FC<StatusLabelProps> = ({
  tone = 'neutral',
  icon,
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-semibold leading-normal whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {icon ? <span className="shrink-0" aria-hidden="true">{icon}</span> : null}
      <span>{children}</span>
    </span>
  );
};
