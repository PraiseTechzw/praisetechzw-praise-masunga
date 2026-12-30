import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Tag,
  Globe,
  Plus,
  Lock,
  Archive,
  Search,
  GitBranch,
  Rocket,
  Clock,
  ShieldAlert,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import {
  GitHubAuditSummary,
  GitHubProxyStatus,
  GitHubRepoAuditItem,
  fetchGitHubProxyStatus,
} from '../../lib/github';
import { WorkspaceProject, TaskKind } from '../../lib/workspaceData';

interface WorkspaceRepoAuditViewProps {
  username: string;
  audit: GitHubAuditSummary | null;
  loading: boolean;
  error: string | null;
  trackedProjects: WorkspaceProject[];
  onRefreshAudit: () => void;
  onTrackRepo: (item: GitHubRepoAuditItem) => Promise<void>;
  onCreateGapTask: (item: GitHubRepoAuditItem, title: string, kind: TaskKind) => Promise<void>;
  onSyncLinkedProjects: () => Promise<void>;
  syncingLinked: boolean;
}

type AuditFilter =
  | 'all'
  | 'no_release'
  | 'no_deploy'
  | 'no_tag'
  | 'stale'
  | 'tracked'
  | 'healthy';

export const WorkspaceRepoAuditView: React.FC<WorkspaceRepoAuditViewProps> = ({
  username,
  audit,
  loading,
  error,
  trackedProjects,
  onRefreshAudit,
  onTrackRepo,
  onCreateGapTask,
  onSyncLinkedProjects,
  syncingLinked,
}) => {
  const [filter, setFilter] = useState<AuditFilter>('all');
  const [query, setQuery] = useState('');
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [proxyStatus, setProxyStatus] = useState<GitHubProxyStatus | null>(null);

  useEffect(() => {
    let active = true;
    fetchGitHubProxyStatus(false).then((st) => {
      if (active) setProxyStatus(st);
    });
    return () => {
      active = false;
    };
  }, []);

  const trackedSlugs = useMemo(
    () =>
      new Set(
        trackedProjects
          .map((p) => (p.repoSlug || '').trim().toLowerCase())
          .filter(Boolean)
      ),
    [trackedProjects]
  );

  const privateTrackedCount = useMemo(
    () => trackedProjects.filter((p) => p.visibility === 'private').length,
    [trackedProjects]
  );

  const filteredItems = useMemo(() => {
    if (!audit) return [];
    const q = query.trim().toLowerCase();
    return audit.items.filter((item) => {
      const slug = item.repo.full_name.toLowerCase();
      if (filter === 'no_release' && (item.repo.archived || item.hasRelease)) return false;
      if (filter === 'no_deploy' && (item.repo.archived || item.hasDeploy)) return false;
      if (filter === 'no_tag' && (item.repo.archived || item.hasTag)) return false;
      if (filter === 'stale' && !item.isStale) return false;
      if (filter === 'tracked' && !trackedSlugs.has(slug)) return false;
      if (filter === 'healthy' && (item.repo.archived || item.healthScore < 80)) return false;
      if (!q) return true;
      return (
        item.repo.name.toLowerCase().includes(q) ||
        (item.repo.description ?? '').toLowerCase().includes(q) ||
        (item.repo.language ?? '').toLowerCase().includes(q)
      );
    });
  }, [audit, filter, query, trackedSlugs]);

  const handleTrack = async (item: GitHubRepoAuditItem) => {
    setBusySlug(item.repo.full_name);
    try {
      await onTrackRepo(item);
    } finally {
      setBusySlug(null);
    }
  };

  const handleFixTask = async (item: GitHubRepoAuditItem, title: string, kind: TaskKind) => {
    setBusySlug(`task-${item.repo.full_name}`);
    try {
      await onCreateGapTask(item, title, kind);
    } finally {
      setBusySlug(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top audit action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            GitHub Repository Audit · @{username}
          </h3>
          <p className="text-xs text-white/55 mt-0.5">
            Automatically spots which repos are missing a live deploy, formal release, git tag, description, or license.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingLinked || !audit}
            onClick={() => void onSyncLinkedProjects()}
            className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[#93C5FD] hover:text-white disabled:opacity-55"
          >
            <Sparkles className={`h-3.5 w-3.5 ${syncingLinked ? 'animate-pulse' : ''}`} aria-hidden="true" />
            <span>{syncingLinked ? 'Syncing...' : 'Sync Linked Projects'}</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onRefreshAudit}
            className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{loading ? 'Scanning...' : 'Scan Repos'}</span>
          </button>
        </div>
      </div>

      {/* Private Repos Live Proxy Status */}
      <div className="neu-admin-inset rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border border-white/[0.05]">
        <div className="flex items-start gap-2.5 text-xs text-white/70">
          {proxyStatus?.configured ? (
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Lock className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>
            {proxyStatus?.configured ? (
              <>
                <strong className="text-emerald-300">Authenticated server proxy active:</strong> both public and private repos sync automatically via <span className="font-mono text-white/85">/api/github/*</span> ({privateTrackedCount} private tracked). Use the <strong>GitHub</strong> tab to verify token scopes or switch orgs.
              </>
            ) : (
              <>
                <strong className="text-white">Public repos</strong> scan automatically via the server proxy.{' '}
                <strong className="text-white">Private repos</strong> ({privateTrackedCount} tracked) are never exposed in the browser—set <span className="font-mono text-amber-200">GITHUB_TOKEN</span> in Settings → Secrets to enable automatic private repo syncing, or verify status in the <strong>GitHub</strong> tab.
              </>
            )}
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Summary KPI strip */}
      {audit && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Avg health', value: `${audit.avgScore}%`, color: audit.avgScore >= 70 ? '#22C55E' : '#F59E0B', target: 'all' as AuditFilter },
            { label: 'Healthy (80+)', value: audit.healthy, color: '#22C55E', target: 'healthy' as AuditFilter },
            { label: 'No deploy', value: audit.missingDeploy, color: '#F43F5E', target: 'no_deploy' as AuditFilter },
            { label: 'No release', value: audit.missingRelease, color: '#E6327C', target: 'no_release' as AuditFilter },
            { label: 'No git tag', value: audit.missingTag, color: '#F59E0B', target: 'no_tag' as AuditFilter },
            { label: 'Stale (60d+)', value: audit.stale, color: '#94A3B8', target: 'stale' as AuditFilter },
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => setFilter(stat.target)}
              className={`neu-admin-raised neu-admin-raised-hover rounded-2xl p-3.5 text-left transition-all ${
                filter === stat.target ? 'ring-1 ring-[#4F6BFF]/70' : ''
              }`}
            >
              <p className="text-[11px] text-white/50">{stat.label}</p>
              <p
                className="mt-1 font-display text-2xl font-bold tabular-nums"
                style={{ color: stat.color }}
              >
                {stat.value}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Filter & search bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/40"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter audited repos..."
            className="neu-admin-inset-sm h-9 w-full rounded-full pl-9 pr-3 text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'All'],
              ['no_release', 'Needs Release'],
              ['no_deploy', 'Needs Deploy'],
              ['no_tag', 'Needs Tag'],
              ['stale', 'Stale'],
              ['tracked', 'Tracked'],
              ['healthy', 'Healthy'],
            ] as Array<[AuditFilter, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 ${
                filter === id
                  ? 'bg-white text-[#111116]'
                  : 'neu-admin-btn text-white/65 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Matrix Table */}
      {loading && !audit ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="neu-admin-raised h-20 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="neu-admin-inset rounded-2xl p-8 text-center text-xs text-white/45">
          No repositories match the selected filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item, idx) => {
            const isTracked = trackedSlugs.has(item.repo.full_name.toLowerCase());
            const scoreColor =
              item.healthScore >= 80
                ? '#22C55E'
                : item.healthScore >= 50
                  ? '#F59E0B'
                  : '#F43F5E';

            return (
              <motion.div
                key={item.repo.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.16) }}
                className="neu-admin-raised rounded-[22px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                {/* Left: Health score + info */}
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-mono text-xs font-bold tabular-nums border"
                    style={{
                      borderColor: `${scoreColor}55`,
                      backgroundColor: `${scoreColor}14`,
                      color: scoreColor,
                    }}
                    title={`Ship readiness score: ${item.healthScore}/100`}
                  >
                    {item.healthScore}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={item.repo.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-display text-sm font-bold text-white hover:text-[#60A5FA] transition-colors truncate"
                      >
                        {item.repo.name}
                      </a>
                      {item.repo.language && (
                        <span className="text-[10px] font-mono text-white/50 bg-white/[0.05] px-2 py-0.5 rounded-full">
                          {item.repo.language}
                        </span>
                      )}
                      {item.repo.archived && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full">
                          <Archive className="h-3 w-3" aria-hidden="true" /> Archived
                        </span>
                      )}
                      {isTracked && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300 bg-emerald-500/12 border border-emerald-400/20 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Tracked
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-white/55 line-clamp-1">
                      {item.repo.description || 'Missing GitHub description.'}
                    </p>

                    {/* Diagnostic status chips */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                          item.hasDeploy
                            ? 'bg-emerald-500/12 text-emerald-300'
                            : 'bg-rose-500/12 text-rose-300'
                        }`}
                      >
                        <Globe className="h-3 w-3" aria-hidden="true" />
                        {item.hasDeploy ? 'Deployed' : 'No deploy URL'}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                          item.hasRelease
                            ? 'bg-[#4F6BFF]/18 text-[#B8C7FF]'
                            : 'bg-pink-500/12 text-pink-300'
                        }`}
                      >
                        <Rocket className="h-3 w-3" aria-hidden="true" />
                        {item.hasRelease ? `Release ${item.latestTag}` : 'No release'}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                          item.hasTag
                            ? 'bg-violet-500/15 text-violet-200'
                            : 'bg-amber-500/12 text-amber-300'
                        }`}
                      >
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        {item.hasTag ? `Tag ${item.latestTag}` : 'No tag'}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                          item.isStale
                            ? 'bg-white/[0.06] text-white/55'
                            : 'bg-white/[0.04] text-white/65'
                        }`}
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {item.daysSincePush === 0 ? 'Pushed today' : `${item.daysSincePush}d ago`}
                      </span>

                      {!item.hasLicense && !item.repo.archived && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-0.5 text-white/45">
                          <ShieldAlert className="h-3 w-3" aria-hidden="true" /> No license
                        </span>
                      )}

                      {item.repo.open_issues_count > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-amber-200">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          {item.repo.open_issues_count} open
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Quick actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!item.repo.archived && !item.hasRelease && (
                    <button
                      type="button"
                      disabled={busySlug === `task-${item.repo.full_name}`}
                      onClick={() =>
                        void handleFixTask(
                          item,
                          `Publish first release & tag for ${item.repo.name}`,
                          'release'
                        )
                      }
                      className="neu-admin-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-pink-200 hover:text-white"
                      title="Add release task to Kanban board"
                    >
                      <Tag className="h-3 w-3" aria-hidden="true" />
                      <span>+ Release Task</span>
                    </button>
                  )}

                  {!item.repo.archived && !item.hasDeploy && (
                    <button
                      type="button"
                      disabled={busySlug === `task-${item.repo.full_name}`}
                      onClick={() =>
                        void handleFixTask(
                          item,
                          `Deploy ${item.repo.name} and add live URL`,
                          'deploy'
                        )
                      }
                      className="neu-admin-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-rose-200 hover:text-white"
                      title="Add deploy task to Kanban board"
                    >
                      <Globe className="h-3 w-3" aria-hidden="true" />
                      <span>+ Deploy Task</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busySlug === item.repo.full_name}
                    onClick={() => void handleTrack(item)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-semibold transition-colors ${
                      isTracked
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 hover:bg-emerald-500/25'
                        : 'neu-admin-btn-primary text-white'
                    }`}
                  >
                    {isTracked ? (
                      <>
                        <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Update</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Track</span>
                      </>
                    )}
                  </button>

                  <a
                    href={item.repo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${item.repo.name}`}
                    className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
