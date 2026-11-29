import React from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] hover:bg-[var(--ydc-primary-hover)] border border-transparent shadow-xs',
  accent:
    'bg-[var(--ydc-accent)] text-[#042f2e] hover:bg-[var(--ydc-accent-hover)] hover:text-white border border-transparent shadow-xs',
  secondary:
    'bg-[var(--ydc-surface)] text-[var(--ydc-text)] border border-[var(--ydc-border)] hover:border-[var(--ydc-border-strong)] hover:bg-[var(--ydc-surface-muted)] shadow-2xs',
  ghost:
    'bg-transparent text-[var(--ydc-text-secondary)] border border-transparent hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3.5 py-1.5 text-xs font-semibold',
  md: 'min-h-[42px] px-4.5 py-2 text-sm font-semibold',
  lg: 'min-h-[46px] px-6 py-2.5 text-sm font-semibold',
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
      className={`inline-flex items-center justify-center gap-2 rounded-xl whitespace-nowrap shrink-0 transition-[background-color,border-color,color,transform,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ydc-accent)] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
