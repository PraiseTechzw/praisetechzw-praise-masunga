import React, { useId } from 'react';
import { motion } from 'framer-motion';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Razor-sharp vector 3D folded-ribbon 'P' emblem (zero raster blur at any DPI).
 * Features a broadcast/TV-style entrance reveal and periodic specular sheen sweep,
 * sitting borderless directly inside the header surface.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 40, className = '' }) => {
  const rawId = useId();
  const id = `ptz-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 overflow-visible ${className}`}
      style={{ shapeRendering: 'geometricPrecision' }}
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.84 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{
        scale: 1.08,
        transition: { type: 'spring', stiffness: 420, damping: 22 },
      }}
      whileTap={{ scale: 0.94 }}
    >
      <defs>
        {/* Deep indigo-violet vertical stem gradient */}
        <linearGradient id={`${id}-stem`} x1="16" y1="14" x2="26" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5B21B6" />
          <stop offset="55%" stopColor="#43158B" />
          <stop offset="100%" stopColor="#260A59" />
        </linearGradient>

        {/* Glossy burnt-orange to amber top ribbon */}
        <linearGradient id={`${id}-top`} x1="15" y1="10" x2="50" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C2410C" />
          <stop offset="42%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#FB923C" />
        </linearGradient>

        {/* Vibrant electric purple lower sweep ribbon */}
        <linearGradient id={`${id}-sweep`} x1="14" y1="42" x2="52" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4C1D95" />
          <stop offset="48%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>

        {/* Subtle inner fold shadow */}
        <linearGradient id={`${id}-inner`} x1="34" y1="16" x2="46" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#9333EA" />
        </linearGradient>

        {/* Diagonal TV specular light sweep */}
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Clip path matching the complete P silhouette for the sheen sweep */}
        <clipPath id={`${id}-clip`}>
          <path d="M16 18 C16 12.5 20.5 9 26 9 H35 C46 9 53 16 53 26.5 C53 36.5 45.5 42.5 34.5 42.5 H26 V49.5 C26 53.5 23 56 19 56 H16 V18 Z M26 20.5 V31.5 H34.5 C39.5 31.5 42.5 29.2 42.5 25.8 C42.5 22.5 39.5 20.5 34.5 20.5 H26 Z" />
        </clipPath>

        {/* Subtle soft grounded shadow (no box/border) */}
        <filter id={`${id}-drop`} x="-20%" y="-20%" width="140%" height="145%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#3B0764" floodOpacity="0.22" />
        </filter>
      </defs>

      <g filter={`url(#${id}-drop)`}>
        {/* Layer 1: Vertical indigo-violet stem */}
        <motion.path
          d="M16 18 C16 14 19 10 24 10 H26.5 V48 C26.5 52.8 22.8 56.5 18 56.5 H16 V18 Z"
          fill={`url(#${id}-stem)`}
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Layer 2: Inner back violet ribbon curve */}
        <motion.path
          d="M34 19 C39.8 19 43.2 22.2 43.2 26.5 C43.2 30.2 40.4 33 36.5 33.6 L33.5 30.5 C36.2 29.8 38.2 28.2 38.2 26.2 C38.2 23.5 36.2 21.6 32.5 21.2 Z"
          fill={`url(#${id}-inner)`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.14 }}
        />

        {/* Layer 3: Top glossy orange folded arch */}
        <motion.path
          d="M16 19.5 C16 12.8 21.2 8.5 28.2 8.5 H35.5 C46.2 8.5 52.8 15.2 52.8 24.5 C52.8 28.4 51.4 31.8 48.8 34.4 L43.4 29 C45 27.6 45.8 25.8 45.8 23.6 C45.8 18.8 42 16 35.6 16 H24.5 C20.4 16 17.5 17.6 16 20.5 Z"
          fill={`url(#${id}-top)`}
          initial={{ x: -6, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Layer 4: Front sweeping electric-purple ribbon wrapping upward */}
        <motion.path
          d="M16 47.5 C16 37.8 22.8 32 32.8 32 H36.2 C43.6 32 48.5 28 49.4 21.6 C51.6 24.4 52.8 27.8 52.8 31.4 C52.8 38.8 46.8 43.2 37.2 43.2 H26.2 C21.2 43.2 17.6 45.4 16 49.5 Z"
          fill={`url(#${id}-sweep)`}
          initial={{ x: 6, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Crisp specular highlight edges */}
        <path
          d="M27.5 10 H35.5 C44.5 10 50.2 15.2 51.2 22.5"
          stroke="#FDBA74"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M17.2 45 C19 37.5 24.5 33.4 33 33.4 H37.5 C43.2 33.4 47.4 30.8 49.6 26.5"
          stroke="#E9D5FF"
          strokeWidth="0.85"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Broadcast / TV-style specular sheen sweep across clipped logo */}
        <g clipPath={`url(#${id}-clip)`}>
          <motion.rect
            x="-40"
            y="0"
            width="24"
            height="64"
            fill={`url(#${id}-sheen)`}
            transform="skewX(-22)"
            initial={{ x: -30 }}
            animate={{ x: [ -30, 96, 96 ] }}
            transition={{
              duration: 5.5,
              times: [0, 0.22, 1],
              repeat: Infinity,
              repeatDelay: 0.8,
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        </g>
      </g>
    </motion.svg>
  );
};
