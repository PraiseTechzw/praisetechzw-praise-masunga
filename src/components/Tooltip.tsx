import React, { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface TooltipProps {
  content: string;
  children: React.ReactElement;
  position?: 'top' | 'bottom';
  className?: string;
}

/**
 * Accessible, single-sentence frosted glass tooltip triggered on hover or keyboard focus.
 */
export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'bottom',
  className = '',
}) => {
  const id = useId();
  const [open, setOpen] = useState(false);

  const placementClass =
    position === 'top'
      ? 'bottom-full left-1/2 -translate-x-1/2 mb-2.5'
      : 'top-full left-1/2 -translate-x-1/2 mt-2.5';

  const initialY = position === 'top' ? 4 : -4;

  return (
    <span
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {React.cloneElement(children as React.ReactElement<{ 'aria-describedby'?: string }>, {
        'aria-describedby': open ? id : undefined,
      })}
      <AnimatePresence>
        {open && (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, y: initialY, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: initialY, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.22, 0.61, 0.36, 1] }}
            className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-xl border border-white/25 dark:border-white/15 bg-[#120D24]/92 dark:bg-[#0B071C]/94 px-3 py-1.5 text-[11px] font-medium text-white shadow-[0_10px_26px_rgba(4,2,14,0.45)] backdrop-blur-xl backdrop-saturate-150 ${placementClass}`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};
