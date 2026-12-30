import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { playClose, playPress, playTick } from '../utils/sound';

interface PWAInstallButtonProps {
  variant?: 'footer' | 'admin' | 'drawer';
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'footer',
  onInstalled,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const baseClass =
    variant === 'admin'
      ? 'inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1C1C24] border border-white/[0.08] px-3.5 text-xs font-semibold text-white/80 hover:text-white hover:border-[#2563EB]/60 transition-colors shrink-0'
      : variant === 'drawer'
      ? 'inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#6D28D9]/30 bg-[#6D28D9]/10 px-4 py-2.5 text-xs font-semibold text-[#5B21B6] dark:text-[#C4B5FD]'
      : 'inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-[#C7C2E2] hover:border-violet-400/50 hover:text-white transition-colors shrink-0';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={async () => {
          playPress();
          const ok = await install();
          if (ok) onInstalled?.();
        }}
        className={baseClass}
      >
        <Download className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            playTick();
            setShowIOSGuide(true);
          }}
          className={baseClass}
        >
          <Download className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
          <span>Install on iOS</span>
        </button>

        <AnimatePresence>
          {showIOSGuide && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Install PraiseTechzw on iPhone or iPad"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                playClose();
                setShowIOSGuide(false);
              }}
              className="fixed inset-0 z-[70] flex items-center justify-center bg-[#060312]/72 p-4 backdrop-blur-xl"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-[24px] border border-white/[0.14] bg-[#140F2A] p-6 text-white shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="type-eyebrow text-[#FB923C]">Offline Web App</p>
                    <h3 className="mt-1 font-display text-lg font-bold text-white">
                      Install on iPhone / iPad
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playClose();
                      setShowIOSGuide(false);
                    }}
                    aria-label="Close install instructions"
                    className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#C7C2E2]">
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-bold text-[#FB923C]">1.</span>
                    <span>
                      Tap the <Share className="inline h-3.5 w-3.5 text-white mx-0.5" aria-hidden="true" />{' '}
                      <strong className="text-white">Share</strong> button in Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-bold text-[#FB923C]">2.</span>
                    <span>
                      Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-mono font-bold text-[#FB923C]">3.</span>
                    <span>Launch PraiseTechzw anytime — even offline.</span>
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => {
                    playClose();
                    setShowIOSGuide(false);
                  }}
                  className="mt-5 h-10 w-full rounded-full bg-[#6D28D9] text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors"
                >
                  Got it
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  }

  return null;
};
