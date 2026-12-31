import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, X } from 'lucide-react';
import { CONTACT_WHATSAPP_DISPLAY } from '../data/portfolio';
import { playCelebrationChime, playFireworkPop, playTick } from '../utils/sound';

interface BirthdayCelebrationProps {
  forcePreview?: boolean;
  onExitPreview?: () => void;
}

interface BirthdayCountdownBannerProps {
  previewActive?: boolean;
  onPreviewBirthday: () => void;
  onExitPreview?: () => void;
}

interface CatDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number;
  minute: number;
  second: number;
}

function getCatDateParts(date = new Date()): CatDateParts {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Harare',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || '0');
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour: get('hour') % 24,
      minute: get('minute'),
      second: get('second'),
    };
  } catch {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
    };
  }
}

function formatCountdownToJan1(parts: CatDateParts): string {
  const remainingSec = Math.max(
    0,
    (23 - parts.hour) * 3600 + (59 - parts.minute) * 60 + (60 - parts.second)
  );
  const hh = String(Math.floor(remainingSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((remainingSec % 3600) / 60)).padStart(2, '0');
  const ss = String(remainingSec % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function buildBirthdayWhatsAppUrl(year: number, early: boolean): string {
  const text = early
    ? `Happy early birthday, Praise. Wishing you a great ${year}.`
    : `Happy birthday, Praise. Wishing you a great ${year}.`;
  return `https://wa.me/263786223289?text=${encodeURIComponent(text)}`;
}

/**
 * Clean, site-native December 31 countdown bar (Africa/Harare CAT).
 * Renders strictly on December 31 — no modal, no gradients, no icon clutter.
 */
export const BirthdayCountdownBanner: React.FC<BirthdayCountdownBannerProps> = ({
  previewActive = false,
  onPreviewBirthday,
  onExitPreview,
}) => {
  const [nowParts, setNowParts] = useState<CatDateParts>(() => getCatDateParts());
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowParts(getCatDateParts()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const isDec31 = nowParts.month === 12 && nowParts.day === 31;
  if (!isDec31 || dismissed) return null;

  const nextYear = nowParts.year + 1;
  const countdown = formatCountdownToJan1(nowParts);

  return (
    <div
      role="region"
      aria-label="Countdown to January 1 birthday"
      className="border-b border-[var(--band-hairline)] bg-[var(--band-bg)] text-[var(--band-ink)]"
    >
      <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-2.5">
        {/* Left: Plain editorial text using site fonts */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12.5px] min-w-0">
          <span className="font-display font-bold text-white whitespace-nowrap">
            January 1 · {nextYear}
          </span>
          <span className="text-white/25" aria-hidden="true">
            /
          </span>
          <span className="text-[var(--band-ink-muted)] truncate">
            Praise Masunga&apos;s Birthday &amp; New Year
          </span>
        </div>

        {/* Right: Site-native countdown + flat controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span className="neu-band-inset-sm inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs font-medium text-white tabular-nums whitespace-nowrap">
            <span>{countdown}</span>
            <span className="text-[10.5px] text-[var(--band-ink-muted)]">CAT</span>
          </span>

          {previewActive ? (
            <button
              type="button"
              onClick={() => {
                playTick();
                onExitPreview?.();
              }}
              className="inline-flex h-8 items-center rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-semibold text-white transition-colors hover:border-white/30 whitespace-nowrap"
            >
              Stop preview
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playCelebrationChime();
                onPreviewBirthday();
              }}
              className="inline-flex h-8 items-center rounded-full bg-[#EA580C] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              Preview
            </button>
          )}

          <a
            href={buildBirthdayWhatsAppUrl(nextYear, true)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playTick()}
            aria-label={`Send early birthday message on WhatsApp to ${CONTACT_WHATSAPP_DISPLAY}`}
            className="hidden sm:inline-flex h-8 items-center rounded-full border border-white/15 px-3 text-xs font-medium text-[var(--band-ink-muted)] transition-colors hover:border-white/30 hover:text-white whitespace-nowrap"
          >
            WhatsApp
          </a>

          <button
            type="button"
            onClick={() => {
              playTick();
              setDismissed(true);
            }}
            aria-label="Dismiss countdown bar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--band-ink-muted)] transition-colors hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotZ: number;
  rotX: number;
  vRotZ: number;
  vRotX: number;
  swayPhase: number;
  depth: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  radius: number;
}

interface Rocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

// Strictly PraiseTechzw brand palette — flat, cohesive, restrained
const BRAND_PALETTE = ['#EA580C', '#6D28D9', '#F59E0B', '#A78BFA', '#F4F2FC'];

/**
 * Non-blocking January 1 birthday animation layer (zero modals/popups).
 * Activates automatically every January 1 (Africa/Harare CAT), via #birthday, or via Preview.
 */
export const BirthdayCelebration: React.FC<BirthdayCelebrationProps> = ({
  forcePreview = false,
  onExitPreview,
}) => {
  const [nowParts, setNowParts] = useState<CatDateParts>(() => getCatDateParts());
  const [hashTriggered, setHashTriggered] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#birthday';
  });
  const [effectsPaused, setEffectsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [barDismissed, setBarDismissed] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstTriggerRef = useRef<((volley?: number) => void) | null>(null);

  const isActualBirthday = nowParts.month === 1 && nowParts.day === 1;
  const celebrating = isActualBirthday || hashTriggered || forcePreview;
  const targetYear = isActualBirthday
    ? nowParts.year
    : nowParts.month === 12
      ? nowParts.year + 1
      : nowParts.year;

  useEffect(() => {
    if (forcePreview) {
      setEffectsPaused(false);
      setBarDismissed(false);
    }
  }, [forcePreview]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setReducedMotion(mq.matches);
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.('change', listener);
      return () => mq.removeEventListener?.('change', listener);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => setNowParts(getCatDateParts()), 1000);
    const onHash = () => {
      if (window.location.hash === '#birthday') {
        setHashTriggered(true);
        setEffectsPaused(false);
        setBarDismissed(false);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  // Restrained 3D-perspective brand confetti + firework rockets (no modal, never blocks clicks)
  useEffect(() => {
    if (!celebrating || effectsPaused || reducedMotion) {
      burstTriggerRef.current = null;
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const confettiCount = width < 640 ? 36 : 64;
    const confetti: ConfettiPiece[] = Array.from({ length: confettiCount }, () => {
      const depth = 0.55 + Math.random() * 0.7;
      return {
        x: Math.random() * width,
        y: Math.random() * height - height * 0.25,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (0.95 + Math.random() * 1.3) * depth,
        w: (6 + Math.random() * 6) * depth,
        h: (2.8 + Math.random() * 3) * depth,
        color: BRAND_PALETTE[Math.floor(Math.random() * BRAND_PALETTE.length)],
        rotZ: Math.random() * Math.PI * 2,
        rotX: Math.random() * Math.PI * 2,
        vRotZ: (Math.random() - 0.5) * 0.06,
        vRotX: 0.04 + Math.random() * 0.07,
        swayPhase: Math.random() * Math.PI * 2,
        depth,
      };
    });

    const sparks: Spark[] = [];
    const rockets: Rocket[] = [];

    const spawnBurst = (cx: number, cy: number, count = 36) => {
      const primary = BRAND_PALETTE[Math.floor(Math.random() * 3)];
      const secondary = '#F4F2FC';
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.5 + Math.random() * 4;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.3,
          alpha: 0.95,
          decay: 0.014 + Math.random() * 0.014,
          color: i % 4 === 0 ? secondary : primary,
          radius: 1.4 + Math.random() * 1.4,
        });
      }
    };

    const launchRocket = (targetX?: number, targetY?: number) => {
      rockets.push({
        x: targetX ?? width * (0.16 + Math.random() * 0.68),
        y: height + 10,
        vy: -(8.5 + Math.random() * 3),
        targetY: targetY ?? height * (0.16 + Math.random() * 0.3),
        color: BRAND_PALETTE[Math.floor(Math.random() * 3)],
        trail: [],
      });
    };

    burstTriggerRef.current = (volley = 3) => {
      for (let i = 0; i < volley; i++) {
        window.setTimeout(() => {
          launchRocket();
          if (i === 0) playFireworkPop();
        }, i * 190);
      }
    };

    launchRocket(width * 0.3, height * 0.24);
    window.setTimeout(() => launchRocket(width * 0.7, height * 0.22), 340);

    let lastAutoRocket = performance.now();
    let rafId = 0;

    const frame = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      if (time - lastAutoRocket > 5200) {
        lastAutoRocket = time;
        launchRocket();
      }

      for (const p of confetti) {
        p.swayPhase += 0.022;
        p.x += p.vx + Math.sin(p.swayPhase) * 0.55 * p.depth;
        p.y += p.vy;
        p.rotZ += p.vRotZ;
        p.rotX += p.vRotX;

        if (p.y > height + 20) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;

        const tiltY = Math.max(0.22, Math.abs(Math.cos(p.rotX)));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotZ);
        ctx.globalAlpha = 0.42 + tiltY * 0.42;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, (-p.h * tiltY) / 2, p.w, p.h * tiltY);
        ctx.restore();
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 6) r.trail.shift();
        r.y += r.vy;
        r.vy *= 0.985;

        ctx.save();
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          ctx.globalAlpha = (t / r.trail.length) * 0.48;
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#F4F2FC';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy > -1.2) {
          spawnBurst(r.x, r.y, 38);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.965;
        s.vy = s.vy * 0.965 + 0.055;
        s.alpha -= s.decay;
        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      burstTriggerRef.current = null;
    };
  }, [celebrating, effectsPaused, reducedMotion]);

  const handleExit = useCallback(() => {
    playTick();
    setHashTriggered(false);
    setBarDismissed(true);
    if (typeof window !== 'undefined' && window.location.hash === '#birthday') {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    onExitPreview?.();
  }, [onExitPreview]);

  if (!celebrating) return null;

  return (
    <>
      {!effectsPaused && !reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 h-full w-full"
        />
      )}

      {/* Compact inline floating control bar — NO modal, exact site design tokens */}
      {!barDismissed && (
        <motion.div
          role="region"
          aria-label="Birthday celebration controls"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-20 left-4 right-4 sm:right-auto z-40 md:bottom-5 md:left-5 flex flex-wrap items-center gap-2 rounded-full neu-raised border border-[var(--hairline)] px-4 py-2 text-xs text-[var(--ink-primary)]"
        >
          <span className="font-display font-bold whitespace-nowrap">
            Happy Birthday, Praise · {targetYear}
          </span>

          <span className="hidden sm:inline h-3.5 w-px bg-[var(--hairline)]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              playCelebrationChime();
              setEffectsPaused(false);
              burstTriggerRef.current?.(4);
            }}
            className="inline-flex h-7 items-center rounded-full bg-[#EA580C] px-3 text-[11.5px] font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            Fireworks
          </button>

          <a
            href={buildBirthdayWhatsAppUrl(targetYear, false)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playTick()}
            aria-label={`Send birthday wish on WhatsApp to ${CONTACT_WHATSAPP_DISPLAY}`}
            className="inline-flex h-7 items-center rounded-full border border-[var(--hairline)] px-3 text-[11.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap"
          >
            Send wish
          </a>

          <button
            type="button"
            onClick={() => {
              playTick();
              setEffectsPaused((prev) => !prev);
            }}
            aria-label={effectsPaused ? 'Resume animation' : 'Pause animation'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            {effectsPaused ? (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleExit}
            aria-label={isActualBirthday ? 'Hide birthday bar' : 'Exit birthday preview'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </>
  );
};
