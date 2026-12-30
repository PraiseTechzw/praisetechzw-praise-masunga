import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Globe,
  Lock,
  Maximize2,
  Building2,
  Code2,
  GraduationCap,
  HeartHandshake,
  School,
  Wifi,
  Puzzle,
  Grid3x3,
  BookOpen,
  ShoppingCart,
  Wallet,
  Flower2,
} from 'lucide-react';
import { ProjectItem } from '../data/portfolio';
import type { LiveProjectRelease } from '../hooks/useGitHubReleases';
import { AssetKindIcon, formatBytes, pickCardReleaseAssets } from './PlatformIcons';
import { useToast } from './FeedbackToast';
import { trackEvent } from '../lib/analytics';
import { Tooltip } from './Tooltip';
import { playHover, playOpen, playPop, playTick, playZoom } from '../utils/sound';

export type ClientViewMode = 'stage' | 'gallery';

interface ClientBuildsShowcaseProps {
  projects: ProjectItem[];
  viewMode: ClientViewMode;
  releasesById?: Record<string, LiveProjectRelease | null>;
  onSelectProject: (project: ProjectItem) => void;
  onZoomProject: (project: ProjectItem) => void;
}

function FallbackIcon({
  iconKey,
  color,
  size = 'h-9 w-9',
}: {
  iconKey: ProjectItem['iconKey'];
  color: string;
  size?: string;
}) {
  const style = { color };
  switch (iconKey) {
    case 'wifi':
      return <Wifi className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'puzzle':
      return <Puzzle className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'grid':
      return <Grid3x3 className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'cart':
      return <ShoppingCart className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'lotus':
      return <Flower2 className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'school':
      return <School className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'graduation':
      return <GraduationCap className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'heart':
      return <HeartHandshake className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'code':
      return <Code2 className={size} style={style} strokeWidth={2} aria-hidden="true" />;
    case 'hotel':
      return <Building2 className={size} style={style} strokeWidth={2} aria-hidden="true" />;
  }
}

const LazyBrowserShot: React.FC<{
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}> = ({ src, alt, className = '', eager = false }) => {
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {!loaded && (
        <span
          className="pointer-events-none absolute inset-0 animate-pulse bg-gradient-to-r from-[#140E2A] via-[#231946] to-[#140E2A]"
          aria-hidden="true"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`${className} transition-[opacity,filter,transform] duration-700 ease-[cubic-bezier(0.22,0.61,0.36,1)] ${
          loaded ? 'opacity-100 blur-0' : 'opacity-0 blur-[6px]'
        }`}
      />
    </>
  );
};

/**
 * Reusable refined browser window frame with domain bar, live/demo status, hover zoom & lightbox action.
 */
