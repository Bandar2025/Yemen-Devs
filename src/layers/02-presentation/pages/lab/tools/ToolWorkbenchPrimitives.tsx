import React from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { useCommunityState } from '../../../../04-ui-state';
import type { LabToolDefinition } from '../../../../08-domain';
import { useClipboardCopy } from './useClipboardCopy';

export interface LabToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const CopyActionButton: React.FC<{
  readonly text: string;
  readonly copyKey?: string;
  readonly labelAr?: string;
  readonly labelEn?: string;
}> = ({ text, copyKey = 'out', labelAr = 'نسخ النتيجة', labelEn = 'Copy Output' }) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();
  const copied = copiedKey === copyKey;

  if (!text) return null;

  return (
    <button
      type="button"
      onClick={() => copyText(text, copyKey)}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-[var(--ydc-success-text)]" aria-hidden="true" />
      ) : (
        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
      )}
      <span>{copied ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? labelAr : labelEn}</span>
    </button>
  );
};

export const DownloadActionButton: React.FC<{
  readonly content: string;
  readonly filename: string;
  readonly mimeType?: string;
  readonly labelAr?: string;
  readonly labelEn?: string;
}> = ({
  content,
  filename,
  mimeType = 'text/plain;charset=utf-8',
  labelAr = 'تنزيل الملف',
  labelEn = 'Download',
}) => {
  const { isRtl } = useCommunityState();
  if (!content) return null;

  const handleDownload = () => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] hover:underline cursor-pointer"
    >
      <Download className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{isRtl ? labelAr : labelEn}</span>
    </button>
  );
};

export const ReadonlyOutputBox: React.FC<{
  readonly id: string;
  readonly labelAr: string;
  readonly labelEn: string;
  readonly value: string;
  readonly placeholderAr?: string;
  readonly placeholderEn?: string;
  readonly rows?: number;
  readonly copyKey?: string;
  readonly dir?: 'ltr' | 'rtl';
  readonly extraAction?: React.ReactNode;
}> = ({
  id,
  labelAr,
  labelEn,
  value,
  placeholderAr = 'ستظهر النتيجة هنا...',
  placeholderEn = 'Result will appear here...',
  rows = 10,
  copyKey = 'out',
  dir = 'ltr',
  extraAction,
}) => {
  const { isRtl } = useCommunityState();

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-[var(--ydc-text-secondary)] text-start">
          {isRtl ? labelAr : labelEn}
        </label>
        <div className="flex items-center gap-3">
          {extraAction}
          <CopyActionButton text={value} copyKey={copyKey} />
        </div>
      </div>
      <textarea
        id={id}
        readOnly
        rows={rows}
        dir={dir}
        value={value}
        placeholder={isRtl ? placeholderAr : placeholderEn}
        className="w-full rounded-xl ydc-glass-control p-3.5 font-mono-tabular text-xs text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] leading-relaxed focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
      />
    </div>
  );
};

export const MetricTileGrid: React.FC<{
  readonly items: readonly { readonly label: string; readonly value: string | number }[];
}> = ({ items }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3 text-start space-y-1"
        >
          <p className="text-[11px] font-medium text-[var(--ydc-text-muted)] truncate">{item.label}</p>
          <p className="text-sm sm:text-base font-bold font-mono-tabular text-[var(--ydc-text)] truncate" dir="ltr">
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
};
