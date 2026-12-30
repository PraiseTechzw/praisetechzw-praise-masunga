import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, animate } from 'framer-motion';
import {
  Search,
  ArrowUpRight,
  LogOut,
  Plus,
  RefreshCw,
  Download,
  Upload,
  Trash2,
  Edit3,
  Globe,
  Github,
  Mail,
  X,
  ShieldCheck,
  BarChart3,
  Layers,
  Inbox,
  Activity as ActivityIcon,
  FolderPlus,
  ArrowLeft,
  Info,
  Star,
  Settings2,
  Eye,
  Copy,
  Check,
  ExternalLink,
  FileText,
  MessageSquare,
  WifiOff,
  Phone,
  Rocket,
  CloudUpload,
  FolderKanban,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { PROJECTS, ProjectItem, TECHNOLOGIES } from '../data/portfolio';
import { useFirebase } from '../contexts/FirebaseContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  ActivityLogRecord,
  BriefPriority,
  BriefStatus,
  CloudProjectBrief,
  DEFAULT_SITE_SETTINGS,
  FeedbackCategory,
  FeedbackStatus,
  ManagedProjectRecord,
  SiteSettings,
  TrafficEventRecord,
  UpsertProjectInput,
  UserFeedbackRecord,
  deleteBriefRecord,
  deleteFeedbackRecord,
  deleteManagedProject,
  fetchActivityLogs,
  fetchBriefs,
  fetchCvConfig,
  fetchManagedProjects,
  fetchSiteSettings,
  fetchTrafficEvents,
  fetchUserFeedback,
  flushOfflineOutbox,
  logAdminActivity,
  saveCvConfig,
  saveManagedProject,
  saveSiteSettings,
  submitProjectBriefToFirestore,
  subscribeActivityLogs,
  subscribeBriefs,
  subscribeUserFeedback,
  updateBriefAdminFields,
  updateFeedbackAdminFields,
} from '../lib/adminData';
import { CvConfig, DEFAULT_CV_CONFIG } from '../data/cv';
import { GitHubRepo, GitHubSnapshot, fetchGitHubSnapshot } from '../lib/github';
import { OUTBOX_EVENT, formatCacheAge, getOfflineQueue, readCache } from '../lib/offlineCache';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useToast } from './FeedbackToast';
import { PWAInstallButton } from './PWAInstallButton';
import { TrafficPanel } from './admin/TrafficPanel';
import { GitHubPanel } from './admin/GitHubPanel';
import { SeoSettingsPanel } from './admin/SeoSettingsPanel';
import { CvEditorPanel } from './admin/CvEditorPanel';
import { FeedbackPanel } from './admin/FeedbackPanel';
import { ProjectWorkspacePanel } from './admin/ProjectWorkspacePanel';
import {
  WorkspaceProject,
  WorkspaceTask,
  subscribeWorkspaceProjects,
  subscribeWorkspaceTasks,
} from '../lib/workspaceData';
import {
  ChangelogEntry,
  WorkspaceSprint,
  subscribeChangelogEntries,
  subscribeWorkspaceSprints,
} from '../lib/projectOsExtras';
import { CommandPalette, type CommandItem } from './CommandPalette';
import { AdminMobileBottomBar } from './admin/AdminMobileBottomBar';
import { AdminAuthGate, AdminAuthLoading } from './admin/AdminAuthGate';
import {
  AdminActivitySettingsPanel,
  type DashboardPreferences,
  readDashboardPreferences,
  saveDashboardPreferences,
} from './admin/AdminActivitySettingsPanel';
import { BrandMark } from './BrandMark';
import { playChime, playClose, playOpen, playPop, playPress, playTick, setSoundEnabled } from '../utils/sound';

type AdminTab =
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
type TimeRange = '12m' | '30d' | '7d';

const LOCAL_BRIEFS_KEY = 'praisetechzw-project-briefs';

const STATUS_META: Record<
  BriefStatus,
  { label: string; dotColor: string; pillClass: string }
> = {
  new: {
    label: 'New',
    dotColor: '#E6327C',
    pillClass: 'bg-white text-[#111116]',
  },
  reviewing: {
    label: 'Reviewing',
    dotColor: '#4F6BFF',
    pillClass: 'bg-[#3B6BFF] text-white',
  },
  in_progress: {
    label: 'In Progress',
    dotColor: '#22C55E',
    pillClass: 'bg-[#22C55E] text-[#082012]',
  },
  completed: {
    label: 'Completed',
    dotColor: '#A855F7',
    pillClass: 'bg-[#6D28D9] text-white',
  },
  archived: {
    label: 'Archived',
    dotColor: '#71717A',
    pillClass: 'bg-[#2E2E3A] text-white/75',
  },
};

const HATCH_BG: React.CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(-45deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 8px)',
  backgroundColor: '#2A2A35',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatRelative(ms: number): string {
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ms).toLocaleDateString();
}

const AnimatedNumber: React.FC<{ value: number }> = ({ value }) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    if (from === value) return;
    prevRef.current = value;
    const controls = animate(from, value, {
      duration: 0.45,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [value]);

  return <>{display}</>;
};

const PANEL_EASE = [0.16, 1, 0.3, 1] as const;

const buildWhatsAppUrl = (phone: string, briefCode: string) => {
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return null;
  const msg = encodeURIComponent(`Hi! Following up on your PraiseTechzw project brief ${briefCode}.`);
  return `https://wa.me/${digits}?text=${msg}`;
};

