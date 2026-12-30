import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  SlidersHorizontal,
  Globe,
  Save,
  Download,
  RefreshCw,
  Volume2,
  Bell,
  LayoutDashboard,
  Moon,
  Sun,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  Search,
} from 'lucide-react';
import type { ActivityLogRecord, SiteSettings } from '../../lib/adminData';
import { setSoundEnabled } from '../../utils/sound';

export type AdminDashboardTabId =
  | 'overview'
  | 'workspace'
  | 'traffic'
  | 'briefs'
  | 'feedback'
  | 'portfolio'
  | 'cv'
  | 'github'
  | 'seo'
  | 'activity';

export interface DashboardPreferences {
  defaultTab: AdminDashboardTabId;
  autoRefreshMinutes: 0 | 1 | 5 | 15;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  compactMode: boolean;
  showMobileBottomBar: boolean;
}

export const DEFAULT_DASHBOARD_PREFS: DashboardPreferences = {
  defaultTab: 'overview',
  autoRefreshMinutes: 0,
  soundEnabled: true,
  notificationsEnabled: true,
  compactMode: false,
  showMobileBottomBar: true,
};

const DASHBOARD_PREFS_KEY = 'praisetechzw-admin-prefs';
const THEME_STORAGE_KEY = 'praisetechzw-theme';
const SOUND_STORAGE_KEY = 'praisetechzw-sound';

export function readDashboardPreferences(): DashboardPreferences {
  if (typeof window === 'undefined') return DEFAULT_DASHBOARD_PREFS;
  try {
    const raw = window.localStorage.getItem(DASHBOARD_PREFS_KEY);
    const globalSound = window.localStorage.getItem(SOUND_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<DashboardPreferences>) : {};
    const validTabs: AdminDashboardTabId[] = [
      'overview',
      'workspace',
      'traffic',
      'briefs',
      'feedback',
      'portfolio',
      'cv',
      'github',
      'seo',
      'activity',
    ];
    return {
      defaultTab:
        parsed.defaultTab && validTabs.includes(parsed.defaultTab) ? parsed.defaultTab : 'overview',
      autoRefreshMinutes:
        parsed.autoRefreshMinutes === 1 ||
        parsed.autoRefreshMinutes === 5 ||
        parsed.autoRefreshMinutes === 15
          ? parsed.autoRefreshMinutes
          : 0,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : globalSound === null
            ? true
            : globalSound === 'true',
      notificationsEnabled: parsed.notificationsEnabled !== false,
      compactMode: Boolean(parsed.compactMode),
      showMobileBottomBar: parsed.showMobileBottomBar !== false,
    };
  } catch {
    return DEFAULT_DASHBOARD_PREFS;
  }
}

export function saveDashboardPreferences(prefs: DashboardPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DASHBOARD_PREFS_KEY, JSON.stringify(prefs));
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(prefs.soundEnabled));
    setSoundEnabled(prefs.soundEnabled);
  } catch {
    // Ignore storage quota errors
  }
}

interface AdminActivitySettingsPanelProps {
  logs: ActivityLogRecord[];
  siteSettings: SiteSettings;
  savingSettings: boolean;
  dashboardPrefs: DashboardPreferences;
  onUpdateDashboardPrefs: (next: DashboardPreferences) => void;
  onSaveSiteSettings: (next: SiteSettings) => Promise<void>;
  onRefreshAll: () => void;
  onNavigateTab: (tab: AdminDashboardTabId) => void;
  onExportSnapshot: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
  formatRelative: (ms: number) => string;
}

type SubView = 'activity' | 'dashboard' | 'website';

const LOG_KINDS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'project', label: 'Projects' },
  { id: 'brief', label: 'Briefs' },
  { id: 'github', label: 'GitHub' },
  { id: 'settings', label: 'Settings' },
  { id: 'cv', label: 'CV' },
  { id: 'feedback', label: 'Feedback' },
  { id: 'sprint', label: 'Sprints' },
  { id: 'changelog', label: 'Changelog' },
];

