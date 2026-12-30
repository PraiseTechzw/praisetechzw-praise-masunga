import { useEffect, useMemo, useState } from 'react';
import type { ProjectItem, ProjectReleaseFallback } from '../data/portfolio';
import {
  extractGitHubRepoSlug,
  fetchLatestGitHubRelease,
  readCachedGitHubRelease,
} from '../lib/github';

export interface LiveProjectRelease extends ProjectReleaseFallback {
  prerelease?: boolean;
  fromCache?: boolean;
  isLive?: boolean;
}

/**
 * Fetches live GitHub Releases metadata (version tag, direct download links, asset sizes)
 * for all projects that reference a GitHub repository. Hydrates synchronously from localStorage
 * cache and verified fallback snapshots, then refreshes in the background with deduplication.
 */
export function useGitHubReleases(
  projects: ProjectItem[]
): {
  releasesById: Record<string, LiveProjectRelease | null>;
  isSyncing: boolean;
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

  useEffect(() => {
    if (repoTargets.length === 0) return;
    let active = true;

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

    setIsSyncing(true);
    Promise.allSettled(
      repoTargets.map(async (target) => {
        const release = await fetchLatestGitHubRelease(target.slug);
        return { id: target.id, release, fallback: target.fallback };
      })
    )
      .then((results) => {
        if (!active) return;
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
      })
      .finally(() => {
        if (active) setIsSyncing(false);
      });

    return () => {
      active = false;
    };
  }, [targetsKey]);

  return { releasesById, isSyncing };
}
