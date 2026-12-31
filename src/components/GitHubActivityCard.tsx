import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  Github,
  RefreshCw,
  Star,
  Tag,
} from 'lucide-react';
import {
  fetchGitHubPublicActivity,
  readCachedGitHubPublicActivity,
  type GitHubPublicActivity,
  type GitHubPublicEventItem,
} from '../lib/github';
import { playTick } from '../utils/sound';

interface GitHubActivityCardProps {
  username?: string;
}

type EventFilter = 'all' | 'commit' | 'release' | 'repo';

const LANG_COLORS: Record<string, string> = {
  Kotlin: '#A855F7',
  TypeScript: '#3B82F6',
  JavaScript: '#EAB308',
  Dart: '#0EA5E9',
  Python: '#22C55E',
  HTML: '#F97316',
  CSS: '#38BDF8',
  Java: '#F59E0B',
  Shell: '#10B981',
};

function formatRelativeTime(iso: string): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMo = Math.floor(diffDay / 30);
  return `${diffMo}mo ago`;
}

function renderEventIcon(kind: GitHubPublicEventItem['kind']) {
  switch (kind) {
    case 'commit':
      return <GitCommitHorizontal className="h-3.5 w-3.5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />;
    case 'release':
      return <Tag className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />;
    case 'repo':
      return <GitBranch className="h-3.5 w-3.5 text-[#5B21B6] dark:text-[#A78BFA]" aria-hidden="true" />;
    case 'pr':
      return <GitPullRequest className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />;
    case 'star':
      return <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />;
    default:
      return <Github className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />;
  }
}

