import React, { useState } from 'react';
import { Check, Copy, Minimize2, Trash2, Wand2 } from 'lucide-react';
import { Button, ErrorAlert, Textarea } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_JSON_INPUT,
  formatJsonText,
  minifyJsonText,
  type JsonFormatStats,
  type LabToolDefinition,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { useClipboardCopy } from './useClipboardCopy';

interface JsonFormatterToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const JsonFormatterTool: React.FC<JsonFormatterToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();

  const [rawInput, setRawInput] = useState('');
  const [result, setResult] = useState<JsonFormatStats | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runFormat = (source: string, spaces: 2 | 4) => {
    const res = formatJsonText(source, spaces);
    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(isRtl ? res.errorAr : res.errorEn);
    }
  };

  const runMinify = (source: string) => {
    const res = minifyJsonText(source);
    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(isRtl ? res.errorAr : res.errorEn);
    }
  };

  const handleLoadSample = () => {
    setRawInput(SAMPLE_JSON_INPUT);
    runFormat(SAMPLE_JSON_INPUT, 2);
  };

  const handleClear = () => {
    setRawInput('');
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="json-tool-input"
            label={isRtl ? 'البيانات المدخلة' : 'Input Data'}
            rows={10}
            dir="ltr"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={
              isRtl
                ? 'ألصق بياناتك هنا أو اضغط "تجربة مثال جاهز"...'
                : 'Paste your JSON payload here or click Try Sample...'
            }
            className="font-mono-tabular text-xs"
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="json-tool-output"
                className="text-xs font-semibold text-[var(--ydc-text-secondary)] text-start"
              >
                {isRtl ? 'النتيجة المنسقة' : 'Formatted Output'}
              </label>
              {result?.formatted ? (
                <button
                  type="button"
                  onClick={() => copyText(result.formatted, 'json')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                >
                  {copiedKey === 'json' ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copiedKey === 'json'
                      ? isRtl
                        ? 'تم النسخ'
                        : 'Copied'
                      : isRtl
                        ? 'نسخ النتيجة'
                        : 'Copy Output'}
                  </span>
                </button>
              ) : null}
            </div>

            <textarea
              id="json-tool-output"
              readOnly
              rows={10}
              dir="ltr"
              value={result?.formatted ?? ''}
              placeholder={
                isRtl
                  ? 'ستظهر البيانات المرتبة هنا بعد الضغط على تنسيق...'
                  : 'Formatted data will appear here...'
              }
              className="w-full rounded-xl ydc-glass-control p-3.5 font-mono-tabular text-xs text-[var(--ydc-text)] placeholder:text-[var(--ydc-text-muted)] leading-relaxed focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
            />
          </div>
        </div>

        {errorMessage ? (
          <ErrorAlert errors={[errorMessage]} onDismiss={() => setErrorMessage(null)} />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" size="sm" onClick={() => runFormat(rawInput, 2)}>
              <Wand2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isRtl ? 'تنسيق مريح (مسافتان)' : 'Prettify (2 Spaces)'}</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => runFormat(rawInput, 4)}>
              <span>{isRtl ? 'تنسيق واسع (4 مسافات)' : 'Prettify (4 Spaces)'}</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => runMinify(rawInput)}>
              <Minimize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isRtl ? 'ضغط لسطر واحد' : 'Minify'}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleClear}>
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isRtl ? 'مسح' : 'Clear'}</span>
            </Button>
          </div>

          {result ? (
            <div className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
              <span>{isRtl ? `${result.lineCount} أسطر` : `${result.lineCount} lines`}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{isRtl ? `${result.keyCount} حقول` : `${result.keyCount} keys`}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{isRtl ? `${result.byteSize} بايت` : `${result.byteSize} bytes`}</span>
            </div>
          ) : null}
        </div>
      </div>
    </ToolShell>
  );
};
