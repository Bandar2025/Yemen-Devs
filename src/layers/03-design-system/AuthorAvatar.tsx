import React from 'react';

interface AuthorAvatarProps {
  readonly name: string;
  readonly size?: 'sm' | 'md' | 'lg';
  readonly accent?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SIZE_MAP = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-xs',
  lg: 'w-14 h-14 text-base',
} as const;

export const AuthorAvatar: React.FC<AuthorAvatarProps> = ({
  name,
  size = 'md',
  accent = false,
}) => {
  const initials = getInitials(name);

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-xl font-semibold shrink-0 select-none border ${
        SIZE_MAP[size]
      } ${
        accent
          ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent'
          : 'bg-[var(--ydc-surface-muted)] text-[var(--ydc-text)] border-[var(--ydc-border)]'
      }`}
    >
      {initials}
    </span>
  );
};
