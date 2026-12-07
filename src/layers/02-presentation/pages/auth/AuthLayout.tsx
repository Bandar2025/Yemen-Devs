import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { BrandLockup, Card } from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';

export interface AuthLayoutProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly headerBadge?: React.ReactNode;
  readonly onNavigatePath?: (path: string) => void;
  readonly maxWidth?: 'sm' | 'md';
  readonly footerSwitch?: React.ReactNode;
  readonly showTrustStrip?: boolean;
  readonly children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  subtitle,
  headerBadge,
  onNavigatePath,
  maxWidth = 'sm',
  footerSwitch,
  showTrustStrip = true,
  children,
}) => {
  const { isRtl } = useCommunityState();
  const shouldReduceMotion = useReducedMotion();
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const widthClass = maxWidth === 'md' ? 'max-w-[480px]' : 'max-w-[460px]';

  return (
    <div className="relative min-h-[calc(100vh-11rem)] flex flex-col justify-center py-6 sm:py-10 px-3 sm:px-4">
      {/* Centralized TechAtlas Teal (#14b8a6) & Gold (#d97706) Ambient Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden -z-10"
        aria-hidden="true"
      >
        <div className="absolute top-6 inset-x-0 mx-auto w-[560px] max-w-full h-[280px] rounded-full bg-gradient-to-l from-[#14b8a6]/14 via-[#0ea5e9]/6 to-[#d97706]/12 blur-3xl opacity-85 dark:opacity-100" />
        <div
          className="absolute inset-x-0 top-0 h-72 opacity-[0.045] dark:opacity-[0.06]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      <motion.div
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className={`w-full ${widthClass} mx-auto`}
      >
        <Card
          padded={false}
          className="relative overflow-hidden border border-[var(--ydc-card-border)] bg-[var(--ydc-card-bg)] shadow-[var(--ydc-elevated-shadow)] rounded-3xl"
        >
          {/* Signature TechAtlas Teal -> Gold Architectural Top Line */}
          <div
            className="h-1 w-full bg-gradient-to-l from-[#14b8a6] via-[#2dd4bf] to-[#d97706]"
            aria-hidden="true"
          />

          {/* Subtle Inner Corner Ambient Glow */}
          <div
            className="absolute -top-16 -end-16 w-64 h-64 bg-gradient-to-bl from-[#14b8a6]/16 via-[#d97706]/10 to-transparent rounded-full blur-3xl pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 p-6 sm:p-8 space-y-6">
            {/* Consistent Brand Header */}
            <div className="flex items-center justify-between gap-3">
              <BrandLockup size="md" showSubtitle={false} />
              {onNavigatePath ? (
                <button
                  type="button"
                  onClick={() => onNavigatePath('/')}
                  className="min-h-[36px] px-2.5 rounded-xl ydc-glass-control inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] hover:border-[var(--ydc-border-strong)] cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#14b8a6]"
                  aria-label={isRtl ? 'العودة للرئيسية' : 'Back to Home'}
                >
                  <BackIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isRtl ? 'الرئيسية' : 'Home'}</span>
                </button>
              ) : null}
            </div>

            {/* Optional Contextual Title Header */}
            {title || subtitle || headerBadge ? (
              <div className="space-y-1.5 text-start">
                {headerBadge ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f766e] dark:text-[#5eead4]">
                    {headerBadge}
                  </div>
                ) : null}
                {title ? (
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--ydc-text)] tracking-tight leading-snug">
                    {title}
                  </h1>
                ) : null}
                {subtitle ? (
                  <p className="text-xs sm:text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
                    {subtitle}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Auth Page Body */}
            {children}

            {/* Unified Footer Switch & Zero-Pill Security Strip */}
            {footerSwitch || showTrustStrip ? (
              <div className="pt-4 border-t border-[var(--ydc-border)] space-y-3 text-center">
                {footerSwitch ? (
                  <div className="text-xs text-[var(--ydc-text-secondary)]">{footerSwitch}</div>
                ) : null}
                {showTrustStrip ? (
                  <p className="text-[11px] text-[var(--ydc-text-muted)] flex flex-wrap items-center justify-center gap-1.5">
                    <span>{isRtl ? 'جلسات مشفرة' : 'Encrypted sessions'}</span>
                    <span className="text-[#14b8a6]" aria-hidden="true">·</span>
                    <span>{isRtl ? 'حماية RLS' : 'Row-level security'}</span>
                    <span className="text-[#d97706]" aria-hidden="true">·</span>
                    <span>{isRtl ? 'تطوير اليمن' : 'Yemen Devs'}</span>
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </Card>
      </motion.div>
    </div>
  );
};
