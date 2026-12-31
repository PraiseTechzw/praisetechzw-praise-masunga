import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { Download, Menu, X, ArrowUpRight, Home, Briefcase, Layers, User, Mail, MessageSquarePlus } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { MagneticWrap } from './MagneticWrap';
import { LiquidButton } from './LiquidButton';
import { PWAInstallButton } from './PWAInstallButton';
import { playHover, playPress, playTick } from '../utils/sound';

interface NavbarProps {
  onOpenCV: () => void;
  onOpenFeedback?: () => void;
}

const NAV_LINKS = [
  {
    id: 'top',
    label: 'Home',
    tabLabel: 'Home',
    href: '#top',
    icon: Home,
    hoverIcon: { y: -2, scale: 1.18, rotate: 0, x: 0 },
  },
  {
    id: 'projects',
    label: 'Projects',
    tabLabel: 'Work',
    href: '#projects',
    icon: Briefcase,
    hoverIcon: { y: -1.5, scale: 1.18, rotate: -10, x: 0 },
  },
  {
    id: 'technologies',
    label: 'Technologies',
    tabLabel: 'Stack',
    href: '#technologies',
    icon: Layers,
    hoverIcon: { y: -2.5, scale: 1.18, rotate: 8, x: 0 },
  },
  {
    id: 'about',
    label: 'About',
    tabLabel: 'About',
    href: '#about',
    icon: User,
    hoverIcon: { y: -2, scale: 1.16, rotate: 0, x: 0 },
  },
  {
    id: 'contact',
    label: 'Contact',
    tabLabel: 'Contact',
    href: '#contact',
    icon: Mail,
    hoverIcon: { y: -1.5, scale: 1.18, rotate: -6, x: 1.5 },
  },
];

