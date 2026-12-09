import React, { useId } from 'react';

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
 * Yemen Devs — TechAtlas Hexagon Calligraphy Emblem:
 * Deep Obsidian Navy (#060a16 / #0e162b) hexagon core framed by luminous
 * TechAtlas Cyan-Teal (#2dd4bf / #14b8a6) & Warm Amber-Gold (#fbbf24 / #d97706) rim.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const hexRimGradId = `ydcHexRim-${uid}`;
  const hexCoreGradId = `ydcHexCore-${uid}`;
  const strokeTealId = `ydcStrokeTeal-${uid}`;
  const goldAccentId = `ydcGoldAccent-${uid}`;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none drop-shadow-[0_6px_16px_rgba(20,184,166,0.34)] ${MARK_SIZES[size]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id={hexRimGradId} x1="5" y1="3" x2="43" y2="45" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="48%" stopColor="#14b8a6" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
          <linearGradient id={hexCoreGradId} x1="7" y1="5" x2="41" y2="43" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#101933" />
            <stop offset="55%" stopColor="#090f22" />
            <stop offset="100%" stopColor="#060a16" />
          </linearGradient>
          <linearGradient id={strokeTealId} x1="12" y1="14" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#99f6e4" />
            <stop offset="55%" stopColor="#2dd4bf" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
          <linearGradient id={goldAccentId} x1="18" y1="9" x2="30" y2="17" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        {/* Outer Chamfered Hexagon */}
        <path
          d="M24 2.5L42.5 13.2V34.8L24 45.5L5.5 34.8V13.2L24 2.5Z"
          fill={`url(#${hexCoreGradId})`}
          stroke={`url(#${hexRimGradId})`}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />

        {/* Subtle Inner Hexagonal Blueprint Trace */}
        <path
          d="M24 6.2L39.2 15V33L24 41.8L8.8 33V15L24 6.2Z"
          stroke="rgba(45, 212, 191, 0.28)"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Yemeni Architectural Keystone Apex (Warm Gold Calligraphy Crown) */}
        <path
          d="M24 9.5L28.8 14.3L24 16.4L19.2 14.3L24 9.5Z"
          fill={`url(#${goldAccentId})`}
        />

        {/* Kufic Calligraphic Bracket + 'Y / ي' Geometric Stem */}
        <path
          d="M14.5 18.5L24 27.5L33.5 18.5"
          stroke={`url(#${strokeTealId})`}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M24 27.5V35.2C24 36.6 25.1 37.5 26.8 37.5H30.5"
          stroke={`url(#${strokeTealId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Dual Calligraphic Nuqta (Arabic 'ي' Diacritic Nodes in Warm Gold & Bright Teal) */}
        <circle cx="21" cy="36.2" r="1.75" fill="#fbbf24" />
        <circle cx="15.2" cy="30.2" r="1.45" fill="#2dd4bf" opacity="0.9" />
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
            Yemen{' '}
            <span className="bg-gradient-to-r from-[#14b8a6] via-[#2dd4bf] to-[#f59e0b] bg-clip-text text-transparent">
              Devs
            </span>
          </p>
          {showSubtitle ? (
            <p className="text-[11px] font-medium text-[var(--ydc-text-muted)] leading-tight whitespace-nowrap truncate mt-0.5">
              أطلس المطورين اليمنيين
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
