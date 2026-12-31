import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cake, Pause, Play, Sparkles, X } from 'lucide-react';
import { SocialIcon } from './SocialIcons';
import { CONTACT_WHATSAPP_DISPLAY } from '../data/portfolio';
import { playCelebrationChime, playFireworkPop, playTick } from '../utils/sound';

interface BirthdayCelebrationProps {
  forcePreview?: boolean;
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

const PALETTE = ['#FBBF24', '#F59E0B', '#A78BFA', '#7C3AED', '#FB923C', '#F8FAFC'];
const CELEBRATE_STORAGE_KEY = 'praisetechzw-bday-cheers';

function loadCheersCount(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = Number(window.localStorage.getItem(CELEBRATE_STORAGE_KEY) || '0');
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

export const BirthdayCelebration: React.FC<BirthdayCelebrationProps> = ({
  forcePreview = false,
  onExitPreview,
}) => {
  const [nowParts, setNowParts] = useState<CatDateParts>(() => getCatDateParts());
  const [hashTriggered, setHashTriggered] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#birthday';
  });
  const [previewActive, setPreviewActive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [effectsPaused, setEffectsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cheers, setCheers] = useState<number>(() => loadCheersCount());
  const [justCheered, setJustCheered] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstTriggerRef = useRef<((x?: number, y?: number, volley?: number) => void) | null>(null);

  const isActualBirthday = nowParts.month === 1 && nowParts.day === 1;
  const isNewYearsEve = nowParts.month === 12 && nowParts.day === 31;
  const celebrating = isActualBirthday || hashTriggered || previewActive || forcePreview;
  const targetYear = isActualBirthday ? nowParts.year : nowParts.month === 12 ? nowParts.year + 1 : nowParts.year;

  useEffect(() => {
    if (forcePreview) {
      setPreviewActive(true);
      setEffectsPaused(false);
      setModalOpen(true);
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
        setModalOpen(true);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  // 3D-perspective canvas physics engine (confetti + fireworks)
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

    const confettiCount = width < 640 ? 44 : 84;
    const confetti: ConfettiPiece[] = Array.from({ length: confettiCount }, () => {
      const depth = 0.55 + Math.random() * 0.75;
      return {
        x: Math.random() * width,
        y: Math.random() * height - height * 0.3,
        vx: (Math.random() - 0.5) * 0.9,
        vy: (1.05 + Math.random() * 1.45) * depth,
        w: (6 + Math.random() * 7) * depth,
        h: (3 + Math.random() * 4) * depth,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        rotZ: Math.random() * Math.PI * 2,
        rotX: Math.random() * Math.PI * 2,
        vRotZ: (Math.random() - 0.5) * 0.08,
        vRotX: 0.04 + Math.random() * 0.08,
        swayPhase: Math.random() * Math.PI * 2,
        depth,
      };
    });

    const sparks: Spark[] = [];
    const rockets: Rocket[] = [];

    const spawnBurst = (cx: number, cy: number, count = 42) => {
      const primary = PALETTE[Math.floor(Math.random() * (PALETTE.length - 1))];
      const secondary = Math.random() > 0.45 ? '#F8FAFC' : PALETTE[Math.floor(Math.random() * 3)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = 1.6 + Math.random() * 4.4;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.014,
          color: i % 3 === 0 ? secondary : primary,
          radius: 1.4 + Math.random() * 1.8,
        });
      }
    };

    const launchRocket = (targetX?: number, targetY?: number) => {
      rockets.push({
        x: targetX ?? width * (0.14 + Math.random() * 0.72),
        y: height + 10,
        vy: -(8.5 + Math.random() * 3.5),
        targetY: targetY ?? height * (0.14 + Math.random() * 0.34),
        color: PALETTE[Math.floor(Math.random() * (PALETTE.length - 1))],
        trail: [],
      });
    };

    burstTriggerRef.current = (x?: number, y?: number, volley = 1) => {
      if (x !== undefined && y !== undefined) {
        spawnBurst(x, y, 48);
        playFireworkPop();
        return;
      }
      for (let i = 0; i < volley; i++) {
        window.setTimeout(() => {
          launchRocket();
          if (i === 0) playFireworkPop();
        }, i * 180);
      }
    };

    // Opening celebratory volley
    launchRocket(width * 0.28, height * 0.24);
    window.setTimeout(() => launchRocket(width * 0.72, height * 0.22), 340);

    let lastAutoRocket = performance.now();
    let rafId = 0;

    const frame = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      // Gentle periodic firework rocket every ~4.6s
      if (time - lastAutoRocket > 4600) {
        lastAutoRocket = time;
        launchRocket();
      }

      // Draw & update 3D-tumbling confetti ribbons
      for (const p of confetti) {
        p.swayPhase += 0.025;
        p.x += p.vx + Math.sin(p.swayPhase) * 0.65 * p.depth;
        p.y += p.vy;
        p.rotZ += p.vRotZ;
        p.rotX += p.vRotX;

        if (p.y > height + 24) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;

        // Pseudo-3D foreshortening on X rotation gives authentic tumbling glint
        const tiltY = Math.cos(p.rotX);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotZ);
        ctx.globalAlpha = 0.45 + Math.abs(tiltY) * 0.48;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, (-p.h * Math.max(0.22, Math.abs(tiltY))) / 2, p.w, p.h * Math.max(0.22, Math.abs(tiltY)));
        ctx.restore();
      }

