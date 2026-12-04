import React, { useState } from 'react';
import { Check, Copy, Link2, Unlink } from 'lucide-react';
import { Button, ErrorAlert, Input, SegmentedTabs } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_URL_INPUT,
  decodeUrlText,
  encodeUrlText,
  type LabToolDefinition,
  type UrlCodecMode,
  type UrlInspectionResult,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { useClipboardCopy } from './useClipboardCopy';

interface UrlCodecToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const UrlCodecTool: React.FC<UrlCodecToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();

  const [urlInput, setUrlInput] = useState('');
  const [mode, setMode] = useState<UrlCodecMode>('full-url');
  const [result, setResult] = useState<UrlInspectionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runEncode = (raw: string, selectedMode: UrlCodecMode) => {
    const res = encodeUrlText(raw, selectedMode);
    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(isRtl ? res.errorAr : res.errorEn);
    }
  };

  const runDecode = (raw: string, selectedMode: UrlCodecMode) => {
    const res = decodeUrlText(raw, selectedMode);
    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(isRtl ? res.errorAr : res.errorEn);
    }
  };

  const handleLoadSample = () => {
    setUrlInput(SAMPLE_URL_INPUT);
    setMode('full-url');
    runEncode(SAMPLE_URL_INPUT, 'full-url');
  };

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SegmentedTabs<UrlCodecMode>
            ariaLabel={isRtl ? 'نطاق تشفير الرابط' : 'URL encoding scope'}
            value={mode}
            onChange={setMode}
            options={[
              { id: 'full-url', label: isRtl ? 'الرابط الكامل' : 'Full URL' },
              { id: 'component', label: isRtl ? 'قيمة معامل أو نص' : 'Query Value' },
            ]}
          />
        </div>

        <Input
          id="url-codec-input"
          label={isRtl ? 'الرابط أو النص المطلوب' : 'Target Link or Parameter'}
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          dir="ltr"
          placeholder="https://example.com/search?q=..."
          className="font-mono-tabular text-xs"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => runEncode(urlInput, mode)}>
            <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRtl ? 'تشفير وتنظيف الرابط' : 'Encode URL'}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => runDecode(urlInput, mode)}>
            <Unlink className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRtl ? 'فك تشفير الرابط' : 'Decode URL'}</span>
          </Button>
        </div>

        {errorMessage ? (
          <ErrorAlert errors={[errorMessage]} onDismiss={() => setErrorMessage(null)} />
        ) : null}

        {result ? (
          <div className="space-y-4 pt-3 border-t border-[var(--ydc-border)]">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'الرابط الناتج' : 'Resulting URL'}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(result.output, 'url')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                >
                  {copiedKey === 'url' ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copiedKey === 'url'
                      ? isRtl
                        ? 'تم النسخ'
                        : 'Copied'
                      : isRtl
                        ? 'نسخ'
                        : 'Copy'}
                  </span>
                </button>
              </div>
              <div
                dir="ltr"
                className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5 font-mono-tabular text-xs text-[var(--ydc-text)] break-all"
              >
                {result.output}
              </div>
            </div>

            {result.origin ? (
              <div className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-[var(--ydc-text)] text-start">
                  {isRtl ? 'تفاصيل أجزاء الرابط' : 'Parsed Link Breakdown'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-[var(--ydc-surface)] border border-[var(--ydc-border)] px-3 py-2">
                    <span className="block text-[11px] text-[var(--ydc-text-muted)]">
                      {isRtl ? 'الموقع الأساسي (Origin)' : 'Origin'}
                    </span>
                    <span dir="ltr" className="font-mono-tabular text-[var(--ydc-text)] break-all">
                      {result.origin}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[var(--ydc-surface)] border border-[var(--ydc-border)] px-3 py-2">
                    <span className="block text-[11px] text-[var(--ydc-text-muted)]">
                      {isRtl ? 'المسار (Path)' : 'Pathname'}
                    </span>
                    <span dir="ltr" className="font-mono-tabular text-[var(--ydc-text)] break-all">
                      {result.pathname}
                    </span>
                  </div>
                </div>

                {result.params.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-[var(--ydc-text-muted)] text-start">
                      {isRtl ? 'المعاملات المستخرجة:' : 'Query Parameters:'}
                    </p>
                    <div className="divide-y divide-[var(--ydc-border)] rounded-lg border border-[var(--ydc-border)] bg-[var(--ydc-surface)]">
                      {result.params.map((param, index) => (
                        <div
                          key={`${param.key}-${index}`}
                          className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                        >
                          <span dir="ltr" className="font-mono-tabular font-semibold text-[var(--ydc-accent-text)]">
                            {param.key}
                          </span>
                          <span className="text-[var(--ydc-text-secondary)] break-all">
                            {param.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};
