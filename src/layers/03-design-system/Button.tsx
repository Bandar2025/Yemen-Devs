import React from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] hover:opacity-90 border border-transparent',
  accent:
    'bg-[var(--ydc-accent)] text-[#042f2e] hover:bg-[var(--ydc-accent-hover)] hover:text-white border border-transparent',
  secondary:
    'bg-[var(--ydc-surface)] text-[var(--ydc-text)] border border-[var(--ydc-border)] hover:bg-[var(--ydc-surface-muted)]',
  ghost:
    'bg-transparent text-[var(--ydc-text-secondary)] border border-transparent hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3 py-1.5 text-xs font-medium',
  md: 'min-h-[42px] px-4 py-2 text-sm font-medium',
  lg: 'min-h-[46px] px-5 py-2.5 text-sm font-semibold',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ydc-accent)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
