import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  readonly as?: 'article' | 'section' | 'div';
  readonly padded?: boolean;
  readonly interactive?: boolean;
  readonly variant?: 'default' | 'elevated' | 'flat';
}

export const Card: React.FC<CardProps> = ({
  as: Component = 'div',
  padded = true,
  interactive = false,
  variant = 'default',
  className = '',
  children,
  ...rest
}) => {
  const surfaceClass =
    variant === 'elevated'
      ? 'ydc-elevated-surface'
      : variant === 'flat'
        ? 'bg-[var(--ydc-surface-muted)]/45 border border-[var(--ydc-border)]'
        : 'ydc-card-surface';

  return (
    <Component
      className={`rounded-2xl ${surfaceClass} text-[var(--ydc-text)] transition-[border-color,background-color] duration-150 ${
        padded ? 'p-4 sm:p-6' : ''
      } ${
        interactive
          ? 'hover:border-[var(--ydc-border-strong)] hover:bg-[var(--ydc-surface-hover)]/60'
          : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
};
