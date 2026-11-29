import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  readonly as?: 'article' | 'section' | 'div';
  readonly padded?: boolean;
}

export const Card: React.FC<CardProps> = ({
  as: Component = 'div',
  padded = true,
  className = '',
  children,
  ...rest
}) => {
  return (
    <Component
      className={`rounded-xl bg-[var(--ydc-surface)] border border-[var(--ydc-border)] text-[var(--ydc-text)] ${
        padded ? 'p-4 sm:p-5' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
};
