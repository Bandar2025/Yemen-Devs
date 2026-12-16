import { useCallback, useRef } from 'react';
import type React from 'react';

function canTilt3D(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function resetCardTiltStyle(el: HTMLElement | null): void {
  if (!el) return;
  el.style.removeProperty('--ydc-rx');
  el.style.removeProperty('--ydc-ry');
  el.style.removeProperty('--ydc-gx');
  el.style.removeProperty('--ydc-gy');
  el.style.removeProperty('--ydc-tz');
}

export function applyCardTiltStyle(
  el: HTMLElement,
  clientX: number,
  clientY: number,
  maxTiltDeg = 4,
): void {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

  const rotateY = (nx - 0.5) * (maxTiltDeg * 2);
  const rotateX = (0.5 - ny) * (maxTiltDeg * 2);

  el.style.setProperty('--ydc-rx', `${rotateX.toFixed(2)}deg`);
  el.style.setProperty('--ydc-ry', `${rotateY.toFixed(2)}deg`);
  el.style.setProperty('--ydc-gx', `${(nx * 100).toFixed(1)}%`);
  el.style.setProperty('--ydc-gy', `${(ny * 100).toFixed(1)}%`);
  el.style.setProperty('--ydc-tz', '-4px');
}

export function usePointerTilt3D<T extends HTMLElement = HTMLElement>(
  enabled = true,
  maxTiltDeg = 4,
): {
  readonly onPointerMove: React.PointerEventHandler<T>;
  readonly onPointerLeave: React.PointerEventHandler<T>;
} {
  const rafRef = useRef<number | null>(null);

  const onPointerMove = useCallback<React.PointerEventHandler<T>>(
    (event) => {
      if (!enabled || event.pointerType !== 'mouse' || !canTilt3D()) return;
      const target = event.currentTarget;
      const clientX = event.clientX;
      const clientY = event.clientY;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        applyCardTiltStyle(target, clientX, clientY, maxTiltDeg);
      });
    },
    [enabled, maxTiltDeg],
  );

  const onPointerLeave = useCallback<React.PointerEventHandler<T>>((event) => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    resetCardTiltStyle(event.currentTarget);
  }, []);

  return { onPointerMove, onPointerLeave };
}
