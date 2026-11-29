import React from 'react';
import { Info } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';

export const DemoNoticeBanner: React.FC<{
  readonly title: string;
  readonly message: string;
}> = ({ title, message }) => {
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-accent-soft)] px-4 py-3 text-start"
    >
      <Info className="w-4 h-4 mt-0.5 shrink-0 text-[var(--ydc-accent-text)]" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--ydc-text-secondary)]">
        <span className="font-semibold text-[var(--ydc-text)]">{title}: </span>
        <span>{message}</span>
      </div>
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
    <Card className="text-center py-10">
      <h3 className="text-base font-semibold text-[var(--ydc-text)]">{title}</h3>
      <p className="mt-1.5 text-sm text-[var(--ydc-text-secondary)] max-w-md mx-auto">
        {description}
      </p>
      {actionLabel && onAction ? (
        <div className="mt-4">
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
    <Card aria-busy="true" className="space-y-3">
      <div className="h-4 w-1/3 rounded bg-[var(--ydc-surface-muted)]" />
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
