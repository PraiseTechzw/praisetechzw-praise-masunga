export interface GitHubProfile {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  location: string | null;
  public_repos: number;
  followers: number;
  following: number;
  blog: string | null;
  updated_at: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  fork: boolean;
  archived: boolean;
  private?: boolean;
  has_pages?: boolean;
  default_branch?: string;
  license?: { spdx_id?: string; name?: string } | null;
  topics: string[];
  updated_at: string;
  pushed_at: string;
}

export interface GitHubRateLimit {
  remaining: number;
  limit: number;
  resetAtMs: number;
}

export interface GitHubConnectedAccount {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  private_repos: number;
  plan: string;
}

export interface AppConnectionsMeta {
  githubProxy: boolean;
  githubTokenConfigured: boolean;
  firebaseConfigured: boolean;
  firebaseSource: 'config_file' | 'env' | 'none';
  geminiConfigured: boolean;
}

export interface GitHubProxyStatus {
  configured: boolean;
  mode: 'authenticated' | 'public';
  tokenType?: 'classic' | 'fine_grained' | 'none';
  tokenValid?: boolean | null;
  tokenError?: string | null;
  scopes?: string[];
  canAccessPrivateRepos?: boolean;
  connectedAccount?: GitHubConnectedAccount | null;
  rateLimit: GitHubRateLimit | null;
  latencyMs?: number | null;
  cacheEntries?: number;
  lastSyncAtMs?: number | null;
  checkedAtMs?: number;
  connections?: AppConnectionsMeta;
}

export interface GitHubOwnerOption {
  login: string;
  type: 'user' | 'org';
  avatar_url: string;
  description: string;
}

export interface GitHubRepoDetails {
  owner: string;
  repo: string;
  commits: Array<{ sha: string; message: string; author: string; date: string; url: string }>;
  branches: Array<{ name: string; protected: boolean }>;
  latestRelease: {
    tag_name: string;
    name: string;
    html_url: string;
    published_at: string;
    assets: GitHubReleaseAsset[];
  } | null;
  workflows: Array<{
    id: number;
    name: string;
    status: string;
    conclusion: string | null;
    branch: string;
    url: string;
    updated_at: string;
  }>;
  fetchedAtMs: number;
  fromCache?: boolean;
  rateLimit?: GitHubRateLimit | null;
}

export interface GitHubPreferences {
  visibilityFilter: 'all' | 'public' | 'private';
  sortBy: 'updated' | 'stars' | 'issues' | 'name';
  includeForks: boolean;
  includeArchived: boolean;
  autoRefreshMinutes: 0 | 5 | 15 | 30;
  releaseChannel: 'stable' | 'all';
  defaultIssueLabel: string;
}

export const DEFAULT_GITHUB_PREFERENCES: GitHubPreferences = {
  visibilityFilter: 'all',
  sortBy: 'updated',
  includeForks: false,
  includeArchived: true,
  autoRefreshMinutes: 0,
  releaseChannel: 'stable',
  defaultIssueLabel: 'enhancement',
};

const GITHUB_PREFS_KEY = 'praisetechzw-gh-preferences';

export function readGitHubPreferences(): GitHubPreferences {
  if (typeof window === 'undefined') return DEFAULT_GITHUB_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(GITHUB_PREFS_KEY);
    if (!raw) return DEFAULT_GITHUB_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<GitHubPreferences>;
    return {
      visibilityFilter:
        parsed.visibilityFilter === 'public' || parsed.visibilityFilter === 'private'
          ? parsed.visibilityFilter
          : 'all',
      sortBy:
        parsed.sortBy === 'stars' || parsed.sortBy === 'issues' || parsed.sortBy === 'name'
          ? parsed.sortBy
          : 'updated',
      includeForks: Boolean(parsed.includeForks),
      includeArchived: parsed.includeArchived !== false,
      autoRefreshMinutes:
        parsed.autoRefreshMinutes === 5 ||
        parsed.autoRefreshMinutes === 15 ||
        parsed.autoRefreshMinutes === 30
          ? parsed.autoRefreshMinutes
          : 0,
      releaseChannel: parsed.releaseChannel === 'all' ? 'all' : 'stable',
      defaultIssueLabel:
        typeof parsed.defaultIssueLabel === 'string'
          ? parsed.defaultIssueLabel.trim().slice(0, 40)
          : 'enhancement',
    };
  } catch {
    return DEFAULT_GITHUB_PREFERENCES;
  }
}

