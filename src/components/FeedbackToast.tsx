import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, WifiOff, X } from 'lucide-react';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>, durationMs?: number) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TONE_META: Record<
  ToastTone,
  {
    icon: React.ComponentType<{ className?: string }>;
    border: string;
    iconClass: string;
    bar: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    border: 'border-emerald-400/35',
    iconClass: 'text-emerald-400',
    bar: 'bg-emerald-400',
  },
  info: {
    icon: Info,
    border: 'border-violet-400/35',
    iconClass: 'text-[#C4B5FD]',
    bar: 'bg-[#7C3AED]',
  },
  warning: {
    icon: WifiOff,
    border: 'border-amber-400/40',
    iconClass: 'text-amber-400',
    bar: 'bg-amber-400',
  },
  error: {
    icon: AlertCircle,
    border: 'border-rose-400/40',
    iconClass: 'text-rose-400',
    bar: 'bg-rose-400',
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>, durationMs = 4200) => {
      const id = `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 3));
      window.setTimeout(() => dismiss(id), durationMs);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 top-20 z-[70] flex w-[min(92vw,360px)] flex-col gap-2.5"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const meta = TONE_META[item.tone];
            const Icon = meta.icon;
            return (
              <motion.div
                key={item.id}
                role={item.tone === 'error' ? 'alert' : 'status'}
                initial={{ opacity: 0, x: 24, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 20, scale: 0.95 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className={`pointer-events-auto relative overflow-hidden rounded-2xl border ${meta.border} bg-[#140F2A]/95 p-3.5 text-white shadow-[0_18px_48px_rgba(3,1,12,0.68)] backdrop-blur-xl`}
              >
                <div className="flex items-start gap-3">
                  <Icon className={`mt-0.5 h-4.5 w-4.5 shrink-0 ${meta.iconClass}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xs sm:text-[13px] font-bold text-white leading-snug">
                      {item.title}
                    </p>
                    {item.description && (
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#C7C2E2]">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(item.id)}
                    aria-label="Dismiss notification"
                    className="rounded-full p-0.5 text-white/55 hover:bg-white/10 hover:text-white transition-colors shrink-0"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <span
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] ${meta.bar} opacity-75`}
                  aria-hidden="true"
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return ctx;
}
