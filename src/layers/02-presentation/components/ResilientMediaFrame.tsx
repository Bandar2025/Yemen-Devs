import React, { useState } from 'react';
import { Layers } from 'lucide-react';

interface ResilientMediaFrameProps {
  readonly src: string;
  readonly alt: string;
  readonly aspectClass?: string;
  readonly className?: string;
  readonly overlay?: React.ReactNode;
  readonly priority?: boolean;
}

export const ResilientMediaFrame: React.FC<ResilientMediaFrameProps> = ({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  overlay,
  priority = false,
}) => {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[var(--ydc-border)] ydc-media-fallback shadow-[0_14px_28px_-14px_rgba(2,6,20,0.45)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:[transform:perspective(900px)_translateZ(14px)_scale(1.015)] ${aspectClass} ${className}`}
    >
      {!hasError ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.035]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="h-full w-full flex items-center justify-center relative"
        >
          <svg
            className="absolute inset-0 w-full h-full opacity-25"
            viewBox="0 0 320 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M0 40H320M0 100H320M0 160H320" stroke="#14b8a6" strokeWidth="0.75" />
            <path d="M64 0V200M160 0V200M256 0V200" stroke="#d97706" strokeWidth="0.75" />
          </svg>
          <div className="relative z-10 w-12 h-12 rounded-2xl border border-teal-400/35 bg-[#0b1020]/80 flex items-center justify-center text-teal-300">
            <Layers className="w-6 h-6" aria-hidden="true" />
          </div>
        </div>
      )}

      {overlay ? (
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b14]/88 via-[#070b14]/25 to-transparent flex items-end p-4">
          {overlay}
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070b14]/45 via-transparent to-transparent"
        />
      )}
    </div>
  );
};

