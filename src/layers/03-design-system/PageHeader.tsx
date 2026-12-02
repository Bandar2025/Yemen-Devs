import React from 'react';

interface PageHeaderProps {
  readonly title: string;
  readonly description: string;
  readonly icon?: React.ReactNode;
  readonly kicker?: string;
  readonly actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  icon,
  kicker,
  actions,
}) => {
  return (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
      <div className="min-w-0 space-y-1.5 text-start">
        {kicker ? (
          <p className="text-xs font-semibold text-[var(--ydc-accent-text)] tracking-wide">
            {kicker}
          </p>
        ) : null}
        <div className="flex items-center gap-2.5 min-w-0">
          {icon ? (
            <span className="text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <h2 className="ydc-page-title truncate sm:whitespace-normal">{title}</h2>
        </div>
        <p className="ydc-body-text text-sm max-w-3xl">{description}</p>
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      ) : null}
    </header>
  );
};
