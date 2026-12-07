import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  readonly label?: string;
  readonly helperText?: string;
  readonly errorText?: string;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({
  label,
  helperText,
  errorText,
  id,
  className = '',
  ...rest
}) => {
  const [visible, setVisible] = useState(false);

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
      <div className="relative flex items-center">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={errorText ? true : undefined}
          className={`w-full min-h-[42px] rounded-xl ydc-glass-control text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] text-start transition-[border-color,background-color,box-shadow] duration-150 focus:border-[var(--ydc-accent)] focus:shadow-[var(--ydc-glass-highlight),var(--ydc-glow-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] disabled:opacity-50 disabled:cursor-not-allowed ps-3.5 pe-11 py-2 ${
            errorText ? 'border-[var(--ydc-error-text)]' : ''
          } ${className}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'إخفاء كلمة المرور / Hide password' : 'إظهار كلمة المرور / Show password'}
          className="absolute end-1.5 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)] cursor-pointer transition-colors"
        >
          {visible ? (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {errorText ? (
        <p className="text-xs text-[var(--ydc-error-text)] text-start" role="alert">
          {errorText}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[var(--ydc-text-muted)] text-start">{helperText}</p>
      ) : null}
    </div>
  );
};
