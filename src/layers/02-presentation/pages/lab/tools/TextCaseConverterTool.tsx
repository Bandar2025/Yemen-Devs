import React, { useMemo, useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import { Button, ErrorAlert, Textarea } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_TEXT_CASE_INPUT,
  transformTextCases,
  type LabToolDefinition,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { useClipboardCopy } from './useClipboardCopy';

interface TextCaseConverterToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const TextCaseConverterTool: React.FC<TextCaseConverterToolProps> = ({
  tool,
  icon,
  onBack,
}) => {
  const { isRtl } = useCommunityState();
  const { copiedKey, copyText } = useClipboardCopy();

  const [rawInput, setRawInput] = useState(SAMPLE_TEXT_CASE_INPUT);

  const conversion = useMemo(() => transformTextCases(rawInput), [rawInput]);

  const handleLoadSample = () => {
    setRawInput(SAMPLE_TEXT_CASE_INPUT);
  };

  const variants = conversion.ok
    ? [
        {
          id: 'camel',
          labelAr: 'تسمية البرمجة القياسية (camelCase)',
          labelEn: 'camelCase',
          value: conversion.data.camelCase,
        },
        {
          id: 'pascal',
          labelAr: 'تسمية الأصناف والمكونات (PascalCase)',
          labelEn: 'PascalCase',
          value: conversion.data.pascalCase,
        },
        {
          id: 'snake',
          labelAr: 'تسمية قواعد البيانات (snake_case)',
          labelEn: 'snake_case',
          value: conversion.data.snakeCase,
        },
        {
          id: 'kebab',
          labelAr: 'تسمية الروابط والملفات (kebab-case)',
          labelEn: 'kebab-case',
          value: conversion.data.kebabCase,
        },
        {
          id: 'constant',
          labelAr: 'تسمية الثوابت (CONSTANT_CASE)',
          labelEn: 'CONSTANT_CASE',
          value: conversion.data.constantCase,
        },
        {
          id: 'title',
          labelAr: 'حالة العناوين (Title Case)',
          labelEn: 'Title Case',
          value: conversion.data.titleCase,
        },
        {
          id: 'upper',
          labelAr: 'أحرف كبيرة بالكامل (UPPERCASE)',
          labelEn: 'UPPERCASE',
          value: conversion.data.uppercase,
        },
        {
          id: 'lower',
          labelAr: 'أحرف صغيرة بالكامل (lowercase)',
          labelEn: 'lowercase',
          value: conversion.data.lowercase,
        },
      ]
    : [];

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <Textarea
          id="text-case-input"
          label={isRtl ? 'النص أو اسم المتغير المطلوب' : 'Input Phrase or Identifier'}
          rows={3}
          dir="ltr"
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder="e.g. yemen devs developer lab"
          className="font-mono-tabular text-xs"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => setRawInput('')}>
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isRtl ? 'مسح النص' : 'Clear'}</span>
          </Button>

          {conversion.ok ? (
            <div className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
              <span>{isRtl ? `${conversion.data.wordCount} كلمات` : `${conversion.data.wordCount} words`}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{isRtl ? `${conversion.data.charCount} حرف` : `${conversion.data.charCount} chars`}</span>
            </div>
          ) : null}
        </div>

        {!conversion.ok ? (
          <ErrorAlert errors={[isRtl ? conversion.errorAr : conversion.errorEn]} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-[var(--ydc-border)]">
            {variants.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--ydc-text-muted)]">
                    {isRtl ? item.labelAr : item.labelEn}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(item.value, item.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer shrink-0"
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

                <p
                  dir="ltr"
                  className="font-mono-tabular text-xs font-semibold text-[var(--ydc-text)] break-all"
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </ToolShell>
  );
};
