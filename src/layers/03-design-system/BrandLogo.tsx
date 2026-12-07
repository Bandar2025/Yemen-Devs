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
 * Yemen Devs Hexagon Calligraphy Emblem:
 * Modern chamfered hexagon developer badge blending an architectural Yemeni keystone apex
 * in Gold (#d97706 / #f59e0b) with a Kufic-inspired Arabic calligraphic 'Y / ي' code bracket
 * in TechAtlas Teal (#14b8a6 / #2dd4bf) over an Obsidian Navy (#0b1020) core.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const hexRimGradId = `ydcHexRim-${uid}`;
  const hexCoreGradId = `ydcHexCore-${uid}`;
  const strokeTealId = `ydcStrokeTeal-${uid}`;
  const goldAccentId = `ydcGoldAccent-${uid}`;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none drop-shadow-[0_6px_14px_rgba(20,184,166,0.28)] ${MARK_SIZES[size]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id={hexRimGradId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2dd4bf" />
            <stop offset="55%" stopColor="#14b8a6" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id={hexCoreGradId} x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#141b2d" />
            <stop offset="100%" stopColor="#0b1020" />
          </linearGradient>
          <linearGradient id={strokeTealId} x1="12" y1="14" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#99f6e4" />
            <stop offset="60%" stopColor="#2dd4bf" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
          <linearGradient id={goldAccentId} x1="18" y1="9" x2="30" y2="17" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        {/* Outer Chamfered Hexagon */}
        <path
          d="M24 2.5L42.5 13.2V34.8L24 45.5L5.5 34.8V13.2L24 2.5Z"
          fill={`url(#${hexCoreGradId})`}
          stroke={`url(#${hexRimGradId})`}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Subtle Inner Hexagonal Blueprint Trace */}
        <path
          d="M24 6.2L39.2 15V33L24 41.8L8.8 33V15L24 6.2Z"
          stroke="rgba(45, 212, 191, 0.22)"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Yemeni Architectural Keystone Apex (Gold Calligraphy Crown) */}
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

        {/* Dual Calligraphic Nuqta (Arabic 'ي' Diacritic Nodes in Gold & Teal) */}
        <circle cx="21" cy="36.2" r="1.7" fill="#f59e0b" />
        <circle cx="15.2" cy="30.2" r="1.4" fill="#2dd4bf" opacity="0.85" />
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
