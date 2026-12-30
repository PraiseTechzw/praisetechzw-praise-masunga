import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ProjectItem, ProjectReleaseFallback } from '../data/portfolio';
import {
  RELEASE_UPDATED_EVENT,
  extractGitHubRepoSlug,
  fetchLatestGitHubRelease,
  readCachedGitHubRelease,
  type GitHubReleaseInfo,
} from '../lib/github';

export interface LiveProjectRelease extends ProjectReleaseFallback {
  prerelease?: boolean;
  source?: 'release' | 'tag';
  fromCache?: boolean;
  isLive?: boolean;
}

const AUTO_POLL_INTERVAL_MS = 5 * 60 * 1000;
const FOCUS_RECHECK_COOLDOWN_MS = 60 * 1000;

/**
 * Fetches live GitHub Releases & tags metadata (version tag, direct download links, asset sizes)
 * for all projects referencing a GitHub repository. Hydrates synchronously from localStorage
 * cache and verified fallback snapshots, then automatically revalidates in the background
 * on a 5-minute timer, when returning to the tab, and when coming back online.
 */
export function useGitHubReleases(
  projects: ProjectItem[]
): {
  releasesById: Record<string, LiveProjectRelease | null>;
  isSyncing: boolean;
  refreshNow: () => void;
} {
  const repoTargets = useMemo(
    () =>
      projects
        .map((p) => ({
          id: p.id,
          slug: extractGitHubRepoSlug(p.githubRepo ?? p.repoUrl),
          fallback: p.latestRelease ?? null,
        }))
        .filter((entry): entry is { id: string; slug: string; fallback: ProjectReleaseFallback | null } =>
          Boolean(entry.slug)
        ),
    [projects]
  );

  const targetsKey = useMemo(
    () => repoTargets.map((t) => `${t.id}:${t.slug.toLowerCase()}`).join('|'),
    [repoTargets]
  );

  const lastCheckRef = useRef<number>(0);

  const [releasesById, setReleasesById] = useState<Record<string, LiveProjectRelease | null>>(() => {
    const initial: Record<string, LiveProjectRelease | null> = {};
    for (const p of projects) {
      const slug = extractGitHubRepoSlug(p.githubRepo ?? p.repoUrl);
      if (slug) {
        const cached = readCachedGitHubRelease(slug);
        if (cached.release) {
          initial[p.id] = { ...cached.release, isLive: true };
          continue;
        }
      }
      initial[p.id] = p.latestRelease ?? null;
    }
    return initial;
  });

  const [isSyncing, setIsSyncing] = useState(false);

  const syncTargets = useCallback(
    async (force = false) => {
      if (repoTargets.length === 0) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

      lastCheckRef.current = Date.now();
      setIsSyncing(true);
      try {
        const results = await Promise.allSettled(
          repoTargets.map(async (target) => {
            const release = await fetchLatestGitHubRelease(target.slug, force);
            return { id: target.id, release, fallback: target.fallback };
          })
        );

        setReleasesById((prev) => {
          const next = { ...prev };
          for (const res of results) {
            if (res.status !== 'fulfilled') continue;
            const { id, release, fallback } = res.value;
            if (release) {
              next[id] = { ...release, isLive: true };
            } else if (fallback && !next[id]) {
              next[id] = fallback;
            }
          }
          return next;
        });
      } finally {
        setIsSyncing(false);
      }
    },
    [repoTargets]
  );

  const refreshNow = useCallback(() => {
    void syncTargets(true);
  }, [syncTargets]);

  useEffect(() => {
    if (repoTargets.length === 0) return;

    // Seed any newly added project fallback/cache synchronously on target change
    setReleasesById((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const p of projects) {
        if (p.id in next) continue;
        changed = true;
        const slug = extractGitHubRepoSlug(p.githubRepo ?? p.repoUrl);
        const cached = slug ? readCachedGitHubRelease(slug) : null;
        next[p.id] = cached?.release ? { ...cached.release, isLive: true } : (p.latestRelease ?? null);
      }
      return changed ? next : prev;
    });

    void syncTargets(false);

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (Date.now() - lastCheckRef.current < FOCUS_RECHECK_COOLDOWN_MS) return;
      void syncTargets(true);
    };

    const handleOnline = () => {
      void syncTargets(true);
    };

    const handleExternalUpdate = (evt: Event) => {
      const detail = (evt as CustomEvent<{ slug: string; release: GitHubReleaseInfo }>).detail;
      if (!detail?.slug || !detail?.release) return;
      const matching = repoTargets.filter((t) => t.slug.toLowerCase() === detail.slug);
      if (matching.length === 0) return;
      setReleasesById((prev) => {
        const next = { ...prev };
        for (const m of matching) {
          next[m.id] = { ...detail.release, isLive: true };
        }
        return next;
      });
    };

    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void syncTargets(true);
    }, AUTO_POLL_INTERVAL_MS);

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);
    window.addEventListener(RELEASE_UPDATED_EVENT, handleExternalUpdate);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener(RELEASE_UPDATED_EVENT, handleExternalUpdate);
    };
  }, [targetsKey, syncTargets]);

  return { releasesById, isSyncing, refreshNow };
}
