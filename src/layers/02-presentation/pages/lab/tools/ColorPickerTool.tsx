import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { ErrorAlert, Input } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_COLOR_HEX,
  analyzeHexColor,
  type LabToolDefinition,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { useClipboardCopy } from './useClipboardCopy';

interface ColorPickerToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const ColorPickerTool: React.FC<ColorPickerToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();

  const [hexInput, setHexInput] = useState(SAMPLE_COLOR_HEX);

  const analysisResult = useMemo(() => analyzeHexColor(hexInput), [hexInput]);

  const handleLoadSample = () => {
    setHexInput(SAMPLE_COLOR_HEX);
  };

  const validData = analysisResult.ok ? analysisResult.data : null;

  const formatRows = validData
    ? [
        { id: 'hex', label: 'HEX', value: validData.hex },
        { id: 'rgb', label: 'RGB', value: validData.cssRgb },
        { id: 'hsl', label: 'HSL', value: validData.cssHsl },
      ]
    : [];

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex items-center gap-3">
            <label
              htmlFor="color-native-picker"
              className="sr-only"
            >
              {isRtl ? 'اختر لوناً من المنتقي' : 'Choose color from picker'}
            </label>
            <input
              id="color-native-picker"
              type="color"
              value={validData ? validData.hex : SAMPLE_COLOR_HEX}
              onChange={(e) => setHexInput(e.target.value.toUpperCase())}
              className="w-14 h-12 rounded-xl border border-[var(--ydc-border)] bg-transparent cursor-pointer p-0.5 shrink-0"
            />
            <div className="w-40">
              <Input
                id="color-hex-input"
                label={isRtl ? 'رمز اللون (HEX)' : 'HEX Code'}
                value={hexInput}
                onChange={(e) => setHexInput(e.target.value)}
                dir="ltr"
                placeholder="#14B8A6"
                className="font-mono-tabular text-xs"
              />
            </div>
          </div>

          {validData ? (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ydc-text-secondary)] tabular-nums-data">
              <span>
                {isRtl ? 'التباين مع الخلفية الداكنة:' : 'Dark Contrast:'}{' '}
                <strong className="text-[var(--ydc-text)] font-mono-tabular">
                  {validData.contrastOnDark}:1
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isRtl ? 'التباين مع الخلفية الفاتحة:' : 'Light Contrast:'}{' '}
                <strong className="text-[var(--ydc-text)] font-mono-tabular">
                  {validData.contrastOnLight}:1
                </strong>
              </span>
            </div>
          ) : null}
        </div>

        {!analysisResult.ok ? (
          <ErrorAlert
            errors={[isRtl ? analysisResult.errorAr : analysisResult.errorEn]}
          />
        ) : null}

        {validData ? (
          <div className="space-y-4 pt-2 border-t border-[var(--ydc-border)]">
            {/* Live Color Swatch Preview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className="h-24 rounded-2xl border border-[var(--ydc-border)] p-4 flex flex-col justify-between shadow-2xs"
                style={{ backgroundColor: validData.hex }}
              >
                <span
                  className={`text-xs font-semibold ${
                    validData.bestTextTone === 'light' ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {isRtl ? 'معاينة اللون المختار' : 'Selected Color Swatch'}
                </span>
                <span
                  dir="ltr"
                  className={`font-mono-tabular text-sm font-bold ${
                    validData.bestTextTone === 'light' ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {validData.hex}
                </span>
              </div>

              <div className="h-24 rounded-2xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-4 flex flex-col justify-between">
                <span className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
                  {isRtl ? 'معاينة النص فوق بطاقة المنصة' : 'Sample Text on Surface'}
                </span>
                <p
                  className="text-sm font-bold truncate"
                  style={{ color: validData.hex }}
                >
                  {isRtl
                    ? 'نموذج عنوان توضيحي باللون المختار'
                    : 'Sample heading rendered in selected color'}
                </p>
              </div>
            </div>

            {/* Copyable Formats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {formatRows.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--ydc-text-muted)]">{item.label}</span>
                    <button
                      type="button"
                      onClick={() => copyText(item.value, item.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                    >
                      {copiedKey === item.id ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {copiedKey === item.id
                          ? isRtl
                            ? 'تم النسخ'
                            : 'Copied'
                          : isRtl
                            ? 'نسخ'
                            : 'Copy'}
                      </span>
                    </button>
                  </div>
                  <p dir="ltr" className="font-mono-tabular text-xs font-semibold text-[var(--ydc-text)]">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};
