import React, { useMemo, useState } from 'react';
import { SearchCode } from 'lucide-react';
import { Button, ErrorAlert, Input, Textarea } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_REGEX_PRESET,
  evaluateRegexPattern,
  type LabToolDefinition,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';

interface RegexTesterToolProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
}

export const RegexTesterTool: React.FC<RegexTesterToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();

  const [pattern, setPattern] = useState<string>(SAMPLE_REGEX_PRESET.pattern);
  const [flags, setFlags] = useState<string>(SAMPLE_REGEX_PRESET.flags);
  const [testText, setTestText] = useState<string>(SAMPLE_REGEX_PRESET.text);

  const evaluation = useMemo(
    () => evaluateRegexPattern(pattern, flags, testText),
    [pattern, flags, testText],
  );

  const handleLoadSample = () => {
    setPattern(SAMPLE_REGEX_PRESET.pattern);
    setFlags(SAMPLE_REGEX_PRESET.flags);
    setTestText(SAMPLE_REGEX_PRESET.text);
  };

  const handleClear = () => {
    setPattern('');
    setTestText('');
  };

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-3">
            <Input
              id="regex-pattern-input"
              label={isRtl ? 'قاعدة البحث (Pattern)' : 'Search Pattern'}
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              dir="ltr"
              placeholder="[A-Za-z0-9]+"
              className="font-mono-tabular text-xs"
            />
          </div>

          <Input
            id="regex-flags-input"
            label={isRtl ? 'خيارات البحث (Flags)' : 'Flags'}
            value={flags}
            onChange={(e) => setFlags(e.target.value)}
            dir="ltr"
            placeholder="g, i, m"
            className="font-mono-tabular text-xs"
          />
        </div>

        <Textarea
          id="regex-test-text"
          label={isRtl ? 'النص التجريبي' : 'Sample Text'}
          rows={4}
          value={testText}
          onChange={(e) => setTestText(e.target.value)}
          placeholder={
            isRtl
              ? 'اكتب النص الذي تريد البحث داخله...'
              : 'Enter text to test your search pattern against...'
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={handleClear}>
            <span>{isRtl ? 'تفريغ الحقول' : 'Clear Fields'}</span>
          </Button>

          {evaluation.ok ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-accent-text)] tabular-nums-data">
              <SearchCode className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isRtl
                  ? `عدد المطابقات: ${evaluation.data.totalMatches}`
                  : `Matches found: ${evaluation.data.totalMatches}`}
              </span>
            </span>
          ) : null}
        </div>

        {!evaluation.ok ? (
          <ErrorAlert errors={[isRtl ? evaluation.errorAr : evaluation.errorEn]} />
        ) : (
          <div className="space-y-4 pt-3 border-t border-[var(--ydc-border)]">
            {/* Highlighted Preview */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--ydc-text)] text-start">
                {isRtl ? 'تظليل النتائج داخل النص' : 'Highlighted Matches'}
              </p>
              <div className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5 text-sm leading-loose text-[var(--ydc-text-secondary)] text-start break-words">
                {evaluation.data.segments.length === 0 ? (
                  <span className="text-xs text-[var(--ydc-text-muted)]">
                    {isRtl ? 'أدخل نصاً تجريبياً لعرض التظليل.' : 'Enter text to preview highlights.'}
                  </span>
                ) : (
                  evaluation.data.segments.map((segment, index) =>
                    segment.matched ? (
                      <mark
                        key={index}
                        className="rounded px-1 py-0.5 bg-[var(--ydc-accent-soft)] text-[var(--ydc-text)] border border-[var(--ydc-border-strong)] font-semibold"
                      >
                        {segment.text}
                      </mark>
                    ) : (
                      <React.Fragment key={index}>{segment.text}</React.Fragment>
                    ),
                  )
                )}
              </div>
            </div>

            {/* Match List */}
            {evaluation.data.matches.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[var(--ydc-text)] text-start">
                  {isRtl ? 'قائمة الكلمات المطابقة' : 'Extracted Matches'}
                </p>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {evaluation.data.matches.map((item, idx) => (
                    <span
                      key={`${item.index}-${idx}`}
                      className="rounded-lg bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] px-2.5 py-1 text-xs font-mono-tabular text-[var(--ydc-text)]"
                    >
                      {item.value}
                      <span className="ms-1.5 text-[10px] text-[var(--ydc-text-muted)]">
                        #{item.index}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </ToolShell>
  );
};
