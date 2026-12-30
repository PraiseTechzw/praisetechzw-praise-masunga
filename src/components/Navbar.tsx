import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { Download, Menu, X, ArrowUpRight, Home, Briefcase, Layers, Mail } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { MagneticWrap } from './MagneticWrap';
import { LiquidButton } from './LiquidButton';
import { playHover, playPress, playTick } from '../utils/sound';

interface NavbarProps {
  onOpenCV: () => void;
}

const NAV_LINKS = [
  { id: 'top', label: 'Home', tabLabel: 'Home', href: '#top', icon: Home },
  { id: 'projects', label: 'Projects', tabLabel: 'Work', href: '#projects', icon: Briefcase },
  { id: 'technologies', label: 'Technologies', tabLabel: 'Stack', href: '#technologies', icon: Layers },
  { id: 'contact', label: 'Contact', tabLabel: 'Contact', href: '#contact', icon: Mail },
];

export const Navbar: React.FC<NavbarProps> = ({ onOpenCV }) => {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>('top');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
      if (window.scrollY < 240) {
        setActiveId('top');
      } else if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 80
      ) {
        setActiveId('contact');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: 0.05 }
    );

    NAV_LINKS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, []);

  const handleLinkClick = (id: string) => {
    playTick();
    setActiveId(id);
    setMobileOpen(false);
  };

  return (
    <>
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-[#F5F4FB]/76 dark:bg-[#120D24]/74 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_10px_36px_rgba(20,16,44,0.09)] dark:shadow-[0_14px_40px_rgba(2,1,10,0.58)]'
          : 'bg-[#F5F4FB]/68 dark:bg-[#120D24]/64 backdrop-blur-xl backdrop-saturate-150'
      }`}
    >
      <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-4 sm:gap-8 px-6 py-3 sm:py-3.5">
        {/* Zone 1: Borderless animated 3D P mark + stacked brand lockup */}
        <a
          href="#top"
          onClick={() => handleLinkClick('top')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group focus-visible:outline-offset-4 rounded-xl"
        >
          <BrandMark size={40} />
          <div className="flex flex-col leading-none">
            <span className="font-display text-[17px] font-extrabold tracking-[-0.025em] text-[#110D2B] dark:text-white transition-colors group-hover:text-[#5B21B6] dark:group-hover:text-[#C4B5FD]">
              PraiseTechzw
            </span>
            <span className="mt-1 text-[11px] font-semibold tracking-[-0.01em] text-[#555075] dark:text-[#B9B3D6]">
              by Praise Masunga
            </span>
          </div>
        </a>

        {/* Zone 2: Recessed neumorphic navigation dock with bold spring active & sliding hover pills */}
        <nav
          aria-label="Primary navigation"
          onMouseLeave={() => setHoveredId(null)}
          className="hidden md:flex items-center gap-1 rounded-full neu-inset-sm p-1.5 text-[13.5px] font-semibold"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            const isHovered = hoveredId === link.id;
            const Icon = link.icon;
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                onMouseEnter={() => {
                  if (hoveredId !== link.id) playHover();
                  setHoveredId(link.id);
                }}
                onFocus={() => setHoveredId(link.id)}
                onBlur={() => setHoveredId(null)}
                onClick={() => handleLinkClick(link.id)}
                className={`group relative px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all duration-200 ${
                  isHovered
                    ? 'text-white -translate-y-[1px]'
                    : isActive
                    ? 'text-[#5B21B6] dark:text-white'
                    : 'text-[#433E63] dark:text-[#AEA7CE]'
                }`}
              >
                {/* Unmistakable Sliding Magnetic Hover Pill */}
                {isHovered && (
                  <motion.span
                    layoutId="nav-hover-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-br from-[#6D28D9] via-[#7C3AED] to-[#EA580C] shadow-[0_8px_22px_rgba(109,40,217,0.42),0_0_16px_rgba(249,115,22,0.28),inset_0_1px_0_rgba(255,255,255,0.35)]"
                  />
                )}

                {/* Active Resting Pill (shown when another item is not hovering on top of it) */}
                {isActive && !isHovered && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="neu-raised-sm absolute inset-0 rounded-full border border-white/70 dark:border-white/14"
                  />
                )}

                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <Icon
                    className={`h-3.5 w-3.5 transition-all duration-200 ${
                      isHovered
                        ? 'text-[#FDE68A] scale-110'
                        : isActive
                        ? 'text-[#EA580C] dark:text-[#FB923C]'
                        : 'opacity-55'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{link.label}</span>
                  {isActive && !isHovered && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-gradient-to-br from-[#FBBF24] to-[#EA580C] shadow-[0_0_6px_rgba(249,115,22,0.75)]"
                      aria-hidden="true"
                    />
                  )}
                </span>
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Golden-ring liquid water-fill Download CV + tactile mobile trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:block">
            <MagneticWrap strength={0.18}>
              <LiquidButton
                variant="gold"
                surface="auto"
                onClick={() => {
                  playPress();
                  onOpenCV();
                }}
                className="px-5 py-2.5 text-[13.5px]"
              >
                <Download className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                <span>Download CV</span>
              </LiquidButton>
            </MagneticWrap>
          </div>

          <button
            type="button"
            onClick={() => {
              playTick();
              setMobileOpen((prev) => !prev);
            }}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="neu-raised-sm neu-raised-hover inline-flex md:hidden h-10 w-10 items-center justify-center rounded-full text-[var(--ink-primary)]"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Subtle bottom hairline + smooth scroll-progress filament */}
      <div
        className={`pointer-events-none relative h-px w-full transition-opacity duration-300 ${
          scrolled ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#5B21B6]/18 dark:via-white/12 to-transparent" />
        <motion.div
          style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
          className="absolute inset-0 bg-gradient-to-r from-[#7C3AED] via-[#F97316] to-[#FBBF24]"
        />
      </div>

      {/* Sculpted Neumorphic Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden px-4 pb-4 pt-1"
          >
            <div className="neu-raised rounded-[24px] border border-white/60 dark:border-white/12 bg-[#F5F4FB]/84 dark:bg-[#1A1332]/84 p-3 backdrop-blur-2xl backdrop-saturate-150">
              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                {NAV_LINKS.map((link) => {
                  const isActive = activeId === link.id;
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => handleLinkClick(link.id)}
                      className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition-all ${
                        isActive
                          ? 'neu-inset-sm text-[#5B21B6] dark:text-white'
                          : 'text-[var(--ink-primary)] hover:bg-[var(--surface-inset)]/70'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        {isActive && (
                          <span
                            className="h-2 w-2 rounded-full bg-gradient-to-br from-[#FBBF24] to-[#EA580C] shadow-[0_0_6px_rgba(249,115,22,0.7)]"
                            aria-hidden="true"
                          />
                        )}
                        <span>{link.label}</span>
                      </span>
                      <ArrowUpRight
                        className={`h-4 w-4 ${
                          isActive ? 'text-[#EA580C] dark:text-[#FB923C]' : 'opacity-40'
                        }`}
                        aria-hidden="true"
                      />
                    </a>
                  );
                })}
              </nav>

              <div className="mt-3 border-t border-[var(--hairline)] pt-3 sm:hidden">
                <LiquidButton
                  variant="gold"
                  surface="auto"
                  onClick={() => {
                    playPress();
                    setMobileOpen(false);
                    onOpenCV();
                  }}
                  className="w-full py-3 text-sm"
                >
                  <Download className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                  <span>Download CV</span>
                </LiquidButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>

      {/* Thumb-friendly Floating Frosted Mobile Bottom Tab Bar (4 tabs) */}
      <nav
        aria-label="Mobile bottom tab bar"
        className="fixed inset-x-3 bottom-3 z-40 md:hidden flex items-center justify-around rounded-full border border-white/55 dark:border-white/14 bg-[#F5F4FB]/82 dark:bg-[#140E2A]/84 p-1.5 shadow-[0_14px_38px_rgba(12,8,30,0.22),inset_0_1px_0_rgba(255,255,255,0.6)] dark:shadow-[0_16px_44px_rgba(2,1,12,0.72),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl backdrop-saturate-150"
      >
        {NAV_LINKS.map((link) => {
          const Icon = link.icon;
          const isActive = activeId === link.id;
          return (
            <a
              key={link.id}
              href={link.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleLinkClick(link.id)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10.5px] font-semibold transition-colors ${
                isActive
                  ? 'text-[#5B21B6] dark:text-white'
                  : 'text-[#555075] dark:text-[#A9A2CA]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-tab-active-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-br from-[#7C3AED]/14 to-[#F97316]/12 dark:from-[#7C3AED]/35 dark:to-[#4C1D95]/45 border border-[#7C3AED]/20 dark:border-violet-400/25"
                />
              )}
              <Icon
                className={`relative z-10 h-4 w-4 ${
                  isActive ? 'text-[#EA580C] dark:text-[#FBBF24]' : ''
                }`}
                aria-hidden="true"
              />
              <span className="relative z-10 leading-none">{link.tabLabel}</span>
            </a>
          );
        })}
      </nav>
    </>
  );
};
