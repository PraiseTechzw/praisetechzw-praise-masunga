import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Github,
  RefreshCw,
  Star,
  GitFork,
  Users,
  ExternalLink,
  Search,
  Download,
  CheckCircle2,
  Archive,
  Code2,
} from 'lucide-react';
import { GitHubRepo, GitHubSnapshot } from '../../lib/github';

interface GitHubPanelProps {
  username: string;
  snapshot: GitHubSnapshot | null;
  loading: boolean;
  error: string | null;
  onRefresh: (overrideUser?: string) => void;
  onImportRepo: (repo: GitHubRepo) => void;
  importedRepoUrls: Set<string>;
  onUpdateUsername: (nextUsername: string) => Promise<void>;
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3B82F6',
  JavaScript: '#FACC15',
  Kotlin: '#A855F7',
  Dart: '#38BDF8',
  Python: '#22C55E',
  HTML: '#FB923C',
  CSS: '#E6327C',
  Java: '#EF4444',
  Shell: '#94A3B8',
};

export const GitHubPanel: React.FC<GitHubPanelProps> = ({
  username,
  snapshot,
  loading,
  error,
  onRefresh,
  onImportRepo,
  importedRepoUrls,
  onUpdateUsername,
}) => {
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [userInput, setUserInput] = useState(username);
  const [savingUser, setSavingUser] = useState(false);

  const filteredRepos = useMemo(() => {
    if (!snapshot) return [];
    const q = query.trim().toLowerCase();
    return snapshot.repos.filter((r) => {
      if (langFilter !== 'all' && (r.language ?? 'Other') !== langFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q) ||
        (r.language ?? '').toLowerCase().includes(q)
      );
    });
  }, [snapshot, query, langFilter]);

  const languagesList = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.languages.map((l) => l.name);
  }, [snapshot]);

  const handleSaveConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = userInput.trim().replace(/^@/, '');
    if (!cleaned) return;
    setSavingUser(true);
    try {
      await onUpdateUsername(cleaned);
      onRefresh(cleaned);
    } finally {
      setSavingUser(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            GitHub connection
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Live public repositories pulled from GitHub. Import any build straight into your portfolio.
          </p>
        </div>

        <form onSubmit={handleSaveConnect} className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Github
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/45"
              aria-hidden="true"
            />
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="GitHub username"
              aria-label="GitHub username"
              className="neu-admin-inset-sm h-9 w-44 rounded-full pl-9 pr-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
            />
          </div>
          <button
            type="submit"
            disabled={savingUser || loading}
            className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {savingUser ? 'Saving...' : 'Connect'}
          </button>
          <button
            type="button"
            onClick={() => onRefresh()}
            disabled={loading}
            className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white/85 hover:text-white whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Sync</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading && !snapshot ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="neu-admin-raised h-28 rounded-[24px] animate-pulse"
            />
          ))}
        </div>
      ) : snapshot ? (
        <>
          {/* Profile header + language breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 neu-admin-raised rounded-[26px] p-6 flex flex-col justify-between gap-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src={snapshot.profile.avatar_url}
                    alt={`${snapshot.profile.login} GitHub avatar`}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-2xl object-cover border border-white/10"
                  />
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      {snapshot.profile.name || snapshot.profile.login}
                    </h3>
                    <p className="text-xs text-white/55 font-mono">@{snapshot.profile.login}</p>
                    {snapshot.profile.bio && (
                      <p className="mt-1 text-xs text-white/65 max-w-md">{snapshot.profile.bio}</p>
                    )}
                  </div>
                </div>
                <a
                  href={snapshot.profile.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                >
                  <span>Open GitHub</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.07]">
                {[
                  { label: 'Public repos', value: snapshot.profile.public_repos, Icon: Code2 },
                  { label: 'Total stars', value: snapshot.totalStars, Icon: Star },
                  { label: 'Total forks', value: snapshot.totalForks, Icon: GitFork },
                  { label: 'Followers', value: snapshot.profile.followers, Icon: Users },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="flex items-center gap-1.5 text-[11px] text-white/50">
                      <stat.Icon className="h-3.5 w-3.5 text-white/40" aria-hidden="true" />
                      <span>{stat.label}</span>
                    </div>
                    <p className="mt-1 font-display text-2xl font-semibold text-white tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 neu-admin-raised rounded-[26px] p-6">
              <h3 className="font-display text-base font-semibold text-white mb-4">
                Top languages
              </h3>
              {snapshot.languages.length === 0 ? (
                <p className="text-xs text-white/45">No language data reported on repositories.</p>
              ) : (
                <div className="space-y-3">
                  {snapshot.languages.map((lang) => (
                    <div key={lang.name}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-white/80">{lang.name}</span>
                        <span className="font-mono text-white/55 tabular-nums">
                          {lang.count} repos · {lang.pct}%
                        </span>
                      </div>
                      <div className="neu-admin-inset-sm h-2 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(8, lang.pct)}%` }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full"
                          style={{
                            backgroundColor: LANG_COLORS[lang.name] ?? '#4F6BFF',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Search & filter repos */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/45"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search repositories..."
                aria-label="Search GitHub repositories"
                className="neu-admin-inset-sm h-9 w-full rounded-full pl-9 pr-4 text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLangFilter('all')}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                  langFilter === 'all'
                    ? 'bg-white text-[#111116] shadow-md'
                    : 'neu-admin-btn text-white/65 hover:text-white'
                }`}
              >
                All ({snapshot.repos.length})
              </button>
              {languagesList.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLangFilter(lang)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                    langFilter === lang
                      ? 'bg-white text-[#111116] shadow-md'
                      : 'neu-admin-btn text-white/65 hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Repository cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredRepos.map((repo, idx) => {
              const alreadyAdded = importedRepoUrls.has(repo.html_url.toLowerCase());
              return (
                <motion.div
                  key={repo.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: Math.min(idx * 0.025, 0.2) }}
                  className="neu-admin-raised neu-admin-raised-hover rounded-[24px] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={repo.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-display text-sm font-semibold text-white hover:text-[#60A5FA] transition-colors truncate"
                      >
                        {repo.name}
                      </a>
                      {repo.archived && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 shrink-0">
                          <Archive className="h-3 w-3" aria-hidden="true" />
                          Archived
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/55 line-clamp-2 min-h-[2.4rem]">
                      {repo.description || 'No description added on GitHub yet.'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-white/50">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: LANG_COLORS[repo.language ?? ''] ?? '#94A3B8' }}
                          aria-hidden="true"
                        />
                        {repo.language || 'Code'}
                      </span>
                      <span className="inline-flex items-center gap-3 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3" aria-hidden="true" />
                          {repo.stargazers_count}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GitFork className="h-3 w-3" aria-hidden="true" />
                          {repo.forks_count}
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => onImportRepo(repo)}
                        className={`flex-1 inline-flex h-8 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                          alreadyAdded
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                            : 'neu-admin-btn text-white hover:text-[#93C5FD]'
                        }`}
                      >
                        {alreadyAdded ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit in Portfolio</span>
                          </>
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Import to Portfolio</span>
                          </>
                        )}
                      </button>
                      <a
                        href={repo.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${repo.name} on GitHub`}
                        className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/65 hover:text-white shrink-0"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
};
