import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  readonly label?: string;
  readonly helperText?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  id,
  className = '',
  ...rest
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="text-xs font-medium text-[var(--ydc-text-secondary)] text-start"
        >
          {label}
        </label>
      ) : null}
      <input
        id={id}
        className={`w-full min-h-[42px] rounded-lg bg-[var(--ydc-surface)] border border-[var(--ydc-border)] px-3.5 py-2 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] text-start focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] disabled:opacity-50 ${className}`}
        {...rest}
      />
      {helperText ? (
        <p className="text-xs text-[var(--ydc-text-muted)] text-start">{helperText}</p>
      ) : null}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  readonly label?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  id,
  className = '',
  ...rest
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="text-xs font-medium text-[var(--ydc-text-secondary)] text-start"
        >
          {label}
        </label>
      ) : null}
      <textarea
        id={id}
        className={`w-full rounded-lg bg-[var(--ydc-surface)] border border-[var(--ydc-border)] p-3.5 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] text-start leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] disabled:opacity-50 ${className}`}
        {...rest}
      />
    </div>
  );
};
