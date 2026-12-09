import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border border-[var(--ydc-accent)]/35 shadow-[var(--ydc-glass-highlight),var(--ydc-card-shadow)] hover:bg-[var(--ydc-primary-hover)] hover:shadow-[var(--ydc-glass-highlight),var(--ydc-glow-accent)]',
  accent:
    'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border border-white/25 dark:border-teal-200/35 shadow-[var(--ydc-glass-highlight),var(--ydc-card-shadow)] hover:bg-[var(--ydc-primary-hover)] hover:shadow-[var(--ydc-glass-highlight),var(--ydc-glow-accent)]',
  secondary:
    'ydc-glass-control text-[var(--ydc-text)] dark:bg-[#1c2136] dark:hover:bg-[#232942] hover:border-[var(--ydc-border-strong)] hover:bg-[var(--ydc-surface-hover)] hover:shadow-[var(--ydc-glass-highlight),var(--ydc-glow-accent)]',
  ghost:
    'bg-transparent text-[var(--ydc-text-secondary)] border border-transparent hover:bg-[var(--ydc-surface-muted)] hover:border-[var(--ydc-border)] hover:text-[var(--ydc-text)] hover:backdrop-blur-xs',
  destructive:
    'bg-[var(--ydc-error-bg)] text-[var(--ydc-error-text)] border border-[var(--ydc-error-border)] backdrop-blur-xs hover:brightness-95 dark:hover:brightness-110',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold',
  md: 'min-h-[38px] sm:min-h-[40px] px-3.5 sm:px-4.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold',
  lg: 'min-h-[42px] sm:min-h-[44px] px-4.5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold',
  icon: 'min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] p-1.5 sm:p-2 text-sm font-medium',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-xl whitespace-nowrap shrink-0 transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ydc-accent)] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" /> : null}
      {children}
    </button>
  );
};
