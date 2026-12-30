import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  ShieldCheck,
  AlertTriangle,
  Lock,
  Globe,
  SlidersHorizontal,
  Trash2,
  Activity,
  Database,
  Server,
  KeyRound,
  Eye,
  Clock,
  Sparkles,
} from 'lucide-react';
import { isFirebaseConfigured } from '../../lib/firebase';
import {
  GitHubOwnerOption,
  GitHubPreferences,
  GitHubProxyStatus,
  GitHubRepo,
  GitHubSnapshot,
  clearGitHubServerCache,
  fetchGitHubOwners,
  fetchGitHubProxyStatus,
  readGitHubPreferences,
  saveGitHubPreferences,
} from '../../lib/github';
import { GitHubRepoDrawer } from './GitHubRepoDrawer';

interface GitHubPanelProps {
  username: string;
  snapshot: GitHubSnapshot | null;
  loading: boolean;
  error: string | null;
  onRefresh: (overrideUser?: string, includeForks?: boolean) => void;
  onImportRepo: (repo: GitHubRepo) => void;
  importedRepoUrls: Set<string>;
  onUpdateUsername: (nextUsername: string) => Promise<void>;
  onNotify?: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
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

function formatResetCountdown(resetAtMs: number): string {
  const diffMin = Math.max(0, Math.ceil((resetAtMs - Date.now()) / 60000));
  if (diffMin <= 1) return 'resets soon';
  if (diffMin < 60) return `resets in ${diffMin}m`;
  return `resets in ${Math.floor(diffMin / 60)}h ${diffMin % 60}m`;
}

export const GitHubPanel: React.FC<GitHubPanelProps> = ({
  username,
  snapshot,
  loading,
  error,
  onRefresh,
  onImportRepo,
  importedRepoUrls,
  onUpdateUsername,
  onNotify,
}) => {
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [userInput, setUserInput] = useState(username);
  const [savingUser, setSavingUser] = useState(false);

  // Live proxy verification & app connections state
  const [status, setStatus] = useState<GitHubProxyStatus | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [owners, setOwners] = useState<GitHubOwnerOption[]>([]);

  // Settings & preferences
  const [showSettings, setShowSettings] = useState(false);
  const [prefs, setPrefs] = useState<GitHubPreferences>(() => readGitHubPreferences());

  // Repo inspector drawer
  const [inspectRepo, setInspectRepo] = useState<GitHubRepo | null>(null);

  useEffect(() => {
    setUserInput(username);
  }, [username]);

  const verifyConnection = useCallback(
    async (announce = false) => {
      setVerifying(true);
      try {
        const nextStatus = await fetchGitHubProxyStatus(true);
        setStatus(nextStatus);
        if (nextStatus?.configured && nextStatus?.tokenValid) {
          const availableOwners = await fetchGitHubOwners();
          setOwners(availableOwners);
          if (announce) {
            onNotify?.(
              `Verified GitHub connection as @${nextStatus.connectedAccount?.login ?? username}`,
              'success'
            );
          }
        } else if (announce) {
          if (nextStatus?.tokenError) {
            onNotify?.(nextStatus.tokenError, 'error');
          } else {
            onNotify?.('GitHub proxy verified in public read-only mode', 'info');
          }
        }
      } finally {
        setVerifying(false);
      }
    },
    [onNotify, username]
  );

  useEffect(() => {
    void verifyConnection(false);
  }, [verifyConnection]);

  // Optional auto-refresh timer from GitHub preferences
  useEffect(() => {
    if (!prefs.autoRefreshMinutes) return;
    const id = window.setInterval(() => {
      onRefresh(undefined, prefs.includeForks);
    }, prefs.autoRefreshMinutes * 60 * 1000);
    return () => window.clearInterval(id);
  }, [prefs.autoRefreshMinutes, prefs.includeForks, onRefresh]);

  const updatePref = <K extends keyof GitHubPreferences>(key: K, value: GitHubPreferences[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      saveGitHubPreferences(next);
      if (key === 'includeForks') {
        onRefresh(undefined, Boolean(value));
      }
      return next;
    });
  };

