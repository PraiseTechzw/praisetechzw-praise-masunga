import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Bell,
  ArrowUpRight,
  LogOut,
  Plus,
  RefreshCw,
  Download,
  Upload,
  CheckCircle2,
  Trash2,
  Edit3,
  Globe,
  Lock,
  Sparkles,
  Mail,
  X,
  ShieldCheck,
  BarChart3,
  Layers,
  Inbox,
  Activity as ActivityIcon,
  FolderPlus,
  ArrowLeft,
  Clock,
  Info,
  Star,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { PROJECTS, TECHNOLOGIES } from '../data/portfolio';
import { useFirebase } from '../contexts/FirebaseContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  ActivityLogRecord,
  BriefPriority,
  BriefStatus,
  CloudProjectBrief,
  ManagedProjectRecord,
  UpsertProjectInput,
  deleteBriefRecord,
  deleteManagedProject,
  fetchActivityLogs,
  fetchBriefs,
  fetchManagedProjects,
  saveManagedProject,
  submitProjectBriefToFirestore,
  updateBriefAdminFields,
} from '../lib/adminData';
import { BrandMark } from './BrandMark';
import { playChime, playClose, playOpen, playPop, playPress, playTick } from '../utils/sound';

type AdminTab = 'overview' | 'briefs' | 'projects' | 'metrics' | 'activity';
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
    signInWithGoogle,
    signOutUser,
    clearAuthError,
  } = useFirebase();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchBar, setShowSearchBar] = useState(false);

  const [briefs, setBriefs] = useState<CloudProjectBrief[]>([]);
  const [managedProjects, setManagedProjects] = useState<ManagedProjectRecord[]>([]);
  const [logs, setLogs] = useState<ActivityLogRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Brief filter & drawer state
  const [briefSort, setBriefSort] = useState<'newest' | 'oldest'>('newest');
  const [briefFilter, setBriefFilter] = useState<'all' | BriefStatus>('all');
  const [activeBrief, setActiveBrief] = useState<CloudProjectBrief | null>(null);
  const [draftStatus, setDraftStatus] = useState<BriefStatus>('new');
  const [draftPriority, setDraftPriority] = useState<BriefPriority>('normal');
  const [draftNotes, setDraftNotes] = useState('');
  const [savingBrief, setSavingBrief] = useState(false);

  // Managed project modal state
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
    published: true,
    featured: false,
  });
  const [stackInput, setStackInput] = useState('React, TypeScript');
  const [savingProject, setSavingProject] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      const [b, p, l] = await Promise.all([
        fetchBriefs(),
        fetchManagedProjects(),
        fetchActivityLogs(),
      ]);
      setBriefs(b);
      setManagedProjects(p);
      setLogs(l);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to load Firestore dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAll();
    }
  }, [authReady, isAdmin, loadAll]);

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
      showToast(`Updated ${activeBrief.briefCode}`);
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
      showToast(`Deleted ${brief.briefCode}`);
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
        year: String(new Date().getFullYear()),
        summary: '',
        stack: ['React', 'TypeScript'],
        liveUrl: '',
        published: true,
        featured: false,
      });
      setStackInput('React, TypeScript');
    }
    setProjectModalOpen(true);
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
      showToast(editingProject ? 'Project updated' : 'Project added to Firestore');
      setProjectModalOpen(false);
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not save project.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (proj: ManagedProjectRecord) => {
    try {
      await deleteManagedProject(proj.id, proj.name);
      playTick();
      showToast(`Removed ${proj.name}`);
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not delete project.');
    }
  };

  // Explicit one-time migration of browser-saved briefs into Firestore
  const handleSyncLocalBriefs = async () => {
    try {
      const raw = window.localStorage.getItem(LOCAL_BRIEFS_KEY);
      if (!raw) {
        showToast('No local briefs found to sync');
        return;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        showToast('No local briefs found to sync');
        return;
      }
      const existingCodes = new Set(briefs.map((b) => b.briefCode));
      let synced = 0;
      for (const item of parsed.slice(0, 10)) {
        const code = String(item.id ?? '');
        if (!code || existingCodes.has(code)) continue;
        await submitProjectBriefToFirestore({
          briefCode: code,
          projectType: String(item.projectType ?? 'Website'),
          features: Array.isArray(item.features) ? item.features.map(String) : [],
          timeline: String(item.timeline ?? 'Standard'),
          budget: String(item.budget ?? "Let's Discuss"),
          referenceProject: item.referenceProject ? String(item.referenceProject) : '',
          summary: String(item.summary ?? ''),
          clientName: String(item.name ?? 'Client'),
          clientEmail: String(item.email ?? ''),
          organization: String(item.organization ?? ''),
          phone: String(item.phone ?? ''),
          contactMethod:
            item.contactMethod === 'WhatsApp / Phone' || item.contactMethod === 'Either'
              ? item.contactMethod
              : 'Email',
        });
        synced += 1;
      }
      playChime();
      showToast(synced > 0 ? `Synced ${synced} local brief(s) to cloud` : 'All local briefs already synced');
      await loadAll();
    } catch {
      setErrorBanner('Failed to sync local briefs.');
    }
  };

  const handleExportCsv = () => {
    playPress();
    const header = ['Code', 'Client', 'Email', 'Type', 'Timeline', 'Budget', 'Status', 'Priority'];
    const rows = briefs.map((b) => [
      b.briefCode,
      b.clientName,
      b.clientEmail,
      b.projectType,
      b.timeline,
      b.budget,
      b.status,
      b.priority,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `praisetechzw-briefs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Exported briefs CSV');
  };

  // Real computed metrics from Firestore + bundled portfolio
  const counts = useMemo(() => {
    const newCount = briefs.filter((b) => b.status === 'new').length;
    const reviewingCount = briefs.filter((b) => b.status === 'reviewing').length;
    const inProgressCount = briefs.filter((b) => b.status === 'in_progress').length;
    const completedCount = briefs.filter((b) => b.status === 'completed').length;
    const urgentCount = briefs.filter((b) => b.priority === 'urgent' || b.priority === 'high').length;
    const totalProjects = PROJECTS.length + managedProjects.length;
    const liveProjects =
      PROJECTS.filter((p) => p.status === 'Live' || p.status === 'Release').length +
      managedProjects.filter((p) => p.status === 'Live' || p.status === 'Release').length;
    const activeTotal = newCount + reviewingCount + inProgressCount;
    return {
      newCount,
      reviewingCount,
      inProgressCount,
      completedCount,
      urgentCount,
      totalBriefs: briefs.length,
      activeTotal,
      totalProjects,
      liveProjects,
    };
  }, [briefs, managedProjects]);

  // Segmented pill bar percentages (real ratios with sensible visual floor when empty)
  const segments = useMemo(() => {
    const total = counts.newCount + counts.reviewingCount + counts.inProgressCount + counts.completedCount;
    if (total === 0) {
      // Fall back to real portfolio category split so the signature bar is always truthful & vivid
      const apps = PROJECTS.filter((p) => p.category === 'Apps').length;
      const web = PROJECTS.filter((p) => p.category === 'Web').length;
      const games = PROJECTS.filter((p) => p.category === 'Games').length;
      const ai = PROJECTS.filter((p) => p.category === 'AI').length;
      const pt = PROJECTS.length || 1;
      return [
        { label: 'Web Builds', pct: Math.round((web / pt) * 100), count: web, style: 'pink' as const },
        { label: 'Apps', pct: Math.round((apps / pt) * 100), count: apps, style: 'white' as const },
        { label: 'Games', pct: Math.round((games / pt) * 100), count: games, style: 'slate' as const },
        { label: 'AI Tools', pct: Math.max(8, Math.round((ai / pt) * 100)), count: ai, style: 'hatch' as const },
      ];
    }
    return [
      { label: 'New Briefs', pct: Math.round((counts.newCount / total) * 100), count: counts.newCount, style: 'pink' as const },
      { label: 'Reviewing', pct: Math.round((counts.reviewingCount / total) * 100), count: counts.reviewingCount, style: 'white' as const },
      { label: 'In Progress', pct: Math.round((counts.inProgressCount / total) * 100), count: counts.inProgressCount, style: 'slate' as const },
      { label: 'Completed', pct: Math.round((counts.completedCount / total) * 100), count: counts.completedCount, style: 'hatch' as const },
    ];
  }, [counts]);

  // Dual-spline frequency chart computed from real brief & activity timestamps
  const frequencyData = useMemo(() => {
    const now = Date.now();
    const bucketCount = timeRange === '7d' ? 7 : timeRange === '30d' ? 6 : 6;
    const spanMs =
      timeRange === '7d'
        ? 24 * 60 * 60 * 1000
        : timeRange === '30d'
        ? 5 * 24 * 60 * 60 * 1000
        : 60 * 24 * 60 * 60 * 1000;

    return Array.from({ length: bucketCount }).map((_, idx) => {
      const end = now - (bucketCount - 1 - idx) * spanMs;
      const start = end - spanMs;
      const d = new Date(end);
      const label =
        timeRange === '12m'
          ? d.toLocaleDateString(undefined, { month: 'short' })
          : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      const bCount = briefs.filter((b) => b.createdAtMs >= start && b.createdAtMs <= end).length;
      const lCount = logs.filter((l) => l.createdAtMs >= start && l.createdAtMs <= end).length;
      return {
        label,
        briefs: bCount,
        activity: lCount,
      };
    });
  }, [briefs, logs, timeRange]);

  const categoryBreakdown = useMemo(() => {
    const all = [...PROJECTS, ...managedProjects];
    const cats: Array<{ name: string; count: number; color: string }> = [
      { name: 'Web', count: 0, color: '#3B6BFF' },
      { name: 'Apps', count: 0, color: '#E6327C' },
      { name: 'Games', count: 0, color: '#22C55E' },
      { name: 'AI', count: 0, color: '#A855F7' },
    ];
    for (const p of all) {
      const found = cats.find((c) => c.name === p.category);
      if (found) found.count += 1;
    }
    return cats;
  }, [managedProjects]);

  const filteredBriefs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = briefs.filter((b) => {
      if (briefFilter !== 'all' && b.status !== briefFilter) return false;
      if (!q) return true;
      return [b.briefCode, b.clientName, b.clientEmail, b.projectType, b.organization, b.summary]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) =>
      briefSort === 'newest' ? b.createdAtMs - a.createdAtMs : a.createdAtMs - b.createdAtMs
    );
  }, [briefs, briefFilter, briefSort, searchQuery]);

  // Bubble chart percentages (overlapping proportional circles like reference image)
  const bubbles = useMemo(() => {
    const total = briefs.length;
    if (total === 0) {
      const pt = PROJECTS.length + managedProjects.length || 1;
      const web = categoryBreakdown.find((c) => c.name === 'Web')?.count ?? 0;
      const apps = categoryBreakdown.find((c) => c.name === 'Apps')?.count ?? 0;
      const other = Math.max(0, pt - web - apps);
      return {
        primary: { label: 'Web', pct: Math.round((web / pt) * 100) },
        secondary: { label: 'Apps', pct: Math.round((apps / pt) * 100) },
        tertiary: { label: 'Other', pct: Math.round((other / pt) * 100) },
      };
    }
    return {
      primary: { label: 'New', pct: Math.round((counts.newCount / total) * 100) },
      secondary: { label: 'Reviewing', pct: Math.round((counts.reviewingCount / total) * 100) },
      tertiary: { label: 'Active', pct: Math.round((counts.inProgressCount / total) * 100) },
    };
  }, [briefs.length, categoryBreakdown, counts, managedProjects.length]);

  const greetingName = user?.displayName?.split(' ')[0] || 'Praise';

  // ───────────────────────────────────────────────────────────────
  // Auth Gate (Clean Obsidian Sign-In Screen)
  // ───────────────────────────────────────────────────────────────
  if (!authReady || adminChecking) {
    return (
      <div className="min-h-screen bg-[#0D0D12] text-white flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <BrandMark size={48} />
          <p className="type-meta text-white/60">Checking admin session…</p>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#0D0D12] text-white flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="w-full max-w-[440px] rounded-[28px] border border-white/[0.09] bg-[#16161E] p-8 shadow-[0_28px_80px_rgba(0,0,0,0.75)]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BrandMark size={38} />
              <div>
                <p className="font-display text-lg font-extrabold leading-none">PraiseTechzw</p>
                <p className="type-meta text-white/50 mt-1">Admin Console</p>
              </div>
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] border border-white/10 text-[#3B6BFF]">
              <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>

          <h1 className="mt-7 font-display text-2xl font-extrabold tracking-tight">
            {user ? 'Access restricted' : 'Sign in to dashboard'}
          </h1>
          <p className="mt-2 font-sans text-sm leading-relaxed text-white/65">
            {user
              ? `Signed in as ${user.email}, which does not have admin access to this workspace. Sign in with the authorized admin Google account.`
              : `Manage client project briefs, portfolio builds, and live activity backed by Firebase Firestore. Only verified admin accounts (${BOOTSTRAPPED_ADMIN_EMAIL}) can access this console.`}
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 flex items-start justify-between gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/12 px-4 py-3 text-xs text-rose-200"
            >
              <span>{authError}</span>
              <button type="button" onClick={clearAuthError} aria-label="Dismiss error">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5">
            {!user ? (
              <button
                type="button"
                onClick={() => {
                  playPress();
                  signInWithGoogle();
                }}
                className="flex w-full items-center justify-center gap-2.5 rounded-full bg-white px-5 py-3 font-sans text-sm font-semibold text-[#111116] hover:bg-white/90 transition-colors"
              >
                <Sparkles className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                <span>Continue with Google</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playTick();
                  signOutUser();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E6327C] px-5 py-3 font-sans text-sm font-semibold text-white hover:bg-[#cf246a] transition-colors"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out &amp; switch account</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playTick();
                onExit();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 font-sans text-sm font-semibold text-white/80 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Portfolio</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────
  // Authenticated Dark Bento Admin Dashboard (Inspired by Reference)
  // ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0D0D12] text-white font-sans antialiased">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {/* Top Bar matching Reference */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6">
          <div className="flex items-center gap-3">
            <BrandMark size={34} />
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              PraiseTechzw
            </span>
          </div>

          {/* Centered Recessed Pill Tab Bar */}
          <nav
            aria-label="Admin dashboard navigation"
            className="order-3 w-full md:order-2 md:w-auto flex items-center justify-between sm:justify-center gap-1 overflow-x-auto rounded-full border border-white/[0.07] bg-[#16161E] p-1"
          >
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'briefs', label: 'Briefs' },
                { id: 'projects', label: 'Projects' },
                { id: 'metrics', label: 'Metrics' },
                { id: 'activity', label: 'Activity' },
              ] as Array<{ id: AdminTab; label: string }>
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playTick();
                    setTab(item.id);
                  }}
                  className={`relative rounded-full px-4 sm:px-5 py-2 text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-white/55 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-nav-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#32323F]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utility Cluster */}
          <div className="order-2 md:order-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTick();
                setShowSearchBar((s) => !s);
              }}
              aria-label="Toggle dashboard search"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-[#16161E] text-white/75 hover:text-white transition-colors"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playTick();
                setTab('briefs');
              }}
              aria-label={`${counts.newCount} new briefs`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-[#16161E] text-white/75 hover:text-white transition-colors"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {counts.newCount > 0 && (
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#E6327C]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                playTick();
                onExit();
              }}
              aria-label="Back to portfolio"
              title="Back to portfolio"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#16161E] px-3.5 py-2 text-xs font-semibold text-white/75 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Site</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playTick();
                signOutUser();
              }}
              title="Sign out"
              aria-label="Sign out of admin console"
              className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-[#FBBF24] bg-[#262632] flex items-center justify-center text-xs font-bold text-white"
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt={greetingName} className="h-full w-full object-cover" />
              ) : (
                getInitials(user.displayName ?? user.email ?? 'PM')
              )}
            </button>
          </div>
        </header>

        {/* Expandable Global Search */}
        <AnimatePresence>
          {showSearchBar && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-5"
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/45" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search briefs, clients, or projects…"
                  className="w-full rounded-2xl border border-white/[0.1] bg-[#16161E] py-3 pl-11 pr-10 text-sm text-white placeholder:text-white/40 focus:border-[#3B6BFF] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Status / Error Banners */}
        {errorBanner && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            <span>{errorBanner}</span>
            <button type="button" onClick={() => setErrorBanner(null)} aria-label="Dismiss error">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Greeting + Segmented Pill Progress Bar + 3 Hero KPI Numbers */}
        <section className="flex flex-col gap-6 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 max-w-[600px]">
            <h1 className="font-display text-3xl sm:text-[38px] font-bold tracking-tight leading-tight">
              Welcome in,{' '}
              <span className="text-white/50 font-semibold">{greetingName}</span>
            </h1>

            {/* Segmented Horizontal Progress Pill Bar */}
            <div className="mt-5 grid grid-cols-12 gap-2">
              {segments.map((seg, idx) => {
                const spanClass =
                  idx === 0
                    ? 'col-span-3'
                    : idx === 1
                    ? 'col-span-3'
                    : idx === 2
                    ? 'col-span-4'
                    : 'col-span-2';
                const pillStyle =
                  seg.style === 'pink'
                    ? 'bg-[#E6327C] text-white'
                    : seg.style === 'white'
                    ? 'bg-white text-[#111116]'
                    : seg.style === 'slate'
                    ? 'bg-[#3A3A48] text-white'
                    : 'text-white/90 border border-white/10';
                return (
                  <div key={seg.label} className={spanClass}>
                    <p className="mb-1.5 truncate text-[11px] font-medium text-white/60">
                      {seg.label}
                    </p>
                    <div
                      style={seg.style === 'hatch' ? HATCH_BG : undefined}
                      className={`flex h-9 items-center rounded-full px-3 text-xs font-semibold tabular-nums ${pillStyle}`}
                    >
                      {seg.pct}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3 Giant Right-Side Numeric KPIs */}
          <div className="flex flex-wrap items-end gap-7 sm:gap-10">
            {[
              {
                value: counts.totalBriefs,
                badge: `+${counts.newCount}`,
                badgeTone: 'text-[#16A34A]',
                dot: 'bg-[#22C55E]',
                label: 'Project briefs',
              },
              {
                value: counts.totalProjects,
                badge: `${counts.liveProjects}`,
                badgeTone: 'text-[#16A34A]',
                dot: 'bg-[#22C55E]',
                label: 'Portfolio builds',
              },
              {
                value: TECHNOLOGIES.length,
                badge: `${counts.activeTotal}`,
                badgeTone: 'text-[#E6327C]',
                dot: 'bg-[#E6327C]',
                label: 'Active stack',
              },
            ].map((kpi) => (
              <div key={kpi.label} className="min-w-[92px]">
                <div className="flex items-start gap-1.5">
                  <span className="relative mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold tabular-nums shadow-md">
                    <span className={`absolute -top-0.5 -left-0.5 h-2.5 w-2.5 rounded-full ${kpi.dot}`} />
                    <span className={kpi.badgeTone}>{kpi.badge}</span>
                  </span>
                  <span className="font-display text-4xl sm:text-[46px] font-light leading-none tracking-tight text-white tabular-nums">
                    {kpi.value}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-white/55">{kpi.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ─────────────────────────────────────────────────────────── */}
        {/* OVERVIEW TAB — Faithful Dark Bento Grid Layout             */}
        {/* ─────────────────────────────────────────────────────────── */}
        {tab === 'overview' && (
          <div className="space-y-4">
            {/* Middle Bento Row (Summary | Dual-Spline Chart | Cobalt Blue Spotlight Card) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Summary + Frequency Combined Glass Panel */}
              <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#17171E]">
                {/* Left: Summary Status Rows */}
                <div className="flex flex-col justify-between border-b border-white/[0.07] md:border-b-0 md:border-r p-5">
                  <div>
                    <h2 className="font-display text-base font-bold text-white">Summary</h2>
                    <div className="mt-4 space-y-2.5">
                      {(
                        [
                          { id: 'new' as const, label: 'New Briefs', count: counts.newCount, dot: 'bg-[#4F6BFF]' },
                          { id: 'in_progress' as const, label: 'In Progress', count: counts.inProgressCount, dot: 'bg-[#22C55E]' },
                          { id: 'reviewing' as const, label: 'Reviewing', count: counts.reviewingCount, dot: 'bg-[#E6327C]' },
                        ]
                      ).map((row) => (
                        <button
                          key={row.id}
                          type="button"
                          onClick={() => {
                            playTick();
                            setBriefFilter(row.id);
                            setTab('briefs');
                          }}
                          className="flex w-full items-center justify-between rounded-2xl border border-white/[0.06] bg-[#23232E] px-3.5 py-2.5 text-xs font-medium text-white/90 hover:border-white/20 transition-colors"
                        >
                          <span className="inline-flex items-center gap-2">
                            <span className={`h-2 w-2 rounded-full ${row.dot}`} />
                            <span>{row.label}</span>
                          </span>
                          <span className="inline-flex min-w-[30px] items-center justify-center rounded-full bg-white/[0.09] px-2 py-0.5 type-meta text-white">
                            {row.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="mt-5 flex items-start gap-2 text-[11px] leading-snug text-white/50">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/60" aria-hidden="true" />
                    <span>
                      {counts.totalBriefs === 0
                        ? 'Briefs submitted from your portfolio appear here live via Firestore.'
                        : `${counts.completedCount} completed · ${counts.urgentCount} high-priority brief(s) tracked.`}
                    </span>
                  </p>
                </div>

                {/* Center: Smooth Dual-Spline Frequency Chart */}
                <div className="p-5 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-base font-bold text-white">
                      Brief &amp; activity frequency
                    </h2>
                    <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#111117] p-0.5">
                      {(
                        [
                          { id: '12m', label: '12 months' },
                          { id: '30d', label: '30 days' },
                          { id: '7d', label: '1 week' },
                        ] as Array<{ id: TimeRange; label: string }>
                      ).map((r) => {
                        const active = timeRange === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              playTick();
                              setTimeRange(r.id);
                            }}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                              active ? 'bg-[#32323F] text-white' : 'text-white/50 hover:text-white'
                            }`}
                          >
                            {r.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4 h-[215px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={frequencyData} margin={{ top: 12, right: 12, left: -24, bottom: 0 }}>
                        <XAxis
                          dataKey="label"
                          stroke="rgba(255,255,255,0.28)"
                          tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          stroke="rgba(255,255,255,0.28)"
                          tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: '#23232F',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderRadius: '14px',
                            color: '#FFFFFF',
                            fontSize: '12px',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="briefs"
                          name="Briefs"
                          stroke="#5C6CFF"
                          strokeWidth={2.4}
                          dot={{ r: 3, fill: '#5C6CFF', strokeWidth: 0 }}
                          activeDot={{ r: 6, fill: '#FFFFFF', stroke: '#5C6CFF', strokeWidth: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="activity"
                          name="Admin Actions"
                          stroke="#E6327C"
                          strokeWidth={2.2}
                          dot={{ r: 2.5, fill: '#E6327C', strokeWidth: 0 }}
                          activeDot={{ r: 5, fill: '#FFFFFF', stroke: '#E6327C', strokeWidth: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Right: Signature Electric Cobalt-Blue Spotlight Card */}
              <div className="lg:col-span-3 relative flex flex-col justify-between overflow-hidden rounded-[26px] bg-[#2563EB] p-5 text-white shadow-[0_18px_40px_rgba(37,99,235,0.3)]">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-lg font-bold leading-tight">
                      Client Pipeline
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        playOpen();
                        setTab('briefs');
                      }}
                      aria-label="Open briefs inbox"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors"
                    >
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-3 text-xs sm:text-[13px] leading-relaxed text-white/85">
                    Protected by verified Google Admin RBAC and strict Firestore rules keeping client emails private.
                  </p>
                </div>

                {/* Floating Slightly Tilted White Priority Cards (Reference signature detail) */}
                <div className="mt-6 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      playTick();
                      setBriefFilter('new');
                      setTab('briefs');
                    }}
                    className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 text-left text-[#111116] shadow-[0_12px_26px_rgba(12,26,80,0.35)] -rotate-[2deg] hover:rotate-0 transition-transform"
                  >
                    <span className="font-sans text-xs font-bold">Priority</span>
                    <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#111116] px-1.5 text-[11px] font-bold text-white tabular-nums">
                      {counts.urgentCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTick();
                      setBriefFilter('all');
                      setTab('briefs');
                    }}
                    className="flex w-full items-center justify-between rounded-2xl bg-white/95 px-4 py-3 text-left text-[#111116] shadow-[0_10px_22px_rgba(12,26,80,0.3)] rotate-[1.5deg] hover:rotate-0 transition-transform"
                  >
                    <span className="font-sans text-xs font-bold">Open Briefs</span>
                    <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#111116] px-1.5 text-[11px] font-bold text-white tabular-nums">
                      {counts.activeTotal}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Bento Row (Active Briefs | Overlapping Bubble Stats | Quick Actions) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Active Briefs + Overlapping Statistics */}
              <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-[minmax(0,1.45fr)_250px] overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#17171E]">
                {/* Active Briefs Cards */}
                <div className="p-5 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-white">Active briefs</h2>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Sort briefs"
                        value={briefSort}
                        onChange={(e) => setBriefSort(e.target.value as 'newest' | 'oldest')}
                        className="rounded-full border border-white/[0.1] bg-[#22222C] px-3 py-1 text-[11px] font-semibold text-white/85 focus:outline-none"
                      >
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                      </select>
                      <select
                        aria-label="Filter briefs by status"
                        value={briefFilter}
                        onChange={(e) => setBriefFilter(e.target.value as 'all' | BriefStatus)}
                        className="rounded-full border border-white/[0.1] bg-[#22222C] px-3 py-1 text-[11px] font-semibold text-white/85 focus:outline-none"
                      >
                        <option value="all">All</option>
                        <option value="new">New</option>
                        <option value="reviewing">Reviewing</option>
                        <option value="in_progress">In Progress</option>
                      </select>
                    </div>
                  </div>

                  {filteredBriefs.length > 0 ? (
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {filteredBriefs.slice(0, 2).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => openBriefDrawer(b)}
                          className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#22222D] p-4 text-left hover:border-white/25 transition-colors"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                  STATUS_META[b.status].pillClass
                                }`}
                              >
                                {STATUS_META[b.status].label}
                              </span>
                              <div className="text-right">
                                <p className="type-meta text-[10px] text-white/75">{b.briefCode}</p>
                                <p className="text-[10px] text-white/45">{formatRelative(b.createdAtMs)}</p>
                              </div>
                            </div>
                            <p className="mt-3 text-xs leading-relaxed text-white/80 line-clamp-2">
                              {b.summary || `${b.projectType} · ${b.timeline}`}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center gap-2.5">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#3B6BFF]/25 text-[11px] font-bold text-[#93C5FD]">
                              {getInitials(b.clientName)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-white">{b.clientName}</p>
                              <p className="truncate text-[10.5px] text-white/50">{b.clientEmail}</p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-[#1D1D26] p-6 text-center">
                      <Inbox className="h-6 w-6 text-white/40" aria-hidden="true" />
                      <p className="mt-2 font-sans text-xs font-semibold text-white/80">
                        No client briefs yet
                      </p>
                      <p className="mt-1 text-[11px] text-white/45 max-w-[26ch]">
                        New submissions from Start a Project land directly in Firestore here.
                      </p>
                      <button
                        type="button"
                        onClick={handleSyncLocalBriefs}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/[0.15]"
                      >
                        <Upload className="h-3 w-3" aria-hidden="true" />
                        <span>Sync Local Briefs</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Overlapping Proportional Statistics Bubbles (Reference signature visual) */}
                <div className="border-t border-white/[0.07] md:border-t-0 md:border-l p-5 flex flex-col">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-white">Statistics</h2>
                    <button
                      type="button"
                      onClick={() => {
                        playTick();
                        setTab('metrics');
                      }}
                      aria-label="Open metrics view"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#23232E] text-white/75 hover:text-white"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="relative mt-2 flex-1 min-h-[185px]">
                    {/* Primary Magenta Bubble */}
                    <div className="absolute left-0 top-6 flex h-[118px] w-[118px] flex-col items-center justify-center rounded-full bg-[#E6327C] text-white shadow-[0_12px_28px_rgba(230,50,124,0.38)]">
                      <span className="font-display text-2xl font-bold tabular-nums">
                        {bubbles.primary.pct}%
                      </span>
                      <span className="text-[11px] text-white/90">{bubbles.primary.label}</span>
                    </div>

                    {/* Secondary Hatched Slate Bubble */}
                    <div
                      style={HATCH_BG}
                      className="absolute right-2 top-1 flex h-[68px] w-[68px] flex-col items-center justify-center rounded-full border border-white/12 text-white"
                    >
                      <span className="font-display text-sm font-bold tabular-nums">
                        {bubbles.tertiary.pct}%
                      </span>
                      <span className="text-[9.5px] text-white/70">{bubbles.tertiary.label}</span>
                    </div>

                    {/* Tertiary Cobalt-Blue Bubble */}
                    <div className="absolute right-0 bottom-0 flex h-[86px] w-[86px] flex-col items-center justify-center rounded-full bg-[#4345FF] text-white shadow-[0_12px_26px_rgba(67,69,255,0.4)]">
                      <span className="font-display text-lg font-bold tabular-nums">
                        {bubbles.secondary.pct}%
                      </span>
                      <span className="text-[10px] text-white/90">{bubbles.secondary.label}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions Card (Clean, Real Actions — No AI Chatbot) */}
              <div className="lg:col-span-4 rounded-[26px] border border-white/[0.08] bg-[#17171E] p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-white/60">Hi, {greetingName}</p>
                  <h2 className="mt-1 font-display text-lg font-bold text-white">
                    Workspace actions
                  </h2>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => openProjectEditor()}
                      className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-[#23232E] px-3.5 py-3 text-left text-xs font-semibold text-white/90 hover:border-[#3B6BFF]/60 hover:bg-[#282838] transition-colors"
                    >
                      <FolderPlus className="h-4 w-4 text-[#FBBF24]" aria-hidden="true" />
                      <span>Add project</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSyncLocalBriefs}
                      className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-[#23232E] px-3.5 py-3 text-left text-xs font-semibold text-white/90 hover:border-[#E6327C]/60 hover:bg-[#282838] transition-colors"
                    >
                      <Upload className="h-4 w-4 text-[#E6327C]" aria-hidden="true" />
                      <span>Sync local</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-[#23232E] px-3.5 py-3 text-left text-xs font-semibold text-white/90 hover:border-emerald-400/60 hover:bg-[#282838] transition-colors"
                    >
                      <Download className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      <span>Export CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playTick();
                        loadAll();
                      }}
                      className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-[#23232E] px-3.5 py-3 text-left text-xs font-semibold text-white/90 hover:border-violet-400/60 hover:bg-[#282838] transition-colors"
                    >
                      <RefreshCw
                        className={`h-4 w-4 text-[#A78BFA] ${loading ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>

                {/* Quick Jump Search Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    playTick();
                    setTab('briefs');
                  }}
                  className="mt-4 relative"
                >
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find brief or client…"
                    className="w-full rounded-full border border-white/[0.08] bg-[#262632] py-2.5 pl-4 pr-10 text-xs text-white placeholder:text-white/45 focus:border-[#3B6BFF] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Search briefs"
                    className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#323242] text-white/80 hover:text-white"
                  >
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────── */}
        {/* BRIEFS TAB — Full Firestore Client Briefs Inbox            */}
        {/* ─────────────────────────────────────────────────────────── */}
        {tab === 'briefs' && (
          <div className="rounded-[26px] border border-white/[0.08] bg-[#17171E] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/[0.07]">
              <div>
                <h2 className="font-display text-xl font-bold text-white">Client Briefs Inbox</h2>
                <p className="mt-0.5 text-xs text-white/55">
                  {filteredBriefs.length} brief(s) matching current filters
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'new', 'reviewing', 'in_progress', 'completed', 'archived'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      playTick();
                      setBriefFilter(s);
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      briefFilter === s
                        ? 'bg-[#3B6BFF] text-white'
                        : 'bg-[#23232E] text-white/65 hover:text-white'
                    }`}
                  >
                    {s.replace('_', ' ')}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.15]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            {filteredBriefs.length === 0 ? (
              <div className="py-14 text-center">
                <Inbox className="mx-auto h-8 w-8 text-white/30" />
                <p className="mt-3 font-display text-base font-bold text-white">No briefs found</p>
                <p className="mt-1 text-xs text-white/50">
                  Submit a project via the portfolio&apos;s Start a Project flow or sync browser-saved briefs.
                </p>
                <button
                  type="button"
                  onClick={handleSyncLocalBriefs}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#E6327C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#cf246a]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Sync Local Briefs</span>
                </button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {filteredBriefs.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => openBriefDrawer(b)}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#21212B] p-4 text-left hover:border-white/25 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${STATUS_META[b.status].pillClass}`}>
                          {STATUS_META[b.status].label}
                        </span>
                        <span className="type-meta text-[10.5px] text-white/60">{b.briefCode}</span>
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-white">
                        {b.projectType}
                      </h3>
                      <p className="mt-1 text-xs text-white/65 line-clamp-2">
                        {b.summary || `${b.timeline} · ${b.budget}`}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-xs">
                      <span className="truncate font-semibold text-white/90">{b.clientName}</span>
                      <span className="type-meta text-[#FBBF24] shrink-0">{b.budget}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────── */}
        {/* PROJECTS TAB — Firestore CRUD + Built-In Showcase          */}
        {/* ─────────────────────────────────────────────────────────── */}
        {tab === 'projects' && (
          <div className="space-y-4">
            <div className="rounded-[26px] border border-white/[0.08] bg-[#17171E] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Cloud-Managed Projects</h2>
                  <p className="text-xs text-white/55">
                    Stored in Firebase Firestore ({managedProjects.length} custom entries)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openProjectEditor()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Project</span>
                </button>
              </div>

              {managedProjects.length === 0 ? (
                <div className="py-10 text-center">
                  <Layers className="mx-auto h-7 w-7 text-white/30" />
                  <p className="mt-2 text-sm font-semibold text-white/80">No custom cloud projects yet</p>
                  <p className="mt-1 text-xs text-white/50">Click Add Project to publish or draft a new portfolio item in Firestore.</p>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {managedProjects.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#21212B] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                            {p.published ? (
                              <Globe className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Lock className="h-3 w-3 text-amber-400" />
                            )}
                            {p.published ? 'Published' : 'Draft'}
                          </span>
                          {p.featured && (
                            <Star className="h-3.5 w-3.5 text-[#FBBF24] fill-[#FBBF24]" />
                          )}
                        </div>
                        <h3 className="mt-2.5 font-display text-base font-bold text-white">{p.name}</h3>
                        <p className="text-xs text-white/60">{p.subtitle}</p>
                        <p className="mt-2 text-xs text-white/75 line-clamp-2">{p.summary}</p>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
                        <span className="type-meta text-[10.5px] text-[#A78BFA]">
                          {p.category} · {p.status}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openProjectEditor(p)}
                            aria-label={`Edit ${p.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.08] text-white hover:bg-white/[0.16]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(p)}
                            aria-label={`Delete ${p.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[26px] border border-white/[0.08] bg-[#17171E] p-5 sm:p-6">
              <h3 className="font-display text-base font-bold text-white">
                Built-In Showcase Projects ({PROJECTS.length})
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {PROJECTS.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-white/[0.07] bg-[#21212B] p-3.5"
                  >
                    <p className="font-display text-sm font-bold text-white truncate">{p.name}</p>
                    <p className="mt-0.5 text-[11px] text-white/55 truncate">{p.subtitle}</p>
                    <p className="mt-2 type-meta text-[10px] text-[#93C5FD]">
                      {p.category} · {p.status} · {p.year}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────── */}
        {/* METRICS TAB                                                 */}
        {/* ─────────────────────────────────────────────────────────── */}
        {tab === 'metrics' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-[26px] border border-white/[0.08] bg-[#17171E] p-6">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4.5 w-4.5 text-[#3B6BFF]" />
                <h2 className="font-display text-lg font-bold text-white">Projects by Category</h2>
              </div>
              <div className="mt-5 h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryBreakdown} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.65)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#23232F',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '14px',
                        color: '#FFFFFF',
                      }}
                    />
                    <Bar dataKey="count" radius={[12, 12, 0, 0]}>
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-[26px] border border-white/[0.08] bg-[#17171E] p-6">
              <h2 className="font-display text-lg font-bold text-white">Top Used Technologies</h2>
              <div className="mt-4 space-y-3">
                {TECHNOLOGIES.slice(0, 6).map((t) => {
                  const used = PROJECTS.filter((p) =>
                    p.stack.some((s) => s.toLowerCase().includes(t.name.toLowerCase()))
                  ).length;
                  const pct = Math.min(100, Math.round((used / PROJECTS.length) * 100));
                  return (
                    <div key={t.name}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">{t.name}</span>
                        <span className="type-meta text-white/60">{used} projects</span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.max(6, pct)}%`, backgroundColor: t.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────── */}
        {/* ACTIVITY TAB                                                */}
        {/* ─────────────────────────────────────────────────────────── */}
        {tab === 'activity' && (
          <div className="rounded-[26px] border border-white/[0.08] bg-[#17171E] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
              <div className="flex items-center gap-2">
                <ActivityIcon className="h-4.5 w-4.5 text-[#E6327C]" />
                <h2 className="font-display text-xl font-bold text-white">Activity Log</h2>
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.14]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
            {logs.length === 0 ? (
              <p className="py-12 text-center text-xs text-white/50">
                No admin actions recorded yet. Brief updates and project changes will appear here automatically.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-white/[0.06]">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-white">
                        {log.action} <span className="text-[#93C5FD]">· {log.target}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/45">{log.actorEmail}</p>
                    </div>
                    <span className="type-meta text-[10.5px] text-white/50 shrink-0 inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatRelative(log.createdAtMs)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-[#12121A] px-4 py-2.5 text-xs font-semibold text-white shadow-2xl"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Brief Detail Drawer */}
      <AnimatePresence>
        {activeBrief && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              playClose();
              setActiveBrief(null);
            }}
            className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-md"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-[480px] flex-col border-l border-white/[0.1] bg-[#16161E] text-white"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
                <div>
                  <p className="type-eyebrow text-[#E6327C]">{activeBrief.briefCode}</p>
                  <h3 className="mt-0.5 font-display text-lg font-bold">{activeBrief.projectType}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveBrief(null)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
                <div className="rounded-2xl border border-white/[0.08] bg-[#1F1F29] p-4 space-y-1.5 text-xs">
                  <p className="font-bold text-white text-sm">{activeBrief.clientName}</p>
                  <p className="text-white/70">{activeBrief.clientEmail}</p>
                  {activeBrief.phone && <p className="text-white/60">{activeBrief.phone}</p>}
                  {activeBrief.organization && (
                    <p className="text-white/60">{activeBrief.organization}</p>
                  )}
                  <p className="pt-2 text-white/80">
                    <strong>Timeline:</strong> {activeBrief.timeline} · <strong>Budget:</strong> {activeBrief.budget}
                  </p>
                  {activeBrief.features.length > 0 && (
                    <p className="text-white/70">
                      <strong>Scope:</strong> {activeBrief.features.join(', ')}
                    </p>
                  )}
                </div>

                {activeBrief.summary && (
                  <p className="text-xs leading-relaxed text-white/80">{activeBrief.summary}</p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-semibold text-white/70">
                    Status
                    <select
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value as BriefStatus)}
                      className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#22222C] px-3 py-2 text-xs text-white"
                    >
                      <option value="new">New</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="archived">Archived</option>
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-white/70">
                    Priority
                    <select
                      value={draftPriority}
                      onChange={(e) => setDraftPriority(e.target.value as BriefPriority)}
                      className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#22222C] px-3 py-2 text-xs text-white"
                    >
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </label>
                </div>

                <label className="block text-xs font-semibold text-white/70">
                  Private Admin Notes
                  <textarea
                    rows={4}
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Quote notes, follow-up call date, or build milestones…"
                    className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#22222C] p-3 text-xs text-white placeholder:text-white/35"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${activeBrief.clientEmail}?subject=${encodeURIComponent(
                      `Re: Project Brief ${activeBrief.briefCode}`
                    )}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#111116]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Email Client</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteBrief(activeBrief)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setActiveBrief(null)}
                  className="rounded-full bg-white/[0.07] px-4 py-2 text-xs font-semibold text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingBrief}
                  onClick={handleSaveBrief}
                  className="rounded-full bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
                >
                  {savingBrief ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit Managed Project Modal */}
      <AnimatePresence>
        {projectModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setProjectModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          >
            <motion.form
              onSubmit={handleSaveProject}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[520px] rounded-[26px] border border-white/[0.1] bg-[#16161E] p-6 text-white space-y-4 max-h-[90dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">
                  {editingProject ? 'Edit Project' : 'New Cloud Project'}
                </h3>
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  value={projForm.name}
                  onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
                  placeholder="Project Name *"
                  className="rounded-xl border border-white/[0.1] bg-[#22222C] px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  value={projForm.subtitle}
                  onChange={(e) => setProjForm({ ...projForm, subtitle: e.target.value })}
                  placeholder="Short Subtitle *"
                  className="rounded-xl border border-white/[0.1] bg-[#22222C] px-3.5 py-2.5 text-xs text-white"
                />
                <select
                  value={projForm.category}
                  onChange={(e) =>
                    setProjForm({ ...projForm, category: e.target.value as UpsertProjectInput['category'] })
                  }
                  className="rounded-xl border border-white/[0.1] bg-[#22222C] px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="Web">Web</option>
                  <option value="Apps">Apps</option>
                  <option value="Games">Games</option>
                  <option value="AI">AI</option>
                </select>
                <select
                  value={projForm.status}
                  onChange={(e) =>
                    setProjForm({ ...projForm, status: e.target.value as UpsertProjectInput['status'] })
                  }
                  className="rounded-xl border border-white/[0.1] bg-[#22222C] px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="Live">Live</option>
                  <option value="Release">Release</option>
                  <option value="Beta">Beta</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Demo">Demo</option>
                </select>
              </div>

              <textarea
                required
                rows={3}
                value={projForm.summary}
                onChange={(e) => setProjForm({ ...projForm, summary: e.target.value })}
                placeholder="Project summary *"
                className="w-full rounded-xl border border-white/[0.1] bg-[#22222C] px-3.5 py-2.5 text-xs text-white"
              />

              <input
                value={stackInput}
                onChange={(e) => setStackInput(e.target.value)}
                placeholder="Stack (comma-separated, e.g. React, TypeScript, Firebase)"
                className="w-full rounded-xl border border-white/[0.1] bg-[#22222C] px-3.5 py-2.5 text-xs text-white"
              />

              <input
                value={projForm.liveUrl}
                onChange={(e) => setProjForm({ ...projForm, liveUrl: e.target.value })}
                placeholder="Live URL (optional)"
                className="w-full rounded-xl border border-white/[0.1] bg-[#22222C] px-3.5 py-2.5 text-xs text-white"
              />

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={projForm.published}
                    onChange={(e) => setProjForm({ ...projForm, published: e.target.checked })}
                  />
                  <span>Published</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={projForm.featured}
                    onChange={(e) => setProjForm({ ...projForm, featured: e.target.checked })}
                  />
                  <span>Featured</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="rounded-full bg-white/[0.08] px-4 py-2 text-xs font-semibold text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProject}
                  className="rounded-full bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
                >
                  {savingProject ? 'Saving…' : editingProject ? 'Update' : 'Create Project'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
