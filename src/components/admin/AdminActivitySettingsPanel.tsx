import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  SlidersHorizontal,
  Globe,
  Palette,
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
  AlertCircle,
  ShieldCheck,
  ExternalLink,
  Search,
  BarChart3,
  Radio,
  Link2,
  Copy,
  Check,
  MessageCircle,
  Share2,
} from 'lucide-react';
import type { ActivityLogRecord, SiteSettings } from '../../lib/adminData';
import { hasAnalyticsConsent } from '../../lib/consent';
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

export interface BrandingPreferences {
  brandName: string;
  tagline: string;
  location: string;
  accentHex: string;
  canonicalUrl: string;
  ogImageUrl: string;
  twitterHandle: string;
  linkedinUrl: string;
  whatsappUrl: string;
  robotsIndex: boolean;
  trackOutboundClicks: boolean;
}

export const DEFAULT_DASHBOARD_PREFS: DashboardPreferences = {
  defaultTab: 'overview',
  autoRefreshMinutes: 0,
  soundEnabled: true,
  notificationsEnabled: true,
  compactMode: false,
  showMobileBottomBar: true,
};

export const DEFAULT_BRANDING_PREFS: BrandingPreferences = {
  brandName: 'PraiseTechzw',
  tagline: 'Software Engineer & Product Builder crafting offline-first apps and web platforms.',
  location: 'Chinhoyi, Zimbabwe',
  accentHex: '#4F6BFF',
  canonicalUrl: 'https://www.praisetechzw.co.zw/',
  ogImageUrl: '/og-cover.jpg',
  twitterHandle: '@praisetech_zw',
  linkedinUrl: 'https://www.linkedin.com/in/praisemasunga/',
  whatsappUrl: '',
  robotsIndex: true,
  trackOutboundClicks: true,
};

const DASHBOARD_PREFS_KEY = 'praisetechzw-admin-prefs';
const BRANDING_PREFS_KEY = 'praisetechzw-branding-prefs';
const THEME_STORAGE_KEY = 'praisetechzw-theme';
const SOUND_STORAGE_KEY = 'praisetechzw-sound';
const CONSENT_STORAGE_KEY = 'praisetechzw-consent-v1';

const ACCENT_SWATCHES = [
  { hex: '#4F6BFF', label: 'Studio Blue' },
  { hex: '#8B5CF6', label: 'Electric Violet' },
  { hex: '#0EA5E9', label: 'Sky Cyan' },
  { hex: '#10B981', label: 'Emerald' },
  { hex: '#E6327C', label: 'Signal Pink' },
  { hex: '#F59E0B', label: 'Warm Amber' },
];

const CRAWLER_FILES = [
  { path: '/robots.txt', label: 'robots.txt' },
  { path: '/sitemap.xml', label: 'sitemap.xml' },
  { path: '/site.webmanifest', label: 'site.webmanifest' },
  { path: '/llms.txt', label: 'llms.txt' },
];

const KIND_STYLE: Record<string, string> = {
  project: 'bg-sky-500/15 text-sky-300',
  brief: 'bg-pink-500/15 text-pink-300',
  github: 'bg-violet-500/15 text-violet-300',
  settings: 'bg-amber-500/15 text-amber-300',
  seo: 'bg-emerald-500/15 text-emerald-300',
  cv: 'bg-cyan-500/15 text-cyan-300',
  feedback: 'bg-orange-500/15 text-orange-300',
  sprint: 'bg-indigo-500/15 text-indigo-300',
  changelog: 'bg-lime-500/15 text-lime-300',
  auth: 'bg-rose-500/15 text-rose-300',
  system: 'bg-white/[0.08] text-white/70',
};