export function saveGitHubPreferences(prefs: GitHubPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GITHUB_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchGitHubProxyStatus(verify = false): Promise<GitHubProxyStatus | null> {
  if (typeof window === 'undefined' || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return null;
  }
  try {
    const res = await fetch(`/api/github/status${verify ? '?verify=1' : ''}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as GitHubProxyStatus;
    if (typeof data?.configured === 'boolean') return data;
    return null;
  } catch {
    return null;
  }
}

export async function clearGitHubServerCache(): Promise<{ ok: boolean; cleared: number }> {
  const res = await fetch('/api/github/cache/clear', {
    method: 'POST',
    headers: { Accept: 'application/json', 'X-Requested-With': 'PraiseTechzw' },
  });
  if (!res.ok) {
    throw new Error('Could not clear server GitHub cache.');
  }
  return (await res.json()) as { ok: boolean; cleared: number };
}

export async function fetchGitHubOwners(): Promise<GitHubOwnerOption[]> {
  if (typeof window === 'undefined') return [];
  try {
    const res = await fetch('/api/github/orgs', { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const data = (await res.json()) as { owners?: GitHubOwnerOption[] };
    return Array.isArray(data.owners) ? data.owners : [];
  } catch {
    return [];
  }
}

export async function fetchGitHubRepoDetails(
  owner: string,
  repo: string,
  force = false
): Promise<GitHubRepoDetails> {
  const res = await fetch(
    `/api/github/repo-details?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}${force ? '&force=1' : ''}`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(err?.error || 'Could not load repository details.');
  }
  return (await res.json()) as GitHubRepoDetails;
}

export async function createGitHubIssue(input: {
  owner: string;
  repo: string;
  title: string;
  body?: string;
  labels?: string[];
}): Promise<{ number: number; title: string; html_url: string }> {
  const res = await fetch('/api/github/issues', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Requested-With': 'PraiseTechzw',
    },
    body: JSON.stringify(input),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    number?: number;
    title?: string;
    html_url?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(payload.error || 'Could not create GitHub issue.');
  }
  return {
    number: Number(payload.number || 0),
    title: String(payload.title || input.title),
    html_url: String(payload.html_url || ''),
  };
}

export interface GitHubSnapshot {
  profile: GitHubProfile;
  repos: GitHubRepo[];
  totalStars: number;
  totalForks: number;
  languages: Array<{ name: string; count: number; pct: number }>;
  fetchedAtMs: number;
  fromCache?: boolean;
  includesPrivate?: boolean;
  proxyMode?: 'authenticated' | 'token_public' | 'public';
  rateLimit?: GitHubRateLimit | null;
}

const GITHUB_CACHE_PREFIX = 'praisetechzw-gh-cache:';
const CACHE_TTL_MS = 10 * 60 * 1000;

export async function fetchGitHubSnapshot(
  rawUsername: string,
  forceRefresh = false,
  includeForks = false
): Promise<GitHubSnapshot> {
  const username = rawUsername.trim().replace(/^@/, '').replace(/[^a-zA-Z0-9-]/g, '');
  if (!username) {
    throw new Error('Enter a valid GitHub username.');
  }

  const cacheKey = `${GITHUB_CACHE_PREFIX}${username.toLowerCase()}:forks=${includeForks ? '1' : '0'}`;
  let staleSnapshot: GitHubSnapshot | null = null;
  if (typeof window !== 'undefined') {
    try {
      const cached = window.localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as GitHubSnapshot;
        if (parsed?.fetchedAtMs) {
          staleSnapshot = { ...parsed, fromCache: true };
          if (!forceRefresh && Date.now() - parsed.fetchedAtMs < CACHE_TTL_MS) {
            return { ...parsed, fromCache: true };
          }
        }
      }
    } catch {
      // Ignore cache read error
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine && staleSnapshot) {
    return staleSnapshot;
  }

  // Prefer server-side proxy (supports private repos & orgs when GITHUB_TOKEN is set and shields rate limits)
  if (typeof window !== 'undefined') {
    try {
      const proxyRes = await fetch(
        `/api/github/snapshot?username=${encodeURIComponent(username)}${forceRefresh ? '&force=1' : ''}${includeForks ? '&includeForks=1' : ''}`,
        { headers: { Accept: 'application/json' } }
      );
      if (proxyRes.ok) {
        const snapshot = (await proxyRes.json()) as GitHubSnapshot;
        if (snapshot?.profile && Array.isArray(snapshot?.repos)) {
          try {
            window.localStorage.setItem(cacheKey, JSON.stringify(snapshot));
          } catch {
            // Ignore storage quota errors
          }
          return snapshot;
        }
      } else if (proxyRes.status === 404) {
        const err = (await proxyRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error || `GitHub user "@${username}" was not found.`);
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('not found')) {
        throw err;
      }
      // Fall through to direct public GitHub API when server proxy is unavailable
    }
  }

  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
  };

  let profileRes: Response;
  let reposRes: Response;
  try {
    [profileRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100&type=owner`,
        { headers }
      ),
    ]);
  } catch {
    if (staleSnapshot) return staleSnapshot;
    throw new Error('Offline and no cached GitHub snapshot is available yet.');
  }

  if (profileRes.status === 404) {
    throw new Error(`GitHub user "@${username}" was not found.`);
  }
  if (profileRes.status === 403 || reposRes.status === 403) {
    if (staleSnapshot) return staleSnapshot;
    throw new Error('GitHub public API rate limit reached. Try again in a few minutes.');
  }
  if (!profileRes.ok || !reposRes.ok) {
    if (staleSnapshot) return staleSnapshot;
    throw new Error('Could not reach GitHub right now. Please try again.');
  }

  const profile = (await profileRes.json()) as GitHubProfile;
  const repos = ((await reposRes.json()) as GitHubRepo[])
    .filter((r) => !r.fork)
    .sort(
      (a, b) =>
        b.stargazers_count - a.stargazers_count ||
        new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime()
    );

  const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks = repos.reduce((sum, r) => sum + (r.forks_count || 0), 0);

  const langMap = new Map<string, number>();
  repos.forEach((r) => {
    if (r.language) {
      langMap.set(r.language, (langMap.get(r.language) ?? 0) + 1);
    }
  });
  const totalWithLang = Array.from(langMap.values()).reduce((a, b) => a + b, 0) || 1;
  const languages = Array.from(langMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / totalWithLang) * 100),
    }));

  const snapshot: GitHubSnapshot = {
    profile,
    repos,
    totalStars,
    totalForks,
    languages,
    fetchedAtMs: Date.now(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(cacheKey, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }

  return snapshot;
}

export interface GitHubReleaseAsset {
  name: string;
  size: number;
  download_count: number;
  browser_download_url: string;
  content_type?: string;
}

export interface GitHubReleaseInfo {
  tag_name: string;
  name: string;
  html_url: string;
  published_at: string;
  prerelease?: boolean;
  source?: 'release' | 'tag';
  etag?: string;
  body?: string;
  assets: GitHubReleaseAsset[];
  fetchedAtMs?: number;
  fromCache?: boolean;
}

const RELEASE_CACHE_PREFIX = 'praisetechzw-gh-release:';
const RELEASE_TTL_MS = 3 * 60 * 1000;
const inFlightReleases = new Map<string, Promise<GitHubReleaseInfo | null>>();
export const RELEASE_UPDATED_EVENT = 'praisetechzw:release-updated';

function emitReleaseUpdated(slug: string, release: GitHubReleaseInfo) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent(RELEASE_UPDATED_EVENT, {
        detail: { slug: slug.toLowerCase(), release },
      })
    );
  } catch {
    // Ignore event dispatch errors
  }
}

