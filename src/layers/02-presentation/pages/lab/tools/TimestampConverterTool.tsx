import React, { useState } from 'react';
import { Check, Clock, Copy, TimerReset } from 'lucide-react';
import { Button, ErrorAlert, Input, SegmentedTabs } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_TIMESTAMP_INPUT,
  convertTimestampInput,
  type LabToolDefinition,
  type TimestampConversionResult,
  type TimestampUnit,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { useClipboardCopy } from './useClipboardCopy';

interface TimestampConverterToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const TimestampConverterTool: React.FC<TimestampConverterToolProps> = ({
  tool,
  icon,
  onBack,
}) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();

  const [rawInput, setRawInput] = useState('');
  const [unit, setUnit] = useState<TimestampUnit>('auto');
  const [result, setResult] = useState<TimestampConversionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runConvert = (value: string, selectedUnit: TimestampUnit) => {
    const res = convertTimestampInput(value, selectedUnit);
    if (res.ok) {
      setResult(res.data);
      setErrorMessage(null);
    } else {
      setResult(null);
      setErrorMessage(isRtl ? res.errorAr : res.errorEn);
    }
  };

  const handleLoadSample = () => {
    setRawInput(SAMPLE_TIMESTAMP_INPUT);
    setUnit('auto');
    runConvert(SAMPLE_TIMESTAMP_INPUT, 'auto');
  };

  const handleUseNow = () => {
    const nowSeconds = String(Math.floor(Date.now() / 1000));
    setRawInput(nowSeconds);
    setUnit('seconds');
    runConvert(nowSeconds, 'seconds');
  };

  const outputFields = result
    ? [
        {
          id: 'readable',
          label: isRtl ? 'التاريخ المقروء (بتوقيت UTC)' : 'Readable Date (UTC)',
          value: isRtl ? result.readableAr : result.readableEn,
          dir: isRtl ? ('rtl' as const) : ('ltr' as const),
        },
        {
          id: 'iso',
          label: isRtl ? 'التنسيق القياسي العالمي (ISO 8601)' : 'ISO 8601 UTC',
          value: result.isoUtc,
          dir: 'ltr' as const,
        },
        {
          id: 'seconds',
          label: isRtl ? 'الطابع الزمني بالثواني (Unix Seconds)' : 'Unix Timestamp (Seconds)',
          value: String(result.unixSeconds),
          dir: 'ltr' as const,
        },
        {
          id: 'ms',
          label: isRtl ? 'الطابع الزمني بالملي ثانية (Milliseconds)' : 'Unix Timestamp (Milliseconds)',
          value: String(result.unixMs),
          dir: 'ltr' as const,
        },
      ]
    : [];

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedTabs<TimestampUnit>
            ariaLabel={isRtl ? 'وحدة التوقيت الرقمي' : 'Timestamp Unit'}
            value={unit}
            onChange={(nextUnit) => {
              setUnit(nextUnit);
              if (rawInput.trim()) {
                runConvert(rawInput, nextUnit);
              }
            }}
            options={[
              { id: 'auto', label: isRtl ? 'تعرّف تلقائي' : 'Auto Detect' },
              { id: 'seconds', label: isRtl ? 'ثوانٍ' : 'Seconds' },
              { id: 'milliseconds', label: isRtl ? 'ملي ثانية' : 'Milliseconds' },
            ]}
          />
        </div>

        <Input
          id="timestamp-input"
          label={isRtl ? 'الرقم الزمني أو التاريخ' : 'Unix Timestamp or Date String'}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          dir="ltr"
          placeholder="1772668800 or 2026-03-05T00:00:00Z"
          className="font-mono-tabular text-xs"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => runConvert(rawInput, unit)}>
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRtl ? 'تحويل التوقيت' : 'Convert Time'}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={handleUseNow}>
            <TimerReset className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRtl ? 'الوقت الحالي الآن' : 'Use Current Time'}</span>
          </Button>
        </div>

        {errorMessage ? (
          <ErrorAlert errors={[errorMessage]} onDismiss={() => setErrorMessage(null)} />
        ) : null}

        {outputFields.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--ydc-border)]">
            {outputFields.map((field) => (
              <div
                key={field.id}
                className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--ydc-text-muted)]">{field.label}</span>
                  <button
                    type="button"
                    onClick={() => copyText(field.value, field.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer shrink-0"
                  >
                    {copiedKey === field.id ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {copiedKey === field.id
                        ? isRtl
                          ? 'تم النسخ'
                          : 'Copied'
                        : isRtl
                          ? 'نسخ'
                          : 'Copy'}
                    </span>
                  </button>
                </div>

                <p
                  dir={field.dir}
                  className="font-mono-tabular text-xs sm:text-[13px] font-semibold text-[var(--ydc-text)] break-words"
                >
                  {field.value}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};
