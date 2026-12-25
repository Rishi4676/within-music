import React from 'react';

interface WithinLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 28, text: 'text-lg', gap: 'gap-2' },
  md: { icon: 36, text: 'text-xl', gap: 'gap-2.5' },
  lg: { icon: 56, text: 'text-3xl', gap: 'gap-3.5' },
};

export const WithinLogo: React.FC<WithinLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  className = '',
}) => {
  const s = SIZE_MAP[size];
  const uid = React.useId().replace(/:/g, '');
  const gradId = `within-w-${uid}`;
  const glowId = `within-glow-${uid}`;

  return (
    <div className={`inline-flex items-center ${s.gap} ${className}`}>
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 128 128"
        fill="none"
        className="shrink-0 drop-shadow-[0_0_16px_rgba(139,92,246,0.45)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="16" y1="16" x2="112" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="52%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="128" height="128" rx="30" fill="#08080C" />
        <rect
          x="3"
          y="3"
          width="122"
          height="122"
          rx="27"
          stroke={`url(#${gradId})`}
          strokeOpacity="0.45"
          strokeWidth="2.5"
        />
        <path
          d="M25 36 L43 92 L64 48 L85 92 L103 36"
          stroke={`url(#${gradId})`}
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${glowId})`}
        />
        <circle cx="64" cy="34" r="5.5" fill="#A78BFA" />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-display font-bold tracking-[0.14em] text-white ${s.text}`}
          >
            WITHIN
          </span>
          {showTagline && (
            <span className="mt-1 text-[11px] font-medium tracking-wide text-violet-highlight/80">
              Every sound. Right within reach.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
