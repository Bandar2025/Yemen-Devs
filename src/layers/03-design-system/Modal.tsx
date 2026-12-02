import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

interface ModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly subtitle?: string;
  readonly closeLabel?: string;
  readonly maxWidthClass?: string;
  readonly children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  closeLabel = 'Close',
  maxWidthClass = 'max-w-2xl',
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--ydc-overlay)] backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`ydc-sheet-enter ydc-elevated-surface rounded-2xl w-full ${maxWidthClass} max-h-[88vh] overflow-y-auto p-4 sm:p-6 space-y-5`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--ydc-border)]">
          <div className="min-w-0 space-y-1 text-start">
            {subtitle ? (
              <p className="text-xs font-medium text-[var(--ydc-accent-text)]">{subtitle}</p>
            ) : null}
            <h3 className="text-lg sm:text-xl font-bold text-[var(--ydc-text)] leading-snug">
              {title}
            </h3>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={closeLabel}
            className="shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        {children}
      </div>
    </div>
  );
};
