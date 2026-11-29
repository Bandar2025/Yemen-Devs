import React from 'react';
import { AlertCircle, Info, SearchX } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';

export const DemoNoticeBanner: React.FC<{
  readonly title: string;
  readonly message: string;
}> = ({ title, message }) => {
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-2xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] px-4 py-3 text-start shadow-2xs"
    >
      <span className="w-7 h-7 rounded-lg bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] inline-flex items-center justify-center shrink-0">
        <Info className="w-4 h-4" aria-hidden="true" />
      </span>
      <p className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--ydc-text-secondary)] pt-0.5">
        <span className="font-semibold text-[var(--ydc-text)]">{title} · </span>
        <span>{message}</span>
      </p>
    </div>
  );
};

export const ErrorAlert: React.FC<{
  readonly title?: string;
  readonly errors: readonly string[];
  readonly onDismiss?: () => void;
}> = ({ title, errors, onDismiss }) => {
  if (errors.length === 0) return null;
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-xl border border-[var(--ydc-error-text)]/30 bg-[var(--ydc-error-bg)] px-4 py-3 text-xs text-[var(--ydc-error-text)] text-start"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
        <div className="space-y-0.5">
          {title ? <p className="font-semibold">{title}</p> : null}
          {errors.map((err) => (
            <p key={err}>{err}</p>
          ))}
        </div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="text-[11px] font-semibold underline shrink-0 cursor-pointer"
        >
          إخفاء
        </button>
      ) : null}
    </div>
  );
};

export const EmptyState: React.FC<{
  readonly title: string;
  readonly description: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => {
  return (
    <Card className="text-center py-12 px-6">
      <div className="w-11 h-11 rounded-2xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] mx-auto flex items-center justify-center text-[var(--ydc-text-muted)]">
        <SearchX className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="mt-3.5 text-base font-bold text-[var(--ydc-text)]">{title}</h3>
      <p className="mt-1.5 text-sm text-[var(--ydc-text-secondary)] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction ? (
        <div className="mt-5">
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </Card>
  );
};

export const SkeletonBlock: React.FC<{ readonly lines?: number }> = ({ lines = 3 }) => {
  return (
    <Card aria-busy="true" className="space-y-3 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--ydc-surface-muted)] shrink-0" />
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 w-1/3 rounded bg-[var(--ydc-surface-muted)]" />
          <div className="h-2.5 w-1/5 rounded bg-[var(--ydc-surface-muted)]" />
        </div>
      </div>
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded bg-[var(--ydc-surface-muted)] ${
            idx === lines - 1 ? 'w-2/3' : 'w-full'
          }`}
        />
      ))}
    </Card>
  );
};
