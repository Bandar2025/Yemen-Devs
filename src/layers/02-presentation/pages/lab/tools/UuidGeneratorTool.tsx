import React, { useState } from 'react';
import { Check, Copy, Fingerprint, RefreshCw } from 'lucide-react';
import { Button, ErrorAlert, Select } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import { generateUuidBatch, type LabToolDefinition } from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { useClipboardCopy } from './useClipboardCopy';

interface UuidGeneratorToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const UuidGeneratorTool: React.FC<UuidGeneratorToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();

  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [withoutHyphens, setWithoutHyphens] = useState(false);
  const [uuids, setUuids] = useState<readonly string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runGenerate = (
    targetCount = count,
    targetUppercase = uppercase,
    targetNoHyphens = withoutHyphens,
  ) => {
    const res = generateUuidBatch({
      count: targetCount,
      uppercase: targetUppercase,
      withoutHyphens: targetNoHyphens,
    });
    if (res.ok) {
      setUuids(res.data);
      setErrorMessage(null);
    } else {
      setErrorMessage(isRtl ? res.errorAr : res.errorEn);
    }
  };

  const handleLoadSample = () => {
    setCount(5);
    setUppercase(false);
    setWithoutHyphens(false);
    runGenerate(5, false, false);
  };

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <Select
            id="uuid-count-select"
            label={isRtl ? 'عدد المعرّفات المطلوبة' : 'Number of IDs'}
            value={String(count)}
            onChange={(e) => setCount(Number(e.target.value))}
          >
            <option value="1">{isRtl ? 'معرّف واحد (1)' : '1 ID'}</option>
            <option value="5">{isRtl ? '5 معرّفات' : '5 IDs'}</option>
            <option value="10">{isRtl ? '10 معرّفات' : '10 IDs'}</option>
            <option value="20">{isRtl ? '20 معرّفاً' : '20 IDs'}</option>
          </Select>

          <label className="min-h-[42px] rounded-xl ydc-glass-control px-3.5 py-2 flex items-center gap-2.5 text-xs font-medium text-[var(--ydc-text)] cursor-pointer">
            <input
              type="checkbox"
              checked={uppercase}
              onChange={(e) => setUppercase(e.target.checked)}
              className="accent-[var(--ydc-primary)] w-4 h-4 cursor-pointer"
            />
            <span>{isRtl ? 'أحرف كبيرة (UPPERCASE)' : 'Uppercase letters'}</span>
          </label>

          <label className="min-h-[42px] rounded-xl ydc-glass-control px-3.5 py-2 flex items-center gap-2.5 text-xs font-medium text-[var(--ydc-text)] cursor-pointer">
            <input
              type="checkbox"
              checked={withoutHyphens}
              onChange={(e) => setWithoutHyphens(e.target.checked)}
              className="accent-[var(--ydc-primary)] w-4 h-4 cursor-pointer"
            />
            <span>{isRtl ? 'بدون شرطات' : 'Remove hyphens'}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => runGenerate()}>
            {uuids.length > 0 ? (
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Fingerprint className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {uuids.length > 0
                ? isRtl
                  ? 'توليد دفعة جديدة'
                  : 'Regenerate Batch'
                : isRtl
                  ? 'توليد المعرّفات الآن'
                  : 'Generate UUIDs'}
            </span>
          </Button>
        </div>

        {errorMessage ? (
          <ErrorAlert errors={[errorMessage]} onDismiss={() => setErrorMessage(null)} />
        ) : null}

        {uuids.length > 0 ? (
          <div className="space-y-2.5 pt-3 border-t border-[var(--ydc-border)]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--ydc-text)] tabular-nums-data">
                {isRtl ? `تم توليد ${uuids.length} معرّفات فريدة:` : `Generated ${uuids.length} unique IDs:`}
              </span>
              <button
                type="button"
                onClick={() => copyText(uuids.join('\n'), 'all-uuids')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
              >
                {copiedKey === 'all-uuids' ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {copiedKey === 'all-uuids'
                    ? isRtl
                      ? 'تم نسخ الكل'
                      : 'Copied All'
                    : isRtl
                      ? 'نسخ الكل'
                      : 'Copy All'}
                </span>
              </button>
            </div>

            <div className="divide-y divide-[var(--ydc-border)] rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)]">
              {uuids.map((idValue, idx) => (
                <div
                  key={`${idValue}-${idx}`}
                  dir="ltr"
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs font-mono-tabular text-[var(--ydc-text)]"
                >
                  <span className="truncate">{idValue}</span>
                  <button
                    type="button"
                    onClick={() => copyText(idValue, `uuid-${idx}`)}
                    aria-label={isRtl ? 'نسخ المعرف' : 'Copy UUID'}
                    className="inline-flex items-center gap-1 text-[var(--ydc-text-muted)] hover:text-[var(--ydc-accent-text)] cursor-pointer shrink-0"
                  >
                    {copiedKey === `uuid-${idx}` ? (
                      <Check className="w-3.5 h-3.5 text-[var(--ydc-success-text)]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};
