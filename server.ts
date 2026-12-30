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

const CACHE_MAX_ENTRIES = 160;
const SNAPSHOT_TTL_MS = 5 * 60 * 1000;
const RELEASE_TTL_MS = 5 * 60 * 1000;
const AUDIT_TTL_MS = 3 * 60 * 1000;
const DETAILS_TTL_MS = 2 * 60 * 1000;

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
let lastSyncAtMs: number | null = null;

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

function detectTokenType(token: string): 'classic' | 'fine_grained' | 'none' {
  if (!token) return 'none';
  if (token.startsWith('github_pat_')) return 'fine_grained';
  return 'classic';
}

function isSameOriginMutation(req: Request): boolean {
  if (req.get('x-requested-with') === 'PraiseTechzw') return true;
  const origin = req.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim().toLowerCase();
    return Boolean(expectedHost && originHost === expectedHost);
  } catch {
    return false;
  }
}

function isSafeHttpUrl(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  try {
    const parsed = new URL(str);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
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

async function githubFetchJson(
  apiPath: string,
  options?: { method?: 'GET' | 'POST'; body?: unknown }
): Promise<{
  ok: boolean;
  status: number;
  data: unknown;
  headers: Headers | null;
}> {
  if (!apiPath.startsWith('/')) {
    return { ok: false, status: 400, data: null, headers: null };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const headers = buildGitHubHeaders();
    const method = options?.method ?? 'GET';
    if (options?.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(`${GITHUB_API_BASE}${apiPath}`, {
      method,
      headers,
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    captureRateLimit(res);
    if (res.status === 204 || res.status === 404) {
      return { ok: false, status: res.status, data: null, headers: res.headers };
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
    return { ok: res.ok, status: res.status, data: parsed, headers: res.headers };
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
  total_private_repos?: number;
  owned_private_repos?: number;
  followers: number;
  following: number;
  blog: string | null;
  plan?: { name?: string };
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

interface RawCommit {
  sha: string;
  html_url: string;
  commit?: {
    message?: string;
    author?: { name?: string; date?: string };
  };
  author?: { login?: string; avatar_url?: string } | null;
}

interface RawBranch {
  name: string;
  protected?: boolean;
}

interface RawWorkflowRun {
  id: number;
  name?: string;
  status?: string;
  conclusion?: string | null;
  head_branch?: string;
  html_url: string;
  updated_at?: string;
}

interface RawOrg {
  login: string;
  avatar_url: string;
  description?: string | null;
}

function getEnvConnectionsMeta() {
  const hasToken = Boolean(getGitHubToken());
  const hasFirebaseEnv = Boolean(
    process.env.VITE_FIREBASE_API_KEY &&
      process.env.VITE_FIREBASE_PROJECT_ID &&
      process.env.VITE_FIREBASE_APP_ID
  );
  const hasFirebaseConfigFile = fs.existsSync(path.resolve(__dirname, 'firebase-applet-config.json'));
  const hasGeminiKey = Boolean((process.env.GEMINI_API_KEY || '').trim());
  return {
    githubProxy: true,
    githubTokenConfigured: hasToken,
    firebaseConfigured: hasFirebaseEnv || hasFirebaseConfigFile,
    firebaseSource: hasFirebaseConfigFile ? 'config_file' : hasFirebaseEnv ? 'env' : 'none',
    geminiConfigured: hasGeminiKey,
  };
}

function computeSnapshot(
  profile: RawProfile,
  rawRepos: RawRepo[],
  includePrivate: boolean,
  includeForks = false
) {
  const repos = rawRepos
    .filter((r) => includeForks || !r.fork)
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

  const now = Date.now();
  lastSyncAtMs = now;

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
    fetchedAtMs: now,
    includesPrivate: includePrivate,
    proxyMode: includePrivate ? 'authenticated' : getGitHubToken() ? 'token_public' : 'public',
  };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/github/status', async (req: Request, res: Response) => {
    const token = getGitHubToken();
    const hasToken = Boolean(token);
    const verify = req.query.verify === '1';
    const basePayload = {
      configured: hasToken,
      mode: hasToken ? ('authenticated' as const) : ('public' as const),
      tokenType: detectTokenType(token),
      tokenValid: hasToken ? (verify ? false : null) : null,
      tokenError: null as string | null,
      scopes: [] as string[],
      canAccessPrivateRepos: false,
      connectedAccount: null as null | {
        login: string;
        name: string | null;
        avatar_url: string;
        html_url: string;
        public_repos: number;
        private_repos: number;
        plan: string;
      },
      rateLimit: latestRateLimit,
      latencyMs: null as number | null,
      cacheEntries: cache.size,
      lastSyncAtMs,
      checkedAtMs: Date.now(),
      connections: getEnvConnectionsMeta(),
    };

    if (!verify) {
      res.json(basePayload);
      return;
    }

    const started = Date.now();
    try {
      if (!hasToken) {
        const rateRes = await githubFetchJson('/rate_limit');
        res.json({
          ...basePayload,
          latencyMs: Date.now() - started,
          rateLimit: latestRateLimit,
          checkedAtMs: Date.now(),
          tokenError: rateRes.ok ? null : 'Could not reach GitHub API rate limit endpoint.',
        });
        return;
      }

      const userRes = await githubFetchJson('/user');
      const latencyMs = Date.now() - started;
      if (!userRes.ok || !userRes.data) {
        const msg =
          userRes.status === 401
            ? 'GITHUB_TOKEN was rejected by GitHub (invalid or expired).'
            : userRes.status === 403
              ? 'GitHub denied access or rate-limited this token.'
              : 'Unable to verify GitHub token right now.';
        res.json({
          ...basePayload,
          tokenValid: false,
          tokenError: msg,
          latencyMs,
          rateLimit: latestRateLimit,
          checkedAtMs: Date.now(),
        });
        return;
      }

      const rawUser = userRes.data as RawProfile;
      const scopesHeader = userRes.headers?.get('x-oauth-scopes') ?? '';
      const scopes = scopesHeader
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const tokenType = detectTokenType(token);
      const privateRepos = Number(rawUser.owned_private_repos ?? rawUser.total_private_repos ?? 0);
      const canAccessPrivateRepos =
        scopes.includes('repo') ||
        (tokenType === 'fine_grained' && privateRepos > 0) ||
        privateRepos > 0;

      res.json({
        ...basePayload,
        tokenValid: true,
        scopes,
        canAccessPrivateRepos,
        connectedAccount: {
          login: rawUser.login,
          name: rawUser.name ?? null,
          avatar_url: isSafeHttpUrl(rawUser.avatar_url),
          html_url: isSafeHttpUrl(rawUser.html_url),
          public_repos: Number(rawUser.public_repos || 0),
          private_repos: privateRepos,
          plan: String(rawUser.plan?.name || 'free'),
        },
        latencyMs,
        rateLimit: latestRateLimit,
        checkedAtMs: Date.now(),
      });
    } catch {
      res.json({
        ...basePayload,
        tokenValid: hasToken ? false : null,
        tokenError: 'Network error verifying GitHub connection.',
        latencyMs: Date.now() - started,
        checkedAtMs: Date.now(),
      });
    }
  });

  app.post('/api/github/cache/clear', (req: Request, res: Response) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Cross-origin cache reset denied.' });
      return;
    }
    const cleared = cache.size;
    cache.clear();
    res.json({ ok: true, cleared, cacheEntries: 0 });
  });

  app.get('/api/github/orgs', async (_req: Request, res: Response) => {
    if (!getGitHubToken()) {
      res.json({ owners: [], authenticated: false });
      return;
    }
    try {
      const [userRes, orgsRes] = await Promise.all([
        githubFetchJson('/user'),
        githubFetchJson('/user/orgs?per_page=30'),
      ]);
      const owners: Array<{
        login: string;
        type: 'user' | 'org';
        avatar_url: string;
        description: string;
      }> = [];
      if (userRes.ok && userRes.data) {
        const u = userRes.data as RawProfile;
        owners.push({
          login: u.login,
          type: 'user',
          avatar_url: isSafeHttpUrl(u.avatar_url),
          description: u.name || 'Connected personal account',
        });
      }
      if (orgsRes.ok && Array.isArray(orgsRes.data)) {
        for (const raw of orgsRes.data as RawOrg[]) {
          if (!raw?.login) continue;
          owners.push({
            login: raw.login,
            type: 'org',
            avatar_url: isSafeHttpUrl(raw.avatar_url),
            description: raw.description || 'GitHub organization',
          });
        }
      }
      res.json({ owners, authenticated: Boolean(userRes.ok), rateLimit: latestRateLimit });
    } catch {
      res.status(502).json({ error: 'Failed to load connected GitHub accounts.' });
    }
  });

  app.get('/api/github/snapshot', async (req: Request, res: Response) => {
    const username = String(req.query.username || '').trim().replace(/^@/, '');
    const force = req.query.force === '1';
    const includeForks = req.query.includeForks === '1';

    if (!isValidOwner(username)) {
      res.status(400).json({ error: 'Invalid GitHub username format.' });
      return;
    }

    const cacheKey = `snapshot:${username.toLowerCase()}:forks=${includeForks ? '1' : '0'}`;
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
      const isOrg = (profileRes.data as { type?: string }).type === 'Organization';
      let includePrivate = false;
      let reposRes: { ok: boolean; status: number; data: unknown };

      if (hasToken) {
        const authUserRes = await githubFetchJson('/user');
        const authLogin =
          authUserRes.ok && authUserRes.data
            ? String((authUserRes.data as { login?: string }).login || '').toLowerCase()
            : '';

        if (authLogin && authLogin === username.toLowerCase()) {
          includePrivate = true;
          reposRes = await githubFetchJson(
            '/user/repos?affiliation=owner,collaborator&sort=updated&per_page=100'
          );
        } else if (isOrg) {
          includePrivate = true;
          reposRes = await githubFetchJson(
            `/orgs/${encodedUser}/repos?sort=updated&per_page=100&type=all`
          );
        } else {
          reposRes = await githubFetchJson(
            `/users/${encodedUser}/repos?sort=updated&per_page=100&type=owner`
          );
        }
      } else {
        reposRes = await githubFetchJson(
          isOrg
            ? `/orgs/${encodedUser}/repos?sort=updated&per_page=100&type=public`
            : `/users/${encodedUser}/repos?sort=updated&per_page=100&type=owner`
        );
      }

      if (!reposRes.ok || !Array.isArray(reposRes.data)) {
        const status = reposRes.status === 403 || reposRes.status === 429 ? 429 : 502;
        res.status(status).json({ error: 'Unable to load repositories from GitHub.' });
        return;
      }

      const snapshot = computeSnapshot(
        profile,
        reposRes.data as RawRepo[],
        includePrivate,
        includeForks
      );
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
    const includePrerelease = req.query.prerelease === '1';

    if (!isValidOwner(owner) || !isValidRepo(repo)) {
      res.status(400).json({ error: 'Invalid repository owner or name.' });
      return;
    }

    const slug = `${owner}/${repo}`.toLowerCase();
    const cacheKey = `release:${slug}:pre=${includePrerelease ? '1' : '0'}`;
    if (!force) {
      const hit = readCache<Record<string, unknown> | null>(cacheKey);
      if (hit !== null) {
        res.json({ release: hit, fromCache: true, rateLimit: latestRateLimit });
        return;
      }
    }

    try {
      const encodedSlug = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
      const latestRes = await githubFetchJson(
        includePrerelease
          ? `/repos/${encodedSlug}/releases?per_page=1`
          : `/repos/${encodedSlug}/releases/latest`
      );

      const relCandidate = includePrerelease
        ? Array.isArray(latestRes.data) && latestRes.data.length > 0
          ? (latestRes.data[0] as RawRelease)
          : null
        : latestRes.ok && latestRes.data
          ? (latestRes.data as RawRelease)
          : null;

      if (latestRes.ok && relCandidate?.tag_name) {
        const normalized = {
          tag_name: relCandidate.tag_name,
          name: relCandidate.name || relCandidate.tag_name,
          html_url: isSafeHttpUrl(relCandidate.html_url),
          published_at: relCandidate.published_at || '',
          prerelease: Boolean(relCandidate.prerelease),
          source: 'release',
          assets: Array.isArray(relCandidate.assets)
            ? relCandidate.assets.map((a) => ({
                name: a.name,
                size: Number(a.size || 0),
                download_count: Number(a.download_count || 0),
                browser_download_url: isSafeHttpUrl(a.browser_download_url),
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

  app.get('/api/github/repo-details', async (req: Request, res: Response) => {
    const owner = String(req.query.owner || '').trim();
    const repo = String(req.query.repo || '').trim();
    const force = req.query.force === '1';

    if (!isValidOwner(owner) || !isValidRepo(repo)) {
      res.status(400).json({ error: 'Invalid repository owner or name.' });
      return;
    }

    const cacheKey = `details:${owner.toLowerCase()}/${repo.toLowerCase()}`;
    if (!force) {
      const hit = readCache<Record<string, unknown>>(cacheKey);
      if (hit) {
        res.json({ ...hit, fromCache: true, rateLimit: latestRateLimit });
        return;
      }
    }

    try {
      const encodedSlug = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
      const [commitsRes, branchesRes, releaseRes, runsRes] = await Promise.all([
        githubFetchJson(`/repos/${encodedSlug}/commits?per_page=6`),
        githubFetchJson(`/repos/${encodedSlug}/branches?per_page=8`),
        githubFetchJson(`/repos/${encodedSlug}/releases/latest`),
        githubFetchJson(`/repos/${encodedSlug}/actions/runs?per_page=5`),
      ]);

      const commits =
        commitsRes.ok && Array.isArray(commitsRes.data)
          ? (commitsRes.data as RawCommit[]).map((c) => ({
              sha: String(c.sha || '').slice(0, 7),
              message: String(c.commit?.message || '').split('\n')[0].slice(0, 140),
              author: String(c.author?.login || c.commit?.author?.name || 'Unknown'),
              date: String(c.commit?.author?.date || ''),
              url: isSafeHttpUrl(c.html_url),
            }))
          : [];

      const branches =
        branchesRes.ok && Array.isArray(branchesRes.data)
          ? (branchesRes.data as RawBranch[]).map((b) => ({
              name: String(b.name || ''),
              protected: Boolean(b.protected),
            }))
          : [];

      const rawRel = releaseRes.ok && releaseRes.data ? (releaseRes.data as RawRelease) : null;
      const latestRelease = rawRel?.tag_name
        ? {
            tag_name: rawRel.tag_name,
            name: rawRel.name || rawRel.tag_name,
            html_url: isSafeHttpUrl(rawRel.html_url),
            published_at: rawRel.published_at || '',
            assets: Array.isArray(rawRel.assets)
              ? rawRel.assets.map((a) => ({
                  name: a.name,
                  size: Number(a.size || 0),
                  download_count: Number(a.download_count || 0),
                  browser_download_url: isSafeHttpUrl(a.browser_download_url),
                }))
              : [],
          }
        : null;

      const rawRunsPayload =
        runsRes.ok && runsRes.data && typeof runsRes.data === 'object'
          ? (runsRes.data as { workflow_runs?: RawWorkflowRun[] })
          : null;
      const workflows = Array.isArray(rawRunsPayload?.workflow_runs)
        ? rawRunsPayload.workflow_runs.map((run) => ({
            id: Number(run.id || 0),
            name: String(run.name || 'Workflow'),
            status: String(run.status || ''),
            conclusion: run.conclusion ? String(run.conclusion) : null,
            branch: String(run.head_branch || ''),
            url: isSafeHttpUrl(run.html_url),
            updated_at: String(run.updated_at || ''),
          }))
        : [];

      const result = {
        owner,
        repo,
        commits,
        branches,
        latestRelease,
        workflows,
        fetchedAtMs: Date.now(),
      };
      writeCache(cacheKey, result, DETAILS_TTL_MS);
      res.json({ ...result, rateLimit: latestRateLimit });
    } catch {
      res.status(502).json({ error: 'Unable to load repository details.' });
    }
  });

  app.post('/api/github/issues', async (req: Request, res: Response) => {
    if (!isSameOriginMutation(req)) {
      res.status(403).json({ error: 'Cross-origin issue creation denied.' });
      return;
    }
    if (!getGitHubToken()) {
      res.status(401).json({
        error: 'Set GITHUB_TOKEN in Settings → Secrets to create issues directly on GitHub.',
      });
      return;
    }

    const bodyObj = (req.body ?? {}) as Record<string, unknown>;
    const owner = String(bodyObj.owner || '').trim();
    const repo = String(bodyObj.repo || '').trim();
    const title = String(bodyObj.title || '').trim().slice(0, 200);
    const body = String(bodyObj.body || '').trim().slice(0, 4000);
    const rawLabels = Array.isArray(bodyObj.labels) ? bodyObj.labels : [];
    const labels = rawLabels
      .map((l) => String(l || '').trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 5);

    if (!isValidOwner(owner) || !isValidRepo(repo)) {
      res.status(400).json({ error: 'Invalid repository owner or name.' });
      return;
    }
    if (title.length < 3) {
      res.status(400).json({ error: 'Issue title must be at least 3 characters.' });
      return;
    }

    try {
      const encodedSlug = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
      const createRes = await githubFetchJson(`/repos/${encodedSlug}/issues`, {
        method: 'POST',
        body: {
          title,
          body,
          ...(labels.length > 0 ? { labels } : {}),
        },
      });
      if (!createRes.ok || !createRes.data) {
        const msg =
          createRes.status === 401
            ? 'GITHUB_TOKEN is invalid or expired.'
            : createRes.status === 403 || createRes.status === 404
              ? 'Token lacks permission to open issues in this repository.'
              : 'GitHub rejected issue creation.';
        res.status(createRes.status >= 400 && createRes.status < 500 ? createRes.status : 502).json({
          error: msg,
        });
        return;
      }
      const created = createRes.data as { number?: number; html_url?: string; title?: string };
      res.status(201).json({
        number: Number(created.number || 0),
        title: String(created.title || title),
        html_url: isSafeHttpUrl(created.html_url),
        rateLimit: latestRateLimit,
      });
    } catch {
      res.status(502).json({ error: 'Failed to create GitHub issue.' });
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
          isSafeHttpUrl(rel?.html_url) ||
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
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
      plugins: [
        {
          name: 'disable-hmr-ws-in-middleware-mode',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('vite/dist/client/client.mjs') || id.endsWith('@vite/client')) {
              return {
                code: code.replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket disabled in middlewareMode */'
                ),
                map: null,
              };
            }
            return null;
          },
        },
      ],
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
