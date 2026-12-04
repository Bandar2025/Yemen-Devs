import React from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { Button, Card, InfoTooltip } from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';
import type { LabToolDefinition } from '../../../08-domain';

interface ToolShellProps {
  readonly tool: LabToolDefinition;
  readonly icon: React.ReactNode;
  readonly onBack: () => void;
  readonly onLoadSample: () => void;
  readonly sampleButtonLabel?: string;
  readonly children: React.ReactNode;
}

export const ToolShell: React.FC<ToolShellProps> = ({
  tool,
  icon,
  onBack,
  onLoadSample,
  sampleButtonLabel,
  children,
}) => {
  const { isRtl } = useCommunityState();
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div className="space-y-4 ydc-route-enter">
      {/* Top Toolbar: Back & Try Sample */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={onBack}
          aria-label={isRtl ? 'العودة إلى قائمة الأدوات' : 'Back to Developer Lab'}
        >
          <BackArrow className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{isRtl ? 'العودة للمختبر' : 'Back to Lab'}</span>
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={onLoadSample}
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{sampleButtonLabel ?? (isRtl ? 'تجربة مثال جاهز' : 'Try Sample')}</span>
        </Button>
      </div>

      {/* Main Glass Container */}
      <Card variant="default" className="space-y-5">
        <div className="space-y-3 pb-4 border-b border-[var(--ydc-border)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl ydc-glass-control border border-[var(--ydc-border-strong)] flex items-center justify-center text-[var(--ydc-accent-text)] shrink-0">
                {icon}
              </div>

              <div className="min-w-0 space-y-1 text-start">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="ydc-section-title text-start">
                    {isRtl ? tool.nameAr : tool.nameEn}
                  </h2>
                  <InfoTooltip
                    content={isRtl ? tool.tooltipAr : tool.tooltipEn}
                    label={isRtl ? `توضيح: ${tool.nameAr}` : `Info: ${tool.nameEn}`}
                  />
                </div>
                <p className="text-xs text-[var(--ydc-text-muted)] text-start">
                  <span>{isRtl ? tool.nameEn : tool.nameAr}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{isRtl ? tool.categoryAr : tool.categoryEn}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{isRtl ? 'يعمل محلياً في المتصفح' : 'Runs locally in browser'}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Beginner-friendly usage guide */}
          <div className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed text-[var(--ydc-text-secondary)] text-start">
            <span className="font-semibold text-[var(--ydc-text)] me-1.5">
              {isRtl ? 'كيف تعمل الأداة؟' : 'How it works:'}
            </span>
            <span>{isRtl ? tool.usageGuideAr : tool.usageGuideEn}</span>
          </div>
        </div>

        {/* Tool Interactive Body */}
        <div>{children}</div>
      </Card>
    </div>
  );
};