  const handleClearCache = async () => {
    setClearingCache(true);
    try {
      const result = await clearGitHubServerCache();
      onNotify?.(`Cleared ${result.cleared} cached entries — syncing fresh data`, 'success');
      onRefresh(undefined, prefs.includeForks);
      void verifyConnection(false);
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Cache reset failed.', 'error');
    } finally {
      setClearingCache(false);
    }
  };

  const handleSwitchOwner = async (targetLogin: string) => {
    const cleaned = targetLogin.trim().replace(/^@/, '');
    if (!cleaned) return;
    setUserInput(cleaned);
    setSavingUser(true);
    try {
      await onUpdateUsername(cleaned);
      onRefresh(cleaned, prefs.includeForks);
    } finally {
      setSavingUser(false);
    }
  };

  const handleSaveConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSwitchOwner(userInput);
  };

  const filteredRepos = useMemo(() => {
    if (!snapshot) return [];
    const q = query.trim().toLowerCase();
    const list = snapshot.repos.filter((r) => {
      if (prefs.visibilityFilter === 'private' && !r.private) return false;
      if (prefs.visibilityFilter === 'public' && r.private) return false;
      if (!prefs.includeArchived && r.archived) return false;
      if (!prefs.includeForks && r.fork) return false;
      if (langFilter !== 'all' && (r.language ?? 'Other') !== langFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q) ||
        (r.language ?? '').toLowerCase().includes(q) ||
        (r.topics ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (prefs.sortBy === 'stars') return b.stargazers_count - a.stargazers_count;
      if (prefs.sortBy === 'issues') return b.open_issues_count - a.open_issues_count;
      if (prefs.sortBy === 'name') return a.name.localeCompare(b.name);
      return new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime();
    });
  }, [snapshot, query, langFilter, prefs]);

  const languagesList = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.languages.map((l) => l.name);
  }, [snapshot]);

  const privateCount = useMemo(
    () => (snapshot?.repos ?? []).filter((r) => r.private).length,
    [snapshot]
  );

  const tokenVerified = Boolean(status?.configured && status?.tokenValid);
  const tokenRejected = Boolean(status?.configured && status?.tokenValid === false);
  const activeRateLimit = status?.rateLimit ?? snapshot?.rateLimit ?? null;
  const ratePct = activeRateLimit
    ? Math.min(100, Math.round((activeRateLimit.remaining / Math.max(1, activeRateLimit.limit)) * 100))
    : 0;

  return (
    <div className="space-y-5">
      {/* Header + Owner Form */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            GitHub connection &amp; studio control
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Verify live server connections, pick any account or org, configure sync preferences, and inspect or act on repositories.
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
              placeholder="GitHub username or org"
              aria-label="GitHub username or org"
              className="neu-admin-inset-sm h-9 w-48 rounded-full pl-9 pr-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
            />
          </div>
          <button
            type="submit"
            disabled={savingUser || loading}
            className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {savingUser ? 'Switching…' : 'Connect'}
          </button>
          <button
            type="button"
            onClick={() => onRefresh(undefined, prefs.includeForks)}
            disabled={loading}
            className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white/85 hover:text-white whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Sync</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            aria-expanded={showSettings}
            className={`neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              showSettings ? 'text-[#93C5FD] ring-1 ring-[#4F6BFF]/60' : 'text-white/80 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </form>
      </div>

      {/* Live Connection Verification + Integration Status Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 neu-admin-raised rounded-[26px] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {tokenVerified ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Connected &amp; Verified
                  </span>
                ) : tokenRejected ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 border border-rose-400/30 px-2.5 py-1 text-[11px] font-semibold text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Token Needs Attention
                  </span>
                ) : status === null && !verifying ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Proxy Offline
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 px-2.5 py-1 text-[11px] font-semibold text-sky-200">
                    <Globe className="h-3.5 w-3.5" />
                    Public Mode (Read-Only)
                  </span>
                )}
                {status?.latencyMs != null && (
                  <span className="font-mono text-[10px] text-white/45">
                    {status.latencyMs}ms latency
                  </span>
                )}
              </div>
              <p className="text-xs text-white/65">
                {tokenVerified && status?.connectedAccount
                  ? `Server proxy authenticated as @${status.connectedAccount.login} (${status.connectedAccount.plan} plan)${
                      status.canAccessPrivateRepos
                        ? ' with private repository access.'
                        : ' — grant repo scope to include private repos.'
                    }`
                  : tokenRejected
                    ? status?.tokenError || 'GITHUB_TOKEN could not be verified.'
                    : status === null && !verifying
                      ? 'Could not reach /api/github/status on this deployment. Make sure the serverless API (/api/index) is deployed and redeploy after adding environment variables.'
                      : 'Running through the secure server proxy using public GitHub endpoints. Set GITHUB_TOKEN in your environment variables to unlock private repos, 5,000/hr rate limits, and issue creation.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void verifyConnection(true)}
                disabled={verifying}
                className="neu-admin-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold text-white/85 hover:text-white disabled:opacity-55"
              >
                <Activity className={`h-3.5 w-3.5 ${verifying ? 'animate-pulse' : ''}`} />
                <span>{verifying ? 'Checking…' : 'Verify Pure'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleClearCache()}
                disabled={clearingCache}
                className="neu-admin-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold text-white/75 hover:text-rose-200 disabled:opacity-55"
                title="Clear server-side GitHub cache"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{clearingCache ? 'Clearing…' : 'Clear Cache'}</span>
              </button>
            </div>
          </div>

          {/* Scopes & Rate Limit bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.06]">
            <div className="neu-admin-inset rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-white/55">API Rate Limit</span>
                <span className="font-mono text-white tabular-nums">
                  {activeRateLimit
                    ? `${activeRateLimit.remaining} / ${activeRateLimit.limit}`
                    : verifying
                      ? 'Checking…'
                      : 'Unavailable'}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-black/40 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${activeRateLimit ? Math.max(4, ratePct) : 0}%`,
                    backgroundColor: ratePct > 35 ? '#34D399' : ratePct > 15 ? '#FBBF24' : '#FB7185',
                  }}
                />
              </div>
              <p className="text-[10px] text-white/40">
                {activeRateLimit
                  ? `${formatResetCountdown(activeRateLimit.resetAtMs)} · ${status?.cacheEntries ?? 0} cached entries`
                  : verifying
                    ? 'Syncing live GitHub quota…'
                    : 'Click Verify Pure once /api/github/* is reachable'}
              </p>
            </div>

            <div className="neu-admin-inset rounded-2xl p-3 space-y-1.5">
              <span className="text-[11px] text-white/55 block">Token Access &amp; Scopes</span>
              {status?.scopes && status.scopes.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {status.scopes.slice(0, 6).map((scope) => (
                    <span
                      key={scope}
                      className="rounded-full bg-violet-500/15 border border-violet-400/25 px-2 py-0.5 font-mono text-[10px] text-violet-200"
                    >
                      {scope}
                    </span>
                  ))}
                </div>
              ) : tokenVerified && status?.tokenType === 'fine_grained' ? (
                <p className="text-[11px] text-emerald-300 font-medium">
                  Fine-grained token active (scoped permissions)
                </p>
              ) : (
                <p className="text-[11px] text-white/45">
                  No server token scopes active yet (keys stay server-side only).
                </p>
              )}
            </div>
          </div>
        </div>

        {/* All App Connections Status Card */}
        <div className="xl:col-span-5 neu-admin-raised rounded-[26px] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <Server className="h-4 w-4 text-sky-300" />
              Active app connections
            </h3>
            <span className="text-[10px] font-mono text-white/40">Read-only check</span>
          </div>
          <div className="space-y-2">
            {(() => {
              const proxyOnline = Boolean(status?.connections?.githubProxy);
              const firebaseActive = Boolean(
                isFirebaseConfigured || status?.connections?.firebaseConfigured
              );
              const rows: Array<{
                label: string;
                detail: string;
                ok: boolean;
                warn?: boolean;
                badge?: string;
                Icon: typeof Server;
              }> = [
                {
                  label: 'GitHub Server Proxy',
                  detail: proxyOnline
                    ? '/api/github/* active & rate-shielded'
                    : verifying
                      ? 'Checking /api/github/status…'
                      : 'Proxy unreachable on static hosting',
                  ok: proxyOnline,
                  warn: !proxyOnline && !verifying,
                  badge: proxyOnline ? 'Active' : verifying ? 'Checking' : 'Offline',
                  Icon: Server,
                },
                {
                  label: 'GitHub Token (GITHUB_TOKEN)',
                  detail: tokenVerified
                    ? `Verified · ${status?.tokenType === 'fine_grained' ? 'Fine-grained' : 'Classic'}`
                    : tokenRejected
                      ? 'Set, but rejected by GitHub'
                      : verifying
                        ? 'Checking server token…'
                        : !proxyOnline
                          ? 'Needs running server proxy (/api/github/*)'
                          : 'Not configured on this server',
                  ok: tokenVerified,
                  warn: tokenRejected,
                  badge: tokenVerified
                    ? 'Active'
                    : tokenRejected
                      ? 'Error'
                      : verifying
                        ? 'Checking'
                        : !proxyOnline
                          ? 'Offline'
                          : 'Unset',
                  Icon: KeyRound,
                },
                {
                  label: 'Firebase Auth & Firestore',
                  detail: firebaseActive
                    ? `Connected (${status?.connections?.firebaseSource === 'config_file' ? 'applet config' : 'env vars'})`
                    : 'Local preview mode (offline cache)',
                  ok: firebaseActive,
                  Icon: Database,
                },
                {
                  label: 'Gemini API Key (GEMINI_API_KEY)',
                  detail: status?.connections?.geminiConfigured
                    ? 'Configured on server'
                    : !proxyOnline && !verifying
                      ? 'Checked via server proxy (optional)'
                      : 'Not set (optional)',
                  ok: Boolean(status?.connections?.geminiConfigured),
                  Icon: Sparkles,
                },
              ];

              return rows.map((item) => (
                <div
                  key={item.label}
                  className="neu-admin-inset rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <item.Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        item.ok ? 'text-emerald-400' : item.warn ? 'text-rose-400' : 'text-white/40'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{item.label}</p>
                      <p className="text-[10px] text-white/45 truncate">{item.detail}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      item.ok
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : item.warn
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-white/[0.06] text-white/50'
                    }`}
                  >
                    {item.badge ?? (item.ok ? 'Active' : item.warn ? 'Error' : 'Unset')}
                  </span>
                </div>
              ));
            })()}
          </div>
        </div>
      </div>

      {/* Account / Organization Picker (when authenticated) */}
      {owners.length > 0 && (
        <div className="neu-admin-raised rounded-[22px] p-4 flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] font-semibold text-white/55 mr-1">
            Switch connected account or org:
          </span>
          {owners.map((owner) => {
            const active = owner.login.toLowerCase() === username.toLowerCase();
            return (
              <button
                key={owner.login}
                type="button"
                onClick={() => void handleSwitchOwner(owner.login)}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white text-[#111116] shadow-md'
                    : 'neu-admin-btn text-white/80 hover:text-white'
                }`}
              >
                {owner.avatar_url && (
                  <img
                    src={owner.avatar_url}
                    alt={owner.login}
                    referrerPolicy="no-referrer"
                    className="h-4 w-4 rounded-full object-cover"
                  />
                )}
                <span>@{owner.login}</span>
                <span className={`text-[9px] uppercase ${active ? 'text-[#111116]/60' : 'text-white/40'}`}>
                  {owner.type}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Collapsible GitHub Preferences & Sync Settings */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="neu-admin-raised rounded-[24px] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-violet-300" />
                GitHub Sync &amp; Display Settings
              </h3>
              <span className="text-[10px] font-mono text-white/45">Saved automatically</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
              <label className="space-y-1.5">
                <span className="text-[11px] text-white/55 block">Visibility filter</span>
                <select
                  value={prefs.visibilityFilter}
                  onChange={(e) =>
                    updatePref('visibilityFilter', e.target.value as GitHubPreferences['visibilityFilter'])
                  }
                  className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs text-white outline-none focus:ring-1 focus:ring-[#2563EB]"
                >
                  <option value="all">All repositories</option>
                  <option value="public">Public only</option>
                  <option value="private">Private only</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-[11px] text-white/55 block">Default sort order</span>
                <select
                  value={prefs.sortBy}
                  onChange={(e) => updatePref('sortBy', e.target.value as GitHubPreferences['sortBy'])}
                  className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs text-white outline-none focus:ring-1 focus:ring-[#2563EB]"
                >
                  <option value="updated">Recently pushed</option>
                  <option value="stars">Most stars</option>
                  <option value="issues">Most open issues</option>
                  <option value="name">Alphabetical (A–Z)</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-[11px] text-white/55 block">Auto-refresh interval</span>
                <select
                  value={prefs.autoRefreshMinutes}
                  onChange={(e) =>
                    updatePref(
                      'autoRefreshMinutes',
                      Number(e.target.value) as GitHubPreferences['autoRefreshMinutes']
                    )
                  }
                  className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs text-white outline-none focus:ring-1 focus:ring-[#2563EB]"
                >
                  <option value={0}>Manual only</option>
                  <option value={5}>Every 5 minutes</option>
                  <option value={15}>Every 15 minutes</option>
                  <option value={30}>Every 30 minutes</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-[11px] text-white/55 block">Default issue label</span>
                <input
                  type="text"
                  value={prefs.defaultIssueLabel}
                  onChange={(e) => updatePref('defaultIssueLabel', e.target.value)}
                  placeholder="enhancement"
                  className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 font-mono text-xs text-white outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="neu-admin-inset-sm inline-flex items-center gap-2.5 rounded-full px-3.5 py-2 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.includeArchived}
                  onChange={(e) => updatePref('includeArchived', e.target.checked)}
                  className="accent-[#2563EB]"
                />
                <span>Include archived repos</span>
              </label>
              <label className="neu-admin-inset-sm inline-flex items-center gap-2.5 rounded-full px-3.5 py-2 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.includeForks}
                  onChange={(e) => updatePref('includeForks', e.target.checked)}
                  className="accent-[#2563EB]"
                />
                <span>Include forked repos</span>
              </label>
              <label className="neu-admin-inset-sm inline-flex items-center gap-2.5 rounded-full px-3.5 py-2 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.releaseChannel === 'all'}
                  onChange={(e) => updatePref('releaseChannel', e.target.checked ? 'all' : 'stable')}
                  className="accent-[#2563EB]"
                />
                <span>Show pre-release tags</span>
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading && !snapshot ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="neu-admin-raised h-28 rounded-[24px] animate-pulse" />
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
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-white">
                        {snapshot.profile.name || snapshot.profile.login}
                      </h3>
                      {snapshot.includesPrivate && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                          <Lock className="h-2.5 w-2.5" />
                          {privateCount} private
                        </span>
                      )}
                    </div>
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
                  { label: 'Loaded repos', value: snapshot.repos.length, Icon: Code2 },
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
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-semibold text-white">Top languages</h3>
                <span className="text-[10px] text-white/40 inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {snapshot.fromCache ? 'Cached' : 'Live'}
                </span>
              </div>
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
                placeholder="Search repos, descriptions, or topics..."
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
                All ({filteredRepos.length})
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
                      <button
                        type="button"
                        onClick={() => setInspectRepo(repo)}
                        className="font-display text-sm font-semibold text-white hover:text-[#60A5FA] transition-colors truncate text-left"
                      >
                        {repo.name}
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {repo.private && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-300">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Private
                          </span>
                        )}
                        {repo.archived && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-white/45">
                            <Archive className="h-3 w-3" aria-hidden="true" />
                            Archived
                          </span>
                        )}
                      </div>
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
                            <span>Import</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectRepo(repo)}
                        aria-label={`Inspect ${repo.name}`}
                        title="Inspect commits, releases, actions & open issues"
                        className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/75 hover:text-white shrink-0"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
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

      <GitHubRepoDrawer
        repo={inspectRepo}
        tokenConnected={tokenVerified}
        defaultIssueLabel={prefs.defaultIssueLabel}
        onClose={() => setInspectRepo(null)}
        onImportRepo={onImportRepo}
        onNotify={onNotify}
      />
    </div>
  );
};
