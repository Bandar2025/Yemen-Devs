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
          className={`w-full min-h-[42px] rounded-lg bg-[var(--ydc-surface)] border ${
            errorText ? 'border-red-500' : 'border-[var(--ydc-border)]'
          } ps-3.5 pe-11 py-2 text-sm text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] text-start focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ydc-accent)] disabled:opacity-50 ${className}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          className="absolute end-2 min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-md text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer"
        >
          {visible ? (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {errorText ? (
        <p className="text-xs text-red-600 dark:text-red-400 text-start" role="alert">
          {errorText}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[var(--ydc-text-muted)] text-start">{helperText}</p>
      ) : null}
    </div>
  );
};
