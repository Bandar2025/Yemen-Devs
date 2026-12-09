import React from 'react';
import { InfoTooltip } from './InfoTooltip';

interface CardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  readonly as?: 'article' | 'section' | 'div';
  readonly padded?: boolean;
  readonly interactive?: boolean;
  readonly variant?: 'default' | 'elevated' | 'flat';
  readonly title?: React.ReactNode;
  readonly description?: string;
  readonly tooltip?: string;
  readonly headerAction?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  as: Component = 'div',
  padded = true,
  interactive = false,
  variant = 'default',
  title,
  description,
  tooltip,
  headerAction,
  className = '',
  children,
  ...rest
}) => {
  const surfaceClass =
    variant === 'elevated'
      ? 'ydc-elevated-surface'
      : variant === 'flat'
        ? 'bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] backdrop-blur-sm'
        : 'ydc-card-surface';

  const hasHeader = Boolean(title || description || tooltip || headerAction);

  return (
    <Component
      className={`rounded-2xl ${surfaceClass} text-[var(--ydc-text)] transition-[transform,border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        padded ? 'p-4 sm:p-6' : ''
      } ${
        interactive
          ? 'will-change-transform hover:border-[var(--ydc-border-strong)] hover:bg-[var(--ydc-surface-hover)] hover:shadow-[var(--ydc-card-hover-shadow)] hover:-translate-y-[3px] active:translate-y-0'
          : 'hover:shadow-[var(--ydc-card-hover-shadow)]'
      } ${className}`}
      {...rest}
    >
      {hasHeader ? (
        <div
          className={`flex items-start justify-between gap-3 pb-3 mb-3.5 border-b border-[var(--ydc-border)] ${
            padded ? '' : 'px-4 pt-4 sm:px-6 sm:pt-5'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-1 text-start">
            {title ? (
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="ydc-card-title text-start">{title}</h3>
                {tooltip ? <InfoTooltip content={tooltip} /> : null}
              </div>
            ) : null}

            {description ? (
              <div className="flex items-start gap-2">
                <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--ydc-text-muted)] text-start">
                  {description}
                </p>
                {!title && tooltip ? <InfoTooltip content={tooltip} /> : null}
              </div>
            ) : !title && tooltip ? (
              <InfoTooltip content={tooltip} />
            ) : null}
          </div>

          {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
        </div>
      ) : null}

      {children}
    </Component>
  );
};