      // Draw & update rising firework rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();
        r.y += r.vy;
        r.vy *= 0.985;

        ctx.save();
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          ctx.globalAlpha = (t / r.trail.length) * 0.55;
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy > -1.2) {
          spawnBurst(r.x, r.y, 44);
          rockets.splice(i, 1);
        }
      }

      // Draw & update sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.965;
        s.vy = s.vy * 0.965 + 0.06;
        s.alpha -= s.decay;
        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = s.color;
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

  const handleCelebrateClick = useCallback(() => {
    playCelebrationChime();
    burstTriggerRef.current?.(undefined, undefined, 5);
    setCheers((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem(CELEBRATE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    setJustCheered(true);
    window.setTimeout(() => setJustCheered(false), 1800);
  }, []);

  const handleOpenPreview = () => {
    playCelebrationChime();
    setPreviewActive(true);
    setEffectsPaused(false);
    setModalOpen(true);
  };

  const handleCloseExperience = () => {
    playTick();
    setModalOpen(false);
    setPreviewActive(false);
    setHashTriggered(false);
    if (typeof window !== 'undefined' && window.location.hash === '#birthday') {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    onExitPreview?.();
  };

  const wishWhatsAppUrl = useMemo(() => {
    const msg = encodeURIComponent(
      `Happy Birthday Praise! Wishing you an incredible ${targetYear} ahead.`
    );
    return `https://wa.me/263786223289?text=${msg}`;
  }, [targetYear]);

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 16,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  // Render nothing on ordinary days unless preview/hash triggered
  if (!celebrating && !isNewYearsEve) return null;

  return (
    <>
      {/* Full-viewport 3D-perspective confetti & firework canvas (never blocks clicks) */}
      {celebrating && !effectsPaused && !reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 h-full w-full"
        />
      )}

      {/* Subtle Floating Corner Trigger */}
      <div className="fixed bottom-20 left-4 z-40 md:bottom-5 md:left-5 flex items-center gap-2">
        {celebrating ? (
          <>
            <button
              type="button"
              onClick={() => {
                playTick();
                setModalOpen(true);
              }}
              className="group inline-flex min-h-[42px] items-center gap-2 rounded-full border border-amber-400/50 bg-[#171130]/92 px-4 py-2 text-xs font-semibold text-amber-200 backdrop-blur-xl shadow-[0_12px_30px_rgba(4,2,14,0.6),0_0_20px_rgba(251,191,36,0.18)] transition-all hover:border-amber-300 hover:text-white whitespace-nowrap"
            >
              <Cake className="h-3.5 w-3.5 text-amber-400 transition-transform group-hover:scale-110" aria-hidden="true" />
              <span>Jan 1 · Birthday Mode</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTick();
                setEffectsPaused((prev) => !prev);
              }}
              aria-label={effectsPaused ? 'Resume birthday animations' : 'Pause birthday animations'}
              className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border border-white/15 bg-[#171130]/90 text-[#C8C2E4] backdrop-blur-xl shadow-[0_10px_24px_rgba(4,2,14,0.5)] hover:border-white/35 hover:text-white"
            >
              {effectsPaused ? (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleOpenPreview}
            className="group inline-flex min-h-[42px] items-center gap-2.5 rounded-full border border-amber-400/40 bg-[#171130]/92 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xl shadow-[0_12px_28px_rgba(4,2,14,0.55),0_0_16px_rgba(251,191,36,0.14)] transition-all hover:border-amber-300/80 whitespace-nowrap"
          >
            <Cake className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="font-mono tabular-nums text-amber-200">
              {formatCountdownToJan1(nowParts)}
            </span>
            <span className="text-white/30" aria-hidden="true">·</span>
            <span className="text-[#DDD6FE] group-hover:text-white">Preview Birthday</span>
          </button>
        )}
      </div>

      {/* Interactive 3D-Tilting Holographic Birthday Monolith Modal */}
      <AnimatePresence>
        {celebrating && modalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Praise Masunga January 1 Birthday Celebration"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                playTick();
                setModalOpen(false);
              } else {
                burstTriggerRef.current?.(e.clientX, e.clientY, 1);
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#090616]/68 p-5 backdrop-blur-md"
          >
            <div className="perspective-1200 w-full max-w-[490px]">
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0,
                  rotateX: tilt.rx,
                  rotateY: tilt.ry,
                }}
                exit={{ opacity: 0, scale: 0.94, y: 12 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                onMouseMove={handleCardMove}
                onMouseLeave={resetTilt}
                className="relative overflow-hidden rounded-[28px] border border-amber-300/35 bg-[linear-gradient(155deg,#1C1340_0%,#110B28_58%,#1E1032_100%)] p-7 sm:p-9 text-center shadow-[0_32px_80px_rgba(2,1,12,0.82),0_0_42px_rgba(251,191,36,0.18),inset_0_1px_0_rgba(255,255,255,0.2)]"
              >
                {/* Dynamic cursor-tracked holographic sheen */}
                <div
                  className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                  style={{
                    background: `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, rgba(251,191,36,0.16), rgba(167,139,250,0.08) 42%, transparent 70%)`,
                  }}
                  aria-hidden="true"
                />

                {/* Top Close & Mode Controls */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                    January 1 · {targetYear}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playTick();
                      setModalOpen(false);
                    }}
                    aria-label="Close birthday card"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 hover:border-white/35 hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Sculptural Emblem */}
                <div className="relative z-10 mt-6 flex flex-col items-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-300/40 bg-gradient-to-br from-amber-400/25 via-violet-500/20 to-orange-500/20 shadow-[0_12px_30px_rgba(251,191,36,0.22)]">
                    <Cake className="h-8 w-8 text-amber-300" aria-hidden="true" />
                  </div>

                  <h2
                    className="mt-5 font-display font-extrabold text-white leading-[1.08] tracking-[-0.028em]"
                    style={{ fontSize: 'clamp(1.75rem, 4vw, 2.35rem)' }}
                  >
                    Happy Birthday, Praise Masunga
                  </h2>
                  <p className="mt-2 font-display text-base font-semibold text-amber-200/95">
                    And a bold, unforgettable {targetYear}.
                  </p>

                  <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-[#C8C2E4]">
                    Every January 1 (CAT), PraiseTechzw transforms with live 3D-tilting ribbons,
                    interactive firework volleys, and direct birthday wishes. Tap the sky outside
                    or celebrate below to launch a grand finale.
                  </p>

                  {/* Interactive Actions */}
                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3 w-full">
                    <button
                      type="button"
                      onClick={handleCelebrateClick}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-amber-200/60 bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#EA580C] px-5 py-2.5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(234,88,12,0.42)] transition-transform hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>{justCheered ? 'Cheers Launched!' : 'Launch Fireworks'}</span>
                    </button>

                    <a
                      href={wishWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playTick()}
                      aria-label={`Send a birthday wish on WhatsApp to ${CONTACT_WHATSAPP_DISPLAY}`}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-5 py-2.5 text-sm font-semibold text-emerald-200 transition-colors hover:border-emerald-300 hover:bg-emerald-500/25 hover:text-white whitespace-nowrap"
                    >
                      <SocialIcon platform="whatsapp" className="h-4 w-4 text-emerald-400" />
                      <span>Send Wish</span>
                    </a>
                  </div>

                  {/* Quiet Footer Controls */}
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/[0.08] pt-4 w-full text-xs text-[#9E97C2]">
                    {cheers > 0 && (
                      <span className="font-mono tabular-nums text-amber-200/90">
                        {cheers} celebration{cheers === 1 ? '' : 's'} launched
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playTick();
                        setEffectsPaused((prev) => !prev);
                      }}
                      className="hover:text-white underline-offset-4 hover:underline"
                    >
                      {effectsPaused ? 'Resume effects' : 'Pause effects'}
                    </button>
                    {!isActualBirthday && (
                      <button
                        type="button"
                        onClick={handleCloseExperience}
                        className="hover:text-white underline-offset-4 hover:underline"
                      >
                        Exit preview
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