interface AdminDashboardProps {
  onExit: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onExit }) => {
  const {
    user,
    authReady,
    isAdmin,
    adminChecking,
    authError,
    authErrorCode,
    signInWithGoogle,
    signOutUser,
    clearAuthError,
  } = useFirebase();

  const [dashboardPrefs, setDashboardPrefs] = useState<DashboardPreferences>(() =>
    readDashboardPreferences()
  );
  const [tab, setTab] = useState<AdminTab>(() => readDashboardPreferences().defaultTab);
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchBar, setShowSearchBar] = useState(false);

  const [briefs, setBriefs] = useState<CloudProjectBrief[]>([]);
  const [feedbackItems, setFeedbackItems] = useState<UserFeedbackRecord[]>([]);
  const [managedProjects, setManagedProjects] = useState<ManagedProjectRecord[]>([]);
  const [workspaceProjects, setWorkspaceProjects] = useState<WorkspaceProject[]>([]);
  const [workspaceTasks, setWorkspaceTasks] = useState<WorkspaceTask[]>([]);
  const [workspaceSprints, setWorkspaceSprints] = useState<WorkspaceSprint[]>([]);
  const [changelogEntries, setChangelogEntries] = useState<ChangelogEntry[]>([]);
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [logs, setLogs] = useState<ActivityLogRecord[]>([]);
  const [logsLive, setLogsLive] = useState(false);
  const [trafficEvents, setTrafficEvents] = useState<TrafficEventRecord[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);
  const [cvConfig, setCvConfig] = useState<CvConfig>(DEFAULT_CV_CONFIG);
  const [savingCv, setSavingCv] = useState(false);
  const { isOnline } = useOnlineStatus();
  const { showToast } = useToast();
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(
    () => readCache('admin:briefs')?.savedAtMs ?? null
  );
  const [queuedCount, setQueuedCount] = useState<number>(() => getOfflineQueue().length);
  const seenBriefIdsRef = useRef<Set<string> | null>(null);
  const seenFeedbackIdsRef = useRef<Set<string> | null>(null);

  // Live GitHub state
  const [ghSnapshot, setGhSnapshot] = useState<GitHubSnapshot | null>(null);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [syncingLocal, setSyncingLocal] = useState(false);
  const [syncingOutbox, setSyncingOutbox] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Brief filter & drawer state
  const [briefSort, setBriefSort] = useState<'newest' | 'oldest'>('newest');
  const [briefFilter, setBriefFilter] = useState<'all' | BriefStatus>('all');
  const [activeBrief, setActiveBrief] = useState<CloudProjectBrief | null>(null);
  const [draftStatus, setDraftStatus] = useState<BriefStatus>('new');
  const [draftPriority, setDraftPriority] = useState<BriefPriority>('normal');
  const [draftNotes, setDraftNotes] = useState('');
  const [savingBrief, setSavingBrief] = useState(false);

  // Portfolio project modal state
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ManagedProjectRecord | null>(null);
  const [projForm, setProjForm] = useState<UpsertProjectInput>({
    name: '',
    subtitle: '',
    category: 'Web',
    group: 'platform',
    status: 'In Progress',
    year: '2026',
    summary: '',
    stack: ['React', 'TypeScript'],
    liveUrl: '',
    repoUrl: '',
    published: true,
    featured: false,
  });
  const [stackInput, setStackInput] = useState('React, TypeScript');
  const [savingProject, setSavingProject] = useState(false);

  const notify = useCallback(
    (msg: string, tone: 'success' | 'info' | 'warning' | 'error' = 'success') => {
      if (!dashboardPrefs.notificationsEnabled && tone !== 'error') return;
      showToast({ title: msg, tone });
    },
    [showToast, dashboardPrefs.notificationsEnabled]
  );

  const handleUpdateDashboardPrefs = useCallback(
    (next: DashboardPreferences) => {
      setDashboardPrefs(next);
      saveDashboardPreferences(next);
      showToast({ title: 'Dashboard settings updated', tone: 'info' });
    },
    [showToast]
  );

  useEffect(() => {
    setSoundEnabled(dashboardPrefs.soundEnabled);
  }, [dashboardPrefs.soundEnabled]);

  const loadGitHub = useCallback(async (overrideUser?: string, force = false, includeForks = false) => {
    const target = (overrideUser ?? siteSettings.githubUsername ?? 'PraiseTechzw').trim();
    if (!target) return;
    setGhLoading(true);
    setGhError(null);
    try {
      const snap = await fetchGitHubSnapshot(target, force, includeForks);
      setGhSnapshot(snap);
    } catch (err) {
      setGhError(err instanceof Error ? err.message : 'Unable to fetch GitHub data.');
    } finally {
      setGhLoading(false);
    }
  }, [siteSettings.githubUsername]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      const [b, fb, p, l, t, s, cv] = await Promise.all([
        fetchBriefs(),
        fetchUserFeedback(),
        fetchManagedProjects(),
        fetchActivityLogs(),
        fetchTrafficEvents(),
        fetchSiteSettings(),
        fetchCvConfig(),
      ]);
      setBriefs(b);
      setFeedbackItems(fb);
      setManagedProjects(p);
      setLogs(l);
      setTrafficEvents(t);
      setSiteSettings(s);
      setCvConfig(cv);
      setLastSyncedAt(readCache('admin:briefs')?.savedAtMs ?? Date.now());
      void loadGitHub(s.githubUsername, false);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to load Firestore dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin, loadGitHub]);

  const handleUpdateFeedback = useCallback(
    async (
      id: string,
      category: FeedbackCategory,
      patch: { status: FeedbackStatus; adminNotes: string }
    ) => {
      try {
        await updateFeedbackAdminFields(id, category, patch);
        setFeedbackItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, status: patch.status, adminNotes: patch.adminNotes, updatedAtMs: Date.now() }
              : item
          )
        );
        showToast({ title: 'Feedback updated', description: `Marked as ${patch.status}.`, tone: 'success' });
      } catch (err) {
        showToast({
          title: 'Could not update feedback',
          description: err instanceof Error ? err.message : 'Try again when back online.',
          tone: 'error',
        });
      }
    },
    [showToast]
  );

  const handleDeleteFeedback = useCallback(
    async (id: string, category: FeedbackCategory) => {
      try {
        await deleteFeedbackRecord(id, category);
        setFeedbackItems((prev) => prev.filter((item) => item.id !== id));
        showToast({ title: 'Feedback removed', tone: 'info' });
      } catch (err) {
        showToast({
          title: 'Could not delete feedback',
          description: err instanceof Error ? err.message : 'Try again when back online.',
          tone: 'error',
        });
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAll();
    }
  }, [authReady, isAdmin, loadAll]);

  useEffect(() => {
    if (!authReady || !isAdmin || !dashboardPrefs.autoRefreshMinutes) return;
    const id = window.setInterval(() => {
      void loadAll();
    }, dashboardPrefs.autoRefreshMinutes * 60 * 1000);
    return () => window.clearInterval(id);
  }, [authReady, isAdmin, dashboardPrefs.autoRefreshMinutes, loadAll]);

  // Real-time Firestore sync for incoming project briefs & user feedback
  useEffect(() => {
    if (!authReady || !isAdmin) return;
    seenBriefIdsRef.current = null;
    seenFeedbackIdsRef.current = null;

    const unsubBriefs = subscribeBriefs((items, fromCache) => {
      if (seenBriefIdsRef.current && !fromCache) {
        const added = items.filter((b) => !seenBriefIdsRef.current?.has(b.id));
        if (added.length > 0) {
          const newest = added[0];
          playChime();
          showToast(
            {
              title: added.length === 1 ? `New brief: ${newest.briefCode}` : `${added.length} new briefs arrived`,
              description: `${newest.clientName} · ${newest.projectType}`,
              tone: 'success',
              action: {
                label: 'Inspect brief',
                onClick: () => {
                  setTab('briefs');
                  setActiveBrief(newest);
                  setDraftStatus(newest.status);
                  setDraftPriority(newest.priority);
                  setDraftNotes(newest.adminNotes);
                },
              },
            },
            6500
          );
        }
      }
      seenBriefIdsRef.current = new Set(items.map((b) => b.id));
      setBriefs(items);
      if (!fromCache) setLastSyncedAt(Date.now());
    });

    const unsubFeedback = subscribeUserFeedback((items, fromCache) => {
      if (seenFeedbackIdsRef.current && !fromCache) {
        const added = items.filter((f) => !seenFeedbackIdsRef.current?.has(f.id));
        if (added.length > 0) {
          showToast(
            {
              title: added.length === 1 ? 'New user feedback' : `${added.length} new feedback notes`,
              description: added[0].message.slice(0, 72),
              tone: 'info',
              action: {
                label: 'Open inbox',
                onClick: () => setTab('feedback'),
              },
            },
            6000
          );
        }
      }
      seenFeedbackIdsRef.current = new Set(items.map((f) => f.id));
      setFeedbackItems(items);
    });

    const unsubWsProjects = subscribeWorkspaceProjects((items) => {
      setWorkspaceProjects(items);
    });
    const unsubWsTasks = subscribeWorkspaceTasks((items) => {
      setWorkspaceTasks(items);
    });
    const unsubWsSprints = subscribeWorkspaceSprints((items) => {
      setWorkspaceSprints(items);
    });
    const unsubChangelog = subscribeChangelogEntries((items) => {
      setChangelogEntries(items);
    });
    const unsubLogs = subscribeActivityLogs((items, fromCache) => {
      setLogs(items);
      setLogsLive(!fromCache);
    });

    return () => {
      unsubBriefs();
      unsubFeedback();
      unsubWsProjects();
      unsubWsTasks();
      unsubWsSprints();
      unsubChangelog();
      unsubLogs();
    };
  }, [authReady, isAdmin, showToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const syncQueue = () => setQueuedCount(getOfflineQueue().length);
    window.addEventListener(OUTBOX_EVENT, syncQueue);
    window.addEventListener('storage', syncQueue);
    return () => {
      window.removeEventListener(OUTBOX_EVENT, syncQueue);
      window.removeEventListener('storage', syncQueue);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveBrief(null);
        setProjectModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Open brief inspector drawer
  const openBriefDrawer = (brief: CloudProjectBrief) => {
    playOpen();
    setActiveBrief(brief);
    setDraftStatus(brief.status);
    setDraftPriority(brief.priority);
    setDraftNotes(brief.adminNotes);
  };

  const handleSaveBrief = async () => {
    if (!activeBrief) return;
    setSavingBrief(true);
    try {
      await updateBriefAdminFields(activeBrief.id, activeBrief.briefCode, {
        status: draftStatus,
        priority: draftPriority,
        adminNotes: draftNotes,
      });
      playChime();
      notify(`Updated ${activeBrief.briefCode}`);
      setActiveBrief(null);
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not update brief.');
    } finally {
      setSavingBrief(false);
    }
  };

  const handleDeleteBrief = async (brief: CloudProjectBrief) => {
    try {
      await deleteBriefRecord(brief.id, brief.briefCode);
      playTick();
      notify(`Deleted ${brief.briefCode}`, 'info');
      if (activeBrief?.id === brief.id) setActiveBrief(null);
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not delete brief.');
    }
  };

  const openProjectEditor = (project?: ManagedProjectRecord) => {
    playOpen();
    if (project) {
      setEditingProject(project);
      setProjForm({
        name: project.name,
        subtitle: project.subtitle,
        category: project.category,
        group: project.group,
        status: project.status,
        year: project.year,
        summary: project.summary,
        stack: project.stack,
        liveUrl: project.liveUrl,
        repoUrl: project.repoUrl ?? '',
        published: project.published,
        featured: project.featured,
      });
      setStackInput(project.stack.join(', '));
    } else {
      setEditingProject(null);
      setProjForm({
        name: '',
        subtitle: '',
        category: 'Web',
        group: 'platform',
        status: 'In Progress',
        year: '2026',
        summary: '',
        stack: ['React', 'TypeScript'],
        liveUrl: '',
        repoUrl: '',
        published: true,
        featured: false,
      });
      setStackInput('React, TypeScript');
    }
    setProjectModalOpen(true);
  };

  const handleCloneBuiltIn = (builtIn: ProjectItem) => {
    playOpen();
    setEditingProject(null);
    const validStatus: UpsertProjectInput['status'] =
      builtIn.status === 'Live' ||
      builtIn.status === 'Beta' ||
      builtIn.status === 'In Progress' ||
      builtIn.status === 'Demo' ||
      builtIn.status === 'Release'
        ? builtIn.status
        : 'Live';
    setProjForm({
      name: builtIn.name,
      subtitle: builtIn.subtitle,
      category: builtIn.category,
      group: builtIn.group,
      status: validStatus,
      year: builtIn.year,
      summary: builtIn.summary,
      stack: builtIn.stack,
      liveUrl: builtIn.liveUrl ?? '',
      repoUrl: builtIn.repoUrl ?? '',
      published: true,
      featured: builtIn.featured,
    });
    setStackInput(builtIn.stack.join(', '));
    setProjectModalOpen(true);
  };

  const handleImportGitHubRepo = (repo: GitHubRepo) => {
    const existing = managedProjects.find(
      (p) => p.repoUrl && p.repoUrl.toLowerCase() === repo.html_url.toLowerCase()
    );
    if (existing) {
      openProjectEditor(existing);
      return;
    }
    playOpen();
    setEditingProject(null);
    const guessCategory: UpsertProjectInput['category'] =
      repo.language === 'Kotlin' || repo.language === 'Dart' ? 'Apps' : 'Web';
    const stackGuess = [
      repo.language,
      ...repo.topics.slice(0, 4).map((t) => t.replace(/-/g, ' ')),
    ].filter((s): s is string => Boolean(s));
    setProjForm({
      name: repo.name
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase()),
      subtitle: repo.language ? `${repo.language} Repository` : 'Open Source Build',
      category: guessCategory,
      group: guessCategory === 'Apps' ? 'product' : 'platform',
      status: repo.archived ? 'Release' : 'Live',
      year: String(new Date(repo.pushed_at || Date.now()).getFullYear()),
      summary:
        repo.description?.slice(0, 580) ||
        `Open-source project built by ${siteSettings.githubUsername} and imported from GitHub.`,
      stack: stackGuess.length > 0 ? stackGuess : ['TypeScript'],
      liveUrl: repo.homepage?.startsWith('http') ? repo.homepage : '',
      repoUrl: repo.html_url,
      published: true,
      featured: repo.stargazers_count >= 1,
    });
    setStackInput((stackGuess.length > 0 ? stackGuess : ['TypeScript']).join(', '));
    setProjectModalOpen(true);
    void logAdminActivity('Opened GitHub import', repo.name, 'github');
  };

  const handleConvertBriefToProject = (brief: CloudProjectBrief) => {
    playOpen();
    setEditingProject(null);
    const lowerType = brief.projectType.toLowerCase();
    const guessCategory: UpsertProjectInput['category'] =
      lowerType.includes('mobile') || lowerType.includes('app')
        ? 'Apps'
        : lowerType.includes('ai')
          ? 'AI'
          : lowerType.includes('game')
            ? 'Games'
            : 'Web';
    const guessedStack = brief.features.slice(0, 6);
    setProjForm({
      name: brief.organization?.trim() || `${brief.projectType.split('/')[0].trim()} Build`,
      subtitle: `${brief.projectType} · ${brief.briefCode}`,
      category: guessCategory,
      group: guessCategory === 'Apps' ? 'product' : 'platform',
      status: 'In Progress',
      year: String(new Date().getFullYear()),
      summary: (brief.summary || `Custom ${brief.projectType.toLowerCase()} commissioned by ${brief.clientName}.`).slice(0, 580),
      stack: guessedStack.length > 0 ? guessedStack : ['React', 'TypeScript'],
      liveUrl: '',
      repoUrl: '',
      published: false,
      featured: false,
    });
    setStackInput((guessedStack.length > 0 ? guessedStack : ['React', 'TypeScript']).join(', '));
    setActiveBrief(null);
    setProjectModalOpen(true);
    notify(`Drafted project from ${brief.briefCode}`, 'info');
  };

  const handleFlushOutboxNow = async () => {
    if (syncingOutbox) return;
    setSyncingOutbox(true);
    try {
      const { synced, remaining } = await flushOfflineOutbox();
      setQueuedCount(remaining);
      if (synced > 0) {
        playChime();
        notify(`Synced ${synced} queued submission${synced === 1 ? '' : 's'}`);
        await loadAll();
      } else if (remaining > 0) {
        notify(`${remaining} item${remaining === 1 ? '' : 's'} still waiting for connection`, 'warning');
      } else {
        notify('Offline queue is empty', 'info');
      }
    } finally {
      setSyncingOutbox(false);
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projForm.name.trim() || !projForm.subtitle.trim() || !projForm.summary.trim()) {
      setErrorBanner('Name, subtitle, and summary are required.');
      return;
    }
    setSavingProject(true);
    try {
      const stack = stackInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);
      await saveManagedProject({ ...projForm, stack }, editingProject?.id);
      playChime();
      notify(editingProject ? 'Project updated live' : 'Project published live');
      setProjectModalOpen(false);
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not save project.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (project: ManagedProjectRecord) => {
    try {
      await deleteManagedProject(project.id, project.name);
      playTick();
      notify(`Deleted ${project.name}`, 'info');
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not delete project.');
    }
  };

  const handleToggleProjectPublish = async (project: ManagedProjectRecord) => {
    try {
      await saveManagedProject(
        {
          name: project.name,
          subtitle: project.subtitle,
          category: project.category,
          group: project.group,
          status: project.status,
          year: project.year,
          summary: project.summary,
          stack: project.stack,
          liveUrl: project.liveUrl,
          repoUrl: project.repoUrl,
          published: !project.published,
          featured: project.featured,
        },
        project.id
      );
      playPop();
      notify(project.published ? 'Moved to draft' : 'Published live');
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not update project visibility.');
    }
  };

  const handleSaveSettings = async (next: SiteSettings) => {
    setSavingSettings(true);
    try {
      await saveSiteSettings(next);
      setSiteSettings(next);
      playChime();
      notify('Live portfolio settings saved');
      if (next.githubUsername !== siteSettings.githubUsername) {
        void loadGitHub(next.githubUsername, true);
      }
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveCv = async (next: CvConfig) => {
    setSavingCv(true);
    try {
      await saveCvConfig(next);
      setCvConfig(next);
      playChime();
      notify('Live CV saved to Firestore');
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not save CV.');
    } finally {
      setSavingCv(false);
    }
  };

  const handleSyncLocalBriefs = async () => {
    if (syncingLocal) return;
    setSyncingLocal(true);
    try {
      const raw = window.localStorage.getItem(LOCAL_BRIEFS_KEY);
      if (!raw) {
        notify('No local briefs found to sync.', 'info');
        return;
      }
      const parsed = JSON.parse(raw) as Array<{
        id: string;
        projectType: string;
        features: string[];
        timeline: string;
        budget: string;
        referenceProject?: string;
        summary: string;
        name: string;
        email: string;
        organization: string;
        phone: string;
        contactMethod: 'Email' | 'WhatsApp / Phone' | 'Either';
      }>;
      const existingCodes = new Set(briefs.map((b) => b.briefCode));
      const queuedCodes = new Set(
        getOfflineQueue()
          .filter((item) => item.kind === 'brief')
          .map((item) => item.payload.briefCode)
      );
      let synced = 0;
      for (const item of parsed) {
        if (existingCodes.has(item.id) || queuedCodes.has(item.id)) continue;
        await submitProjectBriefToFirestore({
          briefCode: item.id,
          projectType: item.projectType || 'Web Project',
          features: Array.isArray(item.features) ? item.features : [],
          timeline: item.timeline || 'Standard',
          budget: item.budget || "Let's Discuss",
          referenceProject: item.referenceProject,
          summary: item.summary || '',
          clientName: item.name || 'Client',
          clientEmail: item.email || 'client@example.com',
          organization: item.organization || '',
          phone: item.phone || '',
          contactMethod: item.contactMethod || 'Email',
        });
        synced += 1;
      }
      playChime();
      notify(
        synced > 0 ? `Synced ${synced} local brief${synced === 1 ? '' : 's'}` : 'All local briefs already synced',
        synced > 0 ? 'success' : 'info'
      );
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncingLocal(false);
    }
  };

  const handleExportCsv = () => {
    playPop();
    const header = [
      'Brief Code',
      'Client Name',
      'Email',
      'Organization',
      'Type',
      'Timeline',
      'Budget',
      'Status',
      'Priority',
      'Submitted',
    ];
    const rows = briefs.map((b) =>
      [
        b.briefCode,
        b.clientName,
        b.clientEmail,
        b.organization,
        b.projectType,
        b.timeline,
        b.budget,
        b.status,
        b.priority,
        new Date(b.createdAtMs).toISOString(),
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `praisetechzw-briefs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported briefs CSV');
  };

  const copyContactEmail = async () => {
    try {
      await navigator.clipboard.writeText(siteSettings.contactEmail);
    } catch {
      // Ignore restricted clipboard
    }
    setCopiedEmail(true);
    playChime();
    window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  // Derived metrics
  const counts = useMemo(() => {
    const newCount = briefs.filter((b) => b.status === 'new').length;
    const reviewingCount = briefs.filter((b) => b.status === 'reviewing').length;
    const activeCount = briefs.filter((b) => b.status === 'in_progress').length;
    const completedCount = briefs.filter((b) => b.status === 'completed').length;
    const urgentCount = briefs.filter((b) => b.priority === 'urgent' || b.priority === 'high').length;
    const totalPageViews = trafficEvents.filter((e) => e.type === 'page_view').length;
    const totalProjectViews = trafficEvents.filter((e) => e.type === 'project_open').length;
    const liveCloudCount = managedProjects.filter((p) => p.published).length;
    return {
      newCount,
      reviewingCount,
      activeCount,
      completedCount,
      urgentCount,
      totalPageViews,
      totalProjectViews,
      liveCloudCount,
    };
  }, [briefs, trafficEvents, managedProjects]);

  const segments = useMemo(() => {
    const rawTotal =
      counts.totalPageViews +
      briefs.length +
      managedProjects.length +
      (ghSnapshot?.repos.length ?? 0);
    const pct = (n: number) => (rawTotal === 0 ? 0 : Math.round((n / rawTotal) * 100));
    return [
      { label: 'Traffic views', count: counts.totalPageViews, pct: pct(counts.totalPageViews), style: 'pink' as const },
      { label: 'Client briefs', count: briefs.length, pct: pct(briefs.length), style: 'white' as const },
      { label: 'Cloud builds', count: managedProjects.length, pct: pct(managedProjects.length), style: 'slate' as const },
      { label: 'GitHub repos', count: ghSnapshot?.repos.length ?? 0, pct: pct(ghSnapshot?.repos.length ?? 0), style: 'hatch' as const },
    ];
  }, [counts, briefs.length, managedProjects.length, ghSnapshot]);

  const frequencyData = useMemo(() => {
    const map = new Map<string, { label: string; views: number; briefs: number }>();
    const now = new Date();
    if (timeRange === '12m') {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        map.set(key, { label: d.toLocaleDateString('en-US', { month: 'short' }), views: 0, briefs: 0 });
      }
      trafficEvents
        .filter((e) => e.type === 'page_view')
        .forEach((ev) => {
          const slot = map.get(ev.dayKey.slice(0, 7));
          if (slot) slot.views += 1;
        });
      briefs.forEach((b) => {
        const d = new Date(b.createdAtMs);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const slot = map.get(key);
        if (slot) slot.briefs += 1;
      });
    } else {
      const days = timeRange === '7d' ? 7 : 10;
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
        map.set(key, {
          label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          views: 0,
          briefs: 0,
        });
      }
      trafficEvents
        .filter((e) => e.type === 'page_view')
        .forEach((ev) => {
          const slot = map.get(ev.dayKey);
          if (slot) slot.views += 1;
        });
      briefs.forEach((b) => {
        const d = new Date(b.createdAtMs);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
        const slot = map.get(key);
        if (slot) slot.briefs += 1;
      });
    }
    return Array.from(map.values());
  }, [trafficEvents, briefs, timeRange]);

  const filteredBriefs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return briefs
      .filter((b) => (briefFilter === 'all' ? true : b.status === briefFilter))
      .filter((b) => {
        if (!q) return true;
        return (
          b.clientName.toLowerCase().includes(q) ||
          b.clientEmail.toLowerCase().includes(q) ||
          b.briefCode.toLowerCase().includes(q) ||
          b.projectType.toLowerCase().includes(q) ||
          b.summary.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        briefSort === 'newest' ? b.createdAtMs - a.createdAtMs : a.createdAtMs - b.createdAtMs
      );
  }, [briefs, briefFilter, searchQuery, briefSort]);

  const importedRepoUrls = useMemo(() => {
    return new Set(
      managedProjects.map((p) => p.repoUrl?.toLowerCase() ?? '').filter(Boolean)
    );
  }, [managedProjects]);

  const bubbles = useMemo(() => {
    const total = Math.max(1, counts.totalPageViews + counts.totalProjectViews + briefs.length);
    const vPct = Math.round((counts.totalPageViews / total) * 100);
    const pPct = Math.round((counts.totalProjectViews / total) * 100);
    const bPct = Math.max(0, 100 - vPct - pPct);
    return { vPct, pPct, bPct };
  }, [counts, briefs.length]);

  const displayName = user?.displayName?.split(' ')[0] || 'Praise';

  const unreadFeedbackCount = useMemo(
    () => feedbackItems.filter((f) => f.status === 'new').length,
    [feedbackItems]
  );

  const filteredManagedProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return managedProjects;
    return managedProjects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [managedProjects, searchQuery]);

  const portfolioHealth = useMemo(() => {
    const titleLen = siteSettings.seoTitle.trim().length;
    const descLen = siteSettings.seoDescription.trim().length;
    const seoOptimal = titleLen >= 30 && titleLen <= 60 && descLen >= 110 && descLen <= 165;
    const seoPartial = titleLen >= 15 && descLen >= 50;
    const ghOk = Boolean(ghSnapshot && !ghError);
    const queueClean = queuedCount === 0;

    const score = Math.min(
      100,
      (isOnline ? 25 : 10) +
        (seoOptimal ? 25 : seoPartial ? 14 : 5) +
        (queueClean ? 20 : 8) +
        (ghOk ? 15 : 4) +
        (siteSettings.analyticsEnabled ? 15 : 10)
    );

    const grade = score >= 88 ? 'Optimal' : score >= 68 ? 'Healthy' : 'Needs review';
    const ringColor = score >= 88 ? '#6EE7B7' : score >= 68 ? '#FDE68A' : '#FCA5A5';

    const checks: Array<{
      id: string;
      label: string;
      detail: string;
      ok: boolean;
      tone: 'ok' | 'warn';
      onClick: () => void;
    }> = [
      {
        id: 'sync',
        label: 'Cloud sync',
        detail: isOnline ? 'Live' : 'Cached',
        ok: isOnline,
        tone: isOnline ? 'ok' : 'warn',
        onClick: () => void loadAll(),
      },
      {
        id: 'queue',
        label: 'Outbox',
        detail: queueClean ? 'Clean' : `${queuedCount} queued`,
        ok: queueClean,
        tone: queueClean ? 'ok' : 'warn',
        onClick: () => (queueClean ? setTab('briefs') : void handleFlushOutboxNow()),
      },
      {
        id: 'seo',
        label: 'SEO meta',
        detail: seoOptimal ? 'Tuned' : 'Review',
        ok: seoOptimal,
        tone: seoOptimal ? 'ok' : 'warn',
        onClick: () => setTab('seo'),
      },
      {
        id: 'github',
        label: 'GitHub',
        detail: ghOk ? `${ghSnapshot?.repos.length ?? 0} repos` : ghLoading ? 'Syncing…' : 'Offline',
        ok: ghOk,
        tone: ghOk ? 'ok' : 'warn',
        onClick: () => setTab('github'),
      },
    ];

    return { score, grade, ringColor, checks };
  }, [
    isOnline,
    queuedCount,
    siteSettings.seoTitle,
    siteSettings.seoDescription,
    siteSettings.analyticsEnabled,
    ghSnapshot,
    ghError,
    ghLoading,
    loadAll,
  ]);

  const openWorkspaceTasksCount = useMemo(
    () => workspaceTasks.filter((t) => t.status !== 'done').length,
    [workspaceTasks]
  );

  const navItems: Array<{ id: AdminTab; label: string; Icon: React.FC<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', Icon: BarChart3 },
    { id: 'workspace', label: 'Workspace', Icon: FolderKanban, badge: openWorkspaceTasksCount },
    { id: 'traffic', label: 'Traffic', Icon: Eye },
    { id: 'briefs', label: 'Briefs', Icon: Inbox, badge: counts.newCount },
    { id: 'feedback', label: 'Feedback', Icon: MessageSquare, badge: unreadFeedbackCount },
    { id: 'portfolio', label: 'Portfolio', Icon: Layers },
    { id: 'cv', label: 'CV', Icon: FileText },
    { id: 'github', label: 'GitHub', Icon: Github },
    { id: 'seo', label: 'SEO', Icon: Settings2 },
    { id: 'activity', label: 'Activity & Settings', Icon: ActivityIcon },
  ];

  // Auth loading state
  if (!authReady || adminChecking) {
    return <AdminAuthLoading message="Verifying admin access…" />;
  }

  // Sign-in / Unauthorized Gate
  if (!user || !isAdmin) {
    return (
      <AdminAuthGate
        signedInEmail={user?.email ?? null}
        ownerEmail={BOOTSTRAPPED_ADMIN_EMAIL}
        authError={authError}
        authErrorCode={authErrorCode}
        onClearError={clearAuthError}
        onSignIn={signInWithGoogle}
        onSignOut={signOutUser}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="min-h-screen admin-shell font-sans antialiased">
      <div
        className={`mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 ${
          dashboardPrefs.compactMode ? 'py-3 sm:py-4 space-y-4' : 'py-5 sm:py-6 space-y-6'
        }`}
      >
        {/* Top Bar matching neumorphic capsule navigation */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onExit}
              className="neu-admin-btn inline-flex h-10 w-10 items-center justify-center rounded-full text-white/80 hover:text-white"
              aria-label="Back to public portfolio"
              title="Back to portfolio"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2.5">
              <BrandMark size={30} />
              <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
                PraiseTechzw
              </span>
            </div>
          </div>

          <nav
            aria-label="Admin navigation"
            className="order-3 lg:order-2 w-full lg:w-auto overflow-x-auto no-scrollbar"
          >
            <div className="neu-admin-inset inline-flex items-center gap-1 rounded-full p-1.5 min-w-max">
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playTick();
                      setTab(item.id);
                    }}
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'text-white' : 'text-white/55 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-nav-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="neu-admin-raised-sm absolute inset-0 rounded-full"
                        aria-hidden="true"
                      />
                    )}
                    <item.Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                    <span className="relative z-10">{item.label}</span>
                    {Boolean(item.badge && item.badge > 0) && (
                      <span
                        className={`relative z-10 ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white tabular-nums ${
                          item.id === 'briefs' ? 'bg-[#E6327C]' : 'bg-[#EA580C]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="order-2 lg:order-3 flex items-center gap-2 shrink-0">
            {queuedCount > 0 && (
              <button
                type="button"
                onClick={() => void handleFlushOutboxNow()}
                disabled={syncingOutbox}
                className="neu-admin-btn inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold text-amber-200 hover:text-white whitespace-nowrap shrink-0"
                title="Sync queued offline submissions now"
              >
                <CloudUpload className={`h-3.5 w-3.5 ${syncingOutbox ? 'animate-pulse' : ''}`} aria-hidden="true" />
                <span className="tabular-nums">{queuedCount} queued</span>
              </button>
            )}
            {!isOnline && (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1.5 text-[11px] font-semibold text-amber-200"
                title={formatCacheAge(lastSyncedAt)}
              >
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Offline · Cached</span>
              </span>
            )}
            <PWAInstallButton
              variant="admin"
              onInstalled={() =>
                showToast({
                  title: 'Admin installed',
                  description: 'PraiseTechzw is now ready for offline home-screen launch.',
                  tone: 'success',
                })
              }
            />
            <button
              type="button"
              onClick={() => {
                playTick();
                setShowSearchBar((s) => !s);
              }}
              aria-label="Toggle search"
              className="neu-admin-btn inline-flex h-10 w-10 items-center justify-center rounded-full text-white/75 hover:text-white"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playTick();
                void loadAll();
                showToast({
                  title: isOnline ? 'Refreshing live data' : 'Showing cached snapshot',
                  description: formatCacheAge(lastSyncedAt),
                  tone: isOnline ? 'info' : 'warning',
                });
              }}
              aria-label="Refresh dashboard data"
              title={`Refresh data (${formatCacheAge(lastSyncedAt)})`}
              className="neu-admin-btn inline-flex h-10 w-10 items-center justify-center rounded-full text-white/75 hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playTick();
                void signOutUser();
              }}
              aria-label="Sign out"
              title="Sign out"
              className="neu-admin-btn inline-flex h-10 w-10 items-center justify-center rounded-full text-white/75 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Admin profile'}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-full object-cover ring-2 ring-amber-400/70"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-[#131318] text-xs font-bold">
                {getInitials(user.displayName || 'Praise Masunga')}
              </div>
            )}
          </div>
        </header>

        {/* Expandable Global Search */}
        <AnimatePresence>
          {showSearchBar && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.99 }}
              transition={{ duration: 0.18, ease: PANEL_EASE }}
              className="neu-admin-inset flex items-center gap-2.5 rounded-full px-4 py-2.5"
            >
              <Search className="h-4 w-4 text-white/45" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (tab === 'overview' && e.target.value.trim()) {
                    setTab('briefs');
                  }
                }}
                placeholder="Search briefs, clients, feedback, or cloud projects..."
                autoFocus
                className="flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-white/55 hover:text-white"
                >
                  Clear
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Alerts */}
        <AnimatePresence>
          {errorBanner && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="flex items-center justify-between gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              <span>{errorBanner}</span>
              <button type="button" onClick={() => setErrorBanner(null)} aria-label="Dismiss alert">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: PANEL_EASE }}
          >

        {/* ═══════════════════════ OVERVIEW ═══════════════════════ */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {/* Greeting + Segmented Pill Bar + 3 Giant KPI Counters */}
            <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
              <div className="flex-1 min-w-0">
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                  Welcome in, <span className="text-white/45">{displayName}</span>
                </h1>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl">
                  {segments.map((seg) => (
                    <div key={seg.label} className="space-y-1.5">
                      <span className="block text-[11px] font-medium text-white/55 truncate">
                        {seg.label}
                      </span>
                      <div
                        className={`h-9 rounded-full px-3.5 flex items-center justify-between text-[11px] font-semibold tabular-nums transition-transform duration-150 hover:-translate-y-0.5 ${
                          seg.style === 'pink'
                            ? 'bg-[#E6327C] text-white shadow-[0_6px_16px_rgba(230,50,124,0.32)]'
                            : seg.style === 'white'
                              ? 'bg-white text-[#111116] shadow-[0_6px_16px_rgba(255,255,255,0.14)]'
                              : seg.style === 'slate'
                                ? 'neu-admin-raised-sm text-white/90'
                                : 'neu-admin-inset-sm text-white/80'
                        }`}
                        style={seg.style === 'hatch' ? HATCH_BG : undefined}
                      >
                        <span>{seg.count}</span>
                        <span className="opacity-75">{seg.pct}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3 Giant Numeric KPIs */}
              <div className="grid grid-cols-3 gap-6 sm:gap-10 shrink-0">
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setTab('traffic')}
                  className="text-left group"
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-1.5 text-[10px] font-semibold text-white/60 uppercase tracking-wider tabular-nums">
                      live
                    </span>
                    <span className="font-display text-4xl sm:text-5xl font-light tracking-tight text-white tabular-nums group-hover:text-[#60A5FA] transition-colors">
                      <AnimatedNumber value={counts.totalPageViews} />
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-white/55">Portfolio views</p>
                </motion.button>

                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setTab('briefs')}
                  className="text-left group"
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-1.5 text-[10px] font-semibold text-[#E6327C] tabular-nums">
                      +{counts.newCount}
                    </span>
                    <span className="font-display text-4xl sm:text-5xl font-light tracking-tight text-white tabular-nums group-hover:text-[#E6327C] transition-colors">
                      <AnimatedNumber value={briefs.length} />
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-white/55">Client briefs</p>
                </motion.button>

                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setTab('github')}
                  className="text-left group"
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-1.5 text-[10px] font-semibold text-amber-300 tabular-nums">
                      {ghSnapshot ? `${ghSnapshot.repos.length}r` : '…'}
                    </span>
                    <span className="font-display text-4xl sm:text-5xl font-light tracking-tight text-white tabular-nums group-hover:text-amber-300 transition-colors">
                      {ghSnapshot ? <AnimatedNumber value={ghSnapshot.totalStars} /> : '—'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-white/55">GitHub stars</p>
                </motion.button>
              </div>
            </div>

            {/* Middle Row: Summary + Dual-Spline Chart + Cobalt Spotlight Card */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              {/* Summary + Frequency Chart combined bento surface */}
              <div className="xl:col-span-9 neu-admin-raised rounded-[28px] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 flex flex-col justify-between gap-4">
                  <div>
                    <h2 className="font-display text-base font-semibold text-white mb-4">
                      Summary
                    </h2>
                    <div className="space-y-2.5">
                      {[
                        { label: 'New briefs', count: counts.newCount, dot: '#E6327C', target: 'briefs' as AdminTab },
                        { label: 'Active builds', count: counts.activeCount, dot: '#22C55E', target: 'briefs' as AdminTab },
                        { label: 'Cloud projects', count: counts.liveCloudCount, dot: '#4F6BFF', target: 'portfolio' as AdminTab },
                        { label: 'Unread feedback', count: unreadFeedbackCount, dot: '#FB923C', target: 'feedback' as AdminTab },
                      ].map((row) => (
                        <button
                          key={row.label}
                          type="button"
                          onClick={() => {
                            playTick();
                            setTab(row.target);
                          }}
                          className="neu-admin-raised-sm neu-admin-raised-hover w-full flex items-center justify-between rounded-2xl px-4 py-3"
                        >
                          <span className="inline-flex items-center gap-2.5 text-xs font-medium text-white/85">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: row.dot }}
                              aria-hidden="true"
                            />
                            {row.label}
                          </span>
                          <span className="neu-admin-inset-sm inline-flex h-6 min-w-[32px] items-center justify-center rounded-full px-2 font-mono text-[11px] font-semibold text-white tabular-nums">
                            {row.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="flex items-start gap-2 text-[11px] leading-relaxed text-white/45">
                    <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-white/35" aria-hidden="true" />
                    <span>
                      Live totals synced with Firestore across {PROJECTS.length + counts.liveCloudCount} builds and {TECHNOLOGIES.length} skills.
                    </span>
                  </p>
                </div>

                <div className="lg:col-span-8 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 className="font-display text-base font-semibold text-white">
                      Traffic &amp; brief frequency
                    </h2>
                    <div className="neu-admin-inset-sm flex items-center gap-1 rounded-full p-1">
                      {(['12m', '30d', '7d'] as TimeRange[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            playTick();
                            setTimeRange(r);
                          }}
                          className={`relative rounded-full px-3 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            timeRange === r ? 'text-white' : 'text-white/45 hover:text-white'
                          }`}
                        >
                          {timeRange === r && (
                            <motion.span
                              layoutId="overview-range-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className="neu-admin-raised-sm absolute inset-0 rounded-full"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10">
                            {r === '12m' ? '12 months' : r === '30d' ? '30 days' : '1 week'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="h-[230px] w-full flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={frequencyData} margin={{ top: 12, right: 10, left: -20, bottom: 0 }}>
                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }}
                        />
                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }}
                        />
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: '#2B2B36',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderRadius: '14px',
                            color: '#fff',
                            fontSize: '12px',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="views"
                          name="Page views"
                          stroke="#4F6BFF"
                          strokeWidth={2.6}
                          dot={false}
                          activeDot={{ r: 5, fill: '#fff', stroke: '#4F6BFF', strokeWidth: 2 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="briefs"
                          name="Client briefs"
                          stroke="#E6327C"
                          strokeWidth={2.2}
                          dot={false}
                          activeDot={{ r: 5, fill: '#fff', stroke: '#E6327C', strokeWidth: 2 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Enhanced Tactile Cobalt-Blue Portfolio Health Card */}
              <div className="xl:col-span-3 neu-admin-spotlight rounded-[28px] p-5 sm:p-6 flex flex-col justify-between overflow-hidden relative min-h-[300px]">
                {/* Header + Animated Score Ring */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-white/90" aria-hidden="true" />
                      <h2 className="font-display text-lg font-semibold text-white leading-tight">
                        Portfolio Health
                      </h2>
                    </div>
                    <p className="mt-1 text-[11.5px] font-medium text-white/75 flex items-center gap-1.5">
                      <span
                        className={`inline-block h-1.5 w-1.5 rounded-full ${
                          portfolioHealth.score >= 88
                            ? 'bg-emerald-300 shadow-[0_0_8px_#6EE7B7]'
                            : portfolioHealth.score >= 68
                              ? 'bg-amber-300 shadow-[0_0_8px_#FCD34D]'
                              : 'bg-rose-300 shadow-[0_0_8px_#FDA4AF]'
                        } ${isOnline ? 'animate-pulse' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{portfolioHealth.grade}</span>
                    </p>
                  </div>

                  {/* Animated radial score ring */}
                  <button
                    type="button"
                    onClick={() => {
                      playTick();
                      setTab('seo');
                    }}
                    aria-label={`Portfolio health score ${portfolioHealth.score} percent. Open SEO and settings.`}
                    className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/10 transition-transform hover:scale-105 active:scale-95"
                  >
                    <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                      <circle
                        cx="28"
                        cy="28"
                        r="23"
                        fill="none"
                        stroke="rgba(255,255,255,0.2)"
                        strokeWidth="4"
                      />
                      <motion.circle
                        cx="28"
                        cy="28"
                        r="23"
                        fill="none"
                        stroke={portfolioHealth.ringColor}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 23}
                        initial={{ strokeDashoffset: 2 * Math.PI * 23 }}
                        animate={{
                          strokeDashoffset: 2 * Math.PI * 23 * (1 - portfolioHealth.score / 100),
                        }}
                        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </svg>
                    <span className="absolute font-display text-[13px] font-bold text-white tabular-nums">
                      <AnimatedNumber value={portfolioHealth.score} />%
                    </span>
                  </button>
                </div>

                {/* Live 2x2 interactive diagnostics tray */}
                <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#0D2166]/35 p-1.5 backdrop-blur-sm border border-white/12">
                  {portfolioHealth.checks.map((chk) => (
                    <button
                      key={chk.id}
                      type="button"
                      onClick={() => {
                        playTick();
                        chk.onClick();
                      }}
                      className="flex flex-col items-start rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/12 active:scale-[0.97]"
                    >
                      <span className="flex w-full items-center justify-between gap-1 text-[10px] font-medium text-white/65">
                        <span className="truncate">{chk.label}</span>
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            chk.tone === 'ok' ? 'bg-emerald-300' : 'bg-amber-300'
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="mt-0.5 text-[11.5px] font-semibold text-white truncate">
                        {chk.detail}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Signature tilted tactile white floating cards */}
                <div className="mt-4 space-y-2">
                  <motion.button
                    whileHover={{ rotate: 0, scale: 1.025, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                    type="button"
                    onClick={() => {
                      playTick();
                      setTab('briefs');
                    }}
                    className="group w-full -rotate-[1.8deg] rounded-2xl bg-white text-[#111116] px-4 py-2.5 flex items-center justify-between shadow-[0_12px_24px_rgba(8,18,62,0.32)]"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      <span>Priority briefs</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-black/35 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-black/75" aria-hidden="true" />
                    </span>
                    <span className="inline-flex h-6 min-w-[26px] items-center justify-center rounded-full bg-[#111116] text-white text-[11px] font-bold tabular-nums px-1.5">
                      {counts.urgentCount}
                    </span>
                  </motion.button>
                  <motion.button
                    whileHover={{ rotate: 0, scale: 1.025, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                    type="button"
                    onClick={() => {
                      playTick();
                      setTab('feedback');
                    }}
                    className="group w-full rotate-[1.8deg] rounded-2xl bg-white/95 text-[#111116] px-4 py-2.5 flex items-center justify-between shadow-[0_12px_24px_rgba(8,18,62,0.28)]"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      <span>Unread feedback</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-black/35 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-black/75" aria-hidden="true" />
                    </span>
                    <span className="inline-flex h-6 min-w-[26px] items-center justify-center rounded-full bg-[#EA580C] text-white text-[11px] font-bold tabular-nums px-1.5">
                      {unreadFeedbackCount}
                    </span>
                  </motion.button>
                </div>

                {lastSyncedAt && (
                  <p className="mt-3 text-center font-mono text-[10px] text-white/60 tabular-nums">
                    Synced {formatCacheAge(lastSyncedAt)}
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Row: Active Briefs + Overlapping Statistics Bubbles + Quick Actions */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              {/* Active Briefs + Statistics */}
              <div className="xl:col-span-8 neu-admin-raised rounded-[28px] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-white">
                      Active briefs
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('briefs')}
                      className="text-xs font-medium text-white/55 hover:text-white transition-colors"
                    >
                      View all ({briefs.length})
                    </button>
                  </div>

                  {briefs.length === 0 ? (
                    <div className="neu-admin-inset rounded-2xl p-6 text-center">
                      <p className="text-xs text-white/60">
                        No client briefs submitted yet. New briefs from Start a Project appear here in real time.
                      </p>
                      <button
                        type="button"
                        onClick={handleSyncLocalBriefs}
                        disabled={syncingLocal}
                        className="neu-admin-btn mt-3 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{syncingLocal ? 'Syncing…' : 'Sync local briefs'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {briefs.slice(0, 2).map((b) => {
                        const meta = STATUS_META[b.status] ?? STATUS_META.new;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => openBriefDrawer(b)}
                            className="neu-admin-raised-sm neu-admin-raised-hover text-left rounded-2xl p-4 flex flex-col justify-between gap-4"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.pillClass}`}>
                                {meta.label}
                              </span>
                              <div className="text-right font-mono text-[10px] text-white/45 tabular-nums">
                                <p>{b.briefCode}</p>
                                <p>{formatRelative(b.createdAtMs)}</p>
                              </div>
                            </div>

                            <p className="text-xs font-medium text-white/90 line-clamp-2 leading-relaxed">
                              {b.projectType}
                              {b.summary ? ` — ${b.summary}` : ''}
                            </p>

                            <div className="flex items-center gap-2.5 pt-2 border-t border-white/[0.06]">
                              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white shrink-0">
                                {getInitials(b.clientName)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">
                                  {b.clientName}
                                </p>
                                <p className="text-[10px] text-white/45 truncate">
                                  {b.clientEmail}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Proportional Overlapping Bubbles */}
                <div className="lg:col-span-5 flex flex-col">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-white">
                      Engagement
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('traffic')}
                      aria-label="Open traffic metrics"
                      className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:text-white"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="relative flex-1 min-h-[190px] mt-2">
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      className="absolute left-2 bottom-2 flex h-[126px] w-[126px] flex-col items-center justify-center rounded-full bg-[#E6327C] text-white shadow-[0_14px_30px_rgba(230,50,124,0.34),inset_0_2px_2px_rgba(255,255,255,0.28)]"
                    >
                      <span className="font-display text-2xl font-bold tabular-nums">
                        {bubbles.vPct}%
                      </span>
                      <span className="text-[11px] opacity-90">Views</span>
                    </motion.div>

                    <motion.div
                      whileHover={{ scale: 1.06 }}
                      className="neu-admin-raised-sm absolute right-4 top-2 flex h-[86px] w-[86px] flex-col items-center justify-center rounded-full text-white"
                      style={HATCH_BG}
                    >
                      <span className="font-display text-base font-bold tabular-nums">
                        {bubbles.bPct}%
                      </span>
                      <span className="text-[10px] opacity-85">Briefs</span>
                    </motion.div>

                    <motion.div
                      whileHover={{ scale: 1.06 }}
                      className="absolute right-2 bottom-1 flex h-[96px] w-[96px] flex-col items-center justify-center rounded-full bg-[#3B6BFF] text-white shadow-[0_12px_26px_rgba(59,107,255,0.34),inset_0_2px_2px_rgba(255,255,255,0.25)]"
                    >
                      <span className="font-display text-lg font-bold tabular-nums">
                        {bubbles.pPct}%
                      </span>
                      <span className="text-[10px] opacity-90">Projects</span>
                    </motion.div>
                  </div>
                </div>
              </div>

              {/* Quick Actions Panel */}
              <div className="xl:col-span-4 neu-admin-raised rounded-[28px] p-6 flex flex-col justify-between gap-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    Quick actions
                  </h2>
                  <p className="mt-1 text-xs text-white/50">
                    Manage your portfolio, GitHub imports, and live analytics in one click.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => openProjectEditor()}
                    className="neu-admin-btn flex items-center gap-2 rounded-2xl px-3.5 py-3 text-xs font-semibold text-white"
                  >
                    <FolderPlus className="h-4 w-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                    <span className="truncate">New project</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('github')}
                    className="neu-admin-btn flex items-center gap-2 rounded-2xl px-3.5 py-3 text-xs font-semibold text-white"
                  >
                    <Github className="h-4 w-4 text-[#A855F7] shrink-0" aria-hidden="true" />
                    <span className="truncate">GitHub repos</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="neu-admin-btn flex items-center gap-2 rounded-2xl px-3.5 py-3 text-xs font-semibold text-white"
                  >
                    <Download className="h-4 w-4 text-[#22C55E] shrink-0" aria-hidden="true" />
                    <span className="truncate">Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('seo')}
                    className="neu-admin-btn flex items-center gap-2 rounded-2xl px-3.5 py-3 text-xs font-semibold text-white"
                  >
                    <Settings2 className="h-4 w-4 text-[#4F6BFF] shrink-0" aria-hidden="true" />
                    <span className="truncate">SEO &amp; config</span>
                  </button>
                </div>

                <div className="neu-admin-inset-sm flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5">
                  <span className="font-mono text-[11px] text-white/65 truncate">
                    {siteSettings.contactEmail}
                  </span>
                  <button
                    type="button"
                    onClick={copyContactEmail}
                    className="neu-admin-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white shrink-0"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════ TRAFFIC ═══════════════════════ */}
        {tab === 'traffic' && (
          <TrafficPanel
            events={trafficEvents}
            range={timeRange}
            onChangeRange={setTimeRange}
            onRefresh={() => void loadAll()}
            loading={loading}
            analyticsEnabled={siteSettings.analyticsEnabled}
          />
        )}

        {/* ═══════════════════════ BRIEFS ═══════════════════════ */}
        {tab === 'briefs' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                  Client project briefs
                </h2>
                <p className="mt-1 text-sm text-white/55">
                  Every submission from your portfolio Start a Project flow lands here securely.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSyncLocalBriefs}
                  disabled={syncingLocal}
                  className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white/85 hover:text-white"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{syncingLocal ? 'Syncing…' : 'Sync local'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {queuedCount > 0 && (
              <div className="neu-admin-inset-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs text-amber-200">
                <span>
                  {queuedCount} offline submission{queuedCount === 1 ? '' : 's'} queued in this browser awaiting sync.
                </span>
                <button
                  type="button"
                  onClick={() => void handleFlushOutboxNow()}
                  disabled={syncingOutbox}
                  className="neu-admin-btn rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  {syncingOutbox ? 'Syncing…' : 'Sync now'}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="neu-admin-inset-sm flex flex-wrap items-center gap-1 rounded-full p-1">
                {(['all', 'new', 'reviewing', 'in_progress', 'completed', 'archived'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        playTick();
                        setBriefFilter(st);
                      }}
                      className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        briefFilter === st ? 'text-[#111116]' : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {briefFilter === st && (
                        <motion.span
                          layoutId="brief-filter-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-white shadow-md"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">
                        {st === 'all' ? `All (${briefs.length})` : STATUS_META[st].label}
                      </span>
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  playTick();
                  setBriefSort((s) => (s === 'newest' ? 'oldest' : 'newest'));
                }}
                className="neu-admin-btn rounded-full px-3.5 py-1.5 text-xs font-medium text-white/80 hover:text-white"
              >
                Sort: {briefSort === 'newest' ? 'Newest' : 'Oldest'}
              </button>
            </div>

            {filteredBriefs.length === 0 ? (
              <div className="neu-admin-raised rounded-[26px] p-10 text-center">
                <p className="text-sm text-white/60">No briefs match your current filter.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredBriefs.map((b, idx) => {
                  const meta = STATUS_META[b.status] ?? STATUS_META.new;
                  return (
                    <motion.button
                      key={b.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.24), ease: PANEL_EASE }}
                      type="button"
                      onClick={() => openBriefDrawer(b)}
                      className="neu-admin-raised neu-admin-raised-hover text-left rounded-[24px] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.pillClass}`}>
                          {meta.label}
                        </span>
                        <span className="font-mono text-[10px] text-white/45 tabular-nums">
                          {b.briefCode} · {formatRelative(b.createdAtMs)}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-sm font-semibold text-white">
                          {b.projectType}
                        </h3>
                        <p className="mt-1 text-xs text-white/55 line-clamp-2 leading-relaxed">
                          {b.summary || 'No project summary provided.'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{b.clientName}</p>
                          <p className="text-[11px] text-white/45 truncate">
                            {b.budget}
                            {b.referenceProject ? ` · Ref: ${b.referenceProject}` : ''}
                          </p>
                        </div>
                        <span className="text-[11px] font-medium text-[#60A5FA] shrink-0">
                          Inspect →
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════ PORTFOLIO ═══════════════════════ */}
        {tab === 'portfolio' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                  Portfolio manager
                </h2>
                <p className="mt-1 text-sm text-white/55">
                  Published cloud projects appear live on your public portfolio alongside your built-in catalog.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openProjectEditor()}
                className="neu-admin-btn-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add cloud project</span>
              </button>
            </div>

            {/* Cloud Managed Projects */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-white">
                  Cloud-managed projects ({filteredManagedProjects.length})
                </h3>
              </div>

              {filteredManagedProjects.length === 0 ? (
                <div className="neu-admin-raised rounded-[26px] p-8 text-center">
                  <p className="text-sm text-white/60">
                    {searchQuery.trim()
                      ? 'No cloud projects match your search query.'
                      : 'No cloud projects yet. Add a new project, convert a client brief, or import from GitHub.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredManagedProjects.map((p) => (
                    <div
                      key={p.id}
                      className="neu-admin-raised neu-admin-raised-hover rounded-[24px] p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h4 className="font-display text-sm font-bold text-white truncate">
                                {p.name}
                              </h4>
                              {p.featured && (
                                <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400 shrink-0" aria-hidden="true" />
                              )}
                            </div>
                            <p className="text-xs text-white/50 truncate">{p.subtitle}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleProjectPublish(p)}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold shrink-0 ${
                              p.published
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-white/10 text-white/60'
                            }`}
                          >
                            {p.published ? 'Live' : 'Draft'}
                          </button>
                        </div>

                        <p className="mt-2.5 text-xs text-white/65 line-clamp-2 leading-relaxed">
                          {p.summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] gap-2">
                        <span className="text-[11px] text-white/45 truncate">
                          {p.category} · {p.year}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {p.liveUrl && (
                            <a
                              href={p.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${p.name}`}
                              className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:text-white"
                            >
                              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openProjectEditor(p)}
                            aria-label={`Edit ${p.name}`}
                            className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:text-white"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(p)}
                            aria-label={`Delete ${p.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Built-In Portfolio Catalog */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-white">
                  Built-in catalog ({PROJECTS.length} shipped projects)
                </h3>
              </div>
              <div className="neu-admin-raised rounded-[26px] overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-white/45">
                      <th className="py-3 px-5 font-medium">Project</th>
                      <th className="py-3 px-4 font-medium">Category</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium">Year</th>
                      <th className="py-3 px-5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {PROJECTS.map((proj) => (
                      <tr key={proj.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-5">
                          <p className="font-semibold text-white">{proj.name}</p>
                          <p className="text-[11px] text-white/45">{proj.subtitle}</p>
                        </td>
                        <td className="py-3 px-4 text-white/65">{proj.category}</td>
                        <td className="py-3 px-4 text-white/65">{proj.status}</td>
                        <td className="py-3 px-4 font-mono text-white/50 tabular-nums">
                          {proj.year}
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {proj.liveUrl && (
                              <a
                                href={proj.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="neu-admin-btn inline-flex h-7 w-7 items-center justify-center rounded-full text-white/65 hover:text-white"
                                aria-label={`Visit ${proj.name}`}
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCloneBuiltIn(proj)}
                              className="neu-admin-btn rounded-full px-3 py-1 text-[11px] font-semibold text-white hover:text-[#93C5FD]"
                            >
                              Clone to cloud
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════ PROJECT OS WORKSPACE ═══════════════════════ */}
        {tab === 'workspace' && (
          <ProjectWorkspacePanel
            username={siteSettings.githubUsername}
            projects={workspaceProjects}
            tasks={workspaceTasks}
            sprints={workspaceSprints}
            changelogEntries={changelogEntries}
            ghSnapshot={ghSnapshot}
            onRefreshGitHub={() => loadGitHub(undefined, true)}
            onOpenPublicChangelog={() => {
              if (typeof window !== 'undefined') {
                window.location.hash = '#changelog';
              }
            }}
            onNotify={notify}
            onSendToPortfolio={(wsProj) => {
              const mappedCat: UpsertProjectInput['category'] =
                wsProj.category === 'Apps' ||
                wsProj.category === 'Games' ||
                wsProj.category === 'AI' ||
                wsProj.category === 'Web'
                  ? wsProj.category
                  : 'Web';
              const mappedStatus: UpsertProjectInput['status'] =
                wsProj.stage === 'live'
                  ? 'Live'
                  : wsProj.stage === 'shipping'
                    ? 'Release'
                    : wsProj.stage === 'testing'
                      ? 'Beta'
                      : 'In Progress';
              setEditingProject(null);
              setProjForm({
                name: wsProj.title,
                subtitle: wsProj.tagline || wsProj.category,
                category: mappedCat,
                group: mappedCat === 'Web' ? 'platform' : 'product',
                status: mappedStatus,
                year: String(new Date().getFullYear()),
                summary: wsProj.notes || wsProj.tagline || '',
                stack: wsProj.stack.length ? wsProj.stack : ['TypeScript'],
                liveUrl: wsProj.liveUrl || '',
                repoUrl: wsProj.repoUrl || '',
                platforms:
                  wsProj.platforms && wsProj.platforms.length > 0
                    ? wsProj.platforms
                    : mappedCat === 'Apps' || mappedCat === 'Games'
                      ? ['android', 'web']
                      : ['web'],
                screenshotUrl: wsProj.screenshotUrl || '',
                releaseTag: wsProj.releaseTag || '',
                downloadUrl: wsProj.downloadUrl || '',
                repoSlug: wsProj.repoSlug || '',
                published: true,
                featured: false,
              });
              setStackInput((wsProj.stack.length ? wsProj.stack : ['TypeScript']).join(', '));
              setTab('portfolio');
              setProjectModalOpen(true);
            }}
          />
        )}

        {/* ═══════════════════════ GITHUB ═══════════════════════ */}
        {tab === 'github' && (
          <GitHubPanel
            username={siteSettings.githubUsername}
            snapshot={ghSnapshot}
            loading={ghLoading}
            error={ghError}
            onRefresh={(override, includeForks) => void loadGitHub(override, true, includeForks)}
            onImportRepo={handleImportGitHubRepo}
            importedRepoUrls={importedRepoUrls}
            onUpdateUsername={async (nextUsername) => {
              await handleSaveSettings({ ...siteSettings, githubUsername: nextUsername });
            }}
            onNotify={notify}
          />
        )}

        {/* ═══════════════════════ CV BUILDER ═══════════════════════ */}
        {tab === 'cv' && (
          <CvEditorPanel
            config={cvConfig}
            onSave={handleSaveCv}
            saving={savingCv}
          />
        )}

        {/* ═══════════════════════ USER FEEDBACK ═══════════════════════ */}
        {tab === 'feedback' && (
          <FeedbackPanel
            items={feedbackItems}
            searchQuery={searchQuery}
            onUpdate={handleUpdateFeedback}
            onDelete={handleDeleteFeedback}
            isOnline={isOnline}
          />
        )}

        {/* ═══════════════════════ SEO & SETTINGS ═══════════════════════ */}
        {tab === 'seo' && (
          <SeoSettingsPanel
            settings={siteSettings}
            onSave={handleSaveSettings}
            saving={savingSettings}
          />
        )}

        {/* ═══════════════════════ ACTIVITY & GLOBAL SETTINGS ═══════════════════════ */}
        {tab === 'activity' && (
          <AdminActivitySettingsPanel
            logs={logs}
            logsLive={logsLive}
            siteSettings={siteSettings}
            savingSettings={savingSettings}
            dashboardPrefs={dashboardPrefs}
            onUpdateDashboardPrefs={handleUpdateDashboardPrefs}
            onSaveSiteSettings={handleSaveSettings}
            onRefreshAll={() => {
              void loadAll();
              notify('Syncing all dashboard feeds', 'info');
            }}
            onNavigateTab={(next) => {
              playTick();
              setTab(next);
            }}
            onExportSnapshot={() => {
              const payload = {
                exportedAt: new Date().toISOString(),
                siteSettings,
                dashboardPrefs,
                counts: {
                  briefs: briefs.length,
                  feedback: feedbackItems.length,
                  managedProjects: managedProjects.length,
                  workspaceProjects: workspaceProjects.length,
                  workspaceTasks: workspaceTasks.length,
                  sprints: workspaceSprints.length,
                  changelogEntries: changelogEntries.length,
                  activityLogs: logs.length,
                },
                briefs,
                managedProjects,
                workspaceProjects,
                workspaceTasks,
                workspaceSprints,
                changelogEntries,
                logs,
              };
              const blob = new Blob([JSON.stringify(payload, null, 2)], {
                type: 'application/json;charset=utf-8',
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `praisetechzw-dashboard-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
              notify('Exported full dashboard JSON backup', 'success');
            }}
            onNotify={notify}
            formatRelative={formatRelative}
          />
        )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ═══════════════════════ Brief Detail Drawer ═══════════════════════ */}
      <AnimatePresence>
        {activeBrief && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                playClose();
                setActiveBrief(null);
              }}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 38 }}
              className="neu-admin-raised relative z-10 h-full w-full max-w-md p-6 overflow-y-auto flex flex-col justify-between gap-6"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[#E6327C]">{activeBrief.briefCode}</p>
                    <h3 className="mt-1 font-display text-xl font-bold text-white">
                      {activeBrief.projectType}
                    </h3>
                    {activeBrief.referenceProject && (
                      <p className="mt-1 text-[11px] text-[#93C5FD]">
                        Inspired by: {activeBrief.referenceProject}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveBrief(null)}
                    aria-label="Close brief inspector"
                    className="neu-admin-btn inline-flex h-9 w-9 items-center justify-center rounded-full text-white/75 hover:text-white shrink-0"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="neu-admin-inset rounded-2xl p-4 space-y-1.5 text-xs">
                  <p className="font-semibold text-white text-sm">{activeBrief.clientName}</p>
                  <p className="text-white/75">{activeBrief.clientEmail}</p>
                  {activeBrief.phone && <p className="text-white/65">{activeBrief.phone}</p>}
                  {activeBrief.organization && (
                    <p className="text-white/55">{activeBrief.organization}</p>
                  )}
                  <p className="text-white/55">
                    Preferred reply: <strong className="text-white/85">{activeBrief.contactMethod}</strong>
                  </p>
                  <p className="pt-2 text-white/65 border-t border-white/[0.06]">
                    <strong>Timeline:</strong> {activeBrief.timeline} · <strong>Budget:</strong>{' '}
                    {activeBrief.budget}
                  </p>
                  {activeBrief.features.length > 0 && (
                    <p className="text-white/60">
                      <strong>Scope:</strong> {activeBrief.features.join(', ')}
                    </p>
                  )}
                </div>

                {activeBrief.summary && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-white/50">Summary</p>
                    <p className="text-xs leading-relaxed text-white/85 whitespace-pre-wrap">
                      {activeBrief.summary}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-xs text-white/55">Status</span>
                    <select
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value as BriefStatus)}
                      className="neu-admin-inset-sm h-10 w-full rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    >
                      <option value="new">New</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="archived">Archived</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-white/55">Priority</span>
                    <select
                      value={draftPriority}
                      onChange={(e) => setDraftPriority(e.target.value as BriefPriority)}
                      className="neu-admin-inset-sm h-10 w-full rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    >
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs text-white/55">Internal admin notes</span>
                  <textarea
                    rows={4}
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Private follow-up notes..."
                    className="neu-admin-inset-sm w-full rounded-xl p-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB] resize-none"
                  />
                </label>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={handleSaveBrief}
                  disabled={savingBrief}
                  className="neu-admin-btn-primary w-full h-10 rounded-full text-xs font-semibold text-white disabled:opacity-60"
                >
                  {savingBrief ? 'Saving…' : 'Save changes'}
                </button>
                <button
                  type="button"
                  onClick={() => handleConvertBriefToProject(activeBrief)}
                  className="neu-admin-btn w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-amber-200 hover:text-white"
                >
                  <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Convert brief to cloud project</span>
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${activeBrief.clientEmail}?subject=${encodeURIComponent(
                      `Re: Project Brief ${activeBrief.briefCode}`
                    )}`}
                    className="neu-admin-btn flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-white"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Email</span>
                  </a>
                  {activeBrief.phone && buildWhatsAppUrl(activeBrief.phone, activeBrief.briefCode) && (
                    <a
                      href={buildWhatsAppUrl(activeBrief.phone, activeBrief.briefCode)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="neu-admin-btn flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-emerald-300"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteBrief(activeBrief)}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-rose-500/15 px-4 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════ Project Editor Modal ═══════════════════════ */}
      <AnimatePresence>
        {projectModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProjectModalOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSaveProject}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="neu-admin-raised relative z-10 w-full max-w-xl rounded-[28px] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white">
                  {editingProject ? 'Edit cloud project' : 'Publish project to portfolio'}
                </h3>
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  aria-label="Close project editor"
                  className="neu-admin-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-white/75 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="space-y-1">
                  <span className="text-xs text-white/60">Project name</span>
                  <input
                    type="text"
                    required
                    value={projForm.name}
                    onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
                    className="h-9 w-full rounded-xl neu-admin-inset-sm px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-white/60">Subtitle</span>
                  <input
                    type="text"
                    required
                    value={projForm.subtitle}
                    onChange={(e) => setProjForm({ ...projForm, subtitle: e.target.value })}
                    className="h-9 w-full rounded-xl neu-admin-inset-sm px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-white/60">Category</span>
                  <select
                    value={projForm.category}
                    onChange={(e) =>
                      setProjForm({
                        ...projForm,
                        category: e.target.value as UpsertProjectInput['category'],
                      })
                    }
                    className="h-9 w-full rounded-xl neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                  >
                    <option value="Web">Web</option>
                    <option value="Apps">Apps</option>
                    <option value="Games">Games</option>
                    <option value="AI">AI</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-white/60">Section</span>
                  <select
                    value={projForm.group}
                    onChange={(e) =>
                      setProjForm({
                        ...projForm,
                        group: e.target.value as UpsertProjectInput['group'],
                      })
                    }
                    className="h-9 w-full rounded-xl neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                  >
                    <option value="platform">Client &amp; Web Platforms</option>
                    <option value="product">Featured Products</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-white/60">Status</span>
                  <select
                    value={projForm.status}
                    onChange={(e) =>
                      setProjForm({
                        ...projForm,
                        status: e.target.value as UpsertProjectInput['status'],
                      })
                    }
                    className="h-9 w-full rounded-xl neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                  >
                    <option value="Live">Live</option>
                    <option value="Beta">Beta</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Demo">Demo</option>
                    <option value="Release">Release</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-white/60">Year</span>
                  <input
                    type="text"
                    value={projForm.year}
                    onChange={(e) => setProjForm({ ...projForm, year: e.target.value })}
                    className="h-9 w-full rounded-xl neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs font-mono text-white"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs text-white/60">Summary</span>
                  <textarea
                    rows={3}
                    required
                    value={projForm.summary}
                    onChange={(e) => setProjForm({ ...projForm, summary: e.target.value })}
                    className="w-full rounded-xl neu-admin-inset-sm p-3 text-xs text-white resize-none focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs text-white/60">Tech stack (comma-separated)</span>
                  <input
                    type="text"
                    value={stackInput}
                    onChange={(e) => setStackInput(e.target.value)}
                    className="h-9 w-full rounded-xl neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-white/60">Live URL (optional)</span>
                  <input
                    type="url"
                    value={projForm.liveUrl}
                    onChange={(e) => setProjForm({ ...projForm, liveUrl: e.target.value })}
                    placeholder="https://..."
                    className="h-9 w-full rounded-xl neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-white/60">GitHub repo URL (optional)</span>
                  <input
                    type="url"
                    value={projForm.repoUrl ?? ''}
                    onChange={(e) => setProjForm({ ...projForm, repoUrl: e.target.value })}
                    placeholder="https://github.com/..."
                    className="h-9 w-full rounded-xl neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-white/80">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={projForm.published}
                    onChange={(e) => setProjForm({ ...projForm, published: e.target.checked })}
                    className="h-4 w-4 accent-[#2563EB]"
                  />
                  <span>Published on live portfolio</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={projForm.featured}
                    onChange={(e) => setProjForm({ ...projForm, featured: e.target.checked })}
                    className="h-4 w-4 accent-[#2563EB]"
                  />
                  <span>Featured highlight</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="neu-admin-btn h-9 rounded-full px-4 text-xs font-semibold text-white/80 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProject}
                  className="neu-admin-btn-primary h-9 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {savingProject ? 'Saving...' : editingProject ? 'Save changes' : 'Publish live'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Streamlined Mobile Bottom Navigation Bar */}
      {dashboardPrefs.showMobileBottomBar && (
        <AdminMobileBottomBar
          activeTab={tab}
          unreadBriefs={briefs.filter((b) => b.status === 'new').length}
          onSelectTab={(next) => {
            playTick();
            setTab(next);
          }}
          onOpenPalette={() => setCmdPaletteOpen(true)}
        />
      )}

      {/* Global Admin & Project OS Command Palette (Cmd/Ctrl+K) */}
      <CommandPalette
        open={cmdPaletteOpen}
        onClose={() => setCmdPaletteOpen(false)}
        placeholder="Jump to view, project, brief, or action…"
        theme="dark"
        items={((): CommandItem[] => {
          const base: CommandItem[] = [
            {
              id: 'nav-overview',
              label: 'Overview',
              group: 'Navigate',
              hint: 'Studio metrics and quick actions',
              icon: <BarChart3 className="h-4 w-4" />,
              onSelect: () => setTab('overview'),
            },
            {
              id: 'nav-workspace',
              label: 'Project OS Workspace',
              group: 'Navigate',
              hint: 'Kanban, tasks, sprints, roadmap, changelog',
              shortcut: 'OS',
              icon: <FolderKanban className="h-4 w-4" />,
              onSelect: () => setTab('workspace'),
            },
            {
              id: 'nav-briefs',
              label: 'Client Briefs',
              group: 'Navigate',
              hint: `${briefs.filter((b) => b.status === 'new').length} new inquiries`,
              icon: <Inbox className="h-4 w-4" />,
              onSelect: () => setTab('briefs'),
            },
            {
              id: 'nav-portfolio',
              label: 'Cloud Portfolio Projects',
              group: 'Navigate',
              icon: <Layers className="h-4 w-4" />,
              onSelect: () => setTab('portfolio'),
            },
            {
              id: 'nav-github',
              label: 'GitHub & Private Proxy Sync',
              group: 'Navigate',
              icon: <Github className="h-4 w-4" />,
              onSelect: () => setTab('github'),
            },
            {
              id: 'nav-feedback',
              label: 'User Feedback Inbox',
              group: 'Navigate',
              icon: <MessageSquare className="h-4 w-4" />,
              onSelect: () => setTab('feedback'),
            },
            {
              id: 'nav-cv',
              label: 'CV & Resume Studio',
              group: 'Navigate',
              icon: <FileText className="h-4 w-4" />,
              onSelect: () => setTab('cv'),
            },
            {
              id: 'nav-seo',
              label: 'SEO & Site Settings',
              group: 'Navigate',
              icon: <Settings2 className="h-4 w-4" />,
              onSelect: () => setTab('seo'),
            },
            {
              id: 'nav-activity-settings',
              label: 'Activity & Global Settings',
              group: 'Navigate',
              hint: 'Audit log, dashboard & website settings',
              icon: <ActivityIcon className="h-4 w-4" />,
              onSelect: () => setTab('activity'),
            },
            {
              id: 'act-refresh-gh',
              label: 'Sync GitHub Repos & Releases',
              group: 'Actions',
              icon: <RefreshCw className="h-4 w-4" />,
              onSelect: () => void loadGitHub(undefined, true),
            },
            {
              id: 'act-public-changelog',
              label: 'Open Public Changelog Page',
              group: 'Actions',
              icon: <Rocket className="h-4 w-4" />,
              onSelect: () => {
                if (typeof window !== 'undefined') window.location.hash = '#changelog';
              },
            },
            {
              id: 'act-exit-admin',
              label: 'Return to Public Portfolio',
              group: 'Actions',
              icon: <ArrowLeft className="h-4 w-4" />,
              onSelect: onExit,
            },
          ];

          const wsItems: CommandItem[] = workspaceProjects.slice(0, 12).map((p) => ({
            id: `ws-${p.id}`,
            label: p.title,
            group: 'Workspace Projects',
            hint: `${p.stage} • ${p.releaseTag || p.category}`,
            icon: <FolderKanban className="h-4 w-4" />,
            onSelect: () => setTab('workspace'),
          }));

          return [...base, ...wsItems];
        })()}
      />
    </div>
  );
};
