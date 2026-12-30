import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Download,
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
} from 'lucide-react';
import { ProjectItem } from '../data/portfolio';
import type { LiveProjectRelease } from '../hooks/useGitHubReleases';
import {
  AssetKindIcon,
  PlatformIcon,
  PLATFORM_META,
  formatBytes,
  pickCardReleaseAssets,
} from './PlatformIcons';
import { useToast } from './FeedbackToast';
import { trackEvent } from '../lib/analytics';
import { TiltSurface } from './TiltSurface';
import { playHover, playOpen, playPop } from '../utils/sound';

export type WorkViewMode = 'bento' | 'index';

interface SelectedWorkShowcaseProps {
  projects: ProjectItem[];
  viewMode: WorkViewMode;
  releasesById?: Record<string, LiveProjectRelease | null>;
  onSelectProject: (project: ProjectItem) => void;
}

function ProjectIcon({
  iconKey,
  color,
  size = 'h-6 w-6',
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
  airlink: 'border-cyan-400/35 hover:border-cyan-300/80',
  wordverse: 'border-purple-400/35 hover:border-purple-300/80',
  tsoro: 'border-cyan-400/35 hover:border-cyan-300/80',
  oria: 'border-emerald-400/35 hover:border-emerald-300/80',
  campus: 'border-orange-400/40 hover:border-orange-300/85',
  payyigi: 'border-emerald-400/35 hover:border-emerald-300/80',
  neria: 'border-violet-400/35 hover:border-violet-300/80',
  web: 'border-white/14 hover:border-violet-400/60',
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
  airlink: 'from-[#071525]/96 via-[#0A1D33]/78 to-transparent',
  wordverse: 'from-[#170B36]/96 via-[#1E1047]/76 to-transparent',
  tsoro: 'from-[#081726]/96 via-[#0C2137]/75 to-transparent',
  oria: 'from-[#061A17]/98 via-[#082622]/84 to-transparent',
  campus: 'from-[#421604]/96 via-[#5A1F06]/76 to-transparent',
  payyigi: 'from-[#0A151F]/96 via-[#0E1E2B]/78 to-transparent',
  neria: 'from-[#1D0A3E]/96 via-[#2A0E57]/76 to-transparent',
  web: 'from-[#0E0A20]/96 via-[#130E28]/74 to-transparent',
};

const SpotlightCoverImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {!loaded && (
        <span
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.06] via-white/[0.02] to-transparent"
          aria-hidden="true"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </>
  );
};

interface BentoCardProps {
  project: ProjectItem;
  index: number;
  variant: 'hero' | 'stacked' | 'wide' | 'standard';
  release?: LiveProjectRelease | null;
  onSelect: (project: ProjectItem) => void;
  onDownloadAsset: (projectName: string, projectId: string, releaseTag: string, assetName: string) => void;
}

