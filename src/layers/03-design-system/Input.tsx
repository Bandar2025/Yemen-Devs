import React from 'react';

const CONTROL_BASE =
  'w-full rounded-xl bg-[var(--ydc-surface)] border border-[var(--ydc-border)] text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] text-start transition-[border-color,background-color] duration-150 focus:border-[var(--ydc-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] disabled:opacity-50 disabled:cursor-not-allowed';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  readonly label?: string;
  readonly helperText?: string;
  readonly error?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  id,
  className = '',
  ...rest
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="text-xs font-semibold text-[var(--ydc-text-secondary)] text-start"
        >
          {label}
        </label>
      ) : null}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        className={`${CONTROL_BASE} min-h-[42px] px-3.5 py-2 ${
          error ? 'border-[var(--ydc-error-text)]' : ''
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs text-[var(--ydc-error-text)] text-start">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-[var(--ydc-text-muted)] text-start">{helperText}</p>
      ) : null}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  readonly label?: string;
  readonly helperText?: string;
  readonly error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  helperText,
  error,
  id,
  className = '',
  ...rest
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="text-xs font-semibold text-[var(--ydc-text-secondary)] text-start"
        >
          {label}
        </label>
      ) : null}
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        className={`${CONTROL_BASE} p-3.5 leading-relaxed ${
          error ? 'border-[var(--ydc-error-text)]' : ''
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs text-[var(--ydc-error-text)] text-start">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-[var(--ydc-text-muted)] text-start">{helperText}</p>
      ) : null}
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  readonly label?: string;
  readonly helperText?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  helperText,
  id,
  className = '',
  children,
  ...rest
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="text-xs font-semibold text-[var(--ydc-text-secondary)] text-start"
        >
          {label}
        </label>
      ) : null}
      <select
        id={id}
        className={`${CONTROL_BASE} min-h-[42px] px-3.5 py-2 cursor-pointer ${className}`}
        {...rest}
      >
        {children}
      </select>
      {helperText ? (
        <p className="text-xs text-[var(--ydc-text-muted)] text-start">{helperText}</p>
      ) : null}
    </div>
  );
};
