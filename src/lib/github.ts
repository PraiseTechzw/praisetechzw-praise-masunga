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
  topics: string[];
  updated_at: string;
  pushed_at: string;
}

export interface GitHubSnapshot {
  profile: GitHubProfile;
  repos: GitHubRepo[];
  totalStars: number;
  totalForks: number;
  languages: Array<{ name: string; count: number; pct: number }>;
  fetchedAtMs: number;
  fromCache?: boolean;
}

const GITHUB_CACHE_PREFIX = 'praisetechzw-gh-cache:';
const CACHE_TTL_MS = 10 * 60 * 1000;

export async function fetchGitHubSnapshot(
  rawUsername: string,
  forceRefresh = false
): Promise<GitHubSnapshot> {
  const username = rawUsername.trim().replace(/^@/, '').replace(/[^a-zA-Z0-9-]/g, '');
  if (!username) {
    throw new Error('Enter a valid GitHub username.');
  }

  const cacheKey = `${GITHUB_CACHE_PREFIX}${username.toLowerCase()}`;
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

  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
  };

  let profileRes: Response;
  let reposRes: Response;
  try {
    [profileRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=40&type=owner`,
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