export const AdminActivitySettingsPanel: React.FC<AdminActivitySettingsPanelProps> = ({
  logs,
  siteSettings,
  savingSettings,
  dashboardPrefs,
  onUpdateDashboardPrefs,
  onSaveSiteSettings,
  onRefreshAll,
  onNavigateTab,
  onExportSnapshot,
  onNotify,
  formatRelative,
}) => {
  const [subView, setSubView] = useState<SubView>('activity');
  const [logKind, setLogKind] = useState('all');
  const [logQuery, setLogQuery] = useState('');
  const [siteDraft, setSiteDraft] = useState<SiteSettings>(siteSettings);
  const [siteTheme, setSiteTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    setSiteDraft(siteSettings);
  }, [siteSettings]);

  const filteredLogs = useMemo(() => {
    const q = logQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (logKind !== 'all' && log.kind !== logKind) return false;
      if (!q) return true;
      return (
        log.action.toLowerCase().includes(q) ||
        log.target.toLowerCase().includes(q) ||
        log.actorEmail.toLowerCase().includes(q)
      );
    });
  }, [logs, logKind, logQuery]);

  const handleExportLogsCsv = () => {
    const header = ['Action', 'Target', 'Category', 'Actor', 'Timestamp'];
    const rows = filteredLogs.map((l) =>
      [l.action, l.target, l.kind, l.actorEmail, new Date(l.createdAtMs).toISOString()]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `praisetechzw-activity-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported activity log CSV', 'success');
  };

  const handleSiteThemeChange = (nextTheme: 'light' | 'dark') => {
    setSiteTheme(nextTheme);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    }
    onNotify(`Public website theme set to ${nextTheme}`, 'info');
  };

  const handleClearLocalCaches = () => {
    if (typeof window === 'undefined') return;
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (
        k &&
        (k.startsWith('praisetechzw-gh-cache:') ||
          k.startsWith('praisetechzw-gh-release:') ||
          k.startsWith('praisetechzw-cache:'))
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    onNotify(`Cleared ${keysToRemove.length} browser cache entries`, 'success');
    onRefreshAll();
  };

  const handleSaveWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSiteSettings(siteDraft);
  };

  const titleLen = siteDraft.seoTitle.trim().length;
  const descLen = siteDraft.seoDescription.trim().length;

  return (
    <div className="space-y-5">
      {/* Header + Sub-View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            Activity &amp; global settings
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Inspect your audit log and configure settings for the entire admin dashboard and public website.
          </p>
        </div>

        <div className="neu-admin-inset-sm inline-flex items-center gap-1 rounded-full p-1">
          {(
            [
              { id: 'activity', label: 'Activity Log', Icon: Activity },
              { id: 'dashboard', label: 'Dashboard Settings', Icon: SlidersHorizontal },
              { id: 'website', label: 'Website Settings', Icon: Globe },
            ] as const
          ).map((item) => {
            const active = subView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubView(item.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-white' : 'text-white/55 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activity-settings-subtab"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="neu-admin-raised-sm absolute inset-0 rounded-full"
                    aria-hidden="true"
                  />
                )}
                <item.Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ──────────────────── SUB-VIEW 1: ACTIVITY LOG ──────────────────── */}
      {subView === 'activity' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/40"
                aria-hidden="true"
              />
              <input
                type="text"
                value={logQuery}
                onChange={(e) => setLogQuery(e.target.value)}
                placeholder="Search actions, targets, or actor..."
                className="neu-admin-inset-sm h-9 w-full rounded-full pl-9 pr-4 text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportLogsCsv}
                disabled={filteredLogs.length === 0}
                className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white/85 hover:text-white disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {LOG_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setLogKind(k.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 ${
                  logKind === k.id
                    ? 'bg-white text-[#111116]'
                    : 'neu-admin-btn text-white/60 hover:text-white'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          <div className="neu-admin-raised rounded-[26px] divide-y divide-white/[0.05]">
            {filteredLogs.length === 0 ? (
              <p className="p-8 text-center text-xs text-white/45">
                {logs.length === 0
                  ? 'No activity recorded yet.'
                  : 'No activity entries match your current filter.'}
              </p>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white">
                      {log.action}{' '}
                      <span className="font-normal text-white/60">· {log.target}</span>
                    </p>
                    <p className="text-[11px] text-white/40 mt-0.5 capitalize">
                      {log.kind} · {log.actorEmail}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-white/45 tabular-nums shrink-0">
                    {formatRelative(log.createdAtMs)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ──────────────────── SUB-VIEW 2: DASHBOARD SETTINGS ──────────────────── */}
      {subView === 'dashboard' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 neu-admin-raised rounded-[26px] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4 text-violet-300" />
                Whole-dashboard preferences
              </h3>
              <span className="text-[11px] text-emerald-300 inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Auto-saved
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">Default landing tab</span>
                <select
                  value={dashboardPrefs.defaultTab}
                  onChange={(e) =>
                    onUpdateDashboardPrefs({
                      ...dashboardPrefs,
                      defaultTab: e.target.value as AdminDashboardTabId,
                    })
                  }
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                >
                  <option value="overview">Overview</option>
                  <option value="workspace">Project OS Workspace</option>
                  <option value="traffic">Traffic Analytics</option>
                  <option value="briefs">Client Briefs</option>
                  <option value="feedback">Feedback Inbox</option>
                  <option value="portfolio">Portfolio Manager</option>
                  <option value="cv">CV Builder</option>
                  <option value="github">GitHub Control</option>
                  <option value="seo">SEO &amp; Meta</option>
                  <option value="activity">Activity &amp; Settings</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">Auto-refresh dashboard</span>
                <select
                  value={dashboardPrefs.autoRefreshMinutes}
                  onChange={(e) =>
                    onUpdateDashboardPrefs({
                      ...dashboardPrefs,
                      autoRefreshMinutes: Number(
                        e.target.value
                      ) as DashboardPreferences['autoRefreshMinutes'],
                    })
                  }
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                >
                  <option value={0}>Manual refresh only</option>
                  <option value={1}>Every 1 minute</option>
                  <option value={5}>Every 5 minutes</option>
                  <option value={15}>Every 15 minutes</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Volume2 className="h-4 w-4 text-sky-300 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-white">UI sound effects</p>
                    <p className="text-[11px] text-white/45">Subtle click &amp; chime feedback</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={dashboardPrefs.soundEnabled}
                  onChange={(e) =>
                    onUpdateDashboardPrefs({ ...dashboardPrefs, soundEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>

              <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 text-amber-300 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-white">Live alert toasts</p>
                    <p className="text-[11px] text-white/45">New briefs &amp; feedback popups</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={dashboardPrefs.notificationsEnabled}
                  onChange={(e) =>
                    onUpdateDashboardPrefs({
                      ...dashboardPrefs,
                      notificationsEnabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>

              <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-white">Compact density</p>
                  <p className="text-[11px] text-white/45">Tighter spacing across admin views</p>
                </div>
                <input
                  type="checkbox"
                  checked={dashboardPrefs.compactMode}
                  onChange={(e) =>
                    onUpdateDashboardPrefs({ ...dashboardPrefs, compactMode: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>

              <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-white">Mobile bottom bar</p>
                  <p className="text-[11px] text-white/45">Quick thumb navigation on phones</p>
                </div>
                <input
                  type="checkbox"
                  checked={dashboardPrefs.showMobileBottomBar}
                  onChange={(e) =>
                    onUpdateDashboardPrefs({
                      ...dashboardPrefs,
                      showMobileBottomBar: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>
            </div>
          </div>

          <div className="xl:col-span-5 space-y-4">
            <div className="neu-admin-raised rounded-[26px] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Data &amp; maintenance
              </h3>
              <p className="text-xs text-white/55 leading-relaxed">
                Export a backup snapshot of your dashboard records, refresh all live feeds, or clear cached snapshots in this browser.
              </p>
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={onExportSnapshot}
                  className="neu-admin-btn flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold text-white hover:text-[#93C5FD]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Full Dashboard Snapshot (JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={onRefreshAll}
                  className="neu-admin-btn flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold text-white/85 hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Force Sync All Dashboard Feeds</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearLocalCaches}
                  className="neu-admin-btn flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold text-rose-200 hover:text-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Browser Cache &amp; Reload</span>
                </button>
              </div>
            </div>

            <div className="neu-admin-raised rounded-[26px] p-6 space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-white">Jump to settings area</h3>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['github', 'GitHub Controls'],
                    ['seo', 'SEO & Domain'],
                    ['cv', 'CV Builder'],
                    ['workspace', 'Project OS'],
                  ] as Array<[AdminDashboardTabId, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onNavigateTab(id)}
                    className="neu-admin-inset-sm flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium text-white/80 hover:text-white transition-colors"
                  >
                    <span>{label}</span>
                    <ExternalLink className="h-3 w-3 text-white/40" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────── SUB-VIEW 3: WEBSITE SETTINGS ──────────────────── */}
      {subView === 'website' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveWebsite}
            className="xl:col-span-8 neu-admin-raised rounded-[26px] p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <Globe className="h-4 w-4 text-sky-300" />
                Whole-website live settings
              </h3>
              <span className="text-[11px] text-white/45">Synced across public portfolio</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">Availability headline</span>
                <input
                  type="text"
                  value={siteDraft.availabilityText}
                  onChange={(e) => setSiteDraft({ ...siteDraft, availabilityText: e.target.value })}
                  maxLength={100}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">Public contact email</span>
                <input
                  type="email"
                  value={siteDraft.contactEmail}
                  onChange={(e) => setSiteDraft({ ...siteDraft, contactEmail: e.target.value })}
                  maxLength={160}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-white/65">Primary GitHub username</span>
                <input
                  type="text"
                  value={siteDraft.githubUsername}
                  onChange={(e) => setSiteDraft({ ...siteDraft, githubUsername: e.target.value })}
                  maxLength={60}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="flex items-center justify-between text-xs font-medium text-white/65">
                  <span>Website title</span>
                  <span
                    className={`font-mono tabular-nums ${
                      titleLen >= 30 && titleLen <= 60 ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {titleLen}/60
                  </span>
                </span>
                <input
                  type="text"
                  value={siteDraft.seoTitle}
                  onChange={(e) => setSiteDraft({ ...siteDraft, seoTitle: e.target.value })}
                  maxLength={90}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="flex items-center justify-between text-xs font-medium text-white/65">
                  <span>Website meta description</span>
                  <span
                    className={`font-mono tabular-nums ${
                      descLen >= 110 && descLen <= 165 ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {descLen}/160
                  </span>
                </span>
                <textarea
                  rows={3}
                  value={siteDraft.seoDescription}
                  onChange={(e) => setSiteDraft({ ...siteDraft, seoDescription: e.target.value })}
                  maxLength={200}
                  className="neu-admin-inset-sm w-full rounded-xl px-3.5 py-2.5 text-xs text-white leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#2563EB] resize-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-white">Accepting new projects</p>
                  <p className="text-[11px] text-white/45">Show green vs amber status indicator</p>
                </div>
                <input
                  type="checkbox"
                  checked={siteDraft.acceptingProjects}
                  onChange={(e) =>
                    setSiteDraft({ ...siteDraft, acceptingProjects: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>

              <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-white">Visitor analytics</p>
                  <p className="text-[11px] text-white/45">Consent-aware anonymous metrics</p>
                </div>
                <input
                  type="checkbox"
                  checked={siteDraft.analyticsEnabled}
                  onChange={(e) =>
                    setSiteDraft({ ...siteDraft, analyticsEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingSettings}
                className="neu-admin-btn-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingSettings ? 'Saving…' : 'Save Website Settings'}</span>
              </button>
            </div>
          </form>

          <div className="xl:col-span-4 space-y-4">
            <div className="neu-admin-raised rounded-[26px] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-white">
                Public site appearance
              </h3>
              <p className="text-xs text-white/55">
                Choose the default appearance saved for visitors on this browser.
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleSiteThemeChange('light')}
                  className={`flex items-center justify-center gap-2 rounded-xl h-10 text-xs font-semibold transition-all ${
                    siteTheme === 'light'
                      ? 'bg-white text-[#111116] shadow-md'
                      : 'neu-admin-btn text-white/70 hover:text-white'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSiteThemeChange('dark')}
                  className={`flex items-center justify-center gap-2 rounded-xl h-10 text-xs font-semibold transition-all ${
                    siteTheme === 'dark'
                      ? 'bg-white text-[#111116] shadow-md'
                      : 'neu-admin-btn text-white/70 hover:text-white'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <div className="neu-admin-raised rounded-[26px] p-6 space-y-3">
              <h3 className="font-display text-sm font-semibold text-white">
                Public pages quick access
              </h3>
              <div className="space-y-2 text-xs">
                <a
                  href="/#changelog"
                  className="neu-admin-inset-sm flex items-center justify-between rounded-xl px-3.5 py-2.5 text-white/80 hover:text-white"
                >
                  <span>Public Changelog</span>
                  <ExternalLink className="h-3 w-3 text-white/40" />
                </a>
                <a
                  href="/#privacy"
                  className="neu-admin-inset-sm flex items-center justify-between rounded-xl px-3.5 py-2.5 text-white/80 hover:text-white"
                >
                  <span>Privacy Policy</span>
                  <ExternalLink className="h-3 w-3 text-white/40" />
                </a>
                <a
                  href="/#terms"
                  className="neu-admin-inset-sm flex items-center justify-between rounded-xl px-3.5 py-2.5 text-white/80 hover:text-white"
                >
                  <span>Terms of Service</span>
                  <ExternalLink className="h-3 w-3 text-white/40" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