export function extractGitHubRepoSlug(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match full GitHub URL (ignore root profile URLs with only one segment)
  const urlMatch = trimmed.match(/^https?:\/\/(?:www\.)?github\.com\/([^/\s#?]+)\/([^/\s#?]+)/i);
  if (urlMatch) {
    const owner = urlMatch[1];
    const repo = urlMatch[2].replace(/\.git$/i, '');
    return `${owner}/${repo}`;
  }

  // Match direct "owner/repo" slug
  const cleaned = trimmed.replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '');
  const parts = cleaned.split('/');
  if (parts.length === 2 && parts[0] && parts[1] && !parts[0].includes(':')) {
    return `${parts[0]}/${parts[1]}`;
  }
  return null;
}

export function readCachedGitHubRelease(
  repoSlug: string
): { hit: boolean; fresh: boolean; release: GitHubReleaseInfo | null; etag?: string } {
  const cleaned = extractGitHubRepoSlug(repoSlug);
  if (!cleaned || typeof window === 'undefined') {
    return { hit: false, fresh: false, release: null };
  }

  const cacheKey = `${RELEASE_CACHE_PREFIX}${cleaned.toLowerCase()}`;
  try {
    const raw = window.localStorage.getItem(cacheKey);
    if (!raw) return { hit: false, fresh: false, release: null };
    const parsed = JSON.parse(raw) as GitHubReleaseInfo | { none: true; fetchedAtMs: number; etag?: string };
    const fresh = Boolean(parsed?.fetchedAtMs && Date.now() - parsed.fetchedAtMs < RELEASE_TTL_MS);
    if ('none' in parsed) {
      return { hit: true, fresh, release: null, etag: parsed.etag };
    }
    if (parsed?.tag_name) {
      return { hit: true, fresh, release: { ...parsed, fromCache: true }, etag: parsed.etag };
    }
  } catch {
    // Ignore cache read error
  }
  return { hit: false, fresh: false, release: null };
}

function normalizeRelease(
  data: GitHubReleaseInfo,
  etag?: string
): GitHubReleaseInfo {
  return {
    tag_name: data.tag_name,
    name: data.name || data.tag_name,
    html_url: data.html_url,
    published_at: data.published_at,
    prerelease: Boolean(data.prerelease),
    source: 'release',
    etag,
    body: data.body ?? '',
    assets: (data.assets ?? []).map((a) => ({
      name: a.name,
      size: a.size,
      download_count: a.download_count,
      browser_download_url: a.browser_download_url,
      content_type: a.content_type,
    })),
    fetchedAtMs: Date.now(),
  };
}

function writeReleaseCache(
  cacheKey: string,
  value: GitHubReleaseInfo | { none: true; fetchedAtMs: number; etag?: string }
) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(cacheKey, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchLatestGitTagFallback(
  cleaned: string,
  headers: HeadersInit
): Promise<GitHubReleaseInfo | null> {
  try {
    const tagRes = await fetch(
      `https://api.github.com/repos/${cleaned}/tags?per_page=1`,
      { headers }
    );
    if (!tagRes.ok) return null;
    const tags = (await tagRes.json()) as Array<{ name: string }>;
    const latestTag = Array.isArray(tags) ? tags[0] : null;
    if (!latestTag?.name) return null;
    return {
      tag_name: latestTag.name,
      name: latestTag.name,
      html_url: `https://github.com/${cleaned}/tree/${encodeURIComponent(latestTag.name)}`,
      published_at: '',
      prerelease: false,
      source: 'tag',
      assets: [],
      fetchedAtMs: Date.now(),
    };
  } catch {
    return null;
  }
}

export async function fetchLatestGitHubRelease(
  repoSlug: string,
  forceRefresh = false
): Promise<GitHubReleaseInfo | null> {
  const cleaned = extractGitHubRepoSlug(repoSlug);
  if (!cleaned) return null;

  const cacheKey = `${RELEASE_CACHE_PREFIX}${cleaned.toLowerCase()}`;
  const cached = readCachedGitHubRelease(cleaned);
  const stale = cached.release;

  if (!forceRefresh && cached.hit && cached.fresh) {
    return cached.release;
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return stale;
  }

  const inflightKey = cleaned.toLowerCase();
  const existing = inFlightReleases.get(inflightKey);
  if (existing) return existing;

  const request = (async (): Promise<GitHubReleaseInfo | null> => {
    // Prefer server-side proxy first (supports private repos + avoids client rate limits)
    const [ownerPart, repoPart] = cleaned.split('/');
    if (typeof window !== 'undefined' && ownerPart && repoPart) {
      try {
        const proxyRes = await fetch(
          `/api/github/releases?owner=${encodeURIComponent(ownerPart)}&repo=${encodeURIComponent(repoPart)}${forceRefresh ? '&force=1' : ''}`,
          { headers: { Accept: 'application/json' } }
        );
        if (proxyRes.ok) {
          const payload = (await proxyRes.json()) as { release?: GitHubReleaseInfo | null };
          if (payload?.release?.tag_name) {
            const normalized: GitHubReleaseInfo = {
              ...payload.release,
              fetchedAtMs: Date.now(),
            };
            writeReleaseCache(cacheKey, normalized);
            if (
              !stale ||
              stale.tag_name !== normalized.tag_name ||
              stale.assets.length !== normalized.assets.length
            ) {
              emitReleaseUpdated(cleaned, normalized);
            }
            inFlightReleases.delete(inflightKey);
            return normalized;
          }
          if (payload && 'release' in payload && payload.release === null) {
            writeReleaseCache(cacheKey, { none: true, fetchedAtMs: Date.now() });
            inFlightReleases.delete(inflightKey);
            return null;
          }
        }
      } catch {
        // Fall through to direct GitHub API
      }
    }

    const headers: Record<string, string> = { Accept: 'application/vnd.github+json' };
    // Use conditional ETag request for formal releases so 304 responses don't consume rate limits
    const conditionalHeaders: Record<string, string> =
      cached.etag && stale?.source !== 'tag'
        ? { ...headers, 'If-None-Match': cached.etag }
        : headers;

    try {
      const res = await fetch(
        `https://api.github.com/repos/${cleaned}/releases/latest`,
        { headers: conditionalHeaders }
      );

      if (res.status === 304 && stale) {
        const refreshed = { ...stale, fetchedAtMs: Date.now(), fromCache: true };
        writeReleaseCache(cacheKey, refreshed);
        return refreshed;
      }

      if (res.status === 404) {
        // Fallback 1: repos whose latest build is a pre-release (excluded by /releases/latest)
        const listRes = await fetch(
          `https://api.github.com/repos/${cleaned}/releases?per_page=1`,
          { headers }
        );
        if (listRes.ok) {
          const list = (await listRes.json()) as GitHubReleaseInfo[];
          const latest = Array.isArray(list) ? list[0] : null;
          if (latest?.tag_name) {
            const normalized = normalizeRelease(latest, listRes.headers.get('etag') ?? undefined);
            writeReleaseCache(cacheKey, normalized);
            if (!stale || stale.tag_name !== normalized.tag_name || stale.assets.length !== normalized.assets.length) {
              emitReleaseUpdated(cleaned, normalized);
            }
            return normalized;
          }
          // Fallback 2: repos with pushed git tags but no formal GitHub Release yet
          const tagFallback = await fetchLatestGitTagFallback(cleaned, headers);
          if (tagFallback) {
            writeReleaseCache(cacheKey, tagFallback);
            if (!stale || stale.tag_name !== tagFallback.tag_name) {
              emitReleaseUpdated(cleaned, tagFallback);
            }
            return tagFallback;
          }
          writeReleaseCache(cacheKey, { none: true, fetchedAtMs: Date.now() });
          return null;
        }
        if (listRes.status === 404) {
          writeReleaseCache(cacheKey, { none: true, fetchedAtMs: Date.now() });
          return null;
        }
        return stale;
      }

      if (!res.ok) return stale;

      const data = (await res.json()) as GitHubReleaseInfo;
      const normalized = normalizeRelease(data, res.headers.get('etag') ?? undefined);
      writeReleaseCache(cacheKey, normalized);
      if (!stale || stale.tag_name !== normalized.tag_name || stale.assets.length !== normalized.assets.length) {
        emitReleaseUpdated(cleaned, normalized);
      }
      return normalized;
    } catch {
      return stale;
    } finally {
      inFlightReleases.delete(inflightKey);
    }
  })();

  inFlightReleases.set(inflightKey, request);
  return request;
}

export type RepoAuditGap =
  | 'no_release'
  | 'no_deploy'
  | 'no_tag'
  | 'stale'
  | 'no_description'
  | 'no_topics'
  | 'no_license'
  | 'open_issues';

export interface GitHubRepoAuditItem {
  repo: GitHubRepo;
  release: GitHubReleaseInfo | null;
  hasDeploy: boolean;
  deployUrl: string;
  hasRelease: boolean;
  hasTag: boolean;
  latestTag: string;
  daysSincePush: number;
  isStale: boolean;
  hasLicense: boolean;
  hasDescription: boolean;
  hasTopics: boolean;
  gaps: RepoAuditGap[];
  healthScore: number;
}

export interface GitHubAuditSummary {
  total: number;
  healthy: number;
  missingDeploy: number;
  missingRelease: number;
  missingTag: number;
  stale: number;
  archived: number;
  avgScore: number;
  items: GitHubRepoAuditItem[];
  fetchedAtMs: number;
}

export async function fetchGitHubRepoAudit(
  repos: GitHubRepo[],
  forceRefresh = false,
  maxLiveChecks = 16
): Promise<GitHubAuditSummary> {
  const sorted = [...repos].sort(
    (a, b) => new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime()
  );

  const releaseMap = new Map<string, GitHubReleaseInfo | null>();
  let liveBudget = maxLiveChecks;

  const toFetch: string[] = [];
  for (const repo of sorted) {
    const cached = readCachedGitHubRelease(repo.full_name);
    if (cached.hit && (cached.fresh || !forceRefresh)) {
      releaseMap.set(repo.full_name.toLowerCase(), cached.release);
    } else if (!repo.archived && liveBudget > 0) {
      toFetch.push(repo.full_name);
      liveBudget -= 1;
    } else {
      releaseMap.set(repo.full_name.toLowerCase(), cached.release);
    }
  }

  for (let i = 0; i < toFetch.length; i += 4) {
    const batch = toFetch.slice(i, i + 4);
    const results = await Promise.all(
      batch.map((slug) => fetchLatestGitHubRelease(slug, forceRefresh))
    );
    batch.forEach((slug, idx) => {
      releaseMap.set(slug.toLowerCase(), results[idx]);
    });
  }

  const nowMs = Date.now();
  const items: GitHubRepoAuditItem[] = sorted.map((repo) => {
    const release = releaseMap.get(repo.full_name.toLowerCase()) ?? null;
    const rawHome = (repo.homepage ?? '').trim();
    const pagesUrl = repo.has_pages
      ? `https://${repo.full_name.split('/')[0].toLowerCase()}.github.io/${repo.name}/`
      : '';
    const deployUrl = rawHome
      ? /^https?:\/\//i.test(rawHome)
        ? rawHome
        : `https://${rawHome}`
      : pagesUrl;
    const hasDeploy = Boolean(deployUrl);
    const hasRelease = Boolean(release && release.source !== 'tag' && release.tag_name);
    const hasTag = Boolean(release?.tag_name);
    const latestTag = release?.tag_name ?? '';
    const pushedMs = new Date(repo.pushed_at || repo.updated_at).getTime();
    const daysSincePush = Number.isFinite(pushedMs)
      ? Math.max(0, Math.floor((nowMs - pushedMs) / 86400000))
      : 999;
    const isStale = !repo.archived && daysSincePush > 60;
    const hasDescription = Boolean((repo.description ?? '').trim().length >= 8);
    const hasTopics = Array.isArray(repo.topics) && repo.topics.length > 0;
    const hasLicense = Boolean(repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION');

    const gaps: RepoAuditGap[] = [];
    if (!repo.archived) {
      if (!hasDeploy) gaps.push('no_deploy');
      if (!hasRelease) gaps.push('no_release');
      if (!hasTag) gaps.push('no_tag');
      if (isStale) gaps.push('stale');
      if (!hasDescription) gaps.push('no_description');
      if (!hasTopics) gaps.push('no_topics');
      if (!hasLicense) gaps.push('no_license');
      if ((repo.open_issues_count ?? 0) > 0) gaps.push('open_issues');
    }

    let score = 0;
    if (hasDeploy) score += 25;
    if (hasRelease) score += 25;
    if (hasTag) score += 15;
    if (hasDescription) score += 10;
    if (!isStale) score += 15;
    if (hasTopics) score += 5;
    if (hasLicense) score += 5;

    return {
      repo,
      release,
      hasDeploy,
      deployUrl,
      hasRelease,
      hasTag,
      latestTag,
      daysSincePush,
      isStale,
      hasLicense,
      hasDescription,
      hasTopics,
      gaps,
      healthScore: score,
    };
  });

  const active = items.filter((i) => !i.repo.archived);
  const avgScore =
    active.length > 0
      ? Math.round(active.reduce((sum, i) => sum + i.healthScore, 0) / active.length)
      : 0;

  return {
    total: items.length,
    healthy: active.filter((i) => i.healthScore >= 80).length,
    missingDeploy: active.filter((i) => !i.hasDeploy).length,
    missingRelease: active.filter((i) => !i.hasRelease).length,
    missingTag: active.filter((i) => !i.hasTag).length,
    stale: active.filter((i) => i.isStale).length,
    archived: items.length - active.length,
    avgScore,
    items,
    fetchedAtMs: nowMs,
  };
}

export interface GitHubPublicEventItem {
  id: string;
  kind: 'commit' | 'release' | 'repo' | 'pr' | 'star' | 'other';
  repo: string;
  repoFull: string;
  title: string;
  detail: string;
  url: string;
  createdAt: string;
  commitCount: number;
}

export interface GitHubActiveRepoItem {
  name: string;
  fullName: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  pushedAt: string;
  url: string;
  homepage: string;
}

export interface GitHubPublicActivity {
  username: string;
  profile: {
    login: string;
    name: string;
    avatarUrl: string;
    htmlUrl: string;
    publicRepos: number;
    followers: number;
  } | null;
  repos: GitHubActiveRepoItem[];
  events: GitHubPublicEventItem[];
  fetchedAtMs: number;
  fromCache?: boolean;
}

const PUBLIC_ACTIVITY_CACHE_KEY = 'praisetechzw-gh-public-activity';

function safeUrl(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  try {
    const parsed = new URL(str);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function readCachedGitHubPublicActivity(): GitHubPublicActivity | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_ACTIVITY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GitHubPublicActivity;
    if (!parsed || !Array.isArray(parsed.events)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchGitHubPublicActivity(
  username = 'PraiseTechzw',
  force = false
): Promise<GitHubPublicActivity> {
  const cleanUser = username.trim() || 'PraiseTechzw';

  if (typeof window !== 'undefined' && (typeof navigator === 'undefined' || navigator.onLine)) {
    // 1. Try server-side proxy first (caches responses & protects rate limits)
    try {
      const proxyRes = await fetch(
        `/api/github/events?username=${encodeURIComponent(cleanUser)}${force ? '&force=1' : ''}`,
        { headers: { Accept: 'application/json' } }
      );
      if (proxyRes.ok) {
        const data = (await proxyRes.json()) as GitHubPublicActivity;
        if (data && Array.isArray(data.events)) {
          try {
            window.localStorage.setItem(PUBLIC_ACTIVITY_CACHE_KEY, JSON.stringify(data));
          } catch {
            // Ignore storage errors
          }
          return data;
        }
      }
    } catch {
      // Fallback to direct public GitHub API below
    }

    // 2. Direct browser fallback to GitHub's public endpoints
    const encoded = encodeURIComponent(cleanUser);
    const headers = { Accept: 'application/vnd.github+json' };
    const [eventsRes, userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encoded}/events/public?per_page=30`, { headers }),
      fetch(`https://api.github.com/users/${encoded}`, { headers }),
      fetch(`https://api.github.com/users/${encoded}/repos?sort=pushed&per_page=6&type=owner`, {
        headers,
      }),
    ]);

    if (!eventsRes.ok && !userRes.ok && !reposRes.ok) {
      const cached = readCachedGitHubPublicActivity();
      if (cached) return { ...cached, fromCache: true };
      throw new Error('GitHub public activity is temporarily unavailable.');
    }

    const rawEvents = eventsRes.ok ? ((await eventsRes.json()) as Array<Record<string, unknown>>) : [];
    const userObj = userRes.ok ? ((await userRes.json()) as Record<string, unknown>) : null;
    const rawRepos = reposRes.ok ? ((await reposRes.json()) as Array<Record<string, unknown>>) : [];

    const events: GitHubPublicEventItem[] = rawEvents
      .filter((ev) => ev && ev.public !== false)
      .slice(0, 20)
      .map((ev) => {
        const type = String(ev.type || 'Event');
        const repoObj = (ev.repo || {}) as Record<string, unknown>;
        const repoFull = String(repoObj.name || '');
        const repoShort = repoFull.includes('/') ? repoFull.split('/').slice(1).join('/') : repoFull;
        const payload = (ev.payload || {}) as Record<string, unknown>;
        const createdAt = String(ev.created_at || '');
        const repoUrl = repoFull ? `https://github.com/${repoFull}` : '';

        let kind: GitHubPublicEventItem['kind'] = 'other';
        let title = `Activity on ${repoShort}`;
        let detail = type.replace(/Event$/, '').toLowerCase();
        let url = repoUrl;
        let commitCount = 0;

        if (type === 'PushEvent') {
          kind = 'commit';
          const commits = Array.isArray(payload.commits)
            ? (payload.commits as Array<Record<string, unknown>>)
            : [];
          commitCount = Number(payload.size || commits.length || 0);
          const ref = String(payload.ref || '').replace(/^refs\/heads\//, '');
          const latest = commits.length > 0 ? commits[commits.length - 1] : null;
          const msg = latest ? String(latest.message || '').split('\n')[0].trim() : '';
          const sha = latest ? String(latest.sha || '').slice(0, 7) : '';
          title =
            msg ||
            (commitCount > 0
              ? `Pushed ${commitCount} commit${commitCount === 1 ? '' : 's'}`
              : 'Pushed updates');
          detail = [ref ? `branch ${ref}` : '', commitCount > 1 ? `${commitCount} commits` : '', sha]
            .filter(Boolean)
            .join(' · ');
          if (repoFull && latest?.sha) {
            url = `https://github.com/${repoFull}/commit/${encodeURIComponent(String(latest.sha))}`;
          }
        } else if (type === 'ReleaseEvent') {
          kind = 'release';
          const rel = (payload.release || {}) as Record<string, unknown>;
          const tag = String(rel.tag_name || '');
          title = `Released ${String(rel.name || tag || 'New release')}`;
          detail = String(payload.action || 'published');
          url = safeUrl(rel.html_url) || repoUrl;
        } else if (type === 'CreateEvent') {
          kind = 'repo';
          const refType = String(payload.ref_type || 'repository');
          const refName = String(payload.ref || '');
          title =
            refType === 'repository'
              ? `Created repository ${repoShort}`
              : refType === 'tag'
                ? `Tagged ${refName}`
                : `Created branch ${refName}`;
          detail = refType;
        } else if (type === 'PullRequestEvent') {
          kind = 'pr';
          const pr = (payload.pull_request || {}) as Record<string, unknown>;
          const action = String(payload.action || 'updated');
          title = `${action.charAt(0).toUpperCase() + action.slice(1)} PR: ${String(pr.title || 'pull request')}`;
          detail = pr.merged ? 'merged' : action;
          url = safeUrl(pr.html_url) || repoUrl;
        } else if (type === 'IssuesEvent') {
          kind = 'pr';
          const issue = (payload.issue || {}) as Record<string, unknown>;
          const action = String(payload.action || 'updated');
          title = `${action.charAt(0).toUpperCase() + action.slice(1)} issue: ${String(issue.title || '')}`;
          detail = 'issue';
          url = safeUrl(issue.html_url) || repoUrl;
        } else if (type === 'WatchEvent') {
          kind = 'star';
          title = `Starred ${repoShort}`;
          detail = 'star';
        }

        return {
          id: String(ev.id || `${type}-${createdAt}-${repoShort}`),
          kind,
          repo: repoShort,
          repoFull,
          title,
          detail,
          url: safeUrl(url) || repoUrl,
          createdAt,
          commitCount,
        };
      });

    const repos: GitHubActiveRepoItem[] = rawRepos
      .filter((r) => r && !r.private && !r.archived)
      .slice(0, 6)
      .map((r) => ({
        name: String(r.name || ''),
        fullName: String(r.full_name || ''),
        description: String(r.description || ''),
        language: String(r.language || ''),
        stars: Number(r.stargazers_count || 0),
        forks: Number(r.forks_count || 0),
        pushedAt: String(r.pushed_at || ''),
        url: safeUrl(r.html_url) || '',
        homepage: safeUrl(r.homepage) || '',
      }));

    const result: GitHubPublicActivity = {
      username: cleanUser,
      profile: userObj
        ? {
            login: String(userObj.login || cleanUser),
            name: String(userObj.name || cleanUser),
            avatarUrl: safeUrl(userObj.avatar_url) || '',
            htmlUrl: safeUrl(userObj.html_url) || `https://github.com/${cleanUser}`,
            publicRepos: Number(userObj.public_repos || 0),
            followers: Number(userObj.followers || 0),
          }
        : null,
      repos,
      events,
      fetchedAtMs: Date.now(),
    };

    try {
      window.localStorage.setItem(PUBLIC_ACTIVITY_CACHE_KEY, JSON.stringify(result));
    } catch {
      // Ignore storage errors
    }
    return result;
  }

  const cached = readCachedGitHubPublicActivity();
  if (cached) return { ...cached, fromCache: true };
  throw new Error('Offline with no cached GitHub activity.');
}
