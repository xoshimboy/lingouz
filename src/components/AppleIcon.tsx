import React, { useId } from 'react';

interface AppleIconProps {
  symbol: string;
  className?: string;
}

const SUPPORTED_SYMBOLS = new Set([
  '🔥',
  '⚡',
  '🏆',
  '💎',
  '🎯',
  '📚',
  '✅',
  '👑',
  '🥇',
  '🥈',
  '🥉',
  '❄️',
  '🎅',
  '👋',
  '🎵',
  '🎶',
  '🎄',
  '🌙',
  '🎁',
  '🎮',
  '🎤',
  '🎙️',
  '🎉',
  '🚀',
  '⏳',
  '🔀',
  '✈️',
  '🔊',
  '🤖',
  '✨',
  '💯',
]);

export function hasAppleIcon(symbol: string): boolean {
  return SUPPORTED_SYMBOLS.has(symbol);
}

export const AppleIcon: React.FC<AppleIconProps> = ({ symbol, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const g1 = `${uid}-a`;
  const g2 = `${uid}-b`;
  const svgClass = `inline-block w-[1.12em] h-[1.12em] shrink-0 align-[-0.14em] drop-shadow-[0_2px_4px_rgba(0,0,0,0.32)] ${className}`;

  switch (symbol) {
    case '🔥':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE14D" />
              <stop offset="48%" stopColor="#FF7A18" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
            <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF7C2" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
          </defs>
          <path
            d="M19.5 3.5c.6 5.1-2.5 8.2-4.8 10.6-1.4-2.1-1.9-4.5-1.5-6.6-3.7 2.8-6.4 7.3-6.4 12.2 0 6.8 5.2 12.3 11.7 12.3s11.7-5.5 11.7-12.3c0-6.6-4.5-12.6-10.7-16.2z"
            fill={`url(#${g1})`}
          />
          <path
            d="M18.5 15.5c1.9 2.7 3.7 5.3 3.7 8.2 0 3.2-2.2 5.6-4.9 5.6s-4.8-2.4-4.8-5.4c0-2.7 1.7-5.1 4-6.9-.1 1.3.4 2.6 1.2 3.3.3-1.6.5-3.2.8-4.8z"
            fill={`url(#${g2})`}
          />
        </svg>
      );

    case '⚡':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF380" />
              <stop offset="55%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <path
            d="M21.2 3L8.4 19.6c-.6.8 0 1.9 1 1.9h6.8l-2.4 11c-.2 1 1 1.6 1.7.8L27.8 16.5c.6-.8 0-1.9-1-1.9h-6.6l2.4-10.8c.2-.9-1-1.5-1.4-.8z"
            fill={`url(#${g1})`}
            stroke="#FFFBEB"
            strokeOpacity="0.45"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </svg>
      );

    case '🏆':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE57F" />
              <stop offset="55%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <path
            d="M10 8H5.5C4.7 8 4 8.7 4 9.5v2.2c0 3.7 2.6 6.8 6.2 7.5M26 8h4.5c.8 0 1.5.7 1.5 1.5v2.2c0 3.7-2.6 6.8-6.2 7.5"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M9.5 5.5h17v8.2c0 5-3.8 9-8.5 9s-8.5-4-8.5-9V5.5z"
            fill={`url(#${g1})`}
          />
          <rect x="16" y="22" width="4" height="5" rx="1" fill="#D97706" />
          <rect x="11" y="27" width="14" height="4.2" rx="2" fill="#B45309" />
          <path d="M12.5 8h4v7.5c0 2-.9 3.5-2 4.5-1.3-1-2-2.7-2-4.8V8z" fill="#FFFFFF" fillOpacity="0.28" />
        </svg>
      );

    case '💎':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <polygon points="10,6 26,6 32,14 18,31 4,14" fill={`url(#${g1})`} />
          <polygon points="10,6 26,6 23,14 13,14" fill="#E0F2FE" fillOpacity="0.65" />
          <polygon points="13,14 23,14 18,31" fill="#7DD3FC" fillOpacity="0.55" />
          <polygon points="4,14 13,14 18,31" fill="#0369A1" fillOpacity="0.35" />
        </svg>
      );

    case '🎯':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <circle cx="18" cy="18" r="14" fill="#EF4444" />
          <circle cx="18" cy="18" r="10" fill="#F8FAFC" />
          <circle cx="18" cy="18" r="6" fill="#EF4444" />
          <circle cx="18" cy="18" r="2.6" fill="#FFFFFF" />
          <path d="M18 18L29.5 6.5" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M27 5l4 1-1 4-3-1z" fill="#FBBF24" />
        </svg>
      );

    case '📚':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <rect x="6" y="19" width="24" height="10" rx="3" fill="#2563EB" />
          <rect x="8" y="21" width="18" height="6" rx="1.5" fill="#F8FAFC" />
          <rect x="4" y="12" width="24" height="9" rx="3" fill="#10B981" />
          <rect x="6" y="14" width="18" height="5" rx="1.2" fill="#F8FAFC" />
          <rect x="8" y="5" width="22" height="9" rx="3" fill="#F43F5E" />
          <rect x="10" y="7" width="16" height="5" rx="1.2" fill="#F8FAFC" />
        </svg>
      );

    case '✅':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="30" height="30" rx="9" fill={`url(#${g1})`} />
          <path
            d="M10.5 18.5l5 5 10.5-11"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case '👑':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <path
            d="M5 27L3.5 11l8 6 6.5-9.5L24.5 17l8-6L31 27H5z"
            fill={`url(#${g1})`}
            stroke="#FEF08A"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <rect x="5" y="27" width="26" height="3.5" rx="1.7" fill="#B45309" />
          <circle cx="18" cy="20" r="2.2" fill="#EF4444" />
          <circle cx="10.5" cy="21" r="1.7" fill="#38BDF8" />
          <circle cx="25.5" cy="21" r="1.7" fill="#38BDF8" />
        </svg>
      );

    case '🥇':
    case '🥈':
    case '🥉': {
      const medalPalette =
        symbol === '🥇'
          ? ['#FDE047', '#D97706', '#92400E', '1']
          : symbol === '🥈'
          ? ['#F1F5F9', '#94A3B8', '#475569', '2']
          : ['#FDBA74', '#C2410C', '#7C2D12', '3'];
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={medalPalette[0]} />
              <stop offset="100%" stopColor={medalPalette[1]} />
            </linearGradient>
          </defs>
          <path d="M11 3h5l2 9h-4.5z" fill="#EF4444" />
          <path d="M25 3h-5l-2 9h4.5z" fill="#2563EB" />
          <circle cx="18" cy="21.5" r="11" fill={`url(#${g1})`} stroke={medalPalette[2]} strokeWidth="1" />
          <circle cx="18" cy="21.5" r="8" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
          <text
            x="18"
            y="25.5"
            textAnchor="middle"
            fontSize="12"
            fontWeight="900"
            fill={medalPalette[2]}
            fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
          >
            {medalPalette[3]}
          </text>
        </svg>
      );
    }

    case '❄️':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <g stroke={`url(#${g1})`} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <line x1="18" y1="3" x2="18" y2="33" />
            <line x1="5" y1="10.5" x2="31" y2="25.5" />
            <line x1="31" y1="10.5" x2="5" y2="25.5" />
            <path d="M14.5 7L18 10.5 21.5 7M14.5 29L18 25.5 21.5 29" />
            <path d="M7.5 14.5L11.5 13.8 11 9.8M28.5 21.5L24.5 22.2 25 26.2" />
            <path d="M25 9.8L24.5 13.8 28.5 14.5M11 26.2L11.5 22.2 7.5 21.5" />
          </g>
        </svg>
      );

    case '🎅':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <path d="M7 22C7 12 14 6 22 6c4 0 7 3 8 7l-4 1c-2-2-4-3-6-3-4 0-6 5-6 11H7z" fill="#EF4444" />
          <rect x="5" y="21" width="22" height="5.5" rx="2.75" fill="#F8FAFC" />
          <circle cx="29.5" cy="14" r="3.4" fill="#F8FAFC" />
        </svg>
      );

    case '👋':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <path
            d="M11.5 19.5V8.5a2 2 0 114 0v8m0-10a2 2 0 114 0v10m0-8.5a2 2 0 114 0V18m0-6.5a2 2 0 114 0v10.2c0 6-4.5 10.3-10.2 10.3-4.6 0-8.5-2.7-10.3-7.3l-2.3-5.6a2.1 2.1 0 013.6-2.2l2.5 2.6z"
            fill={`url(#${g1})`}
            stroke="#D97706"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path d="M5 10c-.8-1.8-.4-3.7.8-5M29.5 7c1.6 1 2.5 2.7 2.5 4.5" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );

    case '🎵':
    case '🎶':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="50%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <path
            d="M14 25V9.2c0-1 .7-1.9 1.6-2.1l12-2.6c1.3-.3 2.4.7 2.4 2V22"
            fill="none"
            stroke={`url(#${g1})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="10.5" cy="26.5" r="4.8" fill={`url(#${g1})`} />
          <circle cx="26.5" cy="23.5" r="4.8" fill={`url(#${g1})`} />
        </svg>
      );

    case '🎄':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <rect x="15.5" y="27.5" width="5" height="5.5" rx="1.2" fill="#92400E" />
          <polygon points="18,4 7,17 29,17" fill="#22C55E" />
          <polygon points="18,10.5 5.5,23 30.5,23" fill="#16A34A" />
          <polygon points="18,16 4,28.5 32,28.5" fill="#15803D" />
          <circle cx="18" cy="4.2" r="2.3" fill="#FACC15" />
          <circle cx="14" cy="19" r="1.7" fill="#EF4444" />
          <circle cx="22" cy="23.5" r="1.7" fill="#38BDF8" />
          <circle cx="15" cy="25" r="1.6" fill="#FDE047" />
        </svg>
      );

    case '🌙':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <path
            d="M25.5 24.5A12 12 0 0114.2 6.2a12.5 12.5 0 1015.6 15.6 11.8 11.8 0 01-4.3 2.7z"
            fill={`url(#${g1})`}
          />
          <circle cx="27" cy="9" r="1.6" fill="#FEF08A" />
        </svg>
      );

    case '🎁':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <rect x="6" y="15" width="24" height="16" rx="3" fill="#E11D48" />
          <rect x="4.5" y="10.5" width="27" height="6" rx="2" fill="#F43F5E" />
          <rect x="16" y="10.5" width="4" height="20.5" fill="#FACC15" />
          <path d="M18 10.5c-4.2 0-6.8-3.8-4.2-5.6 2.1-1.5 4.2 1.8 4.2 5.6zm0 0c4.2 0 6.8-3.8 4.2-5.6-2.1-1.5-4.2 1.8-4.2 5.6z" fill="#FACC15" />
        </svg>
      );

    case '🎮':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#4338CA" />
            </linearGradient>
          </defs>
          <path
            d="M10.5 10h15c4.2 0 7.2 3.8 6.8 8.3l-.9 6.7c-.4 2.5-3.4 3.5-5.1 1.6L23 23h-10l-3.3 3.6c-1.7 1.9-4.7.9-5.1-1.6l-.9-6.7C3.3 13.8 6.3 10 10.5 10z"
            fill={`url(#${g1})`}
          />
          <path d="M11 14v5M8.5 16.5h5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="15" r="1.4" fill="#4ADE80" />
          <circle cx="26.5" cy="17.8" r="1.4" fill="#F43F5E" />
        </svg>
      );

    case '🎤':
    case '🎙️':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <rect x="13" y="4" width="10" height="16" rx="5" fill="#38BDF8" />
          <rect x="15" y="6" width="6" height="6" rx="3" fill="#E0F2FE" fillOpacity="0.6" />
          <path d="M9.5 17a8.5 8.5 0 0017 0" fill="none" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="18" y1="25.5" x2="18" y2="31" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="13" y1="31" x2="23" y2="31" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case '🎉':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <polygon points="6,30 13,11 25,23" fill="#F59E0B" />
          <path d="M10.5 17.5l8 8" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="2.2" />
          <circle cx="23" cy="9" r="2.1" fill="#F43F5E" />
          <circle cx="29" cy="15" r="1.8" fill="#38BDF8" />
          <circle cx="17" cy="6" r="1.7" fill="#C8F53A" />
          <path d="M26 7l3 4" stroke="#A855F7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case '🚀':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <path d="M20 4c5 2 9 7 9 13 0 3.5-2.5 6.8-5.5 8.5h-7C13.5 23.8 11 20.5 11 17c0-6 4-11 9-13z" fill="#F8FAFC" />
          <path d="M11 20l-4 5 5-1zM25 20l4 5-5-1z" fill="#EF4444" />
          <circle cx="18" cy="14" r="3" fill="#38BDF8" />
          <path d="M15.5 26.5c0 3 2.5 5.5 2.5 5.5s2.5-2.5 2.5-5.5z" fill="#F97316" />
        </svg>
      );

    case '⏳':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <rect x="9" y="4" width="18" height="3.2" rx="1.6" fill="#F59E0B" />
          <rect x="9" y="28.8" width="18" height="3.2" rx="1.6" fill="#F59E0B" />
          <path d="M11.5 7.2h13c0 5.5-4.5 9-6.5 10.8 2 1.8 6.5 5.3 6.5 10.8h-13c0-5.5 4.5-9 6.5-10.8-2-1.8-6.5-5.3-6.5-10.8z" fill="#E0F2FE" fillOpacity="0.85" />
          <path d="M13.5 27.5h9l-4.5-5.5z" fill="#FBBF24" />
        </svg>
      );

    case '🔀':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <rect x="3" y="3" width="30" height="30" rx="8" fill="#3B82F6" />
          <path d="M9 12h6l7 12h5M9 24h6l2.5-4.3M20.5 15.7L22 12h5" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case '✈️':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <path d="M31 6L4 17.5l9.5 3.5L26 11 16.5 23l1.5 8 4.5-5.5 6.5 2.5z" fill="#E2E8F0" />
          <path d="M16.5 23l1.5 8 4.5-5.5z" fill="#94A3B8" />
        </svg>
      );

    case '🔊':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <path d="M6 14h6l8-6v20l-8-6H6z" fill="#E2E8F0" />
          <path d="M24 13.5a6.5 6.5 0 010 9M27.5 10a11 11 0 010 16" fill="none" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case '🤖':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <line x1="18" y1="4" x2="18" y2="9" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="18" cy="4" r="2" fill="#C8F53A" />
          <rect x="6" y="9" width="24" height="20" rx="7" fill="#334155" stroke="#64748B" strokeWidth="1.2" />
          <circle cx="13.5" cy="18" r="2.6" fill="#38BDF8" />
          <circle cx="22.5" cy="18" r="2.6" fill="#38BDF8" />
          <rect x="13" y="23.5" width="10" height="2.4" rx="1.2" fill="#94A3B8" />
        </svg>
      );

    case '✨':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <path d="M18 4l2.8 8.2L29 15l-8.2 2.8L18 26l-2.8-8.2L7 15l8.2-2.8z" fill="#FDE047" />
          <path d="M27.5 22l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z" fill="#38BDF8" />
        </svg>
      );

    case '💯':
      return (
        <svg viewBox="0 0 36 36" className={svgClass} aria-hidden="true">
          <text
            x="18"
            y="24"
            textAnchor="middle"
            fontSize="16"
            fontWeight="900"
            fill="#EF4444"
            fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
          >
            100
          </text>
          <path d="M6 27h24M7 30.5h22" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    default:
      return null;
  }
};
