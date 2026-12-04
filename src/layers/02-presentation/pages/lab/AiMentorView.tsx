import React, { useState } from 'react';
import { Bot, Check, Copy, Lightbulb, Send, Sparkles } from 'lucide-react';
import { Button, Card, ErrorAlert, Input } from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';
import type { AiMentorMessage } from '../../../08-domain';

const STARTER_PROMPTS = [
  'كيف أصمم سياسات Row Level Security (RLS) في PostgreSQL لحماية بيانات المستخدمين؟',
  'ما هي أفضل معمارية لبناء تطبيقات الويب للاتصال المتقطع (Offline-First)؟',
  'كيف أطبق حدود طبقات معمارية الـ 14-Layers في TypeScript بدون تسرب استيرادات؟',
  'كيف أمنع استعلامات N+1 في قواعد البيانات وأحسن أداء الفهارس؟',
];

export const AiMentorView: React.FC = () => {
  const { isRtl } = useCommunityState();

  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mentorError, setMentorError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [messages, setMessages] = useState<readonly AiMentorMessage[]>([
    {
      id: 'mentor-welcome',
      role: 'assistant',
      content: `أهلاً بك يا زميلي المهندس في **المرشد الذكي لمنصة Yemen Devs** 🇾🇪\n\nأنا هنا لمساعدتك في:\n- مراجعة التصاميم المعمارية وأنماط الأنظمة (Clean Architecture).\n- أمان قواعد بيانات PostgreSQL وسياسات الـ RLS وحسابات المستخدمين.\n- بناء تطبيقات Offline-First وPWA التي تراعي ضعف الاتصال بالإنترنت.\n- حل أخطاء المترجم وهندسة الأكواد في TypeScript وPython وGo.\n\nاختر أحد الأسئلة المقترحة أدناه أو اكتب سؤالك الهندسي مباشرة:`,
      timestampIso: new Date().toISOString(),
    },
  ]);

  const copyResponse = (text: string, index: number) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 2000);
    });
  };

  const handleSendPrompt = async (promptToSend?: string) => {
    const text = (promptToSend ?? inputPrompt).trim();
    if (!text || isLoading) return;

    const userMessage: AiMentorMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestampIso: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputPrompt('');
    setMentorError(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text }),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'تعذر الحصول على استشارة في الوقت الحالي');
      }

      const assistantMessage: AiMentorMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: json.data?.reply || 'تم استلام الاستشارة بنجاح.',
        timestampIso: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setMentorError(
        err instanceof Error ? err.message : 'تعذر الاتصال بالخادم. يرجى المحاولة لاحقًا.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[var(--ydc-accent-text)]" />
          <h3 className="text-lg sm:text-xl font-bold text-[var(--ydc-text)]">
            {isRtl ? 'المرشد التقني والمعماري الذكي' : 'Technical Architecture AI Mentor'}
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-[var(--ydc-text-secondary)]">
          {isRtl
            ? 'استشارات متخصصة في هندسة النظم البرمجية، أمان PostgreSQL، ومعمارية الويب للاتصال الضعيف.'
            : 'Specialized architectural guidance for software design, PostgreSQL security, and resilient web.'}
        </p>
      </div>

      {/* Starter Prompts */}
      <div className="flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSendPrompt(prompt)}
            disabled={isLoading}
            className="text-xs px-3 py-1.5 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] hover:bg-[var(--ydc-surface-hover)] text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] text-start cursor-pointer transition-colors max-w-md inline-flex items-center gap-1.5"
          >
            <Lightbulb className="w-3.5 h-3.5 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
            <span className="truncate">{prompt}</span>
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <Card className="space-y-4 min-h-[420px] max-h-[640px] overflow-y-auto flex flex-col justify-between">
        <div className="space-y-4 flex-1">
          {messages.map((msg, i) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser ? (
                  <div className="w-8 h-8 rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                ) : null}

                <div
                  className={`max-w-[85%] sm:max-w-xl rounded-2xl p-4 text-xs sm:text-[13.5px] leading-relaxed ${
                    isUser
                      ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)]'
                      : 'bg-[var(--ydc-surface-muted)] text-[var(--ydc-text)] border border-[var(--ydc-border)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-1 text-[11px] opacity-75">
                    <span>{isUser ? (isRtl ? 'أنت' : 'You') : isRtl ? 'المرشد التقني' : 'Mentor'}</span>
                    {!isUser ? (
                      <button
                        type="button"
                        onClick={() => copyResponse(msg.content, i)}
                        className="hover:opacity-100 inline-flex items-center gap-1 cursor-pointer"
                        title={isRtl ? 'نسخ الإجابة' : 'Copy answer'}
                      >
                        {copiedIndex === i ? (
                          <Check className="w-3 h-3 text-[var(--ydc-success-text)]" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        )}
                      </button>
                    ) : null}
                  </div>

                  <div className="whitespace-pre-wrap font-sans space-y-2">
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          })}

          {isLoading ? (
            <div className="flex gap-3 items-center text-xs text-[var(--ydc-text-muted)] animate-pulse">
              <div className="w-8 h-8 rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <p>{isRtl ? 'جاري إعداد الاستشارة المعمارية بدقة...' : 'Thinking through architectural best practices...'}</p>
            </div>
          ) : null}
          {mentorError ? (
            <ErrorAlert errors={[mentorError]} onDismiss={() => setMentorError(null)} />
          ) : null}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendPrompt();
          }}
          className="pt-3 border-t border-[var(--ydc-border)] flex items-center gap-2"
        >
          <Input
            id="mentor-input"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder={
              isRtl
                ? 'اطرح سؤالاً عن أمان قواعد البيانات، معمارية الويب، أو مراجعة كود...'
                : 'Ask about database architecture, TypeScript, or offline-first patterns...'
            }
            disabled={isLoading}
          />
          <Button type="submit" variant="primary" size="md" disabled={isLoading || !inputPrompt.trim()}>
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{isRtl ? 'إرسال' : 'Send'}</span>
          </Button>
        </form>
      </Card>
    </div>
  );
};
