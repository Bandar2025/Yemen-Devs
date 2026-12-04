import React, { useState } from 'react';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { Button, ErrorAlert, Textarea } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_HASH_TEXT,
  computeTextHashes,
  type HashDigestResult,
  type LabToolDefinition,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { useClipboardCopy } from './useClipboardCopy';

interface HashGeneratorToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const HashGeneratorTool: React.FC<HashGeneratorToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();

  const [inputText, setInputText] = useState('');
  const [digest, setDigest] = useState<HashDigestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runHash = async (value: string) => {
    setLoading(true);
    try {
      const res = await computeTextHashes(value);
      if (res.ok) {
        setDigest(res.data);
        setErrorMessage(null);
      } else {
        setDigest(null);
        setErrorMessage(isRtl ? res.errorAr : res.errorEn);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = () => {
    setInputText(SAMPLE_HASH_TEXT);
    void runHash(SAMPLE_HASH_TEXT);
  };

  const rows: readonly { readonly id: string; readonly label: string; readonly value: string }[] = digest
    ? [
        { id: 'sha256', label: 'SHA-256 (الأكثر شيوعاً)', value: digest.sha256 },
        { id: 'sha384', label: 'SHA-384', value: digest.sha384 },
        { id: 'sha512', label: 'SHA-512 (الأعلى أماناً)', value: digest.sha512 },
      ]
    : [];

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <Textarea
          id="hash-input"
          label={isRtl ? 'النص المطلوب إنشاء بصمته' : 'Plaintext Payload'}
          rows={3}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={
            isRtl ? 'اكتب أي نص أو كلمة لإنشاء بصمة التحقق الرقمية...' : 'Enter text to hash...'
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="primary"
            size="sm"
            loading={loading}
            onClick={() => void runHash(inputText)}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRtl ? 'توليد البصمات الرقمية' : 'Generate Hashes'}</span>
          </Button>

          {digest ? (
            <span className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
              {isRtl ? `حجم النص: ${digest.byteLength} بايت` : `Input size: ${digest.byteLength} bytes`}
            </span>
          ) : null}
        </div>

        {errorMessage ? (
          <ErrorAlert errors={[errorMessage]} onDismiss={() => setErrorMessage(null)} />
        ) : null}

        {rows.length > 0 ? (
          <div className="space-y-3 pt-3 border-t border-[var(--ydc-border)]">
            {rows.map((row) => (
              <div key={row.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--ydc-text)]">{row.label}</span>
                  <button
                    type="button"
                    onClick={() => copyText(row.value, row.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                  >
                    {copiedKey === row.id ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {copiedKey === row.id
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
                  className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3 font-mono-tabular text-xs text-[var(--ydc-text)] break-all"
                >
                  {row.value}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};