const BentoShowcaseCard: React.FC<BentoCardProps> = ({
  project,
  index,
  variant,
  release,
  onSelect,
  onDownloadAsset,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPointer({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const isHero = variant === 'hero';
  const isWide = variant === 'wide';
  const isStacked = variant === 'stacked';
  const displayIndex = String(index + 1).padStart(2, '0');
  const activeRelease = release ?? project.latestRelease ?? null;
  const displayVersion = activeRelease?.tag_name ?? project.version;
  const cardAssets = activeRelease?.assets?.length
    ? pickCardReleaseAssets(activeRelease.assets, isHero || isWide ? 3 : 2)
    : [];

  const minHeightClass = isHero
    ? 'min-h-[340px] lg:min-h-[456px]'
    : isStacked
      ? 'min-h-[218px]'
      : isWide
        ? 'min-h-[252px]'
        : 'min-h-[246px]';

  const handleCardActivate = () => {
    playOpen();
    onSelect(project);
  };

  return (
    <TiltSurface maxTilt={isHero ? 2.5 : 4} scaleOnHover={1.012} className="h-full">
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        aria-label={`Open ${project.name} details`}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => {
          playHover();
          setPointer((p) => ({ ...p, active: true }));
        }}
        onMouseLeave={() => setPointer((p) => ({ ...p, active: false }))}
        onClick={handleCardActivate}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardActivate();
          }
        }}
        className={`group relative flex h-full w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[26px] border bg-gradient-to-br ${project.gradientClass} ${CARD_BORDER_MAP[project.mockupTheme]} ${minHeightClass} text-left shadow-[-6px_-6px_18px_rgba(92,72,172,0.14),14px_18px_36px_rgba(4,2,14,0.68),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-300 hover:shadow-[-8px_-8px_22px_rgba(124,98,218,0.22),18px_24px_46px_rgba(4,2,14,0.82),inset_0_1px_0_rgba(255,255,255,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]`}
      >
        {/* Full-bleed 3D product render with smooth parallax scale */}
        {project.coverImage && (
          <>
            <SpotlightCoverImage
              src={project.coverImage}
              alt={`${project.name} showcase preview`}
              className={`absolute inset-0 h-full w-full object-cover object-right transition-transform duration-700 ease-out group-hover:scale-[1.06] ${
                isHero ? 'lg:object-[82%_center]' : ''
              }`}
            />
            <div
              className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${LEFT_SCRIM_MAP[project.mockupTheme]} ${
                isHero ? 'w-[74%]' : isWide ? 'w-[72%]' : 'w-[78%]'
              }`}
              aria-hidden="true"
            />
            {isHero && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#060916]/88 via-[#060916]/35 to-transparent"
                aria-hidden="true"
              />
            )}
          </>
        )}

        {/* Cursor-tracking specular light sheen */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: pointer.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.14), transparent 62%)`,
          }}
          aria-hidden="true"
        />

        {/* Top Editorial Row: Icon + Number Index */}
        <div className={`relative z-10 flex items-start justify-between gap-4 ${isHero ? 'p-6 sm:p-8 pb-0' : 'p-5 pb-0'}`}>
          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center justify-center rounded-2xl border border-white/[0.15] bg-[#0B071C]/55 backdrop-blur-md transition-transform duration-300 group-hover:scale-105 ${
                isHero ? 'h-12 w-12' : 'h-10 w-10'
              }`}
            >
              <ProjectIcon
                iconKey={project.iconKey}
                color={ICON_COLOR_MAP[project.mockupTheme]}
                size={isHero ? 'h-6 w-6' : 'h-5 w-5'}
              />
            </div>
            {isHero && (
              <div className="text-[11px] font-medium text-white/75 leading-tight">
                <p className="font-mono text-[#FDBA74] uppercase tracking-[0.14em]">
                  Spotlight build
                </p>
                <p className="text-white/60">{project.categoryLabel}</p>
              </div>
            )}
          </div>

          <span className="font-mono text-xs font-semibold tabular-nums text-white/50 group-hover:text-white/85 transition-colors">
            {displayIndex}
          </span>
        </div>

        {/* Mid Typography Block */}
        <div
          className={`relative z-10 mt-auto ${
            isHero ? 'px-6 sm:px-8 pt-10 pb-5 max-w-[540px]' : isWide ? 'px-5 pt-6 pb-3.5 max-w-[68%]' : 'px-5 pt-5 pb-3 max-w-[74%]'
          }`}
        >
          <h3
            className={`font-display font-extrabold tracking-[-0.025em] text-white leading-[1.06] drop-shadow-sm ${
              isHero ? 'text-3xl sm:text-[42px]' : isWide ? 'text-2xl sm:text-[26px]' : 'text-[21px]'
            }`}
          >
            {project.name}
          </h3>

          <p
            className={`mt-1.5 font-medium text-white/85 leading-snug ${
              isHero ? 'text-sm sm:text-base text-[#FDE68A]/95' : 'text-xs'
            }`}
          >
            {project.subtitle}
          </p>

          {(isHero || isWide) && (
            <p
              className={`mt-3 text-white/70 leading-relaxed ${
                isHero ? 'text-sm sm:text-[15px] max-w-[44ch]' : 'text-xs line-clamp-2 max-w-[46ch]'
              }`}
            >
              {project.summary}
            </p>
          )}

          {/* Subtle role line on compact/standard cards */}
          {!isHero && !isWide && project.role && (
            <p className="mt-1.5 text-[11px] font-semibold text-[#FDE68A]/90">
              {project.role}
            </p>
          )}

          {/* Quiet unboxed tech stack ribbon on hero/wide */}
          {(isHero || isWide) && project.stack.length > 0 && (
            <p className="mt-4 text-[11px] font-mono text-white/55 truncate">
              {project.stack.slice(0, isHero ? 5 : 3).join(' · ')}
            </p>
          )}
        </div>

        {/* Direct GitHub Release Download Pills (APK, Linux tarball/DEB, Web build, etc.) */}
        {cardAssets.length > 0 && activeRelease && (
          <div
            className={`relative z-10 flex flex-wrap items-center gap-1.5 ${
              isHero ? 'mx-5 mb-2.5 sm:mx-6' : 'mx-2.5 mb-2'
            }`}
          >
            {cardAssets.map((asset) => {
              const sizeText = formatBytes(asset.size);
              return (
                <a
                  key={asset.name}
                  href={asset.browser_download_url}
                  download={asset.name}
                  rel="noopener noreferrer"
                  title={`Download ${asset.name}${sizeText ? ` (${sizeText})` : ''} · ${activeRelease.tag_name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownloadAsset(project.name, project.id, activeRelease.tag_name, asset.name);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.16] bg-[#080518]/82 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-[#FDBA74]/60 hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDBA74]"
                >
                  <AssetKindIcon kind={asset.meta.kind} className="h-3 w-3 shrink-0" />
                  <span>{asset.meta.shortLabel}</span>
                  {sizeText && (
                    <span className="font-mono text-[10px] text-white/70 tabular-nums">
                      {sizeText}
                    </span>
                  )}
                  <Download className="h-2.5 w-2.5 text-[#FDBA74] shrink-0" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        )}

        {/* Sleek Frosted Glass Floating Bottom Dock */}
        <div
          className={`relative z-10 flex items-center justify-between gap-2 rounded-2xl border border-white/[0.14] bg-[#09061A]/80 backdrop-blur-xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors duration-200 group-hover:border-white/25 ${
            isHero ? 'mx-5 mb-5 sm:mx-6 sm:mb-6 px-4 py-3' : 'mx-2.5 mb-2.5 px-3.5 py-2.5'
          }`}
        >
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="font-semibold text-emerald-300 truncate">{project.status}</span>
            {displayVersion && (
              <>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span
                  title={
                    activeRelease?.source === 'tag'
                      ? `Live GitHub tag ${displayVersion}`
                      : activeRelease?.prerelease
                        ? `Live GitHub pre-release ${displayVersion}`
                        : activeRelease
                          ? `Live GitHub release ${displayVersion}`
                          : displayVersion
                  }
                  className="font-mono text-[11px] text-white/85 tabular-nums shrink-0 truncate max-w-[116px]"
                >
                  {displayVersion}
                </span>
              </>
            )}
            <span className="hidden sm:inline text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-white/55 tabular-nums shrink-0">
              {project.year}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              {project.platforms.map((platform) => {
                const meta = PLATFORM_META[platform];
                return (
                  <span
                    key={platform}
                    title={meta.label}
                    aria-label={meta.label}
                    className={`inline-flex items-center justify-center ${meta.colorClass} opacity-90 transition-transform duration-200 group-hover:scale-110`}
                  >
                    <PlatformIcon platform={platform} className="h-3.5 w-3.5" />
                  </span>
                );
              })}
            </div>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.08] text-white transition-all duration-200 group-hover:bg-[#EA580C] group-hover:text-white">
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </div>
    </TiltSurface>
  );
};

