import React from 'react';

interface BrandMarkProps {
  readonly size?: 'sm' | 'md' | 'lg';
  readonly className?: string;
}

const MARK_SIZES = {
  sm: 'w-9 h-9',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
} as const;

/**
 * Custom geometric emblem for Yemen Devs:
 * Combines a Yemeni architectural keystone apex with developer chevron brackets forming a crisp 'Y' monogram.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', className = '' }) => {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-[#8f94fb] via-[#6d74f7] to-[#38bdf8] border border-white/25 text-white shadow-md shadow-indigo-500/25 shrink-0 select-none ${MARK_SIZES[size]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[68%] h-[68%]"
      >
        <path d="M20 5L24.8 10.5H15.2L20 5Z" fill="rgba(255,255,255,0.9)" />
        <path
          d="M10.5 14.5L20 24.5L29.5 14.5"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 24.5V34.5"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="20" cy="34.5" r="2" fill="#E0F2FE" />
      </svg>
    </span>
  );
};

interface BrandLockupProps {
  readonly size?: 'sm' | 'md' | 'lg';
  readonly showSubtitle?: boolean;
  readonly collapsed?: boolean;
}

export const BrandLockup: React.FC<BrandLockupProps> = ({
  size = 'md',
  showSubtitle = true,
  collapsed = false,
}) => {
  return (
    <div className="inline-flex items-center gap-2.5 min-w-0">
      <BrandMark size={size} />
      {!collapsed ? (
        <div className="min-w-0 text-start">
          <p
            dir="ltr"
            className="ydc-font-display font-extrabold text-[15px] tracking-tight text-[var(--ydc-text)] leading-tight whitespace-nowrap truncate"
          >
            Yemen <span className="text-[var(--ydc-accent-text)]">Devs</span>
          </p>
          {showSubtitle ? (
            <p className="text-[11px] font-medium text-[var(--ydc-text-muted)] leading-tight whitespace-nowrap truncate mt-0.5">
              ملتقى مبرمجي اليمن
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
