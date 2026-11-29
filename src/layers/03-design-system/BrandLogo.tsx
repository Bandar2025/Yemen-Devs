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
      className={`inline-flex items-center justify-center rounded-xl bg-[#0F1D42] dark:bg-[#132450] border border-[#1E3368] shadow-xs shrink-0 select-none ${MARK_SIZES[size]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[70%] h-[70%]"
      >
        {/* Architectural heritage keystone apex */}
        <path d="M20 4.5L25.5 10.5H14.5L20 4.5Z" fill="#F59E0B" />
        {/* Developer chevron forming the Y arms */}
        <path
          d="M10.5 14L20 24L29.5 14"
          stroke="#2DD4BF"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Monogram stem + subtle code node */}
        <path
          d="M20 24V34.5"
          stroke="#2DD4BF"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="20" cy="34.5" r="2" fill="#F8FAFC" />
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
