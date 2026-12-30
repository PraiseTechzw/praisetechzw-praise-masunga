import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Wifi,
  Puzzle,
  Grid3x3,
  BookOpen,
  ShoppingCart,
  Wallet,
  Flower2,
  School,
  GraduationCap,
  HeartHandshake,
  Code2,
  Building2,
  Smartphone,
  Globe,
  Monitor,
  ExternalLink,
  Lock,
} from 'lucide-react';
import { PROJECTS, ProjectCategory, ProjectItem } from '../data/portfolio';
import { TechDock } from './TechDock';
import { TiltSurface } from './TiltSurface';
import { MagneticWrap } from './MagneticWrap';
import { LiquidButton } from './LiquidButton';
import { playPop, playPress, playTick } from '../utils/sound';

interface ProjectsSectionProps {
  onSelectProject: (project: ProjectItem) => void;
}

const CATEGORIES: ProjectCategory[] = ['All', 'Apps', 'Games', 'AI', 'Web'];

function ProjectIcon({
  iconKey,
  color,
  size = 'h-7 w-7',
}: {
  iconKey: ProjectItem['iconKey'];
  color: string;
  size?: string;
}) {
  const style = { color };
  switch (iconKey) {
    case 'wifi':
      return <Wifi className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'puzzle':
      return <Puzzle className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'grid':
      return <Grid3x3 className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'cart':
      return <ShoppingCart className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'lotus':
      return <Flower2 className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'school':
      return <School className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'graduation':
      return <GraduationCap className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'heart':
      return <HeartHandshake className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'code':
      return <Code2 className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
    case 'hotel':
      return <Building2 className={size} style={style} strokeWidth={2.1} aria-hidden="true" />;
  }
}

const CARD_BORDER_MAP: Record<ProjectItem['mockupTheme'], string> = {
  airlink: 'border-cyan-400/40 hover:border-cyan-300/75',
  wordverse: 'border-purple-400/40 hover:border-purple-300/75',
  tsoro: 'border-cyan-400/40 hover:border-cyan-300/75',
  oria: 'border-emerald-400/40 hover:border-emerald-300/75',
  campus: 'border-orange-400/45 hover:border-orange-300/80',
  payyigi: 'border-emerald-400/40 hover:border-emerald-300/75',
  neria: 'border-violet-400/40 hover:border-violet-300/75',
  web: 'border-white/12 hover:border-violet-400/50',
};

const ICON_COLOR_MAP: Record<ProjectItem['mockupTheme'], string> = {
  airlink: '#38BDF8',
  wordverse: '#D8B4FE',
  tsoro: '#67E8F9',
  oria: '#6EE7B7',
  campus: '#FDBA74',
  payyigi: '#34D399',
  neria: '#C4B5FD',
  web: '#C4B5FD',
};