export const Navbar: React.FC<NavbarProps> = ({ onOpenCV, onOpenFeedback }) => {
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
            <span className="mt-1 font-sans text-[11px] font-medium tracking-[-0.005em] text-[#555075] dark:text-[#B9B3D6]">
              by Praise Masunga
            </span>
          </div>
        </a>

        {/* Zone 2: Recessed neumorphic navigation dock with animated spring hover pill & icon choreography */}
        <nav
          aria-label="Primary navigation"
          onMouseLeave={() => setHoveredId(null)}
          className="hidden md:flex items-center gap-1 rounded-full neu-inset-sm p-1.5 font-sans text-[13.5px] font-semibold tracking-[-0.01em]"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            const isHovered = hoveredId === link.id;
            const Icon = link.icon;
            return (
              <motion.a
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
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                className={`group relative px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  isHovered
                    ? 'text-white'
                    : isActive
                    ? 'text-[#5B21B6] dark:text-white'
                    : 'text-[#433E63] dark:text-[#AEA7CE]'
                }`}
              >
                {/* Sliding Solid Violet Hover Pill */}
                {isHovered && (
                  <motion.span
                    layoutId="nav-hover-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 30, mass: 0.8 }}
                    className="absolute inset-0 rounded-full bg-[#6D28D9] dark:bg-[#7C3AED] shadow-[0_8px_22px_rgba(109,40,217,0.44),inset_0_1px_0_rgba(255,255,255,0.28)]"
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

                {/* Animated Icon + Label Lift */}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <motion.span
                    className="inline-flex items-center justify-center"
                    animate={
                      isHovered
                        ? link.hoverIcon
                        : { y: 0, x: 0, scale: 1, rotate: 0 }
                    }
                    transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 transition-colors duration-200 ${
                        isHovered
                          ? 'text-[#FDE68A]'
                          : isActive
                          ? 'text-[#EA580C] dark:text-[#FB923C]'
                          : 'opacity-55'
                      }`}
                      aria-hidden="true"
                    />
                  </motion.span>
                  <motion.span
                    animate={isHovered ? { y: -0.75 } : { y: 0 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 24 }}
                    className="relative"
                  >
                    {link.label}
                  </motion.span>
                  {isActive && !isHovered && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#EA580C] shadow-[0_0_6px_rgba(234,88,12,0.65)]"
                      aria-hidden="true"
                    />
                  )}
                </span>

                {/* Sliding Solid Orange Micro-Underline Inside Hover Pill */}
                {isHovered && (
                  <motion.span
                    layoutId="nav-hover-indicator"
                    transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                    className="pointer-events-none absolute bottom-1 left-1/2 h-[2px] w-5 -translate-x-1/2 rounded-full bg-[#FBBF24]"
                    aria-hidden="true"
                  />
                )}
              </motion.a>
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
                className="px-5 py-2.5 font-sans text-[13.5px]"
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
        <div className="absolute inset-0 bg-black/[0.08] dark:bg-white/[0.1]" />
        <motion.div
          style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
          className="absolute inset-0 bg-[#EA580C]"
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
              <nav className="flex flex-col gap-1 font-sans" aria-label="Mobile navigation">
                {NAV_LINKS.map((link) => {
                  const isActive = activeId === link.id;
                  const Icon = link.icon;
                  return (
                    <motion.a
                      key={link.href}
                      href={link.href}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => handleLinkClick(link.id)}
                      whileHover={{ x: 5 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                      className={`group flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'neu-inset-sm text-[#5B21B6] dark:text-white'
                          : 'text-[var(--ink-primary)] hover:bg-[#6D28D9]/10 hover:text-[#5B21B6] dark:hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        {isActive ? (
                          <span
                            className="h-2 w-2 rounded-full bg-[#EA580C] shadow-[0_0_6px_rgba(234,88,12,0.65)]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Icon
                            className="h-4 w-4 opacity-55 transition-transform duration-200 group-hover:scale-110 group-hover:opacity-100 group-hover:text-[#EA580C]"
                            aria-hidden="true"
                          />
                        )}
                        <span>{link.label}</span>
                      </span>
                      <ArrowUpRight
                        className={`h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                          isActive ? 'text-[#EA580C] dark:text-[#FB923C]' : 'opacity-40 group-hover:opacity-100'
                        }`}
                        aria-hidden="true"
                      />
                    </motion.a>
                  );
                })}
              </nav>

              <div className="mt-3 border-t border-[var(--hairline)] pt-3 space-y-2 sm:hidden">
                <LiquidButton
                  variant="gold"
                  surface="auto"
                  onClick={() => {
                    playPress();
                    setMobileOpen(false);
                    onOpenCV();
                  }}
                  className="w-full py-3 font-sans text-sm"
                >
                  <Download className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                  <span>Download CV</span>
                </LiquidButton>
                <div className="flex flex-col gap-2">
                  <PWAInstallButton variant="drawer" />
                  {onOpenFeedback && (
                    <button
                      type="button"
                      onClick={() => {
                        playTick();
                        setMobileOpen(false);
                        onOpenFeedback();
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--hairline)] neu-raised-sm px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)]"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                      <span>Send Feedback</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>

      {/* Thumb-friendly Floating Frosted Mobile Bottom Tab Bar (4 tabs) */}
      <nav
        aria-label="Mobile bottom tab bar"
        className="fixed inset-x-3 bottom-3 z-40 md:hidden flex items-center justify-around rounded-full border border-white/55 dark:border-white/14 bg-[#F5F4FB]/82 dark:bg-[#140E2A]/84 p-1.5 font-sans shadow-[0_14px_38px_rgba(12,8,30,0.22),inset_0_1px_0_rgba(255,255,255,0.6)] dark:shadow-[0_16px_44px_rgba(2,1,12,0.72),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl backdrop-saturate-150"
      >
        {NAV_LINKS.map((link) => {
          const Icon = link.icon;
          const isActive = activeId === link.id;
          return (
            <motion.a
              key={link.id}
              href={link.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleLinkClick(link.id)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 480, damping: 24 }}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-[#5B21B6] dark:text-white'
                  : 'text-[#555075] dark:text-[#A9A2CA]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-tab-active-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-[#6D28D9]/12 dark:bg-[#6D28D9]/35 border border-[#6D28D9]/25 dark:border-violet-400/30"
                />
              )}
              <Icon
                className={`relative z-10 h-4 w-4 ${
                  isActive ? 'text-[#EA580C] dark:text-[#FBBF24]' : ''
                }`}
                aria-hidden="true"
              />
              <span className="relative z-10 leading-none">{link.tabLabel}</span>
            </motion.a>
          );
        })}
      </nav>
    </>
  );
};
