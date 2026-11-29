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
      className={`rounded-xl ydc-card-surface text-[var(--ydc-text)] transition-colors duration-150 ${
        padded ? 'p-4 sm:p-5' : ''
      } ${
        interactive ? 'hover:border-[var(--ydc-border-strong)]' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
};
