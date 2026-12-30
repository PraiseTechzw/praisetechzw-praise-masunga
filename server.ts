import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_OWNER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/;
const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/;

const CACHE_MAX_ENTRIES = 120;
const SNAPSHOT_TTL_MS = 5 * 60 * 1000;
const RELEASE_TTL_MS = 5 * 60 * 1000;
const AUDIT_TTL_MS = 3 * 60 * 1000;

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

interface RateLimitMeta {
  remaining: number;
  limit: number;
  resetAtMs: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
let latestRateLimit: RateLimitMeta | null = null;

function readCache<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function writeCache<T>(key: string, data: T, ttlMs: number): void {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function getGitHubToken(): string {
  return (process.env.GITHUB_TOKEN || '').trim();
}

function buildGitHubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PraiseTechzw-ProjectOS/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const token = getGitHubToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function captureRateLimit(res: globalThis.Response): void {
  const remainingRaw = res.headers.get('x-ratelimit-remaining');
  const limitRaw = res.headers.get('x-ratelimit-limit');
  const resetRaw = res.headers.get('x-ratelimit-reset');
  if (remainingRaw !== null && limitRaw !== null && resetRaw !== null) {
    const remaining = Number(remainingRaw);
    const limit = Number(limitRaw);
    const reset = Number(resetRaw);
    if (Number.isFinite(remaining) && Number.isFinite(limit) && Number.isFinite(reset)) {
      latestRateLimit = { remaining, limit, resetAtMs: reset * 1000 };
    }
  }
}

async function githubFetchJson(apiPath: string): Promise<{
  ok: boolean;
  status: number;
  data: unknown;
}> {
  if (!apiPath.startsWith('/')) {
    return { ok: false, status: 400, data: null };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${GITHUB_API_BASE}${apiPath}`, {
      headers: buildGitHubHeaders(),
      signal: controller.signal,
    });
    captureRateLimit(res);
    if (res.status === 204 || res.status === 404) {
      return { ok: false, status: res.status, data: null };
    }
    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
    }
    return { ok: res.ok, status: res.status, data: parsed };
  } finally {
    clearTimeout(timer);
  }
}

function isValidOwner(raw: string): boolean {
  return GITHUB_OWNER_RE.test(raw);
}

function isValidRepo(raw: string): boolean {
  return GITHUB_REPO_RE.test(raw) && raw !== '.' && raw !== '..' && !raw.includes('..');
}

interface RawRepo {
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
  topics?: string[];
  updated_at: string;
  pushed_at: string;
}

interface RawProfile {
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

interface RawAsset {
  name: string;
  size: number;
  download_count?: number;
  browser_download_url: string;
}

interface RawRelease {
  tag_name: string;
  name?: string | null;
  html_url: string;
  published_at?: string;
  prerelease?: boolean;
  draft?: boolean;
  assets?: RawAsset[];
}

interface RawTag {
  name: string;
}

function computeSnapshot(profile: RawProfile, rawRepos: RawRepo[], includePrivate: boolean) {
  const repos = rawRepos
    .filter((r) => !r.fork)
    .map((r) => ({
      id: r.id,
      name: r.name,
      full_name: r.full_name,
      html_url: r.html_url,
      description: r.description ?? null,
      homepage: r.homepage ?? null,
      language: r.language ?? null,
      stargazers_count: Number(r.stargazers_count || 0),
      forks_count: Number(r.forks_count || 0),
      open_issues_count: Number(r.open_issues_count || 0),
      fork: Boolean(r.fork),
      archived: Boolean(r.archived),
      private: Boolean(r.private),
      has_pages: Boolean(r.has_pages),
      default_branch: r.default_branch ?? 'main',
      license: r.license ? { spdx_id: r.license.spdx_id, name: r.license.name } : null,
      topics: Array.isArray(r.topics) ? r.topics : [],
      updated_at: r.updated_at,
      pushed_at: r.pushed_at,
    }))
    .sort(
      (a, b) =>
        b.stargazers_count - a.stargazers_count ||
        new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime()
    );

  const totalStars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
  const totalForks = repos.reduce((sum, r) => sum + r.forks_count, 0);

  const langCounts = new Map<string, number>();
  for (const r of repos) {
    if (!r.language) continue;
    langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
  }
  const langTotal = Array.from(langCounts.values()).reduce((sum, n) => sum + n, 0) || 1;
  const languages = Array.from(langCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / langTotal) * 100),
    }));

  return {
    profile: {
      login: profile.login,
      name: profile.name ?? null,
      avatar_url: profile.avatar_url,
      html_url: profile.html_url,
      bio: profile.bio ?? null,
      location: profile.location ?? null,
      public_repos: Number(profile.public_repos || 0),
      followers: Number(profile.followers || 0),
      following: Number(profile.following || 0),
      blog: profile.blog ?? null,
      updated_at: profile.updated_at,
    },
    repos,
    totalStars,
    totalForks,
    languages,
    fetchedAtMs: Date.now(),
    includesPrivate: includePrivate,
    proxyMode: includePrivate ? 'authenticated' : getGitHubToken() ? 'token_public' : 'public',
  };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/github/status', (_req: Request, res: Response) => {
    const hasToken = Boolean(getGitHubToken());
    res.json({
      configured: hasToken,
      mode: hasToken ? 'authenticated' : 'public',
      rateLimit: latestRateLimit,
    });
  });

  app.get('/api/github/snapshot', async (req: Request, res: Response) => {
    const username = String(req.query.username || '').trim().replace(/^@/, '');
    const force = req.query.force === '1';

    if (!isValidOwner(username)) {
      res.status(400).json({ error: 'Invalid GitHub username format.' });
      return;
    }

    const cacheKey = `snapshot:${username.toLowerCase()}`;
    if (!force) {
      const hit = readCache<Record<string, unknown>>(cacheKey);
      if (hit) {
        res.json({ ...hit, fromCache: true, rateLimit: latestRateLimit });
        return;
      }
    }

    try {
      const hasToken = Boolean(getGitHubToken());
      const encodedUser = encodeURIComponent(username);
      const profileRes = await githubFetchJson(`/users/${encodedUser}`);

      if (profileRes.status === 404 || !profileRes.data) {
        res.status(404).json({ error: `GitHub user "@${username}" not found.` });
        return;
      }
      if (!profileRes.ok) {
        const status = profileRes.status === 403 || profileRes.status === 429 ? 429 : 502;
        res.status(status).json({ error: 'GitHub API unavailable or rate limited.' });
        return;
      }

      const profile = profileRes.data as RawProfile;
      let includePrivate = false;
      let reposRes: { ok: boolean; status: number; data: unknown };

      if (hasToken) {
        // Check if token belongs to requested user so we can safely include private repos
        const authUserRes = await githubFetchJson('/user');
        const authLogin =
          authUserRes.ok && authUserRes.data
            ? String((authUserRes.data as { login?: string }).login || '').toLowerCase()
            : '';

        if (authLogin && authLogin === username.toLowerCase()) {
          includePrivate = true;
          reposRes = await githubFetchJson(
            '/user/repos?affiliation=owner&sort=updated&per_page=100'
          );
        } else {
          reposRes = await githubFetchJson(
            `/users/${encodedUser}/repos?sort=updated&per_page=100&type=owner`
          );
        }
      } else {
        reposRes = await githubFetchJson(
          `/users/${encodedUser}/repos?sort=updated&per_page=100&type=owner`
        );
      }

      if (!reposRes.ok || !Array.isArray(reposRes.data)) {
        const status = reposRes.status === 403 || reposRes.status === 429 ? 429 : 502;
        res.status(status).json({ error: 'Unable to load repositories from GitHub.' });
        return;
      }

      const snapshot = computeSnapshot(profile, reposRes.data as RawRepo[], includePrivate);
      writeCache(cacheKey, snapshot, SNAPSHOT_TTL_MS);
      res.json({ ...snapshot, rateLimit: latestRateLimit });
    } catch {
      res.status(502).json({ error: 'Upstream GitHub request failed.' });
    }
  });

  app.get('/api/github/releases', async (req: Request, res: Response) => {
    const owner = String(req.query.owner || '').trim();
    const repo = String(req.query.repo || '').trim();
    const force = req.query.force === '1';

    if (!isValidOwner(owner) || !isValidRepo(repo)) {
      res.status(400).json({ error: 'Invalid repository owner or name.' });
      return;
    }

    const slug = `${owner}/${repo}`.toLowerCase();
    const cacheKey = `release:${slug}`;
    if (!force) {
      const hit = readCache<Record<string, unknown> | null>(cacheKey);
      if (hit !== null) {
        res.json({ release: hit, fromCache: true, rateLimit: latestRateLimit });
        return;
      }
    }

    try {
      const encodedSlug = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
      const latestRes = await githubFetchJson(`/repos/${encodedSlug}/releases/latest`);

      if (latestRes.ok && latestRes.data) {
        const rel = latestRes.data as RawRelease;
        const normalized = {
          tag_name: rel.tag_name,
          name: rel.name || rel.tag_name,
          html_url: rel.html_url,
          published_at: rel.published_at || '',
          prerelease: Boolean(rel.prerelease),
          source: 'release',
          assets: Array.isArray(rel.assets)
            ? rel.assets.map((a) => ({
                name: a.name,
                size: Number(a.size || 0),
                download_count: Number(a.download_count || 0),
                browser_download_url: a.browser_download_url,
              }))
            : [],
        };
        writeCache(cacheKey, normalized, RELEASE_TTL_MS);
        res.json({ release: normalized, rateLimit: latestRateLimit });
        return;
      }

      if (latestRes.status === 403 || latestRes.status === 429) {
        res.status(429).json({ error: 'GitHub rate limit reached.' });
        return;
      }

      // Fallback to latest tag when no formal release exists
      const tagsRes = await githubFetchJson(`/repos/${encodedSlug}/tags?per_page=1`);
      if (tagsRes.ok && Array.isArray(tagsRes.data) && tagsRes.data.length > 0) {
        const tag = tagsRes.data[0] as RawTag;
        const normalized = {
          tag_name: tag.name,
          name: tag.name,
          html_url: `https://github.com/${owner}/${repo}/releases/tag/${encodeURIComponent(tag.name)}`,
          published_at: '',
          prerelease: false,
          source: 'tag',
          assets: [],
        };
        writeCache(cacheKey, normalized, RELEASE_TTL_MS);
        res.json({ release: normalized, rateLimit: latestRateLimit });
        return;
      }

      res.json({ release: null, rateLimit: latestRateLimit });
    } catch {
      res.status(502).json({ error: 'Failed to fetch GitHub release metadata.' });
    }
  });

  app.get('/api/github/audit', async (req: Request, res: Response) => {
    const owner = String(req.query.owner || '').trim();
    const repo = String(req.query.repo || '').trim();
    const force = req.query.force === '1';

    if (!isValidOwner(owner) || !isValidRepo(repo)) {
      res.status(400).json({ error: 'Invalid repository owner or name.' });
      return;
    }

    const slug = `${owner}/${repo}`.toLowerCase();
    const cacheKey = `audit:${slug}`;
    if (!force) {
      const hit = readCache<Record<string, unknown>>(cacheKey);
      if (hit) {
        res.json({ ...hit, fromCache: true });
        return;
      }
    }

    try {
      const encodedSlug = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
      const [releaseRes, tagRes, readmeRes] = await Promise.all([
        githubFetchJson(`/repos/${encodedSlug}/releases/latest`),
        githubFetchJson(`/repos/${encodedSlug}/tags?per_page=1`),
        githubFetchJson(`/repos/${encodedSlug}/readme`),
      ]);

      const rel = releaseRes.ok && releaseRes.data ? (releaseRes.data as RawRelease) : null;
      const firstTag =
        tagRes.ok && Array.isArray(tagRes.data) && tagRes.data.length > 0
          ? (tagRes.data[0] as RawTag)
          : null;

      const result = {
        hasRelease: Boolean(rel),
        hasTag: Boolean(firstTag),
        latestTag: rel?.tag_name || firstTag?.name || '',
        latestReleaseUrl:
          rel?.html_url ||
          (firstTag
            ? `https://github.com/${owner}/${repo}/releases/tag/${encodeURIComponent(firstTag.name)}`
            : ''),
        hasReadme: Boolean(readmeRes.ok),
      };
      writeCache(cacheKey, result, AUDIT_TTL_MS);
      res.json(result);
    } catch {
      res.status(502).json({ error: 'Repository audit failed.' });
    }
  });

  // Unknown API route returns JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `PraiseTechzw server listening on http://0.0.0.0:${PORT} (mode=${isProd ? 'production' : 'development'}, githubProxy=${getGitHubToken() ? 'authenticated' : 'public'})`
    );
  });
}

createServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
