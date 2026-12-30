import React, { useId } from 'react';

interface TechLogoProps {
  name: string;
  size?: number;
  className?: string;
}

/**
 * Crisp, authentic inline SVG brand marks for every technology in TechDock.
 * Rendered locally with zero external CDN dependencies so icons stay razor-sharp.
 */
export const TechLogo: React.FC<TechLogoProps> = ({ name, size = 24, className = '' }) => {
  const rawId = useId();
  const uid = `tl-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className: `shrink-0 ${className}`,
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'Flutter':
      return (
        <svg {...common}>
          <path d="M14.3 2 4.5 11.8l3 3L20.3 2h-6Z" fill="#54C5F8" />
          <path d="M14.2 11 9 16.2l3 3 2.3-2.3 5.9-5.9h-6Z" fill="#54C5F8" />
          <path d="m12 19.2 2.3 2.3h6l-5.3-5.3-3 3Z" fill="#01579B" />
          <path d="m9 16.2 3-3 3 3-3 3-3-3Z" fill="#29B6F6" />
        </svg>
      );

    case 'Kotlin':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={`${uid}-kt`} x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E44857" />
              <stop offset="48%" stopColor="#C711E1" />
              <stop offset="100%" stopColor="#7F52FF" />
            </linearGradient>
          </defs>
          <path d="M22 22H2V2h20L12 12l10 10Z" fill={`url(#${uid}-kt)`} />
        </svg>
      );

    case 'TypeScript':
      return (
        <svg {...common}>
          <rect x="2" y="2" width="20" height="20" rx="3" fill="#3178C6" />
          <path
            d="M13.5 12.1H11v7.4H9.1v-7.4H6.6v-1.6h6.9v1.6Zm4.2 7.6c-.7 0-1.4-.1-1.9-.3-.6-.2-1-.5-1.3-.8l.9-1.3c.3.3.6.5 1 .7.4.2.9.2 1.3.2.5 0 .9-.1 1.1-.3.3-.2.4-.4.4-.7 0-.3-.1-.5-.3-.7-.2-.2-.6-.3-1.1-.5l-.7-.2c-.8-.2-1.4-.5-1.8-.9-.4-.4-.6-1-.6-1.7 0-.5.1-1 .4-1.4.3-.4.6-.7 1.1-.9.5-.2 1-.3 1.7-.3.7 0 1.2.1 1.7.3.5.2.9.4 1.2.7l-.8 1.2c-.3-.2-.6-.4-.9-.5-.4-.1-.7-.2-1.1-.2-.4 0-.8.1-1 .2-.2.2-.3.4-.3.7 0 .3.1.5.3.6.2.2.5.3 1 .4l.7.2c.9.2 1.5.6 1.9 1 .4.4.6 1 .6 1.7 0 .6-.1 1-.4 1.5-.3.4-.7.8-1.2 1-.6.2-1.2.4-2 .4Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'Python':
      return (
        <svg {...common}>
          <path
            d="M11.9 2.5c-4.8 0-4.5 2.1-4.5 2.1v2.2h4.6v.7H5.5S2.5 7.2 2.5 12s2.6 4.6 2.6 4.6h1.6v-2.3s-.1-2.6 2.6-2.6h4.5s2.5 0 2.5-2.4V5s.4-2.5-4.4-2.5ZM9.4 4.1a.85.85 0 1 1 0 1.7.85.85 0 0 1 0-1.7Z"
            fill="#3776AB"
          />
          <path
            d="M12.1 21.5c4.8 0 4.5-2.1 4.5-2.1v-2.2H12v-.7h6.5s3 .3 3-4.5-2.6-4.6-2.6-4.6h-1.6v2.3s.1 2.6-2.6 2.6h-4.5s-2.5 0-2.5 2.4V19s-.4 2.5 4.4 2.5Zm2.5-1.6a.85.85 0 1 1 0-1.7.85.85 0 0 1 0 1.7Z"
            fill="#FFD43B"
          />
        </svg>
      );

    case 'Firebase':
      return (
        <svg {...common}>
          <path
            d="M5.2 18.2 7.5 3.6c.1-.7 1-.9 1.4-.3l2.6 4.9-6.3 10Z"
            fill="#FFA000"
          />
          <path
            d="m5.2 18.2 7.4-7.2 3.1-5.8c.3-.6 1.2-.5 1.3.2l2 12.8L12 22l-6.8-3.8Z"
            fill="#F57C00"
          />
          <path
            d="M19 18.2 16.9 5.5c-.1-.7-1-.9-1.4-.3L5.2 18.2 12 22l7-3.8Z"
            fill="#FFCA28"
          />
        </svg>
      );

    case 'Supabase':
      return (
        <svg {...common}>
          <path
            d="M13.3 21.2c-.5.6-1.5.2-1.5-.6v-7.5h8.4c1 0 1.6 1.2.9 2l-7.8 6.1Z"
            fill="#3ECF8E"
          />
          <path
            d="M10.7 2.8c.5-.6 1.5-.2 1.5.6v7.5H3.8c-1 0-1.6-1.2-.9-2l7.8-6.1Z"
            fill="#3ECF8E"
            fillOpacity="0.72"
          />
        </svg>
      );

    case 'PostgreSQL':
      return (
        <svg {...common}>
          <path
            d="M12 2.8c-4.4 0-7.6 3.1-7.6 7.4 0 3.2 1.4 6.2 3.5 7.4l.4 3.6 3.1-2.2c.3 0 .5.1.6.1 4.4 0 7.6-3.4 7.6-8.9 0-4.3-3.2-7.4-7.6-7.4Z"
            fill="#336791"
          />
          <path
            d="M9 9.2c0-1.7 1.3-3 3-3s3 1.3 3 3c0 1.4-.9 2.5-2.1 2.9v3.6c0 .8-.5 1.4-1.2 1.4-.6 0-1.1-.5-1.1-1.2v-1.2"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="9.6" cy="9.1" r="0.9" fill="#FFFFFF" />
          <circle cx="14.4" cy="9.1" r="0.9" fill="#FFFFFF" />
          <path d="M16.7 7.8c1.5.8 2.2 2.4 1.8 4.4-.3 1.7-1.4 2.8-2.6 2.9" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'Docker':
      return (
        <svg {...common}>
          <rect x="3" y="9" width="2.8" height="2.6" rx="0.3" fill="#2496ED" />
          <rect x="6.4" y="9" width="2.8" height="2.6" rx="0.3" fill="#2496ED" />
          <rect x="9.8" y="9" width="2.8" height="2.6" rx="0.3" fill="#2496ED" />
          <rect x="13.2" y="9" width="2.8" height="2.6" rx="0.3" fill="#2496ED" />
          <rect x="6.4" y="5.8" width="2.8" height="2.6" rx="0.3" fill="#2496ED" />
          <rect x="9.8" y="5.8" width="2.8" height="2.6" rx="0.3" fill="#2496ED" />
          <rect x="9.8" y="2.7" width="2.8" height="2.5" rx="0.3" fill="#2496ED" />
          <path
            d="M2.2 12.6h16.6c1-.2 1.8-.8 2.1-1.5.8.2 1.5.8 1.6 1.6-.6 1-1.6 1.5-2.6 1.6-1.3 3.7-4.7 5.9-9.1 5.9-4.7 0-8.6-2.7-8.6-7.6Z"
            fill="#2496ED"
          />
        </svg>
      );

    case 'React':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2.1" fill="#61DAFB" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#61DAFB" strokeWidth="1.5" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#61DAFB" strokeWidth="1.5" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#61DAFB" strokeWidth="1.5" transform="rotate(120 12 12)" />
        </svg>
      );

    case 'Next.js':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9.5" fill="#0F0F12" stroke="#FFFFFF" strokeWidth="1.2" />
          <path d="M8.5 16.5V7.5L17 18" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.5 7.5v5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'Node.js':
      return (
        <svg {...common}>
          <path
            d="M12 2.2 20.5 7v9.9L12 21.8 3.5 16.9V7L12 2.2Z"
            fill="#539E43"
          />
          <path
            d="M12 6.2 17 9.1v5.8L12 17.8 7 14.9V9.1L12 6.2Z"
            fill="#33682B"
            fillOpacity="0.45"
          />
          <text
            x="12"
            y="14.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="6.5"
            fontWeight="700"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            JS
          </text>
        </svg>
      );

    case 'Tailwind CSS':
      return (
        <svg {...common}>
          <path
            d="M12 5.5c-2.7 0-4.4 1.3-5.1 4 1-1.3 2.2-1.8 3.6-1.5.8.2 1.3.8 1.9 1.4.9 1 2 2 4.3 2 2.7 0 4.4-1.3 5.1-4-1 1.3-2.2 1.8-3.6 1.5-.8-.2-1.3-.8-1.9-1.4-.9-1-2-2-4.3-2ZM7 12.6c-2.7 0-4.4 1.3-5.1 4 1-1.3 2.2-1.8 3.6-1.5.8.2 1.3.8 1.9 1.4.9 1 2 2 4.3 2 2.7 0 4.4-1.3 5.1-4-1 1.3-2.2 1.8-3.6 1.5-.8-.2-1.3-.8-1.9-1.4-.9-1-2-2-4.3-2Z"
            fill="#38BDF8"
          />
        </svg>
      );

    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" fill="#7C3AED" />
        </svg>
      );
  }
};
