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
      className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 rounded-xl bg-[var(--ydc-surface-muted)] p-1 border border-[var(--ydc-border)]"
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
            className={`min-h-[42px] sm:min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] ${
              isActive
                ? 'bg-[var(--ydc-surface)] text-[var(--ydc-text)] font-semibold border border-[var(--ydc-border)] shadow-2xs'
                : 'text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] font-medium border border-transparent'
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