export const SelectedWorkShowcase: React.FC<SelectedWorkShowcaseProps> = ({
  projects,
  viewMode,
  releasesById = {},
  onSelectProject,
}) => {
  const { showToast } = useToast();
  const [hoveredIndexId, setHoveredIndexId] = useState<string | null>(null);
  const hoveredProject =
    projects.find((p) => p.id === hoveredIndexId) ?? projects[0] ?? null;

  const handleDownloadAsset = (
    projectName: string,
    projectId: string,
    releaseTag: string,
    assetName: string
  ) => {
    playPop();
    void trackEvent('outbound_click', `${projectId}:${assetName}`);
    showToast(
      {
        title: `Downloading ${assetName}`,
        description: `Direct from ${projectName} ${releaseTag} on GitHub Releases.`,
        tone: 'success',
      },
      4200
    );
  };

  // Editorial Index / Monograph Ledger View
  if (viewMode === 'index') {
    return (
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 divide-y divide-white/[0.09] border-y border-white/[0.09]">
          {projects.map((project, idx) => {
            const active = hoveredProject?.id === project.id;
            return (
              <motion.button
                key={project.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: idx * 0.03 }}
                onMouseEnter={() => {
                  if (hoveredIndexId !== project.id) playHover();
                  setHoveredIndexId(project.id);
                }}
                onFocus={() => setHoveredIndexId(project.id)}
                onClick={() => {
                  playOpen();
                  onSelectProject(project);
                }}
                className={`group flex w-full items-center justify-between gap-4 py-5 px-3 sm:px-4 text-left transition-colors ${
                  active ? 'bg-white/[0.04]' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <span
                    className={`font-mono text-xs tabular-nums transition-colors ${
                      active ? 'text-[#FB923C]' : 'text-white/40'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white group-hover:text-[#FDBA74] transition-colors">
                        {project.name}
                      </h3>
                      <span className="text-xs font-medium text-white/50">
                        {project.category} · {project.year}
                      </span>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-white/65 truncate max-w-[52ch]">
                      {project.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden md:flex items-center gap-1.5 pr-1">
                    {project.platforms.map((platform) => {
                      const meta = PLATFORM_META[platform];
                      return (
                        <span
                          key={platform}
                          title={meta.label}
                          aria-label={meta.label}
                          className={`inline-flex items-center ${meta.colorClass} opacity-85`}
                        >
                          <PlatformIcon platform={platform} className="h-3.5 w-3.5" />
                        </span>
                      );
                    })}
                  </div>
                  <span className="hidden sm:inline font-mono text-[11px] text-emerald-300">
                    {(releasesById[project.id] ?? project.latestRelease)?.tag_name ?? project.status}
                  </span>
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 ${
                      active
                        ? 'border-[#EA580C] bg-[#EA580C] text-white'
                        : 'border-white/12 bg-white/[0.04] text-white/75 group-hover:border-[#EA580C] group-hover:bg-[#EA580C] group-hover:text-white'
                    }`}
                  >
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Sticky Live Preview Plate beside the ledger on desktop */}
        <div className="hidden lg:block lg:col-span-5 sticky top-24">
          <AnimatePresence mode="wait">
            {hoveredProject && (
              <motion.div
                key={hoveredProject.id}
                initial={{ opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className={`overflow-hidden rounded-[28px] border bg-gradient-to-br ${hoveredProject.gradientClass} ${CARD_BORDER_MAP[hoveredProject.mockupTheme]} shadow-[0_24px_60px_rgba(3,1,12,0.72)]`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  {hoveredProject.coverImage ? (
                    <img
                      src={hoveredProject.coverImage}
                      alt={`${hoveredProject.name} live preview`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <ProjectIcon
                        iconKey={hoveredProject.iconKey}
                        color={ICON_COLOR_MAP[hoveredProject.mockupTheme]}
                        size="h-14 w-14"
                      />
                    </div>
                  )}
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#09061A]/90 to-transparent"
                    aria-hidden="true"
                  />
                </div>

                <div className="p-6 space-y-3 bg-[#0E0A22]/92">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] text-[#FB923C]">
                        {hoveredProject.categoryLabel}
                      </p>
                      <h4 className="mt-1 font-display text-2xl font-extrabold text-white">
                        {hoveredProject.name}
                      </h4>
                    </div>
                    <span className="font-mono text-xs text-emerald-300 shrink-0">
                      {hoveredProject.status}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-white/75">
                    {hoveredProject.summary}
                  </p>

                  {(() => {
                    const activeRel = hoveredProject
                      ? (releasesById[hoveredProject.id] ?? hoveredProject.latestRelease ?? null)
                      : null;
                    const previewAssets = activeRel?.assets?.length
                      ? pickCardReleaseAssets(activeRel.assets, 4)
                      : [];
                    return (
                      <>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {hoveredProject.platforms.map((platform) => {
                            const meta = PLATFORM_META[platform];
                            return (
                              <span
                                key={platform}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${meta.badgeBg}`}
                              >
                                <PlatformIcon platform={platform} className="h-3 w-3" />
                                <span>{meta.label}</span>
                              </span>
                            );
                          })}
                          {activeRel?.tag_name && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#FDBA74]/30 bg-[#EA580C]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#FDBA74] font-mono">
                              <Download className="h-3 w-3" aria-hidden="true" />
                              <span>{activeRel.tag_name}</span>
                            </span>
                          )}
                        </div>

                        {previewAssets.length > 0 && activeRel && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {previewAssets.map((asset) => {
                              const sizeText = formatBytes(asset.size);
                              return (
                                <a
                                  key={asset.name}
                                  href={asset.browser_download_url}
                                  download={asset.name}
                                  rel="noopener noreferrer"
                                  title={`Download ${asset.name}${sizeText ? ` (${sizeText})` : ''}`}
                                  onClick={() =>
                                    handleDownloadAsset(
                                      hoveredProject.name,
                                      hoveredProject.id,
                                      activeRel.tag_name,
                                      asset.name
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:border-[#FDBA74]/60 hover:bg-[#EA580C]"
                                >
                                  <AssetKindIcon kind={asset.meta.kind} className="h-3.5 w-3.5 shrink-0" />
                                  <span>{asset.meta.shortLabel}</span>
                                  {sizeText && (
                                    <span className="font-mono text-[10px] text-white/65 tabular-nums">
                                      {sizeText}
                                    </span>
                                  )}
                                  <Download className="h-3 w-3 text-[#FDBA74]" aria-hidden="true" />
                                </a>
                              );
                            })}
                          </div>
                        )}

                        <p className="pt-2 border-t border-white/[0.08] font-mono text-[11px] text-white/55">
                          {hoveredProject.stack.join(' · ')}
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            playOpen();
                            onSelectProject(hoveredProject);
                          }}
                          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors"
                        >
                          <span>
                            {activeRel?.assets?.length
                              ? 'Open & Download'
                              : hoveredProject.playStoreUrl
                                ? 'Open & Get App'
                                : 'Open Case Study'}
                          </span>
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </>
                    );
                  })()}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  // Asymmetric Editorial Bento Stage (breaks the cookie-cutter uniform grid!)
  const count = projects.length;

  // Compact / filtered views (1–4 items)
  if (count <= 4) {
    return (
      <div
        className={`mt-8 grid grid-cols-1 gap-5 ${
          count === 1
            ? 'max-w-3xl'
            : count === 2
              ? 'md:grid-cols-2'
              : 'lg:grid-cols-12'
        }`}
      >
        <AnimatePresence mode="popLayout">
          {projects.map((project, idx) => {
            const variant: BentoCardProps['variant'] =
              count === 1
                ? 'hero'
                : count === 3
                  ? idx === 0
                    ? 'hero'
                    : 'stacked'
                  : count === 4
                    ? idx === 0 || idx === 3
                      ? 'wide'
                      : 'standard'
                    : idx === 0
                      ? 'wide'
                      : 'standard';
            const spanClass =
              count === 3
                ? idx === 0
                  ? 'lg:col-span-7 lg:row-span-2'
                  : 'lg:col-span-5'
                : count === 4
                  ? idx === 0 || idx === 3
                    ? 'lg:col-span-7'
                    : 'lg:col-span-5'
                  : '';
            return (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className={spanClass}
              >
                <BentoShowcaseCard
                  project={project}
                  index={idx}
                  variant={variant}
                  release={releasesById[project.id]}
                  onSelect={onSelectProject}
                  onDownloadAsset={handleDownloadAsset}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    );
  }

  // Full Asymmetric Exhibition Layout (5+ items):
  // Row 1: Hero Spotlight (7 cols, tall) + Stacked Pair (5 cols)
  // Row 2+: Rhythmic alternating spans
  const [heroItem, sideA, sideB, ...rest] = projects;

  return (
    <div className="mt-8 space-y-5">
      {/* Row 1: Flagship Spotlight Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <motion.div
          key={heroItem.id}
          layout
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7"
        >
          <BentoShowcaseCard
            project={heroItem}
            index={0}
            variant="hero"
            release={releasesById[heroItem.id]}
            onSelect={onSelectProject}
            onDownloadAsset={handleDownloadAsset}
          />
        </motion.div>

        <div className="lg:col-span-5 flex flex-col gap-5">
          {[sideA, sideB].map((item, offset) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.06 * (offset + 1), ease: [0.16, 1, 0.3, 1] }}
              className="flex-1"
            >
              <BentoShowcaseCard
                project={item}
                index={offset + 1}
                variant="stacked"
                release={releasesById[item.id]}
                onSelect={onSelectProject}
                onDownloadAsset={handleDownloadAsset}
              />
            </motion.div>
          ))}
        </div>
      </div>

      {/* Row 2+: Rhythmic Wide + Balanced Exhibition Grid */}
      {rest.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
          {rest.map((project, rIdx) => {
            const globalIdx = rIdx + 3;
            let spanClass = 'lg:col-span-4';
            let variant: BentoCardProps['variant'] = 'standard';

            if (rest.length === 4) {
              if (rIdx === 0) {
                spanClass = 'md:col-span-2 lg:col-span-7';
                variant = 'wide';
              } else if (rIdx === 1) {
                spanClass = 'lg:col-span-5';
                variant = 'standard';
              } else {
                spanClass = 'lg:col-span-6';
                variant = 'wide';
              }
            } else if (rest.length === 2) {
              spanClass = rIdx === 0 ? 'lg:col-span-7' : 'lg:col-span-5';
              variant = rIdx === 0 ? 'wide' : 'standard';
            } else if (rest.length >= 5) {
              // Alternate crisp wide row for the first item, then balanced 4-col gallery
              if (rIdx === 0) {
                spanClass = 'md:col-span-2 lg:col-span-8';
                variant = 'wide';
              } else if (rIdx === 1) {
                spanClass = 'lg:col-span-4';
                variant = 'standard';
              }
            }

            return (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.04 * rIdx, ease: [0.16, 1, 0.3, 1] }}
                className={spanClass}
              >
                <BentoShowcaseCard
                  project={project}
                  index={globalIdx}
                  variant={variant}
                  release={releasesById[project.id]}
                  onSelect={onSelectProject}
                  onDownloadAsset={handleDownloadAsset}
                />
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
