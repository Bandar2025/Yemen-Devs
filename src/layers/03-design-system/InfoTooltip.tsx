import React, { useEffect, useId, useRef, useState } from 'react';
import { Info } from 'lucide-react';

export interface InfoTooltipProps {
  readonly content?: string;
  readonly text?: string;
  readonly label?: string;
  readonly placement?: 'top' | 'bottom';
  readonly className?: string;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  content,
  text,
  label = 'توضيح الأداة',
  placement = 'top',
  className = '',
}) => {
  const message = (content ?? text ?? '').trim();
  const [open, setOpen] = useState(false);
  const [shiftX, setShiftX] = useState(0);
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const bubbleRef = useRef<HTMLSpanElement | null>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) {
      setShiftX(0);
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    const updateViewportBounds = () => {
      const bubble = bubbleRef.current;
      if (!bubble) return;
      const rect = bubble.getBoundingClientRect();
      const margin = 12;
      if (rect.left < margin) {
        setShiftX(margin - rect.left);
      } else if (rect.right > window.innerWidth - margin) {
        setShiftX(window.innerWidth - margin - rect.right);
      }
    };

    const rafId = window.requestAnimationFrame(updateViewportBounds);
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updateViewportBounds);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updateViewportBounds);
    };
  }, [open]);

  if (!message) {
    return null;
  }

  const positionClass =
    placement === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2';

  return (
    <span
      ref={containerRef}
      className={`relative inline-flex items-center align-middle ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onFocus={() => setOpen(true)}
        onBlur={(event) => {
          if (
            !event.relatedTarget ||
            !containerRef.current?.contains(event.relatedTarget as Node)
          ) {
            setOpen(false);
          }
        }}
        className="relative inline-flex items-center justify-center w-6 h-6 rounded-full ydc-glass-control text-[var(--ydc-accent-text)] hover:border-[var(--ydc-border-strong)] hover:shadow-[var(--ydc-glow-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ydc-accent)] transition-[border-color,box-shadow,transform,color] duration-150 cursor-pointer before:content-[''] before:absolute before:-inset-1.5"
      >
        <Info className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {open ? (
        <span
          ref={bubbleRef}
          id={tooltipId}
          role="tooltip"
          style={shiftX !== 0 ? { transform: `translateX(${shiftX}px)` } : undefined}
          className={`ydc-elevated-surface absolute z-50 ${positionClass} start-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ydc-text)] text-start pointer-events-none select-none`}
        >
          <span className="block font-medium text-[var(--ydc-text)]">{message}</span>
        </span>
      ) : null}
    </span>
  );
};