export const GitHubActivityCard: React.FC<GitHubActivityCardProps> = ({
  username = 'PraiseTechzw',
}) => {
  const [activity, setActivity] = useState<GitHubPublicActivity | null>(() =>
    readCachedGitHubPublicActivity()
  );
  const [loading, setLoading] = useState<boolean>(() => !readCachedGitHubPublicActivity());
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<EventFilter>('all');
  const [selectedRepo, setSelectedRepo] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const load = useCallback(
    async (force = false) => {
      if (force) setRefreshing(true);
      else if (!activity) setLoading(true);
      setError(null);
      try {
        const data = await fetchGitHubPublicActivity(username, force);
        setActivity(data);
      } catch (err) {
        if (!activity) {
          setError(err instanceof Error ? err.message : 'Unable to reach GitHub right now.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [username, activity]
  );

  useEffect(() => {
    void load(false);
    // Only fetch once per username change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  const filteredEvents = useMemo(() => {
    if (!activity) return [];
    return activity.events.filter((ev) => {
      if (selectedRepo && ev.repo !== selectedRepo) return false;
      if (filter === 'all') return true;
      if (filter === 'commit') return ev.kind === 'commit';
      if (filter === 'release') return ev.kind === 'release';
      if (filter === 'repo') return ev.kind === 'repo' || ev.kind === 'pr';
      return true;
    });
  }, [activity, filter, selectedRepo]);

  const visibleEvents = expanded ? filteredEvents.slice(0, 12) : filteredEvents.slice(0, 3);
  const lastPushIso = activity?.events[0]?.createdAt || activity?.repos[0]?.pushedAt || '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="mt-10 lg:mt-12 neu-raised rounded-[24px] border border-[var(--hairline)] overflow-hidden"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)] px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl neu-inset-sm text-[#110D2B] dark:text-white">
            <Github className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="font-display text-sm font-bold text-[#110D2B] dark:text-white whitespace-nowrap">
                Live from GitHub
              </h2>
              <span className="text-[var(--ink-muted)] text-xs" aria-hidden="true">
                ·
              </span>
              <a
                href={`https://github.com/${username}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playTick()}
                className="font-mono text-xs font-medium text-[#5B21B6] dark:text-[#C4B5FD] hover:underline underline-offset-4 whitespace-nowrap"
              >
                @{username}
              </a>
            </div>
            <p className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
              {activity?.profile ? (
                <>
                  {activity.profile.publicRepos} public repos
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {activity.profile.followers} followers
                  {lastPushIso && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      Last activity {formatRelativeTime(lastPushIso)}
                    </>
                  )}
                </>
              ) : (
                'Real-time commits, releases, and active repositories'
              )}
            </p>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter GitHub activity"
            className="neu-inset-sm inline-flex items-center gap-0.5 rounded-full p-1"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'commit', label: 'Commits' },
                { id: 'release', label: 'Releases' },
                { id: 'repo', label: 'Repos' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    playTick();
                    setFilter(tab.id);
                  }}
                  className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#6D28D9] text-white shadow-[0_3px_10px_rgba(109,40,217,0.35)]'
                      : 'text-[var(--ink-secondary)] hover:text-[#110D2B] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              playTick();
              void load(true);
            }}
            disabled={refreshing}
            aria-label="Refresh GitHub activity"
            className="neu-raised-sm neu-raised-hover inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:text-[#EA580C] dark:hover:text-[#FB923C] disabled:opacity-60 shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>

          <a
            href={`https://github.com/${username}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playTick()}
            className="hidden sm:inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-semibold text-[var(--ink-secondary)] hover:text-[#5B21B6] dark:hover:text-white whitespace-nowrap shrink-0"
          >
            <span>Profile</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Body Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 sm:p-6">
          <div className="lg:col-span-5 grid grid-cols-2 gap-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-2xl bg-[var(--surface-inset)]"
              />
            ))}
          </div>
          <div className="lg:col-span-7 space-y-2.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-11 animate-pulse rounded-xl bg-[var(--surface-inset)]"
              />
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-6 text-sm">
          <p className="text-[var(--ink-secondary)]">
            Live GitHub feed is temporarily unavailable ({error}).
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playTick();
                void load(true);
              }}
              className="neu-raised-sm rounded-full px-4 py-1.5 text-xs font-semibold text-[#110D2B] dark:text-white"
            >
              Retry
            </button>
            <a
              href={`https://github.com/${username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B21B6] dark:text-[#C4B5FD] hover:underline"
            >
              <span>Open @{username}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--hairline)]">
          {/* Left: Recently Active Repositories (Click to filter) */}
          <div className="lg:col-span-5 p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                Active Repositories
              </p>
              {selectedRepo && (
                <button
                  type="button"
                  onClick={() => {
                    playTick();
                    setSelectedRepo(null);
                  }}
                  className="text-[11px] font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline whitespace-nowrap"
                >
                  Clear filter
                </button>
              )}
            </div>

            {activity?.repos && activity.repos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activity.repos.slice(0, expanded ? 6 : 4).map((repo) => {
                  const isSelected = selectedRepo === repo.name;
                  const langColor = LANG_COLORS[repo.language] || '#94A3B8';
                  return (
                    <button
                      key={repo.fullName}
                      type="button"
                      onClick={() => {
                        playTick();
                        setSelectedRepo(isSelected ? null : repo.name);
                      }}
                      aria-pressed={isSelected}
                      className={`group flex flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition-all ${
                        isSelected
                          ? 'border-[#6D28D9]/55 dark:border-[#A78BFA]/60 bg-[#6D28D9]/[0.08] dark:bg-[#6D28D9]/[0.2]'
                          : 'border-[var(--hairline)] bg-[var(--surface-inset)]/60 hover:border-[#6D28D9]/35 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-display text-[13px] font-bold text-[#110D2B] dark:text-white truncate">
                          {repo.name}
                        </span>
                        {repo.stars > 0 && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10.5px] text-[var(--ink-muted)] tabular-nums shrink-0">
                            <Star className="h-3 w-3 text-amber-500" aria-hidden="true" />
                            {repo.stars}
                          </span>
                        )}
                      </div>
                      <div className="flex w-full items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: langColor }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{repo.language || 'Code'}</span>
                        </span>
                        <span className="font-mono text-[10.5px] tabular-nums whitespace-nowrap">
                          {formatRelativeTime(repo.pushedAt)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[var(--ink-muted)]">
                No public repositories returned right now.
              </p>
            )}
          </div>

          {/* Right: Live Event Stream */}
          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  {selectedRepo ? `Recent activity · ${selectedRepo}` : 'Recent Public Activity'}
                </p>
                <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {filteredEvents.length} event{filteredEvents.length === 1 ? '' : 's'}
                </span>
              </div>

              {visibleEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--hairline)] px-4 py-6 text-center text-xs text-[var(--ink-muted)]">
                  No matching events in the latest public window.
                </div>
              ) : (
                <div className="divide-y divide-[var(--hairline)]">
                  <AnimatePresence initial={false}>
                    {visibleEvents.map((ev) => (
                      <motion.a
                        key={ev.id}
                        href={ev.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => playTick()}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className="group flex items-start justify-between gap-3 py-2.5 px-2 -mx-2 rounded-xl transition-colors hover:bg-black/[0.025] dark:hover:bg-white/[0.04]"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="mt-0.5 shrink-0">{renderEventIcon(ev.kind)}</span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-[#110D2B] dark:text-white leading-snug truncate">
                              {ev.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[var(--ink-muted)] font-mono truncate">
                              <span>{ev.repo}</span>
                              {ev.detail && (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{ev.detail}</span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                          <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
                            {formatRelativeTime(ev.createdAt)}
                          </span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 text-[var(--ink-muted)] opacity-50 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-hover:text-[#EA580C] dark:group-hover:text-[#FB923C]"
                            aria-hidden="true"
                          />
                        </div>
                      </motion.a>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {filteredEvents.length > 3 && (
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playTick();
                    setExpanded((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B21B6] dark:text-[#C4B5FD] hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors whitespace-nowrap"
                >
                  {expanded ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Show less</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Show {Math.min(filteredEvents.length, 12) - 3} more events</span>
                    </>
                  )}
                </button>
                <a
                  href={`https://github.com/${username}?tab=repositories`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playTick()}
                  className="text-[11px] font-medium text-[var(--ink-muted)] hover:text-[#110D2B] dark:hover:text-white underline-offset-4 hover:underline whitespace-nowrap"
                >
                  Browse all repos
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};
