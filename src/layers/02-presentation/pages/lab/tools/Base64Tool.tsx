import React, { useState } from 'react';
import { ArrowLeftRight, Check, Copy, Lock, Unlock } from 'lucide-react';
import { Button, ErrorAlert, Textarea } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_BASE64_TEXT,
  decodeBase64Text,
  encodeBase64Text,
  type Base64Result,
  type LabToolDefinition,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { useClipboardCopy } from './useClipboardCopy';

interface Base64ToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const Base64Tool: React.FC<Base64ToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();

  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState<Base64Result | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runEncode = (value: string) => {
    const res = encodeBase64Text(value);
    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(isRtl ? res.errorAr : res.errorEn);
    }
  };

  const runDecode = (value: string) => {
    const res = decodeBase64Text(value);
    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(isRtl ? res.errorAr : res.errorEn);
    }
  };

  const handleLoadSample = () => {
    setInputText(SAMPLE_BASE64_TEXT);
    runEncode(SAMPLE_BASE64_TEXT);
  };

  const handleSwap = () => {
    if (!result?.output) return;
    setInputText(result.output);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <Textarea
          id="base64-input"
          label={isRtl ? 'النص العادي أو النص المرمّز' : 'Plain Text or Encoded String'}
          rows={4}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={
            isRtl
              ? 'اكتب أي جملة عربية أو إنجليزية هنا، أو ألصق نص Base64 لفكّه...'
              : 'Enter text to encode or Base64 string to decode...'
          }
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => runEncode(inputText)}>
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRtl ? 'تحويل إلى ترميز Base64' : 'Encode to Base64'}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => runDecode(inputText)}>
            <Unlock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRtl ? 'فك الترميز إلى نص' : 'Decode to Text'}</span>
          </Button>
          {result?.output ? (
            <Button variant="ghost" size="sm" onClick={handleSwap}>
              <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isRtl ? 'نقل النتيجة للإدخال' : 'Use Output as Input'}</span>
            </Button>
          ) : null}
        </div>

        {errorMessage ? (
          <ErrorAlert errors={[errorMessage]} onDismiss={() => setErrorMessage(null)} />
        ) : null}

        {result ? (
          <div className="space-y-2 pt-3 border-t border-[var(--ydc-border)]">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
                <span className="font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'النتيجة:' : 'Result:'}
                </span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>{isRtl ? `${result.inputBytes} بايت` : `${result.inputBytes} bytes`}</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>{isRtl ? `${result.outputLength} حرف` : `${result.outputLength} chars`}</span>
              </div>

              <button
                type="button"
                onClick={() => copyText(result.output, 'base64')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
              >
                {copiedKey === 'base64' ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {copiedKey === 'base64'
                    ? isRtl
                      ? 'تم النسخ'
                      : 'Copied'
                    : isRtl
                      ? 'نسخ'
                      : 'Copy'}
                </span>
              </button>
            </div>

            <div className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5 font-mono-tabular text-xs text-[var(--ydc-text)] break-all select-all">
              {result.output}
            </div>
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};
