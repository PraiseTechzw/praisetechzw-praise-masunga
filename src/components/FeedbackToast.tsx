import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Sparkles, X } from 'lucide-react';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  durationMs?: number;
  action?: ToastAction;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id' | 'durationMs'>, durationMs?: number) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TONE_META: Record<
  ToastTone,
  {
    icon: React.ComponentType<{ className?: string }>;
    ring: string;
    glow: string;
    iconBg: string;
    iconClass: string;
    bar: string;
    actionClass: string;
    accentHex: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    ring: 'border-emerald-400/28',
    glow: 'from-emerald-500/18 via-emerald-500/5 to-transparent',
    iconBg: 'bg-emerald-500/16 border-emerald-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]',
    iconClass: 'text-emerald-300',
    bar: 'from-emerald-400 via-teal-300 to-emerald-500',
    actionClass: 'bg-emerald-400/15 text-emerald-200 hover:bg-emerald-400/25 border-emerald-400/25',
    accentHex: 'rgba(16, 185, 129, 0.22)',
  },
  info: {
    icon: Sparkles,
    ring: 'border-[#60A5FA]/28',
    glow: 'from-[#3B82F6]/20 via-[#7C3AED]/8 to-transparent',
    iconBg: 'bg-[#3B82F6]/18 border-[#60A5FA]/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]',
    iconClass: 'text-[#93C5FD]',
    bar: 'from-[#60A5FA] via-[#818CF8] to-[#A78BFA]',
    actionClass: 'bg-[#3B82F6]/18 text-[#BFDBFE] hover:bg-[#3B82F6]/28 border-[#60A5FA]/28',
    accentHex: 'rgba(59, 130, 246, 0.22)',
  },
  warning: {
    icon: AlertTriangle,
    ring: 'border-amber-400/32',
    glow: 'from-amber-500/20 via-orange-500/6 to-transparent',
    iconBg: 'bg-amber-500/18 border-amber-400/38 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]',
    iconClass: 'text-amber-300',
    bar: 'from-amber-300 via-orange-400 to-amber-500',
    actionClass: 'bg-amber-400/15 text-amber-100 hover:bg-amber-400/25 border-amber-400/30',
    accentHex: 'rgba(245, 158, 11, 0.22)',
  },
  error: {
    icon: AlertCircle,
    ring: 'border-rose-400/32',
    glow: 'from-rose-500/22 via-rose-500/6 to-transparent',
    iconBg: 'bg-rose-500/18 border-rose-400/38 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]',
    iconClass: 'text-rose-300',
    bar: 'from-rose-400 via-pink-400 to-rose-500',
    actionClass: 'bg-rose-400/15 text-rose-100 hover:bg-rose-400/25 border-rose-400/30',
    accentHex: 'rgba(244, 63, 94, 0.24)',
  },
};

interface ToastCardProps {
  item: ToastItem;
  onDismiss: (id: string) => void;
}

const ToastCard: React.FC<ToastCardProps> = ({ item, onDismiss }) => {
  const meta = TONE_META[item.tone];
  const Icon = meta.icon;
  const totalMs = item.durationMs ?? 4400;
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(1);
  const remainingRef = useRef(totalMs);
  const lastTickRef = useRef<number>(Date.now());

  useEffect(() => {
    lastTickRef.current = Date.now();
    if (paused) return;

    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      remainingRef.current = Math.max(0, remainingRef.current - delta);
      setProgress(remainingRef.current / totalMs);
      if (remainingRef.current <= 0) {
        window.clearInterval(timer);
        onDismiss(item.id);
      }
    }, 50);

    return () => window.clearInterval(timer);
  }, [paused, item.id, onDismiss, totalMs]);

  return (
    <motion.div
      layout
      role={item.tone === 'error' ? 'alert' : 'status'}
      drag="x"
      dragConstraints={{ left: 0, right: 120 }}
      dragElastic={{ left: 0.04, right: 0.45 }}
      onDragEnd={(_, info) => {
        if (info.offset.x > 68 || info.velocity.x > 420) {
          onDismiss(item.id);
        }
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        lastTickRef.current = Date.now();
        setPaused(false);
      }}
      initial={{ opacity: 0, x: 40, y: -6, scale: 0.92 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 56, scale: 0.92, transition: { duration: 0.18, ease: 'easeIn' } }}
      transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }}
      className={`pointer-events-auto group relative overflow-hidden rounded-[20px] border ${meta.ring} bg-[#15151E]/92 p-3.5 text-white backdrop-blur-2xl cursor-grab active:cursor-grabbing`}
      style={{
        boxShadow: `0 18px 46px rgba(3, 3, 12, 0.72), 0 0 28px -8px ${meta.accentHex}, inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 0 -1px 0 rgba(0, 0, 0, 0.35)`,
      }}
    >
      {/* Subtle ambient corner glow */}
      <span
        className={`pointer-events-none absolute -left-8 -top-10 h-28 w-44 rounded-full bg-gradient-to-br ${meta.glow} blur-xl`}
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-start gap-3">
        <motion.span
          initial={{ scale: 0.55, rotate: -14 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 520, damping: 24, delay: 0.04 }}
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${meta.iconBg}`}
        >
          <Icon className={`h-4 w-4 ${meta.iconClass}`} aria-hidden="true" />
        </motion.span>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className="font-display text-[13px] font-semibold tracking-tight text-white leading-snug">
            {item.title}
          </p>
          {item.description && (
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-white/65 line-clamp-2">
              {item.description}
            </p>
          )}
          {item.action && (
            <button
              type="button"
              onClick={() => {
                item.action?.onClick();
                onDismiss(item.id);
              }}
              className={`mt-2 inline-flex items-center rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition-all active:scale-95 ${meta.actionClass}`}
            >
              {item.action.label} →
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDismiss(item.id)}
          aria-label="Dismiss notification"
          className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/40 hover:bg-white/10 hover:text-white transition-all active:scale-90"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Live draining progress bar (pauses on hover) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-white/[0.05]">
        <div
          className={`h-full origin-left bg-gradient-to-r ${meta.bar} transition-[transform] duration-75 ease-linear`}
          style={{
            transform: `scaleX(${Math.max(0, Math.min(1, progress))})`,
            opacity: paused ? 0.45 : 0.9,
          }}
          aria-hidden="true"
        />
      </div>
    </motion.div>
  );
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id' | 'durationMs'>, durationMs = 4400) => {
      const id = `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ ...toast, id, durationMs }, ...prev].slice(0, 4));
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 top-20 z-[70] flex w-[min(calc(100vw-2rem),372px)] flex-col gap-2.5"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {toasts.map((item) => (
            <ToastCard key={item.id} item={item} onDismiss={dismissToast} />
          ))}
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