const LEFT_SCRIM_MAP: Record<ProjectItem['mockupTheme'], string> = {
  airlink: 'from-[#0A1D33]/96 via-[#0A1D33]/72 to-transparent',
  wordverse: 'from-[#1E1047]/96 via-[#1E1047]/70 to-transparent',
  tsoro: 'from-[#0C2137]/96 via-[#0C2137]/68 to-transparent',
  oria: 'from-[#082622]/98 via-[#082622]/86 to-transparent',
  campus: 'from-[#5A1F06]/96 via-[#5A1F06]/68 to-transparent',
  payyigi: 'from-[#0E1E2B]/96 via-[#0E1E2B]/72 to-transparent',
  neria: 'from-[#2A0E57]/96 via-[#2A0E57]/68 to-transparent',
  web: 'from-[#130E28]/95 via-[#130E28]/65 to-transparent',
};

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({ onSelectProject }) => {
  const [category, setCategory] = useState<ProjectCategory>('All');
  const [compactView, setCompactView] = useState(false);
  const [activeTech, setActiveTech] = useState<string | null>(null);

  const matchesFilters = (p: ProjectItem) => {
    if (category !== 'All' && p.category !== category) return false;
    if (
      activeTech &&
      !p.stack.some((s) => s.toLowerCase().includes(activeTech.toLowerCase()))
    ) {
      return false;
    }
    return true;
  };

  const featuredProducts = useMemo(() => {
    const list = PROJECTS.filter((p) => p.group === 'product').filter(matchesFilters);
    if (compactView && category === 'All' && !activeTech) {
      return list.slice(0, 4);
    }
    return list;
  }, [category, activeTech, compactView]);

  const webPlatforms = useMemo(
    () => PROJECTS.filter((p) => p.group === 'platform').filter(matchesFilters),
    [category, activeTech]
  );

  const totalMatches = featuredProducts.length + webPlatforms.length;

  return (
    <section
      id="projects"
      className="relative z-20 scroll-mt-20 bg-[#F5F4FB] dark:bg-[#120D24]"
    >
      <div className="relative -mt-8 sm:-mt-12 rounded-t-[36px] sm:rounded-t-[48px] border-t border-white/[0.11] bg-[var(--band-bg)] pb-20 pt-12 sm:pb-24 sm:pt-16 text-[var(--band-ink)] shadow-[0_-18px_50px_rgba(16,12,36,0.16)] dark:shadow-[0_-22px_56px_rgba(2,1,10,0.68)] overflow-hidden">
        {/* Subtle luminous top-edge specular highlight */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/40 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none mx-auto mb-8 flex justify-center sm:hidden"
          aria-hidden="true"
        >
          <span className="h-1 w-12 rounded-full bg-white/15" />
        </div>

        {/* Soft ambient top glow */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[280px] bg-[radial-gradient(48%_70%_at_50%_0%,rgba(109,40,217,0.18),transparent_72%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-[1220px] px-6">
          {/* Section Header Row */}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="shrink-0">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#FB923C]">
                Featured Products
              </p>
              <h2 className="mt-1.5 font-display text-[32px] sm:text-[38px] font-extrabold text-white leading-[1.08]">
                Selected Work
              </h2>
            </div>

            <div
              className="hidden lg:block h-px flex-1 mx-6 bg-gradient-to-r from-white/15 via-white/10 to-transparent max-w-[72px]"
              aria-hidden="true"
            />

            <p className="max-w-[44ch] text-[15px] leading-[1.6] text-[var(--band-ink-muted)] lg:mr-auto">
              Mobile apps, desktop software, games, and live platforms built for everyday users and real organisations.
            </p>

            <MagneticWrap strength={0.18} className="self-start lg:self-auto">
              <LiquidButton
                variant="gold"
                surface="band"
                onClick={() => {
                  playPress();
                  setCategory('All');
                  setActiveTech(null);
                  setCompactView((prev) => !prev);
                }}
                className="px-6 py-3 text-sm"
              >
                <span>{compactView ? 'View All Projects (12)' : 'Compact View (4)'}</span>
                <ArrowRight
                  className="liquid-accent-icon h-4 w-4 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </LiquidButton>
            </MagneticWrap>
          </div>

          {/* Clean Segmented Filter Bar */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Filter projects by category"
              className="neu-band-inset inline-flex flex-wrap items-center gap-1 rounded-full p-1.5"
            >
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      playTick();
                      setCategory(cat);
                      if (cat !== 'All') setCompactView(false);
                    }}
                    className={`relative rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'text-white' : 'text-[var(--band-ink-muted)] hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="project-filter-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#4C1D95] shadow-[0_6px_16px_rgba(109,40,217,0.5),inset_0_1px_0_rgba(255,255,255,0.28)]"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              {activeTech && (
                <button
                  type="button"
                  onClick={() => {
                    playTick();
                    setActiveTech(null);
                  }}
                  className="text-xs font-semibold text-[#FDBA74] hover:text-white underline underline-offset-4"
                >
                  Clear {activeTech}
                </button>
              )}
              <p className="font-mono text-xs text-[var(--band-ink-muted)] tabular-nums">
                Showing {totalMatches} of {PROJECTS.length} projects
              </p>
            </div>
          </div>

          {/* Empty State */}
          {totalMatches === 0 ? (
            <div className="mt-8 rounded-3xl neu-band-inset p-12 text-center">
              <p className="font-display text-lg font-bold text-white">
                No matching projects in this view
              </p>
              <p className="mt-2 text-sm text-[var(--band-ink-muted)]">
                Try clearing the active technology filter or selecting another category.
              </p>
              <LiquidButton
                variant="gold"
                surface="band"
                onClick={() => {
                  playTick();
                  setCategory('All');
                  setActiveTech(null);
                  setCompactView(false);
                }}
                className="mt-5 px-5 py-2.5 text-sm"
              >
                Reset Filters
              </LiquidButton>
            </div>
          ) : (
            <>
              {/* 1. Featured Products Grid (3D Visual Cards) */}
              {featuredProducts.length > 0 && (
                <div
                  className={`mt-8 grid grid-cols-1 gap-6 ${
                    featuredProducts.length === 1
                      ? 'md:grid-cols-1 max-w-xl'
                      : featuredProducts.length === 2
                      ? 'md:grid-cols-2'
                      : featuredProducts.length === 4
                      ? 'md:grid-cols-2 xl:grid-cols-4'
                      : 'md:grid-cols-2 lg:grid-cols-3'
                  }`}
                >
                  <AnimatePresence mode="popLayout">
                    {featuredProducts.map((project) => (
                      <motion.div
                        key={project.id}
                        layout
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <TiltSurface maxTilt={4} scaleOnHover={1.015} className="h-full">
                          <button
                            type="button"
                            onClick={() => {
                              playPop();
                              onSelectProject(project);
                            }}
                            className={`group relative flex h-full min-h-[234px] w-full flex-col justify-between overflow-hidden rounded-[24px] border bg-gradient-to-br ${project.gradientClass} ${CARD_BORDER_MAP[project.mockupTheme]} text-left shadow-[-5px_-5px_16px_rgba(94,76,168,0.16),10px_14px_30px_rgba(4,2,14,0.68),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-200 hover:shadow-[-6px_-6px_18px_rgba(118,96,204,0.22),12px_18px_38px_rgba(4,2,14,0.78),inset_0_1px_0_rgba(255,255,255,0.3)]`}
                          >
                            {/* Full-bleed 3D product render positioned cleanly on the right */}
                            {project.coverImage && (
                              <>
                                <img
                                  src={project.coverImage}
                                  alt={`${project.name} 3D showcase`}
                                  referrerPolicy="no-referrer"
                                  className="absolute inset-0 h-full w-full object-cover object-right transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                                />
                                <div
                                  className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${LEFT_SCRIM_MAP[project.mockupTheme]}`}
                                  style={{ width: project.id === 'oria' ? '78%' : '74%' }}
                                  aria-hidden="true"
                                />
                              </>
                            )}

                            {/* Left Icon + Title + Subtitle */}
                            <div className="relative z-10 p-5 pb-3 max-w-[68%]">
                              <div className="mb-3 inline-flex items-center justify-center drop-shadow-md transition-transform duration-200 group-hover:scale-105">
                                <ProjectIcon
                                  iconKey={project.iconKey}
                                  color={ICON_COLOR_MAP[project.mockupTheme]}
                                />
                              </div>
                              <h3 className="font-display text-[20px] font-extrabold tracking-[-0.018em] text-white leading-tight drop-shadow-sm">
                                {project.name}
                              </h3>
                              <p className="mt-1 text-xs font-medium text-white/85 leading-snug">
                                {project.subtitle}
                              </p>
                              {project.role && (
                                <p className="mt-1.5 text-[11px] font-semibold text-[#FDE68A]/90">
                                  {project.role}
                                </p>
                              )}
                            </div>

                            {/* Sleek Floating Neumorphic Dark Dock Bar */}
                            <div className="relative z-10 mx-2.5 mb-2.5 flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0B071C]/90 px-3.5 py-2.5 shadow-[inset_2px_2px_6px_rgba(3,1,10,0.7),inset_-1px_-1px_4px_rgba(120,96,210,0.16)] backdrop-blur-md">
                              <div className="flex items-center gap-2 text-xs min-w-0">
                                <span className="font-semibold text-emerald-300 truncate">
                                  {project.status}
                                </span>
                                {project.version && (
                                  <>
                                    <span className="text-white/30" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="font-mono text-[11px] text-white/80 tabular-nums shrink-0">
                                      {project.version}
                                    </span>
                                  </>
                                )}
                              </div>

                              <div className="flex items-center gap-2 text-white/85 shrink-0">
                                {project.platforms.includes('android') && (
                                  <Smartphone className="h-3.5 w-3.5" aria-label="Android" />
                                )}
                                {project.platforms.includes('web') && (
                                  <Globe className="h-3.5 w-3.5" aria-label="Web" />
                                )}
                                {project.platforms.includes('desktop') && (
                                  <Monitor className="h-3.5 w-3.5" aria-label="Desktop" />
                                )}
                                <ArrowUpRight
                                  className="h-4 w-4 text-white/75 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                                  aria-hidden="true"
                                />
                              </div>
                            </div>
                          </button>
                        </TiltSurface>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}

              {/* 2. Websites, Education Platforms & Institutional Systems */}
              {webPlatforms.length > 0 && (
                <div className={featuredProducts.length > 0 ? 'mt-14 pt-12 border-t border-white/[0.08]' : 'mt-8'}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#A78BFA]">
                        Client &amp; Institutional Builds
                      </p>
                      <h3 className="mt-1 font-display text-2xl sm:text-[28px] font-extrabold tracking-[-0.02em] text-white leading-tight">
                        Websites, Education Platforms &amp; Institutional Systems
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--band-ink-muted)] max-w-[38ch]">
                      Digital platforms built for schools, organisations, hospitality teams, and business clients.
                    </p>
                  </div>

                  <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {webPlatforms.map((site) => (
                      <article
                        key={site.id}
                        className="group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-white/[0.1] neu-band-raised transition-all duration-200 hover:-translate-y-1 hover:border-violet-400/45"
                      >
                        {/* Sleek Browser Window Frame with Real Live Screenshot */}
                        <button
                          type="button"
                          onClick={() => {
                            playPop();
                            onSelectProject(site);
                          }}
                          aria-label={`View details for ${site.name}`}
                          className="relative block w-full text-left focus-visible:outline-offset-[-2px]"
                        >
                          {/* Subtle Window Chrome Strip */}
                          <div className="flex items-center gap-2 border-b border-white/[0.08] bg-[#0B071C]/95 px-3.5 py-2.5">
                            <span className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                              <span className="h-2.5 w-2.5 rounded-full bg-rose-400/75" />
                              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/75" />
                              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/75" />
                            </span>

                            <div className="mx-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-md bg-white/[0.05] px-2.5 py-1 font-mono text-[10.5px] text-[var(--band-ink-muted)] border border-white/[0.05]">
                              {site.repoPrivate ? (
                                <Lock className="h-2.5 w-2.5 shrink-0 text-[#FBBF24]" aria-hidden="true" />
                              ) : (
                                <Globe className="h-2.5 w-2.5 shrink-0 text-emerald-400" aria-hidden="true" />
                              )}
                              <span className="truncate">{site.domain ?? site.status}</span>
                            </div>
                          </div>

                          {/* Real Captured Website Screenshot */}
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E0A20]">
                            {site.coverImage ? (
                              <img
                                src={site.coverImage}
                                alt={`${site.name} live website screenshot`}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <ProjectIcon
                                  iconKey={site.iconKey}
                                  color={site.accentHex}
                                  size="h-9 w-9"
                                />
                              </div>
                            )}
                            <div
                              className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#16102E]/75 to-transparent"
                              aria-hidden="true"
                            />
                          </div>
                        </button>

                        {/* Body Copy & Dual Actions */}
                        <div className="flex flex-1 flex-col justify-between p-5 pt-4">
                          <div>
                            <p className="text-[11px] font-semibold text-[#FDBA74]/95">
                              {site.categoryLabel}
                              {site.role ? ` · ${site.role}` : ''}
                            </p>
                            <h4 className="mt-1 font-display text-[19px] font-extrabold text-white leading-snug">
                              {site.name}
                            </h4>
                            <p className="mt-1.5 text-xs sm:text-[13.5px] leading-[1.6] text-[var(--band-ink-muted)]">
                              {site.summary}
                            </p>
                            <p className="mt-3 font-mono text-[11px] text-[#C4B5FD]/85">
                              {site.stack.join(' · ')}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
                            <button
                              type="button"
                              onClick={() => {
                                playPop();
                                onSelectProject(site);
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#FB923C] transition-colors"
                            >
                              <span>View Details</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>

                            {site.liveUrl && (
                              <a
                                href={site.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => playTick()}
                                className="neu-band-raised-sm inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--band-ink)] hover:border-amber-400/50 hover:text-[#FDE68A]"
                              >
                                <span>{site.status === 'Demo' ? 'Demo' : 'Visit Site'}</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Technologies I Work With Capsule Bar */}
          <TechDock activeTech={activeTech} onSelectTech={setActiveTech} />
        </div>
      </div>
    </section>
  );
};
