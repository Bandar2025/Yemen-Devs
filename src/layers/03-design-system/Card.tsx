import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  readonly as?: 'article' | 'section' | 'div';
  readonly padded?: boolean;
  readonly interactive?: boolean;
}

export const Card: React.FC<CardProps> = ({
  as: Component = 'div',
  padded = true,
  interactive = false,
  className = '',
  children,
  ...rest
}) => {
  return (
    <Component
      className={`rounded-2xl ydc-card-surface text-[var(--ydc-text)] transition-[border-color,background-color] duration-150 ${
        padded ? 'p-4 sm:p-6' : ''
      } ${
        interactive
          ? 'hover:border-[var(--ydc-border-strong)] hover:bg-[var(--ydc-surface-hover)]/40'
          : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
};
