import React, { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';

interface FileUploadZoneProps {
  readonly label?: string;
  readonly accept?: string;
  readonly maxSizeLabel?: string;
  readonly busy?: boolean;
  readonly previewUrl?: string | null;
  readonly onFileSelected: (file: File) => void;
}

export const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  label = 'الصورة الشخصية',
  accept = 'image/jpeg,image/png,image/webp',
  maxSizeLabel = 'JPEG, PNG, WebP — الحد الأقصى 2 ميجابايت',
  busy = false,
  previewUrl,
  onFileSelected,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-[var(--ydc-text-secondary)] text-start">
        {label}
      </span>
      <div
        role="button"
        tabIndex={0}
        onClick={() => !busy && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !busy) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!busy) handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed p-4 transition-colors flex items-center gap-4 cursor-pointer ${
          dragging
            ? 'border-[var(--ydc-accent)] bg-[var(--ydc-accent)]/5'
            : 'border-[var(--ydc-border)] bg-[var(--ydc-bg)] hover:bg-[var(--ydc-surface-muted)]'
        } ${busy ? 'opacity-60 pointer-events-none' : ''}`}
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="معاينة الصورة الشخصية"
            className="w-14 h-14 rounded-xl object-cover border border-[var(--ydc-border)] shrink-0"
          />
        ) : (
          <div className="w-14 h-14 rounded-xl bg-[var(--ydc-surface)] border border-[var(--ydc-border)] flex items-center justify-center text-[var(--ydc-text-muted)] shrink-0">
            <UploadCloud className="w-6 h-6" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 text-start">
          <p className="text-sm font-medium text-[var(--ydc-text)]">
            {busy ? 'جاري معالجة الصورة ورفعها...' : 'اختر صورة أو اسحبها إلى هنا'}
          </p>
          <p className="text-xs text-[var(--ydc-text-muted)] mt-0.5">{maxSizeLabel}</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
    </div>
  );
};
