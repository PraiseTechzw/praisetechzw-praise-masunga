import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  Tag,
  Download,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Lock,
  Globe,
  RefreshCw,
  Send,
  AlertCircle,
  Star,
  GitFork,
  Copy,
  Check,
  Archive,
  Scale,
  Terminal,
  Sparkles,
} from 'lucide-react';
import {
  GitHubRepo,
  GitHubRepoDetails,
  createGitHubIssue,
  fetchGitHubRepoDetails,
} from '../../lib/github';

interface GitHubRepoDrawerProps {
  repo: GitHubRepo | null;
  tokenConnected: boolean;
  defaultIssueLabel: string;
  onClose: () => void;
  onImportRepo: (repo: GitHubRepo) => void;
  onNotify?: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatShortDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function safeExternalUrl(raw?: string | null): string {
  const val = (raw ?? '').trim();
  if (!val) return '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(val) ? val : `https://${val}`);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export const GitHubRepoDrawer: React.FC<GitHubRepoDrawerProps> = ({
  repo,
  tokenConnected,
  defaultIssueLabel,
  onClose,
  onImportRepo,
  onNotify,
}) => {
  const [details, setDetails] = useState<GitHubRepoDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'overview' | 'commits' | 'workflows' | 'issue'>('overview');
  const [copiedClone, setCopiedClone] = useState(false);

  const [issueTitle, setIssueTitle] = useState('');
  const [issueBody, setIssueBody] = useState('');
  const [issueLabel, setIssueLabel] = useState(defaultIssueLabel);
  const [creatingIssue, setCreatingIssue] = useState(false);
  const [createdIssueUrl, setCreatedIssueUrl] = useState<string | null>(null);
  const [issueError, setIssueError] = useState<string | null>(null);

  useEffect(() => {
    setIssueLabel(defaultIssueLabel);
  }, [defaultIssueLabel]);

  const loadDetails = async (target: GitHubRepo, force = false) => {
    const [owner, name] = target.full_name.split('/');
    if (!owner || !name) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchGitHubRepoDetails(owner, name, force);
      setDetails(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load repository details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!repo) {
      setDetails(null);
      setError(null);
      setCreatedIssueUrl(null);
      setIssueError(null);
      setCopiedClone(false);
      setTab('overview');
      return;
    }
    void loadDetails(repo, false);
  }, [repo]);

  const handleCopyClone = async () => {
    if (!repo) return;
    const cmd = `git clone ${repo.html_url}.git`;
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedClone(true);
      onNotify?.(`Copied clone command for ${repo.name}`, 'success');
      window.setTimeout(() => setCopiedClone(false), 2200);
    } catch {
      onNotify?.('Clipboard unavailable — please copy manually', 'warning');
    }
  };

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repo || !issueTitle.trim()) return;
    const [owner, repoName] = repo.full_name.split('/');
    if (!owner || !repoName) return;
    setCreatingIssue(true);
    setIssueError(null);
    setCreatedIssueUrl(null);
    try {
      const labels = issueLabel
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean);
      const created = await createGitHubIssue({
        owner,
        repo: repoName,
        title: issueTitle.trim(),
        body: issueBody.trim(),
        labels,
      });
      setCreatedIssueUrl(created.html_url);
      setIssueTitle('');
      setIssueBody('');
      onNotify?.(`Opened issue #${created.number} on ${repo.name}`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create GitHub issue.';
      setIssueError(msg);
      onNotify?.(msg, 'error');
    } finally {
      setCreatingIssue(false);
    }
  };

  const homepageUrl = safeExternalUrl(repo?.homepage);
  const daysSincePush = repo?.pushed_at
    ? Math.max(0, Math.floor((Date.now() - new Date(repo.pushed_at).getTime()) / 86400000))
    : 9999;

  const qualityChecks = repo
    ? [
        { label: 'Description', ok: Boolean(repo.description && repo.description.trim().length >= 10) },
        { label: 'Live homepage', ok: Boolean(homepageUrl) },
        { label: 'Topics / tags', ok: (repo.topics ?? []).length > 0 },
        { label: 'License', ok: Boolean(repo.license?.spdx_id || repo.license?.name) },
        { label: 'Release published', ok: Boolean(details?.latestRelease) },
        { label: 'Active (90d)', ok: daysSincePush <= 90 },
      ]
    : [];
  const passedChecks = qualityChecks.filter((c) => c.ok).length;

  return (
    <AnimatePresence>
      {repo && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            aria-label={`Inspect ${repo.name}`}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-[#13131B] border-l border-white/[0.08] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="p-5 border-b border-white/[0.07] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        repo.private
                          ? 'bg-amber-500/15 text-amber-200 border border-amber-400/25'
                          : 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/25'
                      }`}
                    >
                      {repo.private ? <Lock className="h-2.5 w-2.5" /> : <Globe className="h-2.5 w-2.5" />}
                      {repo.private ? 'Private' : 'Public'}
                    </span>
                    {repo.archived && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold text-white/55">
                        <Archive className="h-2.5 w-2.5" />
                        Archived
                      </span>
                    )}
                    {repo.default_branch && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] text-white/70">
                        <GitBranch className="h-2.5 w-2.5" />
                        {repo.default_branch}
                      </span>
                    )}
                    {(repo.license?.spdx_id || repo.license?.name) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2.5 py-0.5 font-mono text-[10px] text-sky-200">
                        <Scale className="h-2.5 w-2.5" />
                        {repo.license?.spdx_id || repo.license?.name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-white truncate">
                    {repo.full_name}
                  </h3>
                  <p className="mt-0.5 text-xs text-white/55 leading-relaxed line-clamp-2">
                    {repo.description || 'No description added on GitHub yet.'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyClone()}
                    aria-label="Copy git clone command"
                    title="Copy git clone command"
                    className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:text-white"
                  >
                    {copiedClone ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadDetails(repo, true)}
                    disabled={loading}
                    aria-label="Refresh repository details"
                    className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:text-white"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close inspector"
                    className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {(repo.topics ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(repo.topics ?? []).slice(0, 8).map((topic) => (
                    <span
                      key={topic}
                      className="rounded-md bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-white/65"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Sub-tabs */}
            <div className="px-5 py-3 border-b border-white/[0.06] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  ['overview', 'Overview'],
                  ['commits', `Commits (${details?.commits.length ?? 0})`],
                  ['workflows', `Actions (${details?.workflows.length ?? 0})`],
                  ['issue', 'Open Issue'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    tab === id
                      ? 'bg-white text-[#111116] shadow-sm'
                      : 'bg-white/[0.05] text-white/60 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {tab === 'overview' && (
                <div className="space-y-4">
                  {/* Metric strip */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="neu-admin-inset rounded-xl p-3">
                      <span className="text-[10px] text-white/45 flex items-center gap-1">
                        <Star className="h-3 w-3" /> Stars
                      </span>
                      <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                        {repo.stargazers_count}
                      </p>
                    </div>
                    <div className="neu-admin-inset rounded-xl p-3">
                      <span className="text-[10px] text-white/45 flex items-center gap-1">
                        <GitFork className="h-3 w-3" /> Forks
                      </span>
                      <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                        {repo.forks_count}
                      </p>
                    </div>
                    <div className="neu-admin-inset rounded-xl p-3">
                      <span className="text-[10px] text-white/45 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> Open Issues
                      </span>
                      <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                        {repo.open_issues_count}
                      </p>
                    </div>
                  </div>

                  {/* Quality / Top-Notch Readiness Checklist */}
                  <div className="neu-admin-inset rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        Repository Readiness
                      </h4>
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          passedChecks >= 5
                            ? 'text-emerald-300'
                            : passedChecks >= 3
                              ? 'text-amber-200'
                              : 'text-white/55'
                        }`}
                      >
                        {passedChecks}/{qualityChecks.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {qualityChecks.map((check) => (
                        <div
                          key={check.label}
                          className="flex items-center gap-2 text-[11px]"
                        >
                          {check.ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-white/25 shrink-0" />
                          )}
                          <span className={check.ok ? 'text-white/85' : 'text-white/40'}>
                            {check.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Clone Snippet */}
                  <div className="neu-admin-inset rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Terminal className="h-3.5 w-3.5 text-white/40 shrink-0" />
                      <code className="text-[11px] font-mono text-white/75 truncate">
                        git clone {repo.html_url}.git
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyClone()}
                      className="text-[10.5px] font-semibold text-[#7AA2FF] hover:text-white shrink-0"
                    >
                      {copiedClone ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  {/* Latest Release */}
                  <div className="neu-admin-inset rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5 text-violet-300" />
                        Latest Release
                      </h4>
                      {details?.latestRelease?.html_url && (
                        <a
                          href={details.latestRelease.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#7AA2FF] hover:underline inline-flex items-center gap-1"
                        >
                          View release <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    {loading && !details ? (
                      <div className="h-10 rounded-xl bg-white/[0.04] animate-pulse" />
                    ) : details?.latestRelease ? (
                      <>
                        <p className="font-mono text-xs text-emerald-300">
                          {details.latestRelease.tag_name}{' '}
                          <span className="text-white/45">
                            · {formatShortDate(details.latestRelease.published_at)}
                          </span>
                        </p>
                        {details.latestRelease.assets.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            {details.latestRelease.assets.map((asset) => (
                              <a
                                key={asset.name}
                                href={asset.browser_download_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between rounded-xl bg-white/[0.04] hover:bg-white/[0.08] px-3 py-2 text-[11px] text-white/85"
                              >
                                <span className="inline-flex items-center gap-1.5 truncate">
                                  <Download className="h-3 w-3 text-sky-300 shrink-0" />
                                  <span className="truncate">{asset.name}</span>
                                </span>
                                <span className="font-mono text-white/45 shrink-0 ml-2">
                                  {formatBytes(asset.size)}
                                </span>
                              </a>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-xs text-white/45">No formal release published yet.</p>
                    )}
                  </div>

                  {/* Branches */}
                  <div className="neu-admin-inset rounded-2xl p-4 space-y-2.5">
                    <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <GitBranch className="h-3.5 w-3.5 text-sky-300" />
                      Branches
                    </h4>
                    {loading && !details ? (
                      <div className="h-8 rounded-xl bg-white/[0.04] animate-pulse" />
                    ) : details && details.branches.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {details.branches.map((b) => (
                          <span
                            key={b.name}
                            className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 font-mono text-[10px] text-white/80"
                          >
                            {b.protected && <Lock className="h-2.5 w-2.5 text-amber-300" />}
                            {b.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-white/45">No branch metadata returned.</p>
                    )}
                  </div>
                </div>
              )}

              {tab === 'commits' && (
                <div className="space-y-2">
                  {loading && !details ? (
                    <div className="space-y-2">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="h-14 rounded-xl bg-white/[0.04] animate-pulse" />
                      ))}
                    </div>
                  ) : details && details.commits.length > 0 ? (
                    details.commits.map((c) => (
                      <a
                        key={c.sha}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block neu-admin-inset rounded-xl p-3.5 hover:bg-white/[0.04] transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs text-white/90 font-medium leading-snug">
                            <GitCommitHorizontal className="inline h-3.5 w-3.5 mr-1 text-violet-300" />
                            {c.message}
                          </p>
                          <span className="font-mono text-[10px] text-sky-300 shrink-0">
                            {c.sha}
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] text-white/45">
                          {c.author} · {formatShortDate(c.date)}
                        </p>
                      </a>
                    ))
                  ) : (
                    <p className="text-xs text-white/45 py-8 text-center">No recent commits found.</p>
                  )}
                </div>
              )}

              {tab === 'workflows' && (
                <div className="space-y-2">
                  {loading && !details ? (
                    <div className="space-y-2">
                      {[1, 2].map((n) => (
                        <div key={n} className="h-14 rounded-xl bg-white/[0.04] animate-pulse" />
                      ))}
                    </div>
                  ) : details && details.workflows.length > 0 ? (
                    details.workflows.map((w) => {
                      const ok = w.conclusion === 'success';
                      const failed = w.conclusion === 'failure' || w.conclusion === 'cancelled';
                      return (
                        <a
                          key={w.id}
                          href={w.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-3 neu-admin-inset rounded-xl p-3.5 hover:bg-white/[0.04] transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                              {ok ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              ) : failed ? (
                                <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                              ) : (
                                <Clock className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                              )}
                              <span className="truncate">{w.name}</span>
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] text-white/45">
                              {w.branch} · {formatShortDate(w.updated_at)}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-semibold capitalize shrink-0 ${
                              ok ? 'text-emerald-300' : failed ? 'text-rose-300' : 'text-amber-200'
                            }`}
                          >
                            {w.conclusion || w.status}
                          </span>
                        </a>
                      );
                    })
                  ) : (
                    <div className="py-10 text-center">
                      <PlayCircle className="h-7 w-7 mx-auto text-white/25 mb-2" />
                      <p className="text-xs text-white/55">No GitHub Actions runs detected yet.</p>
                    </div>
                  )}
                </div>
              )}

              {tab === 'issue' && (
                <form onSubmit={handleCreateIssue} className="space-y-3.5">
                  {!tokenConnected && (
                    <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                      Read-only mode: configure <span className="font-mono">GITHUB_TOKEN</span> in your server environment to open issues directly from this dashboard.
                    </div>
                  )}

                  {createdIssueUrl && (
                    <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center justify-between gap-2">
                      <span>Issue created on GitHub!</span>
                      <a
                        href={createdIssueUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold underline inline-flex items-center gap-1"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}

                  {issueError && (
                    <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                      {issueError}
                    </div>
                  )}

                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-medium text-white/65">Issue Title</span>
                    <input
                      type="text"
                      value={issueTitle}
                      onChange={(e) => setIssueTitle(e.target.value)}
                      required
                      minLength={3}
                      maxLength={200}
                      placeholder="e.g. Ship v2.1 release notes and APK build"
                      className="neu-admin-inset-sm h-10 w-full rounded-xl px-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-medium text-white/65">Labels (comma-separated)</span>
                    <input
                      type="text"
                      value={issueLabel}
                      onChange={(e) => setIssueLabel(e.target.value)}
                      placeholder="enhancement, release"
                      className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs font-mono text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-medium text-white/65">Description</span>
                    <textarea
                      rows={5}
                      value={issueBody}
                      onChange={(e) => setIssueBody(e.target.value)}
                      maxLength={4000}
                      placeholder="Describe the task, acceptance criteria, or release checklist..."
                      className="neu-admin-inset-sm w-full rounded-xl p-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-[#2563EB] resize-none"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={creatingIssue || !tokenConnected || issueTitle.trim().length < 3}
                    className="neu-admin-btn-primary inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-white disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{creatingIssue ? 'Creating on GitHub…' : 'Create GitHub Issue'}</span>
                  </button>
                </form>
              )}
            </div>

            {/* Footer actions */}
            <div className="p-4 border-t border-white/[0.07] flex items-center gap-2">
              <button
                type="button"
                onClick={() => onImportRepo(repo)}
                className="neu-admin-btn-primary flex-1 h-9 rounded-full text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Import to Portfolio</span>
              </button>
              {homepageUrl && (
                <a
                  href={homepageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neu-admin-btn h-9 px-3.5 rounded-full text-xs font-semibold text-sky-200 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Live</span>
                </a>
              )}
              <a
                href={repo.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="neu-admin-btn h-9 px-3.5 rounded-full text-xs font-semibold text-white/85 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>GitHub</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
