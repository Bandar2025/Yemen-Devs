import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface LaunchScreenProps {
  readonly open: boolean;
  readonly isRtl?: boolean;
  readonly onFinish: () => void;
}

const STATUS_STEPS_AR = [
  'جارٍ الاتصال بنواة Yemen Devs...',
  'تهيئة ساحة المشاريع والمجتمع...',
  'تحضير مختبر المطور والأدوات التفاعلية...',
  'منصة Yemen Devs جاهزة',
] as const;

const STATUS_STEPS_EN = [
  'Connecting to Yemen Devs core...',
  'Preparing community & projects workspace...',
  'Warming up Developer Lab & interactive tools...',
  'Yemen Devs is ready',
] as const;

export const LaunchScreen: React.FC<LaunchScreenProps> = ({
  open,
  isRtl = true,
  onFinish,
}) => {
  const [progress, setProgress] = useState(12);
  const [stepIndex, setStepIndex] = useState(0);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onFinishRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setProgress(100);
      setStepIndex(3);
      const quickTimer = window.setTimeout(() => {
        onFinishRef.current();
      }, 280);
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.clearTimeout(quickTimer);
      };
    }

    let current = 12;
    let closeTimer: number | null = null;
    const intervalId = window.setInterval(() => {
      current = Math.min(100, current + 3);
      setProgress(current);

      if (current >= 32 && current < 64) {
        setStepIndex(1);
      } else if (current >= 64 && current < 92) {
        setStepIndex(2);
      } else if (current >= 92) {
        setStepIndex(3);
      }

      if (current >= 100) {
        window.clearInterval(intervalId);
        closeTimer = window.setTimeout(() => {
          onFinishRef.current();
        }, 280);
      }
    }, 36);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.clearInterval(intervalId);
      if (closeTimer !== null) {
        window.clearTimeout(closeTimer);
      }
    };
  }, [open]);

  const statusText = (isRtl ? STATUS_STEPS_AR : STATUS_STEPS_EN)[stepIndex];

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.025 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="tech-loading-screen fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden text-slate-50 px-6"
          role="dialog"
          aria-modal="true"
          aria-label={isRtl ? 'جارٍ تهيئة منصة Yemen Devs' : 'Initializing Yemen Devs'}
        >
          <button
            type="button"
            onClick={onFinish}
            className="absolute top-5 end-5 z-20 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/75 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-teal-400/70 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRtl ? 'تخطي' : 'Skip'}</span>
          </button>

          <div className="loading-grid" aria-hidden="true" />
          <div className="loading-horizon" aria-hidden="true">
            <span />
          </div>

          <div className="loading-orb mb-6 relative z-10" aria-hidden="true">
            <div className="loading-orb-core">
              <span className="text-[11px] font-black tracking-[0.12em] text-white whitespace-nowrap">
                YEMEN DEVS
              </span>
            </div>
            <div className="loading-earth">
              <div className="earth-atmosphere" />
              <div className="earth-grid-horizontal" />
              <div className="earth-grid-vertical" />
              <div className="earth-land land-one" />
              <div className="earth-land land-two" />
              <div className="earth-land land-three" />
              <div className="earth-light earth-light-one" />
              <div className="earth-light earth-light-two" />
              <div className="earth-light earth-light-three" />
              <div className="earth-node node-one" />
              <div className="earth-node node-two" />
              <div className="earth-node node-three" />
            </div>
            <span className="loading-ring ring-one" />
            <span className="loading-ring ring-two" />
            <span className="loading-ring ring-three" />
            <span className="loading-satellite satellite-one" />
            <span className="loading-satellite satellite-two" />
            <span className="data-arc arc-one" />
            <span className="data-arc arc-two" />
            <span className="data-arc arc-three" />
          </div>

          <div className="relative z-10 text-center">
            <div
              className="mb-2 flex items-center justify-center gap-2.5 font-mono text-[11px] tracking-[0.16em] text-teal-300"
              dir="ltr"
            >
              <span className="h-px w-6 bg-gradient-to-r from-transparent to-teal-400" />
              <span>YEMEN DEVS · COMMUNITY</span>
              <span className="h-px w-6 bg-gradient-to-l from-transparent to-amber-400" />
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              {isRtl ? 'مرحباً بك في ' : 'Welcome to '}
              <span
                className="bg-gradient-to-r from-[#2dd4bf] via-[#14b8a6] to-[#f59e0b] bg-clip-text text-transparent"
                dir="ltr"
              >
                Yemen Devs
              </span>
            </h2>
            <p className="mt-2 min-h-6 text-sm text-slate-400">{statusText}</p>
          </div>

          <div className="relative z-10 mt-6 w-full max-w-sm" dir="ltr">
            <div className="mb-2 flex justify-between text-xs text-slate-400" dir={isRtl ? 'rtl' : 'ltr'}>
              <span>{isRtl ? 'جارٍ تهيئة المنصة' : 'Initializing workspace'}</span>
              <strong className="font-mono tabular-nums text-teal-300">{progress}%</strong>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full border border-slate-700/50 bg-slate-900/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-500 via-cyan-400 to-amber-400 shadow-[0_0_14px_rgba(20,184,166,0.55)] transition-all duration-100"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="absolute bottom-5 end-6 z-10 hidden sm:block">
            <div
              className="flex flex-col font-mono text-[10px] leading-relaxed tracking-wider text-slate-400/55"
              dir="ltr"
            >
              <span>YEMEN-DEVS://COMMUNITY/SYNC</span>
              <span>DEVELOPER LAB READY</span>
              <span>INDEXING: {progress}%</span>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
