import React from 'react';

export interface SegmentedOption<T extends string> {
  readonly id: T;
  readonly label: string;
  readonly count?: number;
}

interface SegmentedTabsProps<T extends string> {
  readonly options: readonly SegmentedOption<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly ariaLabel: string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[var(--ydc-surface-muted)] p-1 border border-[var(--ydc-border)]"
    >
      {options.map((opt) => {
        const isActive = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.id)}
            className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] ${
              isActive
                ? 'bg-[var(--ydc-surface)] text-[var(--ydc-text)] border border-[var(--ydc-border)]'
                : 'text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] border border-transparent'
            }`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' ? (
              <span className="ms-1.5 text-[11px] text-[var(--ydc-text-muted)] tabular-nums-data">
                {opt.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