function isSafeHttpOrLocal(raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  if (val.startsWith('/') && !val.startsWith('//')) return val;
  if (/^https?:\/\//i.test(val)) return val;
  return '';
}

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

export function readBrandingPreferences(): BrandingPreferences {
  if (typeof window === 'undefined') return DEFAULT_BRANDING_PREFS;
  try {
    const raw = window.localStorage.getItem(BRANDING_PREFS_KEY);
    if (!raw) return DEFAULT_BRANDING_PREFS;
    const parsed = JSON.parse(raw) as Partial<BrandingPreferences>;
    return {
      brandName: String(parsed.brandName ?? DEFAULT_BRANDING_PREFS.brandName).slice(0, 60),
      tagline: String(parsed.tagline ?? DEFAULT_BRANDING_PREFS.tagline).slice(0, 180),
      location: String(parsed.location ?? DEFAULT_BRANDING_PREFS.location).slice(0, 80),
      accentHex:
        typeof parsed.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.accentHex)
          ? parsed.accentHex
          : DEFAULT_BRANDING_PREFS.accentHex,
      canonicalUrl:
        isSafeHttpOrLocal(String(parsed.canonicalUrl ?? '')) || DEFAULT_BRANDING_PREFS.canonicalUrl,
      ogImageUrl:
        isSafeHttpOrLocal(String(parsed.ogImageUrl ?? '')) || DEFAULT_BRANDING_PREFS.ogImageUrl,
      twitterHandle: String(parsed.twitterHandle ?? DEFAULT_BRANDING_PREFS.twitterHandle).slice(0, 40),
      linkedinUrl: isSafeHttpOrLocal(String(parsed.linkedinUrl ?? DEFAULT_BRANDING_PREFS.linkedinUrl)),
      whatsappUrl: isSafeHttpOrLocal(String(parsed.whatsappUrl ?? '')),
      robotsIndex: parsed.robotsIndex !== false,
      trackOutboundClicks: parsed.trackOutboundClicks !== false,
    };
  } catch {
    return DEFAULT_BRANDING_PREFS;
  }
}

export function saveBrandingPreferences(prefs: BrandingPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BRANDING_PREFS_KEY, JSON.stringify(prefs));
    document.documentElement.style.setProperty('--brand-accent', prefs.accentHex);
  } catch {
    // Ignore storage quota errors
  }
}

interface AdminActivitySettingsPanelProps {
  logs: ActivityLogRecord[];
  logsLive?: boolean;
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

type SubView = 'activity' | 'metadata' | 'branding' | 'dashboard';

const LOG_KINDS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'project', label: 'Projects' },
  { id: 'brief', label: 'Briefs' },
  { id: 'github', label: 'GitHub' },
  { id: 'settings', label: 'Settings' },
  { id: 'seo', label: 'SEO' },
  { id: 'cv', label: 'CV' },
  { id: 'feedback', label: 'Feedback' },
  { id: 'sprint', label: 'Sprints' },
  { id: 'changelog', label: 'Changelog' },
  { id: 'auth', label: 'Auth' },
];

