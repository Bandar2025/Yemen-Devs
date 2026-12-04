import React, { useMemo, useState } from 'react';
import { Bot, Sparkles } from 'lucide-react';
import { Button, ErrorAlert, SegmentedTabs, Textarea } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_AI_STUDIO_CODE,
  runLocalAiCodeAnalysis,
  type AiLabMode,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { CopyActionButton, ReadonlyOutputBox, type LabToolProps } from './ToolWorkbenchPrimitives';

export const AiCodeStudioTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [mode, setMode] = useState<AiLabMode>('review');
  const [input, setInput] = useState(SAMPLE_AI_STUDIO_CODE);
  const [serverReply, setServerReply] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);
  const [isCallingAi, setIsCallingAi] = useState(false);

  const localResult = useMemo(() => runLocalAiCodeAnalysis(input, mode), [input, mode]);

  const handleRunServerCheck = async () => {
    if (!localResult.ok || isCallingAi) return;
    setIsCallingAi(true);
    setServerError(null);
    try {
      const res = await fetch('/api/ai/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: localResult.data.serverPrompt }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { reply?: string }; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'AI service unavailable');
      }
      setServerReply(json.data?.reply ?? '');
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'تعذر الاتصال بخدمة الذكاء الاصطناعي حالياً — التحليل المحلي متاح أعلاه.'
            : 'Unable to reach AI Gateway right now; instant local heuristics remain ready above.',
      );
    } finally {
      setIsCallingAi(false);
    }
  };

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setInput(
          mode === 'prompt'
            ? 'تصميم نظام مهام متعاون يدعم العمل دون إنترنت والمزامنة التلقائية'
            : SAMPLE_AI_STUDIO_CODE,
        );
        setServerError(null);
      }}
    >
      <div className="space-y-4">
        <SegmentedTabs<AiLabMode>
          ariaLabel={isRtl ? 'أوضاع استوديو الذكاء الاصطناعي' : 'AI Studio Mode'}
          value={mode}
          onChange={(next) => {
            setMode(next);
            if (next === 'prompt' && input === SAMPLE_AI_STUDIO_CODE) {
              setInput('تصميم نظام مهام متعاون يدعم العمل دون إنترنت والمزامنة التلقائية');
            } else if (next !== 'prompt' && !input.includes('fetchProjectTasks') && input.startsWith('تصميم نظام')) {
              setInput(SAMPLE_AI_STUDIO_CODE);
            }
          }}
          options={[
            { id: 'explain', label: isRtl ? 'شرح الكود' : 'Explain' },
            { id: 'review', label: isRtl ? 'مراجعة هندسية' : 'Review' },
            { id: 'tests', label: isRtl ? 'خطة اختبارات' : 'Tests' },
            { id: 'prompt', label: isRtl ? 'صياغة أمر ذكي' : 'Prompt Blueprint' },
          ]}
        />

        <Textarea
          id="ai-studio-in"
          label={mode === 'prompt' ? (isRtl ? 'وصف المهمة أو الفكرة' : 'Task / Idea') : isRtl ? 'الشيفرة البرمجية' : 'Source Code'}
          rows={7}
          dir={mode === 'prompt' ? (isRtl ? 'rtl' : 'ltr') : 'ltr'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="font-mono-tabular text-xs"
        />

        {!localResult.ok ? (
          <ErrorAlert errors={[isRtl ? localResult.errorAr : localResult.errorEn]} />
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--ydc-border-strong)] bg-[var(--ydc-accent-soft)] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--ydc-text)]">
                  <Sparkles className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                  <span>{isRtl ? localResult.data.summaryAr : localResult.data.summaryEn}</span>
                </div>
                <CopyActionButton
                  text={localResult.data.serverPrompt}
                  copyKey="ai-prompt"
                  labelAr="نسخ الأمر الجاهز"
                  labelEn="Copy Prompt"
                />
              </div>

              <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--ydc-text-secondary)] list-disc ps-5">
                {(isRtl ? localResult.data.bulletsAr : localResult.data.bulletsEn).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--ydc-text-muted)]">
                {isRtl
                  ? 'يعمل التحليل أعلاه فورياً في متصفحك، ويمكنك طلب استشارة أعمق عبر الخادم الذكي:'
                  : 'Local analysis runs instantaneously; optionally query the backend AI mentor:'}
              </p>
              <Button
                variant="primary"
                size="sm"
                className="ydc-cta-gradient"
                disabled={isCallingAi}
                onClick={() => void handleRunServerCheck()}
              >
                <Bot className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isCallingAi
                    ? isRtl
                      ? 'جاري استشارة الخادم...'
                      : 'Querying AI...'
                    : isRtl
                      ? 'اختبار عبر الخادم الذكي'
                      : 'Test via AI Gateway'}
                </span>
              </Button>
            </div>

            {serverError ? <ErrorAlert errors={[serverError]} onDismiss={() => setServerError(null)} /> : null}

            {serverReply ? (
              <ReadonlyOutputBox
                id="ai-server-reply"
                labelAr="استشارة الخادم الذكي"
                labelEn="AI Gateway Response"
                value={serverReply}
                dir={isRtl ? 'rtl' : 'ltr'}
                rows={9}
              />
            ) : null}
          </div>
        )}
      </div>
    </ToolShell>
  );
};
