import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  Download,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  Github,
} from 'lucide-react';
import type { ProjectItem, ProjectReleaseAsset, ProjectReleaseFallback } from '../data/portfolio';
import {
  RELEASE_UPDATED_EVENT,
  extractGitHubRepoSlug,
  fetchLatestGitHubRelease,
  type GitHubReleaseInfo,
} from '../lib/github';
import {
  AssetKindIcon,
  PlayStoreIcon,
  classifyReleaseAsset,
  detectVisitorOS,
  formatBytes,
} from './PlatformIcons';
import { useToast } from './FeedbackToast';
import { trackEvent } from '../lib/analytics';
import { playPop, playTick } from '../utils/sound';

interface ProjectDownloadsPanelProps {
  project: ProjectItem;
}

type PanelReleaseState = ProjectReleaseFallback & { source?: 'release' | 'tag' };

export const ProjectDownloadsPanel: React.FC<ProjectDownloadsPanelProps> = ({ project }) => {
  const { showToast } = useToast();
  const [liveRelease, setLiveRelease] = useState<PanelReleaseState | null>(
    project.latestRelease ?? null
  );
  const [checkingLive, setCheckingLive] = useState(false);
  const [showExtras, setShowExtras] = useState(false);
  const visitorOs = useMemo(() => detectVisitorOS(), []);

  useEffect(() => {
    setLiveRelease(project.latestRelease ?? null);
    setShowExtras(false);
    const slug = extractGitHubRepoSlug(project.githubRepo ?? project.repoUrl);
    if (!slug) return;

    let active = true;
    setCheckingLive(true);
    fetchLatestGitHubRelease(slug)
      .then((rel) => {
        if (!active || !rel) return;
        setLiveRelease(rel);
      })
      .finally(() => {
        if (active) setCheckingLive(false);
      });

    const handleReleaseUpdated = (evt: Event) => {
      const detail = (evt as CustomEvent<{ slug: string; release: GitHubReleaseInfo }>).detail;
      if (!active || !detail?.slug || !detail?.release) return;
      if (detail.slug === slug.toLowerCase()) {
        setLiveRelease(detail.release);
      }
    };

    window.addEventListener(RELEASE_UPDATED_EVENT, handleReleaseUpdated);
    return () => {
      active = false;
      window.removeEventListener(RELEASE_UPDATED_EVENT, handleReleaseUpdated);
    };
  }, [project.id, project.githubRepo, project.repoUrl, project.latestRelease]);

  const { primaryAssets, secondaryAssets } = useMemo(() => {
    const assets = liveRelease?.assets ?? [];
    const primary: Array<ProjectReleaseAsset & { meta: ReturnType<typeof classifyReleaseAsset>; recommended: boolean }> = [];
    const secondary: Array<ProjectReleaseAsset & { meta: ReturnType<typeof classifyReleaseAsset> }> = [];

    for (const asset of assets) {
      const meta = classifyReleaseAsset(asset.name);
      const recommended =
        meta.primary &&
        ((visitorOs === 'android' && meta.kind === 'android') ||
          (visitorOs === 'linux' && meta.kind === 'linux') ||
          (visitorOs === 'windows' && (meta.kind === 'windows' || meta.kind === 'desktop')));
      if (meta.primary) {
        primary.push({ ...asset, meta, recommended });
      } else {
        secondary.push({ ...asset, meta });
      }
    }

    // Put OS-recommended build first
    primary.sort((a, b) => Number(b.recommended) - Number(a.recommended));
    return { primaryAssets: primary, secondaryAssets: secondary };
  }, [liveRelease, visitorOs]);

  const hasPlayStore = Boolean(project.playStoreUrl);
  const hasReleaseAssets = primaryAssets.length > 0 || secondaryAssets.length > 0;

  if (!hasPlayStore && !hasReleaseAssets && !project.githubRepo) {
    return null;
  }

  // Don't show an empty GitHub-release box for pure web platforms unless they have Play Store or release assets
  if (project.group === 'platform' && !hasPlayStore && !hasReleaseAssets) {
    return null;
  }

  const handleDownloadClick = (assetName: string) => {
    playPop();
    void trackEvent('outbound_click', `${project.id}:${assetName}`);
    showToast(
      {
        title: `Downloading ${assetName}`,
        description: `Direct from ${project.name} ${liveRelease?.tag_name ?? 'release'} on GitHub.`,
        tone: 'success',
      },
      4200
    );
  };

  return (
    <div className="rounded-[24px] border border-[var(--hairline)] bg-[var(--surface-inset)] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-[var(--accent-orange)]" aria-hidden="true" />
            <h4 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
              Download &amp; Install
            </h4>
          </div>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            {hasPlayStore && hasReleaseAssets
              ? 'Get the app directly from Google Play or download an official release installer.'
              : hasPlayStore
                ? 'Install and test directly from Google Play Store.'
                : hasReleaseAssets
                  ? 'Download installers directly here — auto-synced with official GitHub Releases.'
                  : liveRelease?.source === 'tag'
                    ? `Latest GitHub tag ${liveRelease.tag_name} detected — no pre-built installer attached yet.`
                    : checkingLive
                      ? 'Checking GitHub for published installers…'
                      : 'No pre-built installer published yet — browse the source on GitHub.'}
          </p>
        </div>

        {liveRelease && (
          <a
            href={liveRelease.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="neu-raised-sm inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-300 hover:text-[var(--accent-violet)] transition-colors shrink-0"
          >
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            <span>{liveRelease.tag_name}</span>
            {liveRelease.prerelease && (
              <span className="rounded bg-amber-500/15 px-1 py-0.5 text-[9px] font-sans uppercase tracking-wide text-amber-600 dark:text-amber-300">
                Pre
              </span>
            )}
          </a>
        )}
      </div>

      {/* Google Play Store Badge Button */}
      {project.playStoreUrl && (
        <a
          href={project.playStoreUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            playPop();
            void trackEvent('outbound_click', `${project.id}:playstore`);
            showToast({
              title: `Opening ${project.name} on Google Play`,
              description: 'Official Android store listing.',
              tone: 'info',
            });
          }}
          className="group flex items-center justify-between gap-4 rounded-2xl border border-white/12 bg-[#0D111A] px-4 py-3 text-white shadow-[0_10px_24px_rgba(3,5,18,0.34),inset_0_1px_0_rgba(255,255,255,0.1)] transition-all hover:-translate-y-0.5 hover:border-emerald-400/45 hover:shadow-[0_14px_28px_rgba(16,185,129,0.2)] active:scale-[0.98]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] border border-white/10">
              <PlayStoreIcon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/60 leading-none">
                Get it on
              </p>
              <p className="mt-1 font-display text-base font-bold tracking-tight text-white leading-none">
                Google Play
              </p>
            </div>
          </div>
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white/80 transition-all group-hover:bg-emerald-500 group-hover:text-white">
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </a>
      )}

      {/* Primary Release Installers */}
      {primaryAssets.length > 0 && (
        <div className="space-y-2.5">
          {primaryAssets.map((asset) => {
            const sizeText = formatBytes(asset.size);
            return (
              <a
                key={asset.name}
                href={asset.browser_download_url}
                download={asset.name}
                rel="noopener noreferrer"
                onClick={() => handleDownloadClick(asset.name)}
                className={`group flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 transition-all hover:-translate-y-0.5 active:scale-[0.985] ${
                  asset.recommended
                    ? 'neu-raised-sm border-[var(--accent-orange)]/45 ring-1 ring-[var(--accent-orange)]/20'
                    : 'neu-raised-sm border-[var(--hairline)] hover:border-[var(--accent-violet)]/45'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl neu-inset-sm">
                    <AssetKindIcon kind={asset.meta.kind} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-xs sm:text-[13px] font-bold text-[var(--ink-primary)] truncate">
                        {asset.meta.label}
                      </span>
                      {asset.recommended && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--accent-orange)]/15 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[var(--accent-orange)]">
                          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                          For you
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--ink-muted)] truncate">
                      {asset.meta.installHint}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[var(--ink-muted)]/85 tabular-nums truncate">
                      {sizeText}
                      {typeof asset.download_count === 'number' && asset.download_count > 0
                        ? ` · ${asset.download_count} download${asset.download_count === 1 ? '' : 's'}`
                        : ''}
                    </p>
                  </div>
                </div>

                <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#EA580C] px-3.5 text-[11px] font-semibold text-white shadow-[0_6px_16px_rgba(234,88,12,0.32)] transition-all group-hover:bg-[#C2410C] shrink-0">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Download</span>
                </span>
              </a>
            );
          })}
        </div>
      )}

      {/* Secondary Scripts & Integrity Checksums */}
      {secondaryAssets.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => {
              playTick();
              setShowExtras((prev) => !prev);
            }}
            className="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
          >
            <span>Scripts, companions &amp; checksums ({secondaryAssets.length})</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                showExtras ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence initial={false}>
            {showExtras && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mt-2 space-y-1.5">
                  {secondaryAssets.map((asset) => (
                    <a
                      key={asset.name}
                      href={asset.browser_download_url}
                      download={asset.name}
                      rel="noopener noreferrer"
                      onClick={() => handleDownloadClick(asset.name)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)]/60 px-3 py-2 text-xs transition-colors hover:border-[var(--accent-violet)]/40"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <AssetKindIcon kind={asset.meta.kind} className="h-4 w-4 shrink-0" />
                        <span className="font-mono text-[11px] text-[var(--ink-primary)] truncate">
                          {asset.name}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-[var(--accent-violet)] shrink-0">
                        {formatBytes(asset.size) && (
                          <span className="font-mono text-[var(--ink-muted)]">
                            {formatBytes(asset.size)}
                          </span>
                        )}
                        <Download className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </a>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Subtle release notes link */}
      {liveRelease && (
        <div className="flex items-center justify-between pt-2 border-t border-[var(--hairline)] text-[10.5px] text-[var(--ink-muted)]">
          <span className="truncate">{liveRelease.name}</span>
          <a
            href={liveRelease.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[var(--accent-violet)] hover:underline shrink-0 ml-2"
          >
            <Github className="h-3 w-3" aria-hidden="true" />
            <span>Release notes</span>
          </a>
        </div>
      )}
    </div>
  );
};