export const AdminActivitySettingsPanel: React.FC<AdminActivitySettingsPanelProps> = ({
  logs,
  logsLive = false,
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
  const [previewPlatform, setPreviewPlatform] = useState<'google' | 'whatsapp' | 'twitter' | 'linkedin'>('google');
  const [copiedMetaTags, setCopiedMetaTags] = useState(false);
  const [logKind, setLogKind] = useState('all');
  const [logQuery, setLogQuery] = useState('');
  const [siteDraft, setSiteDraft] = useState<SiteSettings>(siteSettings);
  const [branding, setBranding] = useState<BrandingPreferences>(() => readBrandingPreferences());
  const [crawlerStatus, setCrawlerStatus] = useState<Record<string, boolean>>({});
  const [consentGranted, setConsentGranted] = useState<boolean>(() =>
    typeof window !== 'undefined' ? hasAnalyticsConsent() : false
  );
  const [siteTheme, setSiteTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    setSiteDraft(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    if (subView !== 'metadata') return;
    let active = true;
    CRAWLER_FILES.forEach(async (file) => {
      try {
        const res = await fetch(file.path, { method: 'HEAD' });
        if (active) setCrawlerStatus((prev) => ({ ...prev, [file.path]: res.ok }));
      } catch {
        if (active) setCrawlerStatus((prev) => ({ ...prev, [file.path]: false }));
      }
    });
    return () => {
      active = false;
    };
  }, [subView]);

  const kindCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of logs) {
      map.set(l.kind, (map.get(l.kind) ?? 0) + 1);
    }
    return map;
  }, [logs]);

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

  const handleExportLogsJson = () => {
    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `praisetechzw-activity-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported activity log JSON', 'success');
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    saveBrandingPreferences(branding);
    await onSaveSiteSettings(siteDraft);
    onNotify('Branding & site identity saved', 'success');
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    saveBrandingPreferences(branding);
    if (typeof document !== 'undefined') {
      const nextTitle = siteDraft.seoTitle.trim();
      const nextDesc = siteDraft.seoDescription.trim();
      const nextUrl = isSafeHttpOrLocal(branding.canonicalUrl) || 'https://www.praisetechzw.co.zw/';
      const nextImg = isSafeHttpOrLocal(branding.ogImageUrl) || '/og-cover.jpg';
      if (nextTitle) document.title = nextTitle;
      const setMeta = (selector: string, val: string) => {
        const el = document.querySelector(selector);
        if (el && val) el.setAttribute('content', val);
      };
      setMeta('meta[name="description"]', nextDesc);
      setMeta('meta[property="og:title"]', nextTitle);
      setMeta('meta[property="og:description"]', nextDesc);
      setMeta('meta[property="og:url"]', nextUrl);
      setMeta('meta[property="og:image"]', nextImg);
      setMeta('meta[name="twitter:title"]', nextTitle);
      setMeta('meta[name="twitter:description"]', nextDesc);
      setMeta('meta[name="twitter:image"]', nextImg);
      setMeta(
        'meta[name="robots"]',
        branding.robotsIndex ? 'index, follow, max-image-preview:large' : 'noindex, nofollow'
      );
    }
    await onSaveSiteSettings(siteDraft);
  };

  const handleSiteThemeChange = (nextTheme: 'light' | 'dark') => {
    setSiteTheme(nextTheme);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    }
    onNotify(`Default website theme set to ${nextTheme}`, 'info');
  };

  const handleResetConsent = () => {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    setConsentGranted(false);
    onNotify('Browser cookie consent reset — reload public site to re-test prompt', 'info');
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

  const titleLen = siteDraft.seoTitle.trim().length;
  const descLen = siteDraft.seoDescription.trim().length;
  const titleOptimal = titleLen >= 30 && titleLen <= 60;
  const descOptimal = descLen >= 110 && descLen <= 165;
  const safeOgImage = isSafeHttpOrLocal(branding.ogImageUrl) || '/og-cover.jpg';
  const previewCanonical = branding.canonicalUrl.trim() || 'https://www.praisetechzw.co.zw/';
  const previewHost = (() => {
    try {
      return new URL(previewCanonical).hostname;
    } catch {
      return 'www.praisetechzw.co.zw';
    }
  })();
  const previewTitle = siteDraft.seoTitle.trim() || `${branding.brandName} — Praise Masunga | Software Engineer`;
  const previewDesc =
    siteDraft.seoDescription.trim() ||
    "Explore Praise Masunga's portfolio of Android apps, offline-first tools, AI companions, and full-stack web platforms built in Chinhoyi, Zimbabwe.";
  const previewAbsImage = /^https?:\/\//i.test(safeOgImage)
    ? safeOgImage
    : `${previewCanonical.replace(/\/$/, '')}${safeOgImage.startsWith('/') ? '' : '/'}${safeOgImage}`;
  const combinedMeta = `${previewTitle} ${previewDesc}`.toLowerCase();
  const searchChecks = [
    { label: 'Praise Masunga', ok: combinedMeta.includes('praise masunga') },
    { label: 'Software Engineer', ok: combinedMeta.includes('software engineer') || combinedMeta.includes('developer') },
    { label: 'Chinhoyi / Zimbabwe', ok: combinedMeta.includes('chinhoyi') || combinedMeta.includes('zimbabwe') },
    { label: 'Title 30–60 chars', ok: titleOptimal },
    { label: 'Desc 110–165 chars', ok: descOptimal },
  ];

  const escapeAttr = (val: string) =>
    val.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const handleCopyMetaTags = async () => {
    const robots = branding.robotsIndex ? 'index, follow, max-image-preview:large' : 'noindex, nofollow';
    const handle = branding.twitterHandle.trim() || '@praisetech_zw';
    const snippet = [
      `<title>${escapeAttr(previewTitle)}</title>`,
      `<meta name="description" content="${escapeAttr(previewDesc)}" />`,
      `<meta name="robots" content="${robots}" />`,
      `<link rel="canonical" href="${escapeAttr(previewCanonical)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="${escapeAttr(branding.brandName || 'PraiseTechzw')}" />`,
      `<meta property="og:title" content="${escapeAttr(previewTitle)}" />`,
      `<meta property="og:description" content="${escapeAttr(previewDesc)}" />`,
      `<meta property="og:url" content="${escapeAttr(previewCanonical)}" />`,
      `<meta property="og:image" content="${escapeAttr(previewAbsImage)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:site" content="${escapeAttr(handle)}" />`,
      `<meta name="twitter:title" content="${escapeAttr(previewTitle)}" />`,
      `<meta name="twitter:description" content="${escapeAttr(previewDesc)}" />`,
      `<meta name="twitter:image" content="${escapeAttr(previewAbsImage)}" />`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedMetaTags(true);
      onNotify('Copied HTML meta & social tags to clipboard', 'success');
      window.setTimeout(() => setCopiedMetaTags(false), 2200);
    } catch {
      onNotify('Clipboard unavailable — please copy manually', 'warning');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Sub-View Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            Global Settings &amp; Website Activity
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Control site metadata, branding, analytics toggles, dashboard preferences, and live audit logs in one unified console.
          </p>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <div className="neu-admin-inset-sm inline-flex items-center gap-1 rounded-full p-1 min-w-max">
            {(
              [
                { id: 'activity', label: 'Live Audit Logs', Icon: Activity },
                { id: 'metadata', label: 'Metadata & SEO', Icon: Globe },
                { id: 'branding', label: 'Branding', Icon: Palette },
                { id: 'dashboard', label: 'Analytics & Admin', Icon: SlidersHorizontal },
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
                      layoutId="global-settings-subtab"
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
      </div>

      {/* Unified Live KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="neu-admin-raised rounded-[22px] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-white/50">Audit stream</span>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                logsLive ? 'text-emerald-300' : 'text-white/45'
              }`}
            >
              <Radio className={`h-3 w-3 ${logsLive ? 'animate-pulse' : ''}`} />
              {logsLive ? 'Live' : 'Cached'}
            </span>
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">
            {logs.length}
          </p>
          <p className="text-[10px] text-white/45">Tracked admin events</p>
        </div>

        <div className="neu-admin-raised rounded-[22px] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-white/50">Analytics</span>
            <BarChart3
              className={`h-3.5 w-3.5 ${
                siteDraft.analyticsEnabled ? 'text-emerald-400' : 'text-white/40'
              }`}
            />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold text-white">
            {siteDraft.analyticsEnabled ? 'On' : 'Paused'}
          </p>
          <p className="text-[10px] text-white/45">
            {consentGranted ? 'Browser consent granted' : 'Awaiting visitor consent'}
          </p>
        </div>

        <div className="neu-admin-raised rounded-[22px] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-white/50">SEO health</span>
            {titleOptimal && descOptimal ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 text-amber-300" />
            )}
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold text-white">
            {titleOptimal && descOptimal ? 'Optimal' : 'Tune'}
          </p>
          <p className="text-[10px] text-white/45">
            Title {titleLen} · Desc {descLen} chars
          </p>
        </div>

        <div className="neu-admin-raised rounded-[22px] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-white/50">Brand accent</span>
            <span
              className="h-3.5 w-3.5 rounded-full border border-white/25"
              style={{ backgroundColor: branding.accentHex }}
              aria-hidden="true"
            />
          </div>
          <p className="mt-1.5 font-display text-lg font-bold text-white truncate">
            {branding.brandName || 'PraiseTechzw'}
          </p>
          <p className="text-[10px] text-white/45">
            {siteDraft.acceptingProjects ? 'Accepting projects' : 'Booked / Limited'}
          </p>
        </div>
      </div>

      {/* ──────────────────── 1. LIVE AUDIT LOGS ──────────────────── */}
      {subView === 'activity' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[210px] max-w-sm">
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
                onClick={onRefreshAll}
                className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white/80 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={handleExportLogsCsv}
                disabled={filteredLogs.length === 0}
                className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white/85 hover:text-white disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportLogsJson}
                disabled={filteredLogs.length === 0}
                className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white/85 hover:text-white disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {LOG_KINDS.map((k) => {
              const count = k.id === 'all' ? logs.length : kindCounts.get(k.id) ?? 0;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setLogKind(k.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    logKind === k.id
                      ? 'bg-white text-[#111116]'
                      : 'neu-admin-btn text-white/60 hover:text-white'
                  }`}
                >
                  <span>{k.label}</span>
                  {count > 0 && (
                    <span
                      className={`font-mono text-[10px] ${
                        logKind === k.id ? 'text-[#111116]/60' : 'text-white/40'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="neu-admin-raised rounded-[26px] divide-y divide-white/[0.05]">
            {filteredLogs.length === 0 ? (
              <p className="p-8 text-center text-xs text-white/45">
                {logs.length === 0
                  ? 'No activity recorded yet. Changes across projects, briefs, settings, and GitHub will stream here live.'
                  : 'No activity entries match your current filter.'}
              </p>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize shrink-0 ${
                        KIND_STYLE[log.kind] ?? KIND_STYLE.system
                      }`}
                    >
                      {log.kind}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">
                        {log.action}{' '}
                        <span className="font-normal text-white/60">· {log.target}</span>
                      </p>
                      <p className="text-[11px] text-white/40 mt-0.5 truncate">
                        {log.actorEmail || 'system'}
                      </p>
                    </div>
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

      {/* ──────────────────── 2. SITE METADATA & SEO ──────────────────── */}
      {subView === 'metadata' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveMetadata}
            className="xl:col-span-7 neu-admin-raised rounded-[26px] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <Globe className="h-4 w-4 text-sky-300" />
                Site metadata &amp; search indexing
              </h3>
              <span className="text-[11px] text-white/45">Applies live &amp; syncs</span>
            </div>

            <label className="block space-y-1.5">
              <span className="flex items-center justify-between text-xs font-medium text-white/65">
                <span>SEO page title</span>
                <span
                  className={`font-mono tabular-nums ${
                    titleOptimal ? 'text-emerald-300' : 'text-amber-300'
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

            <label className="block space-y-1.5">
              <span className="flex items-center justify-between text-xs font-medium text-white/65">
                <span>Meta description</span>
                <span
                  className={`font-mono tabular-nums ${
                    descOptimal ? 'text-emerald-300' : 'text-amber-300'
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">Canonical URL</span>
                <input
                  type="url"
                  value={branding.canonicalUrl}
                  onChange={(e) => setBranding({ ...branding, canonicalUrl: e.target.value })}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">Social card image URL</span>
                <input
                  type="text"
                  value={branding.ogImageUrl}
                  onChange={(e) => setBranding({ ...branding, ogImageUrl: e.target.value })}
                  placeholder="/og-cover.jpg"
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>
            </div>

            <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white">Allow search engine indexing</p>
                <p className="text-[11px] text-white/45">
                  Toggles <span className="font-mono">index, follow</span> vs <span className="font-mono">noindex</span>
                </p>
              </div>
              <input
                type="checkbox"
                checked={branding.robotsIndex}
                onChange={(e) => setBranding({ ...branding, robotsIndex: e.target.checked })}
                className="h-4 w-4 accent-[#2563EB]"
              />
            </label>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingSettings}
                className="neu-admin-btn-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingSettings ? 'Saving…' : 'Save Metadata'}</span>
              </button>
            </div>
          </form>

          <div className="xl:col-span-5 space-y-4">
            <div className="neu-admin-raised rounded-[26px] p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-white">
                  Live link &amp; meta previews
                </h3>
                <button
                  type="button"
                  onClick={handleCopyMetaTags}
                  className="neu-admin-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white/85 hover:text-white"
                >
                  {copiedMetaTags ? (
                    <Check className="h-3 w-3 text-emerald-300" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copiedMetaTags ? 'Copied' : 'Copy Tags'}</span>
                </button>
              </div>

              {/* Platform preview switcher */}
              <div className="neu-admin-inset-sm flex items-center gap-1 rounded-full p-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'google', label: 'Google', Icon: Search },
                    { id: 'whatsapp', label: 'WhatsApp', Icon: MessageCircle },
                    { id: 'twitter', label: 'X / Twitter', Icon: Share2 },
                    { id: 'linkedin', label: 'LinkedIn', Icon: Link2 },
                  ] as const
                ).map((p) => {
                  const active = previewPlatform === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPreviewPlatform(p.id)}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-[#111116] shadow-sm'
                          : 'text-white/55 hover:text-white'
                      }`}
                    >
                      <p.Icon className="h-3 w-3" aria-hidden="true" />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Google Search Preview */}
              {previewPlatform === 'google' && (
                <div className="neu-admin-inset rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-white border border-white/10">
                      <img
                        src="/icon.svg"
                        alt=""
                        className="h-4 w-4"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <p className="text-[12px] font-medium text-white/90 truncate">
                        {branding.brandName || 'PraiseTechzw'}
                      </p>
                      <p className="text-[11px] text-white/45 font-mono truncate">
                        {previewCanonical}
                      </p>
                    </div>
                  </div>
                  <p className="text-[15px] font-medium text-[#8AB4F8] leading-snug line-clamp-1">
                    {previewTitle}
                  </p>
                  <p className="text-[12px] text-[#BDC1C6] leading-relaxed line-clamp-2">
                    {previewDesc}
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 border-t border-white/[0.06]">
                    {[
                      { label: 'About Praise Masunga', note: 'Bio, roles & Chinhoyi ZW' },
                      { label: 'Projects', note: 'Apps, games & web builds' },
                      { label: 'CV / Resume', note: 'Skills & experience' },
                      { label: 'Changelog', note: 'Latest releases & log' },
                    ].map((link) => (
                      <div key={link.label} className="min-w-0">
                        <p className="text-[11.5px] font-medium text-[#8AB4F8] truncate">
                          {link.label}
                        </p>
                        <p className="text-[10px] text-white/45 truncate">{link.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* WhatsApp / Messaging Link Preview */}
              {previewPlatform === 'whatsapp' && (
                <div className="neu-admin-inset rounded-2xl p-4 bg-[#0B141A]/70">
                  <div className="max-w-[340px] ml-auto rounded-2xl rounded-tr-sm bg-[#005C4B]/90 p-1.5 shadow-lg space-y-1.5">
                    <div className="overflow-hidden rounded-xl bg-[#025144]">
                      <img
                        src={safeOgImage}
                        alt="WhatsApp link preview"
                        className="aspect-[1.91/1] w-full object-cover"
                      />
                      <div className="px-3 py-2 space-y-0.5">
                        <p className="text-[12px] font-semibold text-white line-clamp-2 leading-snug">
                          {previewTitle}
                        </p>
                        <p className="text-[11px] text-white/75 line-clamp-2 leading-snug">
                          {previewDesc}
                        </p>
                        <p className="text-[10px] text-white/55 font-mono truncate pt-0.5">
                          {previewHost}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-end justify-between gap-3 px-1.5 pb-0.5">
                      <span className="text-[11px] text-[#99E2D0] underline truncate">
                        {previewCanonical}
                      </span>
                      <span className="text-[9.5px] text-white/55 shrink-0 tabular-nums">12:04</span>
                    </div>
                  </div>
                </div>
              )}

              {/* X / Twitter summary_large_image Card */}
              {previewPlatform === 'twitter' && (
                <div className="neu-admin-inset rounded-2xl p-4 space-y-2">
                  <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0F1419]">
                    <div className="relative">
                      <img
                        src={safeOgImage}
                        alt="X Twitter card preview"
                        className="aspect-[1.91/1] w-full object-cover"
                      />
                      <span className="absolute bottom-2 left-2 rounded-md bg-black/75 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-sm max-w-[85%] truncate">
                        {previewTitle}
                      </span>
                    </div>
                    <div className="px-3 py-2 border-t border-white/10">
                      <p className="text-[11px] text-white/55 truncate">
                        From {previewHost} · {branding.twitterHandle || '@praisetech_zw'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* LinkedIn / Facebook OpenGraph Card */}
              {previewPlatform === 'linkedin' && (
                <div className="neu-admin-inset rounded-2xl p-4">
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-[#1B1F23]">
                    <img
                      src={safeOgImage}
                      alt="LinkedIn share card preview"
                      className="aspect-[1.91/1] w-full object-cover"
                    />
                    <div className="px-3.5 py-2.5 bg-[#23282D] space-y-0.5">
                      <p className="text-[12.5px] font-semibold text-white line-clamp-2 leading-snug">
                        {previewTitle}
                      </p>
                      <p className="text-[11px] text-white/55 truncate">
                        {previewHost}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Search Readiness for "Praise Masunga" */}
              <div className="pt-1 border-t border-white/[0.06] space-y-2">
                <p className="text-[11px] font-medium text-white/55">
                  Search readiness for <span className="text-white/90 font-semibold">“Praise Masunga”</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {searchChecks.map((check) => (
                    <span
                      key={check.label}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium ${
                        check.ok
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-200'
                      }`}
                    >
                      {check.ok ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <AlertCircle className="h-3 w-3" />
                      )}
                      {check.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="neu-admin-raised rounded-[26px] p-5 space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-white">Crawler files</h3>
              <div className="grid grid-cols-2 gap-2">
                {CRAWLER_FILES.map((file) => {
                  const ok = crawlerStatus[file.path] !== false;
                  return (
                    <a
                      key={file.path}
                      href={file.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="neu-admin-inset-sm flex items-center justify-between rounded-xl px-3 py-2 text-[11px] hover:bg-white/[0.04]"
                    >
                      <span className="font-mono text-white/85 truncate">{file.label}</span>
                      <span
                        className={`text-[10px] font-semibold shrink-0 ml-1 ${
                          crawlerStatus[file.path] === undefined
                            ? 'text-white/40'
                            : ok
                              ? 'text-emerald-300'
                              : 'text-amber-300'
                        }`}
                      >
                        {crawlerStatus[file.path] === undefined ? '…' : ok ? 'OK' : '404'}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────── 3. BRANDING & IDENTITY ──────────────────── */}
      {subView === 'branding' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveBranding}
            className="xl:col-span-8 neu-admin-raised rounded-[26px] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <Palette className="h-4 w-4 text-violet-300" />
                Brand identity &amp; social profiles
              </h3>
              <span className="text-[11px] text-white/45">Live studio branding</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">Brand name</span>
                <input
                  type="text"
                  value={branding.brandName}
                  onChange={(e) => setBranding({ ...branding, brandName: e.target.value })}
                  maxLength={60}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">Studio location</span>
                <input
                  type="text"
                  value={branding.location}
                  onChange={(e) => setBranding({ ...branding, location: e.target.value })}
                  maxLength={80}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-white/65">Brand tagline</span>
                <input
                  type="text"
                  value={branding.tagline}
                  onChange={(e) => setBranding({ ...branding, tagline: e.target.value })}
                  maxLength={180}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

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

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">GitHub username</span>
                <input
                  type="text"
                  value={siteDraft.githubUsername}
                  onChange={(e) => setSiteDraft({ ...siteDraft, githubUsername: e.target.value })}
                  maxLength={60}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65">X / Twitter handle</span>
                <input
                  type="text"
                  value={branding.twitterHandle}
                  onChange={(e) => setBranding({ ...branding, twitterHandle: e.target.value })}
                  maxLength={40}
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65 inline-flex items-center gap-1">
                  <Link2 className="h-3 w-3" /> LinkedIn URL
                </span>
                <input
                  type="url"
                  value={branding.linkedinUrl}
                  onChange={(e) => setBranding({ ...branding, linkedinUrl: e.target.value })}
                  placeholder="https://linkedin.com/in/..."
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/65 inline-flex items-center gap-1">
                  <Link2 className="h-3 w-3" /> WhatsApp / Direct link
                </span>
                <input
                  type="url"
                  value={branding.whatsappUrl}
                  onChange={(e) => setBranding({ ...branding, whatsappUrl: e.target.value })}
                  placeholder="https://wa.me/..."
                  className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>
            </div>

            <div className="space-y-2 pt-1">
              <span className="text-xs font-medium text-white/65 block">Brand accent color</span>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((swatch) => {
                  const active = branding.accentHex.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setBranding({ ...branding, accentHex: swatch.hex })}
                      title={swatch.label}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
                        active
                          ? 'bg-white text-[#111116] shadow-md'
                          : 'neu-admin-inset-sm text-white/75 hover:text-white'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-white/20"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span>{swatch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white">Accepting new projects</p>
                <p className="text-[11px] text-white/45">
                  Green vs amber availability indicator on public site
                </p>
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

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingSettings}
                className="neu-admin-btn-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingSettings ? 'Saving…' : 'Save Branding & Identity'}</span>
              </button>
            </div>
          </form>

          <div className="xl:col-span-4 space-y-4">
            <div className="neu-admin-raised rounded-[26px] p-6 space-y-3">
              <h3 className="font-display text-sm font-semibold text-white">Live brand preview</h3>
              <div className="neu-admin-inset rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-8 w-8 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow-lg"
                    style={{ backgroundColor: branding.accentHex }}
                  >
                    {(branding.brandName || 'PT').slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-white truncate">
                      {branding.brandName || 'PraiseTechzw'}
                    </p>
                    <p className="text-[10px] text-white/50 truncate">{branding.location}</p>
                  </div>
                </div>
                <p className="text-xs text-white/65 leading-relaxed">{branding.tagline}</p>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-white/85">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      siteDraft.acceptingProjects ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  <span>{siteDraft.availabilityText}</span>
                </div>
              </div>
            </div>

            <div className="neu-admin-raised rounded-[26px] p-6 space-y-3">
              <h3 className="font-display text-sm font-semibold text-white">
                Default public theme
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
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
          </div>
        </div>
      )}

      {/* ──────────────────── 4. ANALYTICS & DASHBOARD PREFERENCES ──────────────────── */}
      {subView === 'dashboard' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 space-y-5">
            {/* Analytics & Privacy Controls */}
            <div className="neu-admin-raised rounded-[26px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-emerald-400" />
                  Analytics &amp; privacy controls
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateTab('traffic')}
                  className="text-[11px] font-semibold text-[#7AA2FF] hover:underline inline-flex items-center gap-1"
                >
                  View Traffic <ExternalLink className="h-3 w-3" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-white">Visitor analytics</p>
                    <p className="text-[11px] text-white/45">Synced to Firestore</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={siteDraft.analyticsEnabled}
                    onChange={(e) => {
                      const next = { ...siteDraft, analyticsEnabled: e.target.checked };
                      setSiteDraft(next);
                      void onSaveSiteSettings(next);
                    }}
                    className="h-4 w-4 accent-[#2563EB]"
                  />
                </label>

                <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-white">Track outbound clicks</p>
                    <p className="text-[11px] text-white/45">Downloads &amp; external links</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={branding.trackOutboundClicks}
                    onChange={(e) => {
                      const next = { ...branding, trackOutboundClicks: e.target.checked };
                      setBranding(next);
                      saveBrandingPreferences(next);
                      onNotify('Outbound click preference updated', 'info');
                    }}
                    className="h-4 w-4 accent-[#2563EB]"
                  />
                </label>
              </div>

              <div className="neu-admin-inset rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-white">
                    Cookie consent status:{' '}
                    <span className={consentGranted ? 'text-emerald-300' : 'text-amber-300'}>
                      {consentGranted ? 'Analytics Allowed' : 'Essential Only'}
                    </span>
                  </p>
                  <p className="text-[11px] text-white/45 mt-0.5">
                    Reset consent in this browser to preview the first-visit privacy banner.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetConsent}
                  className="neu-admin-btn h-8 rounded-full px-3.5 text-[11px] font-semibold text-white/80 hover:text-white"
                >
                  Reset Consent
                </button>
              </div>
            </div>

            {/* Admin Console Preferences */}
            <div className="neu-admin-raised rounded-[26px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4 text-violet-300" />
                  Dashboard preferences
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="neu-admin-inset-sm flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="h-4 w-4 text-sky-300 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-white">UI sound effects</p>
                      <p className="text-[11px] text-white/45">Click &amp; chime feedback</p>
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
                      <p className="text-[11px] text-white/45">Brief &amp; feedback alerts</p>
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
                    <p className="text-[11px] text-white/45">Tighter admin spacing</p>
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
                    <p className="text-[11px] text-white/45">Quick phone navigation</p>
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
          </div>

          <div className="xl:col-span-5 space-y-4">
            <div className="neu-admin-raised rounded-[26px] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Backups &amp; maintenance
              </h3>
              <p className="text-xs text-white/55 leading-relaxed">
                Export your entire admin console snapshot, force a fresh sync across all feeds, or clear cached browser snapshots.
              </p>
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={onExportSnapshot}
                  className="neu-admin-btn flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold text-white hover:text-[#93C5FD]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Full Dashboard Backup (JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={onRefreshAll}
                  className="neu-admin-btn flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold text-white/85 hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Force Sync All Feeds</span>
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
              <h3 className="font-display text-sm font-semibold text-white">Connected managers</h3>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['github', 'GitHub Control'],
                    ['seo', 'SEO Console'],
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
    </div>
  );
};