const BrowserViewport: React.FC<{
  site: ProjectItem;
  aspectClass?: string;
  eager?: boolean;
  onSelect: () => void;
  onZoom: () => void;
}> = ({ site, aspectClass = 'aspect-[16/10]', eager = false, onSelect, onZoom }) => {
  const isLive = site.status === 'Live';

  return (
    <div className="relative flex flex-col overflow-hidden bg-[#0E0A20]">
      {/* Studio Browser Chrome */}
      <div className="flex items-center gap-2 border-b border-white/[0.08] bg-[#0B071C]/92 px-3.5 py-2.5">
        <span className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/75" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/75" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/75" />
        </span>

        <div className="mx-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] text-white/70">
          {site.repoPrivate ? (
            <Lock className="h-2.5 w-2.5 shrink-0 text-[#FBBF24]" aria-hidden="true" />
          ) : (
            <Globe className="h-2.5 w-2.5 shrink-0 text-emerald-400" aria-hidden="true" />
          )}
          <span className="truncate">{site.domain ?? site.status}</span>
        </div>

        <span
          className={`shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${
            isLive ? 'text-emerald-300' : 'text-[#FDE68A]'
          }`}
        >
          {site.status}
        </span>
      </div>

      {/* Screenshot Viewport */}
      <div className={`relative ${aspectClass} w-full overflow-hidden bg-[#0B0818]`}>
        <button
          type="button"
          onClick={onSelect}
          aria-label={`View case study details for ${site.name}`}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#EA580C]"
        >
          {site.coverImage ? (
            <LazyBrowserShot
              src={site.coverImage}
              alt={`${site.name} website preview`}
              eager={eager}
              className="h-full w-full object-cover object-top group-hover:scale-[1.06]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <FallbackIcon iconKey={site.iconKey} color={site.accentHex} />
            </div>
          )}
        </button>

        {/* Diagonal specular glass sweep on hover */}
        <div
          className="pointer-events-none absolute inset-0 -translate-x-full skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/[0.12] to-transparent transition-transform duration-1000 ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:translate-x-[135%]"
          aria-hidden="true"
        />

        {/* Soft bottom vignette */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0D091D]/85 via-[#0D091D]/25 to-transparent"
          aria-hidden="true"
        />

        {/* Fullscreen Zoom Action */}
        {site.coverImage && (
          <Tooltip content="Zoom full preview" position="top" className="absolute right-3 top-3 z-10">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playZoom();
                onZoom();
              }}
              aria-label={`Zoom high-resolution preview of ${site.name}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#0B071C]/78 text-white backdrop-blur-xl shadow-[0_6px_18px_rgba(4,2,14,0.55)] opacity-90 sm:opacity-0 transition-all duration-300 group-hover:opacity-100 hover:scale-110 hover:border-[#EA580C] hover:bg-[#EA580C]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </Tooltip>
        )}

        {/* Hover Case-Study Cue */}
        <span
          className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#0B071C]/82 border border-white/20 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xl opacity-0 translate-y-1.5 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0"
          aria-hidden="true"
        >
          <span>Open Case Study</span>
          <ArrowUpRight className="h-3 w-3 text-[#FB923C]" />
        </span>
      </div>
    </div>
  );
};

export const ClientBuildsShowcase: React.FC<ClientBuildsShowcaseProps> = ({
  projects,
  viewMode,
  releasesById = {},
  onSelectProject,
  onZoomProject,
}) => {
  const { showToast } = useToast();
  const [activeId, setActiveId] = useState<string>(projects[0]?.id ?? '');

  const handleReleaseDownload = (
    site: ProjectItem,
    releaseTag: string,
    assetName: string
  ) => {
    playPop();
    void trackEvent('outbound_click', `${site.id}:${assetName}`);
    showToast(
      {
        title: `Downloading ${assetName}`,
        description: `Direct from ${site.name} ${releaseTag} on GitHub Releases.`,
        tone: 'success',
      },
      4200
    );
  };

  // Keep activeId synced when filters change the visible list
  useEffect(() => {
    if (!projects.some((p) => p.id === activeId)) {
      setActiveId(projects[0]?.id ?? '');
    }
  }, [projects, activeId]);

  const activeIndex = Math.max(
    0,
    projects.findIndex((p) => p.id === activeId)
  );
  const activeSite = projects[activeIndex] ?? projects[0];

  const stepProject = (delta: number) => {
    if (projects.length <= 1) return;
    playTick();
    const nextIdx = (activeIndex + delta + projects.length) % projects.length;
    setActiveId(projects[nextIdx].id);
  };

  if (!activeSite) return null;

  // ── Mode 1: Interactive Studio Screening Room (Stage) ──
  if (viewMode === 'stage') {
    return (
      <div className="mt-7 space-y-4">
        {/* Main Screening Stage + Editorial Dossier */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') stepProject(1);
            if (e.key === 'ArrowLeft') stepProject(-1);
          }}
        >
          {/* Left: High-Res Browser Theatre */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSite.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                className="group relative h-full overflow-hidden rounded-[26px] border border-white/[0.12] bg-[#130E29] shadow-[0_24px_60px_rgba(3,1,12,0.72),inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-300 hover:border-violet-400/50"
              >
                <BrowserViewport
                  site={activeSite}
                  aspectClass="aspect-[16/10]"
                  eager
                  onSelect={() => {
                    playOpen();
                    onSelectProject(activeSite);
                  }}
                  onZoom={() => onZoomProject(activeSite)}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right: Editorial Case-Study Dossier */}
          <div className="lg:col-span-4 flex flex-col justify-between rounded-[26px] border border-white/[0.11] bg-[#140F2B] p-6 shadow-[0_20px_48px_rgba(3,1,12,0.62),inset_0_1px_0_rgba(255,255,255,0.1)]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSite.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-1 flex-col justify-between"
              >
                <div>
                  {/* Index + Stepper */}
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
                    <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[#FB923C] tabular-nums">
                      {String(activeIndex + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
                    </p>

                    {projects.length > 1 && (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => stepProject(-1)}
                          aria-label="Previous client build"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/75 hover:border-white/30 hover:text-white transition-colors"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepProject(1)}
                          aria-label="Next client build"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/75 hover:border-white/30 hover:text-white transition-colors"
                        >
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Clean Unboxed Metadata */}
                  <p className="mt-4 font-mono text-[11px] text-[#C4B5FD]/85">
                    {activeSite.categoryLabel} · {activeSite.year}
                  </p>

                  <h4 className="mt-1.5 font-display text-2xl sm:text-[26px] font-extrabold tracking-[-0.02em] text-white leading-tight">
                    {activeSite.name}
                  </h4>

                  {activeSite.role && (
                    <p className="mt-1 text-xs font-medium text-white/55">
                      {activeSite.role}
                    </p>
                  )}

                  <p className="mt-3.5 text-[13.5px] leading-[1.65] text-white/75">
                    {activeSite.summary}
                  </p>

                  {/* Outcome Highlight */}
                  {activeSite.outcome && (
                    <p className="mt-4 border-l-2 border-[#EA580C] pl-3 text-xs leading-relaxed text-[#FDE68A]/90">
                      {activeSite.outcome}
                    </p>
                  )}

                  {/* Unboxed Deliverables Checklist */}
                  {activeSite.deliverables && activeSite.deliverables.length > 0 && (
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-x-3 gap-y-1.5">
                      {activeSite.deliverables.slice(0, 4).map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-200/90"
                        >
                          <CheckCircle2
                            className="h-3 w-3 shrink-0 text-emerald-400"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {(() => {
                    const activeRelease = releasesById[activeSite.id] ?? activeSite.latestRelease ?? null;
                    const activeAssets = activeRelease?.assets?.length
                      ? pickCardReleaseAssets(activeRelease.assets, 2)
                      : [];
                    if (!activeRelease || activeAssets.length === 0) return null;
                    return (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10.5px] font-semibold text-[#FDBA74] mr-0.5">
                          {activeRelease.tag_name}
                        </span>
                        {activeAssets.map((asset) => {
                          const sizeText = formatBytes(asset.size);
                          return (
                            <a
                              key={asset.name}
                              href={asset.browser_download_url}
                              download={asset.name}
                              rel="noopener noreferrer"
                              onClick={() =>
                                handleReleaseDownload(activeSite, activeRelease.tag_name, asset.name)
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-white/14 bg-white/[0.06] px-2.5 py-1 text-[10.5px] font-semibold text-white hover:border-[#FDBA74]/60 hover:bg-[#EA580C] transition-colors"
                            >
                              <AssetKindIcon kind={asset.meta.kind} className="h-3 w-3 shrink-0" />
                              <span>{asset.meta.shortLabel}</span>
                              {sizeText && (
                                <span className="font-mono text-[9.5px] text-white/70 tabular-nums">
                                  {sizeText}
                                </span>
                              )}
                              <Download className="h-2.5 w-2.5 text-[#FDBA74]" aria-hidden="true" />
                            </a>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <p className="mt-4 pt-3 border-t border-white/[0.08] font-mono text-[11px] text-white/50">
                    {activeSite.stack.join(' · ')}
                  </p>
                </div>

                {/* Solid Dual Actions */}
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playOpen();
                      onSelectProject(activeSite);
                    }}
                    className="inline-flex flex-1 min-w-[140px] items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#C2410C] whitespace-nowrap"
                  >
                    <span>Open Case Study</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {activeSite.liveUrl && (
                    <a
                      href={activeSite.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playTick()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:border-violet-400/60 hover:bg-white/[0.09] transition-colors whitespace-nowrap"
                    >
                      <span>{activeSite.status === 'Demo' ? 'Live Demo' : 'Visit Site'}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Interactive Filmstrip Selector Rail */}
        {projects.length > 1 && (
          <div
            role="tablist"
            aria-label="Select a client build to preview"
            className={`grid gap-3 ${
              projects.length === 2
                ? 'grid-cols-2'
                : projects.length === 3
                  ? 'grid-cols-2 sm:grid-cols-3'
                  : projects.length === 4
                    ? 'grid-cols-2 md:grid-cols-4'
                    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
            }`}
          >
            {projects.map((site, idx) => {
              const isActive = site.id === activeSite.id;
              return (
                <button
                  key={site.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onMouseEnter={() => {
                    if (!isActive) playHover();
                  }}
                  onClick={() => {
                    if (!isActive) playTick();
                    setActiveId(site.id);
                  }}
                  className={`group relative flex flex-col overflow-hidden rounded-[18px] border text-left transition-all duration-250 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
                    isActive
                      ? 'border-[#EA580C] bg-[#1D1538] shadow-[0_12px_28px_rgba(234,88,12,0.22)] -translate-y-0.5'
                      : 'border-white/[0.09] bg-[#120D24] hover:border-white/25 hover:-translate-y-0.5'
                  }`}
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0A0718]">
                    {site.coverImage ? (
                      <LazyBrowserShot
                        src={site.coverImage}
                        alt={`${site.name} thumbnail`}
                        className={`h-full w-full object-cover object-top transition-transform duration-500 ${
                          isActive ? 'scale-[1.03]' : 'opacity-70 group-hover:opacity-100 group-hover:scale-[1.05]'
                        }`}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <FallbackIcon iconKey={site.iconKey} color={site.accentHex} size="h-6 w-6" />
                      </div>
                    )}
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#120D24]/95 to-transparent"
                      aria-hidden="true"
                    />
                    <span
                      className={`absolute left-2.5 top-2 font-mono text-[10px] font-semibold tabular-nums drop-shadow ${
                        isActive ? 'text-[#FDBA74]' : 'text-white/75'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="px-3 py-2.5">
                    <p
                      className={`font-display text-xs sm:text-[13px] font-bold truncate transition-colors ${
                        isActive ? 'text-white' : 'text-white/75 group-hover:text-white'
                      }`}
                    >
                      {site.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-white/45 truncate">
                      {site.domain ?? site.status}
                    </p>
                  </div>

                  {isActive && (
                    <motion.span
                      layoutId="client-stage-active-bar"
                      transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                      className="absolute inset-x-0 bottom-0 h-[3px] bg-[#EA580C]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ── Mode 2: Zero-Orphan Asymmetric Gallery (2-up 7/5 + 3-up 4/4/4 for 5 builds) ──
  const count = projects.length;

  return (
    <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
      {projects.map((site, idx) => {
        // Balanced asymmetric exhibition spans with zero orphan holes
        let spanClass = 'lg:col-span-4';
        let isFeatured = false;

        if (count === 1) {
          spanClass = 'md:col-span-2 lg:col-span-10';
          isFeatured = true;
        } else if (count === 2) {
          spanClass = 'lg:col-span-6';
          isFeatured = true;
        } else if (count === 3) {
          spanClass = idx === 0 ? 'md:col-span-2 lg:col-span-6' : 'lg:col-span-3';
          isFeatured = idx === 0;
        } else if (count === 4) {
          spanClass = idx === 0 || idx === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
          isFeatured = idx === 0 || idx === 3;
        } else if (count === 5) {
          // Row 1: 7 + 5 spotlight pair | Row 2: crisp balanced 4 + 4 + 4 trio
          if (idx === 0) {
            spanClass = 'lg:col-span-7';
            isFeatured = true;
          } else if (idx === 1) {
            spanClass = 'lg:col-span-5';
          } else {
            spanClass = 'lg:col-span-4';
          }
        } else if (count >= 6 && idx === 0) {
          spanClass = 'md:col-span-2 lg:col-span-8';
          isFeatured = true;
        }

        return (
          <motion.article
            key={site.id}
            layout
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
            onMouseEnter={() => playHover()}
            className={`group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-white/[0.11] neu-band-raised transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/55 hover:shadow-[0_22px_48px_rgba(3,1,12,0.78),inset_0_1px_0_rgba(255,255,255,0.16)] ${spanClass}`}
          >
            <BrowserViewport
              site={site}
              aspectClass={isFeatured && count >= 5 ? 'aspect-[16/9]' : 'aspect-[16/10]'}
              onSelect={() => {
                playOpen();
                onSelectProject(site);
              }}
              onZoom={() => onZoomProject(site)}
            />

            <div className="flex flex-1 flex-col justify-between p-5 pt-4">
              <div>
                <p className="font-mono text-[10.5px] font-medium text-white/55">
                  <span className="text-[#FB923C] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="mx-1.5 text-white/25" aria-hidden="true">·</span>
                  <span>{site.categoryLabel}</span>
                  <span className="mx-1.5 text-white/25" aria-hidden="true">·</span>
                  <span className="tabular-nums">{site.year}</span>
                </p>

                <h4
                  className={`mt-1.5 font-display font-extrabold text-white leading-snug transition-colors group-hover:text-[#FDBA74] ${
                    isFeatured ? 'text-[22px]' : 'text-[19px]'
                  }`}
                >
                  {site.name}
                </h4>

                <p className="mt-2 text-xs sm:text-[13px] leading-[1.6] text-[var(--band-ink-muted)]">
                  {site.summary}
                </p>

                {site.deliverables && site.deliverables.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
                    {site.deliverables.slice(0, isFeatured ? 3 : 2).map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-200/85"
                      >
                        <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>{item}</span>
                      </span>
                    ))}
                  </div>
                )}

                {(() => {
                  const siteRelease = releasesById[site.id] ?? site.latestRelease ?? null;
                  const siteAssets = siteRelease?.assets?.length
                    ? pickCardReleaseAssets(siteRelease.assets, 2)
                    : [];
                  if (!siteRelease || siteAssets.length === 0) return null;
                  return (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-semibold text-[#FDBA74]">
                        {siteRelease.tag_name}
                      </span>
                      {siteAssets.map((asset) => {
                        const sizeText = formatBytes(asset.size);
                        return (
                          <a
                            key={asset.name}
                            href={asset.browser_download_url}
                            download={asset.name}
                            rel="noopener noreferrer"
                            onClick={() =>
                              handleReleaseDownload(site, siteRelease.tag_name, asset.name)
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-white/14 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-white hover:border-[#FDBA74]/60 hover:bg-[#EA580C] transition-colors"
                          >
                            <AssetKindIcon kind={asset.meta.kind} className="h-3 w-3 shrink-0" />
                            <span>{asset.meta.shortLabel}</span>
                            {sizeText && (
                              <span className="font-mono text-[9.5px] text-white/70 tabular-nums">
                                {sizeText}
                              </span>
                            )}
                          </a>
                        );
                      })}
                    </div>
                  );
                })()}

                <p className="mt-3 font-mono text-[10.5px] text-[#C4B5FD]/72">
                  {site.stack.join(' · ')}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
                <button
                  type="button"
                  onClick={() => {
                    playOpen();
                    onSelectProject(site);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#FB923C] transition-colors"
                >
                  <span>View Case Study</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {site.liveUrl && (
                  <a
                    href={site.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playTick()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-white/90 hover:border-[#EA580C] hover:bg-[#EA580C] hover:text-white transition-colors"
                  >
                    <span>{site.status === 'Demo' ? 'Live Demo' : 'Visit Site'}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </motion.article>
        );
      })}
    </div>
  );
};
