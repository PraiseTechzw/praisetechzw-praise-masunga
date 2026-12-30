import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Kanban,
  LayoutGrid,
  ListTodo,
  Table2,
  CalendarRange,
  ShieldCheck,
  Plus,
  Search,
  Download,
  Github,
  Globe,
  Tag,
  Lock,
  Lightbulb,
  CheckCircle2,
  Circle,
  Trash2,
  Zap,
  Rocket,
  AlertTriangle,
  ArrowRight,
  Clock,
  Timer,
  Megaphone,
  CheckSquare,
} from 'lucide-react';
import {
  PROJECT_STAGES,
  PRIORITY_META,
  TASK_KIND_META,
  TASK_STATUSES,
  ProjectStage,
  TaskKind,
  TaskStatus,
  UpsertWorkspaceProjectInput,
  WorkspacePriority,
  WorkspaceProject,
  WorkspaceTask,
  computeShipReadiness,
  deleteWorkspaceProject,
  deleteWorkspaceTask,
  exportWorkspaceCsv,
  patchWorkspaceProject,
  patchWorkspaceTask,
  saveWorkspaceProject,
  saveWorkspaceTask,
} from '../../lib/workspaceData';
import {
  GitHubAuditSummary,
  GitHubRepo,
  GitHubRepoAuditItem,
  GitHubSnapshot,
  fetchGitHubRepoAudit,
} from '../../lib/github';
import { WorkspaceInspectorDrawer } from './WorkspaceInspectorDrawer';
import { WorkspaceRepoAuditView } from './WorkspaceRepoAuditView';
import { WorkspaceKanbanBoard } from './WorkspaceKanbanBoard';
import { TaskDetailDrawer } from './TaskDetailDrawer';
import { WorkspaceSprintsView } from './WorkspaceSprintsView';
import { WorkspaceChangelogPanel } from './WorkspaceChangelogPanel';
import type {
  ChangelogEntry,
  UpsertChangelogInput,
  WorkspaceSprint,
} from '../../lib/projectOsExtras';

type WorkspaceView = 'pipeline' | 'tasks' | 'sprints' | 'matrix' | 'roadmap' | 'audit' | 'changelog';
type QuickFilter =
  | 'all'
  | 'private'
  | 'public'
  | 'concept'
  | 'no_deploy'
  | 'no_release'
  | 'no_tag'
  | 'urgent';

interface ProjectWorkspacePanelProps {
  username: string;
  projects: WorkspaceProject[];
  tasks: WorkspaceTask[];
  sprints?: WorkspaceSprint[];
  changelogEntries?: ChangelogEntry[];
  ghSnapshot: GitHubSnapshot | null;
  onRefreshGitHub: () => Promise<void>;
  onSendToPortfolio: (project: WorkspaceProject) => void;
  onOpenPublicChangelog?: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

function repoToCategory(repo: GitHubRepo): WorkspaceProject['category'] {
  const lang = (repo.language ?? '').toLowerCase();
  const text = `${repo.name} ${repo.description ?? ''} ${(repo.topics ?? []).join(' ')}`.toLowerCase();
  if (text.includes('game') || text.includes('wordverse') || text.includes('tsoro')) return 'Games';
  if (text.includes('ai') || text.includes('gemini') || text.includes('llm') || lang === 'python') {
    return 'AI';
  }
  if (lang === 'kotlin' || lang === 'dart' || lang === 'java' || text.includes('android')) {
    return 'Apps';
  }
  if (text.includes('cli') || text.includes('tool') || lang === 'shell') return 'Tooling';
  return 'Web';
}

export const ProjectWorkspacePanel: React.FC<ProjectWorkspacePanelProps> = ({
  username,
  projects,
  tasks,
  sprints = [],
  changelogEntries = [],
  ghSnapshot,
  onRefreshGitHub,
  onSendToPortfolio,
  onOpenPublicChangelog,
  onNotify,
}) => {
  const [view, setView] = useState<WorkspaceView>('pipeline');
  const [query, setQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');

  // Quick capture bar
  const [captureMode, setCaptureMode] = useState<'idea' | 'task'>('idea');
  const [captureText, setCaptureText] = useState('');
  const [capturing, setCapturing] = useState(false);

  // Drag state
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dropCol, setDropCol] = useState<string | null>(null);

  // Inspector drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<WorkspaceProject | null>(null);

  // Task detail drawer state
  const [editingTask, setEditingTask] = useState<WorkspaceTask | null>(null);
  const [changelogSeed, setChangelogSeed] = useState<Partial<UpsertChangelogInput> | null>(null);

  // Inline quick task creation inside task board
  const [colDraft, setColDraft] = useState<Record<string, string>>({});

  // GitHub Repo Audit state
  const [audit, setAudit] = useState<GitHubAuditSummary | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [syncingLinked, setSyncingLinked] = useState(false);

  const runAudit = useCallback(
    async (force = false) => {
      if (!ghSnapshot?.repos?.length) {
        await onRefreshGitHub();
        return;
      }
      setAuditLoading(true);
      setAuditError(null);
      try {
        const result = await fetchGitHubRepoAudit(ghSnapshot.repos, force, 18);
        setAudit(result);
      } catch (err) {
        setAuditError(err instanceof Error ? err.message : 'Unable to scan repositories.');
      } finally {
        setAuditLoading(false);
      }
    },
    [ghSnapshot, onRefreshGitHub]
  );

  // Auto-run audit once when switching to audit view if empty
  useEffect(() => {
    if (view === 'audit' && !audit && !auditLoading && ghSnapshot?.repos?.length) {
      void runAudit(false);
    }
  }, [view, audit, auditLoading, ghSnapshot, runAudit]);

  // Derived metrics
  const stats = useMemo(() => {
    const active = projects.filter((p) => p.stage !== 'archived');
    const building = active.filter((p) =>
      ['planning', 'building', 'testing', 'shipping'].includes(p.stage)
    ).length;
    const live = active.filter((p) => p.stage === 'live' || p.hasDeploy).length;
    const ideas = active.filter((p) => p.stage === 'idea').length;
    const missingRelease = active.filter((p) => !p.hasRelease && p.stage !== 'idea').length;
    const missingDeploy = active.filter(
      (p) => !p.hasDeploy && !p.liveUrl.trim() && p.stage !== 'idea'
    ).length;
    const openTasks = tasks.filter((t) => t.status !== 'done').length;
    const avgReadiness =
      active.length > 0
        ? Math.round(
            active.reduce((sum, p) => sum + computeShipReadiness(p).score, 0) / active.length
          )
        : 0;
    return {
      total: active.length,
      building,
      live,
      ideas,
      missingRelease,
      missingDeploy,
      openTasks,
      avgReadiness,
    };
  }, [projects, tasks]);

  const projectMap = useMemo(() => {
    const m = new Map<string, WorkspaceProject>();
    projects.forEach((p) => m.set(p.id, p));
    return m;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (quickFilter === 'private' && p.visibility !== 'private') return false;
      if (quickFilter === 'public' && p.visibility !== 'public') return false;
      if (quickFilter === 'concept' && p.visibility !== 'concept') return false;
      if (quickFilter === 'no_deploy' && (p.hasDeploy || p.liveUrl.trim())) return false;
      if (quickFilter === 'no_release' && p.hasRelease) return false;
      if (quickFilter === 'no_tag' && (p.hasTag || p.releaseTag.trim())) return false;
      if (quickFilter === 'urgent' && !['urgent', 'high'].includes(p.priority)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.repoSlug.toLowerCase().includes(q) ||
        p.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [projects, query, quickFilter]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (quickFilter === 'urgent' && !['urgent', 'high'].includes(t.priority)) return false;
      if (!q) return true;
      const projTitle = projectMap.get(t.projectId)?.title ?? '';
      return (
        t.title.toLowerCase().includes(q) ||
        t.details.toLowerCase().includes(q) ||
        projTitle.toLowerCase().includes(q)
      );
    });
  }, [tasks, query, quickFilter, projectMap]);

  const handleQuickCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = captureText.trim();
    if (!text) return;
    setCapturing(true);
    try {
      if (captureMode === 'idea') {
        await saveWorkspaceProject({
          title: text.slice(0, 100),
          tagline: 'Captured idea — click to flesh out specs, repo & launch date.',
          stage: 'idea',
          priority: 'medium',
          visibility: 'concept',
          category: 'Idea',
          repoSlug: '',
          repoUrl: '',
          liveUrl: '',
          releaseTag: '',
          targetDate: '',
          progress: 0,
          stack: [],
          hasDeploy: false,
          hasRelease: false,
          hasTag: false,
          hasReadme: false,
          hasTests: false,
          onPortfolio: false,
          notes: '',
          portfolioId: '',
        });
        onNotify(`Idea captured: ${text}`, 'success');
      } else {
        await saveWorkspaceTask({
          projectId: '',
          title: text.slice(0, 140),
          details: '',
          status: 'todo',
          priority: 'medium',
          kind: 'feature',
          dueDate: '',
          githubRef: '',
        });
        onNotify(`Task added: ${text}`, 'success');
      }
      setCaptureText('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save item.', 'error');
    } finally {
      setCapturing(false);
    }
  };

  const handleSaveProject = async (
    input: UpsertWorkspaceProjectInput,
    existing: WorkspaceProject | null
  ) => {
    try {
      await saveWorkspaceProject(input, existing);
      onNotify(existing ? `Updated ${input.title}` : `Created ${input.title}`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save project.', 'error');
      throw err;
    }
  };

  const handleDeleteProject = async (project: WorkspaceProject) => {
    try {
      await deleteWorkspaceProject(project);
      onNotify(`Deleted ${project.title}`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete project.', 'error');
      throw err;
    }
  };

  const handlePatchProject = async (
    project: WorkspaceProject,
    patch: Partial<Pick<WorkspaceProject, 'stage' | 'priority' | 'visibility' | 'category'>>,
    reason?: string
  ) => {
    try {
      await patchWorkspaceProject(project, patch);
      onNotify(`Moved ${project.title} → ${reason || patch.stage || 'updated'}`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update project.', 'error');
    }
  };

  const handleQuickCreateProject = async (
    title: string,
    stage: ProjectStage,
    priority: WorkspacePriority,
    extra?: Partial<Pick<WorkspaceProject, 'visibility' | 'category'>>
  ) => {
    try {
      await saveWorkspaceProject({
        title: title.slice(0, 100),
        tagline: '',
        stage,
        priority,
        visibility: extra?.visibility ?? (stage === 'idea' ? 'concept' : 'private'),
        category: extra?.category ?? (stage === 'idea' ? 'Idea' : 'Apps'),
        repoSlug: '',
        repoUrl: '',
        liveUrl: '',
        releaseTag: '',
        targetDate: '',
        progress: stage === 'live' ? 100 : stage === 'shipping' ? 85 : stage === 'testing' ? 70 : stage === 'building' ? 40 : 0,
        stack: [],
        hasDeploy: stage === 'live',
        hasRelease: false,
        hasTag: false,
        hasReadme: false,
        hasTests: false,
        onPortfolio: false,
        notes: '',
        portfolioId: '',
      });
      onNotify(`Added ${title} to ${stage}`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not create project.', 'error');
      throw err;
    }
  };

  const handleMoveTaskStatus = async (task: WorkspaceTask, status: TaskStatus) => {
    if (task.status === status) return;
    try {
      await patchWorkspaceTask(task, { status });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not move task.', 'error');
    }
  };

  const handleAddTask = async (
    title: string,
    projectId: string,
    kind: TaskKind,
    priority: WorkspacePriority,
    status: TaskStatus = 'todo'
  ) => {
    try {
      await saveWorkspaceTask({
        projectId,
        title,
        details: '',
        status,
        priority,
        kind,
        dueDate: '',
        githubRef: '',
      });
      onNotify('Task added', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not add task.', 'error');
    }
  };

  const handleTrackRepo = async (item: GitHubRepoAuditItem) => {
    const existing = projects.find(
      (p) => p.repoSlug.trim().toLowerCase() === item.repo.full_name.toLowerCase()
    );
    const nextStage: ProjectStage = item.repo.archived
      ? 'archived'
      : item.hasDeploy && item.hasRelease
        ? 'live'
        : item.hasDeploy || item.hasRelease
          ? 'shipping'
          : 'building';

    await saveWorkspaceProject(
      {
        title: existing?.title || item.repo.name,
        tagline: existing?.tagline || item.repo.description || '',
        stage: existing?.stage || nextStage,
        priority: existing?.priority || (item.hasRelease && item.hasDeploy ? 'medium' : 'high'),
        visibility: item.repo.private ? 'private' : 'public',
        category: existing?.category || repoToCategory(item.repo),
        repoSlug: item.repo.full_name,
        repoUrl: item.repo.html_url,
        liveUrl: item.deployUrl || existing?.liveUrl || '',
        releaseTag: item.latestTag || existing?.releaseTag || '',
        targetDate: existing?.targetDate || '',
        progress: existing?.progress || item.healthScore,
        stack:
          existing?.stack?.length
            ? existing.stack
            : [item.repo.language || '', ...(item.repo.topics || []).slice(0, 4)].filter(Boolean),
        hasDeploy: item.hasDeploy || Boolean(existing?.hasDeploy),
        hasRelease: item.hasRelease || Boolean(existing?.hasRelease),
        hasTag: item.hasTag || Boolean(existing?.hasTag),
        hasReadme: item.hasDescription || Boolean(existing?.hasReadme),
        hasTests: Boolean(existing?.hasTests),
        onPortfolio: Boolean(existing?.onPortfolio),
        notes: existing?.notes || '',
        portfolioId: existing?.portfolioId || '',
      },
      existing ?? null
    );
    onNotify(
      existing ? `Synced ${item.repo.name} from GitHub` : `Tracking ${item.repo.name} in Workspace`,
      'success'
    );
  };

  const handleSyncLinkedProjects = async () => {
    if (!audit) return;
    setSyncingLinked(true);
    let updated = 0;
    try {
      const bySlug = new Map(audit.items.map((i) => [i.repo.full_name.toLowerCase(), i]));
      for (const proj of projects) {
        const slug = proj.repoSlug.trim().toLowerCase();
        const match = slug ? bySlug.get(slug) : undefined;
        if (!match) continue;
        await patchWorkspaceProject(proj, {
          liveUrl: match.deployUrl || proj.liveUrl,
          releaseTag: match.latestTag || proj.releaseTag,
          hasDeploy: match.hasDeploy || proj.hasDeploy,
          hasRelease: match.hasRelease || proj.hasRelease,
          hasTag: match.hasTag || proj.hasTag,
          hasReadme: match.hasDescription || proj.hasReadme,
        });
        updated += 1;
      }
      onNotify(
        updated > 0
          ? `Synced ${updated} linked project${updated === 1 ? '' : 's'} with live GitHub data.`
          : 'No matching linked GitHub projects found yet.',
        updated > 0 ? 'success' : 'info'
      );
    } finally {
      setSyncingLinked(false);
    }
  };

  const openInspector = (proj: WorkspaceProject | null) => {
    setEditingProject(proj);
    setDrawerOpen(true);
  };

  const roadmapGroups = useMemo(() => {
    const dated = filteredProjects
      .filter((p) => p.targetDate)
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
    const undated = filteredProjects.filter((p) => !p.targetDate && p.stage !== 'archived');
    const today = new Date().toISOString().slice(0, 10);
    return {
      overdue: dated.filter((p) => p.targetDate < today && p.stage !== 'live'),
      upcoming: dated.filter((p) => p.targetDate >= today || p.stage === 'live'),
      undated,
    };
  }, [filteredProjects]);

  return (
    <div className="space-y-5">
      {/* Header + Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            Project OS · Studio Workspace
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Track every idea, private &amp; public repo, deploy, release tag, and launch task in one command center.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportWorkspaceCsv(projects, tasks)}
            className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white/85 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => openInspector(null)}
            className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: 'Total projects', value: stats.total, sub: `${stats.building} active`, color: '#4F6BFF', Icon: LayoutGrid },
          { label: 'Live / deployed', value: stats.live, sub: 'Shipped URLs', color: '#22C55E', Icon: Globe },
          { label: 'Ideas vault', value: stats.ideas, sub: 'Concepts saved', color: '#A855F7', Icon: Lightbulb },
          { label: 'Missing release', value: stats.missingRelease, sub: 'Need tag/notes', color: '#E6327C', Icon: Tag },
          { label: 'Open tasks', value: stats.openTasks, sub: `${tasks.length - stats.openTasks} done`, color: '#F59E0B', Icon: ListTodo },
          { label: 'Ship score', value: `${stats.avgReadiness}%`, sub: 'Studio average', color: stats.avgReadiness >= 70 ? '#22C55E' : '#F43F5E', Icon: Rocket },
        ].map((card, idx) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.03 }}
            className="neu-admin-raised rounded-[22px] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-white/50">{card.label}</span>
              <card.Icon className="h-3.5 w-3.5" style={{ color: card.color }} aria-hidden="true" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums tracking-tight">
              {card.value}
            </p>
            <p className="mt-0.5 text-[10px] text-white/45">{card.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Quick Capture Bar (Drop an Idea or Task in 2 seconds) */}
      <form
        onSubmit={handleQuickCapture}
        className="neu-admin-raised rounded-[22px] p-2.5 flex flex-wrap items-center gap-2"
      >
        <div className="neu-admin-inset-sm inline-flex rounded-full p-0.5 shrink-0">
          {(['idea', 'task'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setCaptureMode(m)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                captureMode === m ? 'bg-white text-[#111116]' : 'text-white/55 hover:text-white'
              }`}
            >
              {m === 'idea' ? 'Idea' : 'Task'}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[200px]">
          <Zap className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <input
            type="text"
            value={captureText}
            onChange={(e) => setCaptureText(e.target.value)}
            placeholder={
              captureMode === 'idea'
                ? 'Quick capture a new project idea and hit Enter...'
                : 'Quick capture a task, bug, or release note and hit Enter...'
            }
            className="h-9 w-full bg-transparent pl-9 pr-3 text-xs text-white placeholder:text-white/40 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={capturing || !captureText.trim()}
          className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white disabled:opacity-50 shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{captureMode === 'idea' ? 'Capture Idea' : 'Add Task'}</span>
        </button>
      </form>

      {/* View Switcher + Search + Smart Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="overflow-x-auto no-scrollbar">
          <div className="neu-admin-inset-sm inline-flex items-center gap-1 rounded-full p-1 min-w-max">
            {(
              [
                { id: 'pipeline', label: 'Kanban', Icon: Kanban },
                { id: 'tasks', label: 'Tasks', Icon: ListTodo },
                { id: 'sprints', label: 'Sprints', Icon: Timer },
                { id: 'matrix', label: 'Matrix', Icon: Table2 },
                { id: 'roadmap', label: 'Roadmap', Icon: CalendarRange },
                { id: 'audit', label: 'Repo Audit', Icon: ShieldCheck },
                { id: 'changelog', label: 'Changelog', Icon: Megaphone },
              ] as const
            ).map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-white/55 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="workspace-view-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="neu-admin-raised-sm absolute inset-0 rounded-full"
                      aria-hidden="true"
                    />
                  )}
                  <item.Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                  <span className="relative z-10">{item.label}</span>
                  {item.id === 'audit' && audit && audit.missingRelease > 0 && (
                    <span className="relative z-10 ml-0.5 rounded-full bg-[#E6327C] px-1.5 py-0.2 text-[9px] font-bold text-white tabular-nums">
                      {audit.missingRelease}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {view !== 'audit' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/40" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search workspace..."
                className="neu-admin-inset-sm h-8 w-44 rounded-full pl-8 pr-3 text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
              />
            </div>
            {(
              [
                ['all', 'All'],
                ['private', 'Private'],
                ['public', 'Public'],
                ['no_release', 'No Release'],
                ['no_deploy', 'No Deploy'],
                ['urgent', 'High/Urgent'],
              ] as Array<[QuickFilter, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setQuickFilter(id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  quickFilter === id
                    ? 'bg-white text-[#111116]'
                    : 'neu-admin-btn text-white/60 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ──────────────────── VIEW: KANBAN BOARD ──────────────────── */}
      {view === 'pipeline' && (
        <WorkspaceKanbanBoard
          projects={filteredProjects}
          tasks={tasks}
          onOpenProject={openInspector}
          onMoveProject={handlePatchProject}
          onQuickCreateProject={handleQuickCreateProject}
          onToggleTask={(t) => handleMoveTaskStatus(t, t.status === 'done' ? 'todo' : 'done')}
          onSendToPortfolio={onSendToPortfolio}
        />
      )}

      {/* ──────────────────── VIEW: TASK BOARD ──────────────────── */}
      {view === 'tasks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
          {TASK_STATUSES.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const isOver = dropCol === `task:${col.id}`;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropCol(`task:${col.id}`);
                }}
                onDragLeave={() => setDropCol(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropCol(null);
                  const id = dragTaskId || e.dataTransfer.getData('text/task-id');
                  const task = tasks.find((t) => t.id === id);
                  if (task) void handleMoveTaskStatus(task, col.id);
                  setDragTaskId(null);
                }}
                className={`neu-admin-inset rounded-[22px] p-3 flex flex-col gap-2.5 min-h-[280px] ${
                  isOver ? 'ring-1 ring-[#4F6BFF] bg-[#4F6BFF]/5' : ''
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: col.color }}
                      aria-hidden="true"
                    />
                    {col.label}
                  </span>
                  <span className="font-mono text-[10px] text-white/45 tabular-nums">
                    {colTasks.length}
                  </span>
                </div>

                {/* Inline quick add per column */}
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={colDraft[col.id] ?? ''}
                    onChange={(e) => setColDraft({ ...colDraft, [col.id]: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (colDraft[col.id] ?? '').trim()) {
                        e.preventDefault();
                        void handleAddTask(colDraft[col.id].trim(), '', 'feature', 'medium', col.id);
                        setColDraft({ ...colDraft, [col.id]: '' });
                      }
                    }}
                    placeholder="+ Quick add..."
                    className="h-8 flex-1 rounded-xl bg-black/25 px-2.5 text-[11px] text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-[#4F6BFF]"
                  />
                </div>

                <div className="space-y-2 flex-1">
                  {colTasks.map((t) => {
                    const proj = t.projectId ? projectMap.get(t.projectId) : undefined;
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={(e) => {
                          setDragTaskId(t.id);
                          e.dataTransfer.setData('text/task-id', t.id);
                        }}
                        className="neu-admin-raised rounded-2xl p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void handleMoveTaskStatus(t, t.status === 'done' ? 'todo' : 'done')
                            }
                            className="mt-0.5 shrink-0"
                            aria-label="Toggle done"
                          >
                            {t.status === 'done' ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                            ) : (
                              <Circle className="h-3.5 w-3.5 text-white/35 hover:text-white" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTask(t)}
                            className={`text-xs flex-1 leading-snug text-left hover:text-violet-300 transition-colors ${
                              t.status === 'done' ? 'line-through text-white/40' : 'text-white'
                            }`}
                          >
                            {t.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteWorkspaceTask(t)}
                            aria-label="Delete task"
                            className="text-white/25 hover:text-rose-300 shrink-0"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span
                            className="rounded-full px-2 py-0.5 font-semibold"
                            style={{
                              color: TASK_KIND_META[t.kind].color,
                              backgroundColor: 'rgba(255,255,255,0.06)',
                            }}
                          >
                            {TASK_KIND_META[t.kind].label}
                          </span>
                          {t.subtasks && t.subtasks.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-white/65">
                              <CheckSquare className="h-2.5 w-2.5" aria-hidden="true" />
                              {t.subtasks.filter((s) => s.done).length}/{t.subtasks.length}
                            </span>
                          )}
                          {t.dueDate && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono ${
                                t.status !== 'done' && t.dueDate < new Date().toISOString().slice(0, 10)
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-white/[0.06] text-white/60'
                              }`}
                            >
                              <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                              {t.dueDate.slice(5)}
                            </span>
                          )}
                          {proj && (
                            <button
                              type="button"
                              onClick={() => openInspector(proj)}
                              className="truncate max-w-[120px] rounded-full bg-white/[0.06] px-2 py-0.5 text-white/65 hover:text-white"
                            >
                              {proj.title}
                            </button>
                          )}
                          {col.id !== 'done' && (
                            <button
                              type="button"
                              onClick={() => {
                                const idx = TASK_STATUSES.findIndex((s) => s.id === col.id);
                                const next = TASK_STATUSES[Math.min(TASK_STATUSES.length - 1, idx + 1)];
                                if (next) void handleMoveTaskStatus(t, next.id);
                              }}
                              title="Advance task"
                              className="ml-auto inline-flex items-center text-white/40 hover:text-white"
                            >
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ──────────────────── VIEW: MATRIX TABLE ──────────────────── */}
      {view === 'matrix' && (
        <div className="neu-admin-raised rounded-[24px] p-4 sm:p-5 overflow-x-auto">
          {filteredProjects.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-white/75">No projects tracked yet</p>
              <p className="text-xs text-white/45">
                Capture an idea above, click <strong>New Project</strong>, or switch to <strong>Repo Audit</strong> to import your GitHub repos in one click.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] text-white/45">
                  <th className="py-2.5 pr-3 font-medium">Project</th>
                  <th className="py-2.5 px-3 font-medium">Stage</th>
                  <th className="py-2.5 px-3 font-medium">Visibility</th>
                  <th className="py-2.5 px-3 font-medium">GitHub / Repo</th>
                  <th className="py-2.5 px-3 font-medium">Deploy</th>
                  <th className="py-2.5 px-3 font-medium">Release Tag</th>
                  <th className="py-2.5 px-3 font-medium">Ship Score</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredProjects.map((p) => {
                  const stageMeta = PROJECT_STAGES.find((s) => s.id === p.stage);
                  const ready = computeShipReadiness(p);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => openInspector(p)}
                      className="cursor-pointer hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 pr-3 font-semibold text-white whitespace-nowrap">
                        {p.title}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{
                            color: stageMeta?.color ?? '#fff',
                            backgroundColor: `${stageMeta?.color ?? '#4F6BFF'}20`,
                          }}
                        >
                          {stageMeta?.label ?? p.stage}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-white/70 capitalize">
                          {p.visibility === 'private' ? (
                            <Lock className="h-3 w-3 text-amber-300" aria-hidden="true" />
                          ) : p.visibility === 'public' ? (
                            <Globe className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                          ) : (
                            <Lightbulb className="h-3 w-3 text-violet-300" aria-hidden="true" />
                          )}
                          {p.visibility}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-white/60 whitespace-nowrap">
                        {p.repoSlug ? (
                          <span className="inline-flex items-center gap-1">
                            <Github className="h-3 w-3" aria-hidden="true" />
                            {p.repoSlug}
                          </span>
                        ) : (
                          <span className="text-white/30">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {p.hasDeploy || p.liveUrl ? (
                          <span className="text-emerald-300 font-semibold">Live</span>
                        ) : (
                          <span className="text-rose-300">Missing</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono whitespace-nowrap">
                        {p.releaseTag ? (
                          <span className="text-violet-300">{p.releaseTag}</span>
                        ) : (
                          <span className="text-pink-300/80">None</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 rounded-full bg-black/35 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${ready.score}%`,
                                backgroundColor:
                                  ready.score >= 80
                                    ? '#22C55E'
                                    : ready.score >= 45
                                      ? '#F59E0B'
                                      : '#F43F5E',
                              }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-white/75 tabular-nums">
                            {ready.score}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pl-3 text-right font-mono text-white/50 whitespace-nowrap">
                        {p.targetDate || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ──────────────────── VIEW: ROADMAP ──────────────────── */}
      {view === 'roadmap' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[
            {
              title: 'Overdue targets',
              Icon: AlertTriangle,
              color: '#F43F5E',
              items: roadmapGroups.overdue,
              empty: 'Zero overdue launches. Clean execution!',
            },
            {
              title: 'Scheduled timeline',
              Icon: CalendarRange,
              color: '#4F6BFF',
              items: roadmapGroups.upcoming,
              empty: 'Set target dates in any project inspector to build your launch roadmap.',
            },
            {
              title: 'Unscheduled backlog & ideas',
              Icon: Clock,
              color: '#A855F7',
              items: roadmapGroups.undated,
              empty: 'Every active project has a launch date assigned.',
            },
          ].map((col) => (
            <div key={col.title} className="neu-admin-raised rounded-[24px] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-white">
                  <col.Icon className="h-4 w-4" style={{ color: col.color }} aria-hidden="true" />
                  {col.title}
                </span>
                <span className="font-mono text-xs text-white/45">{col.items.length}</span>
              </div>
              {col.items.length === 0 ? (
                <p className="text-xs text-white/40 py-6 text-center">{col.empty}</p>
              ) : (
                <div className="space-y-2.5">
                  {col.items.map((p) => {
                    const ready = computeShipReadiness(p);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => openInspector(p)}
                        className="w-full text-left neu-admin-inset rounded-2xl p-3.5 hover:bg-white/[0.04] transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs text-white truncate">
                            {p.title}
                          </span>
                          <span className="font-mono text-[10px] text-white/55 shrink-0">
                            {p.targetDate || p.stage}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-white/45">
                          <span>{ready.missing.length ? `Needs: ${ready.missing.join(', ')}` : 'All checks green'}</span>
                          <span className="font-mono text-white/70">{ready.score}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-black/40 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.max(8, ready.score)}%`, backgroundColor: col.color }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ──────────────────── VIEW: SPRINTS ──────────────────── */}
      {view === 'sprints' && (
        <WorkspaceSprintsView
          sprints={sprints}
          projects={projects}
          tasks={tasks}
          onInspectTask={(t) => setEditingTask(t)}
          onDraftChangelog={(sprint, doneTasks) => {
            setChangelogSeed({
              title: `${sprint.name} Shipped`,
              version: sprint.milestoneTag,
              category: 'milestone',
              summary: sprint.goal || `Completed ${doneTasks.length} tasks during ${sprint.name}.`,
              highlights: doneTasks.map((t) => t.title).slice(0, 10),
              dateKey: new Date().toISOString().slice(0, 10),
              published: true,
              pinned: false,
            });
            setView('changelog');
          }}
          onNotify={onNotify}
        />
      )}

      {/* ──────────────────── VIEW: CHANGELOG ──────────────────── */}
      {view === 'changelog' && (
        <WorkspaceChangelogPanel
          entries={changelogEntries}
          draftSeed={changelogSeed}
          onClearSeed={() => setChangelogSeed(null)}
          onOpenPublicChangelog={onOpenPublicChangelog}
          onNotify={onNotify}
        />
      )}

      {/* ──────────────────── VIEW: REPO AUDIT ──────────────────── */}
      {view === 'audit' && (
        <WorkspaceRepoAuditView
          username={username}
          audit={audit}
          loading={auditLoading}
          error={auditError}
          trackedProjects={projects}
          onRefreshAudit={() => void runAudit(true)}
          onTrackRepo={handleTrackRepo}
          onCreateGapTask={async (item, title, kind) => {
            const linked = projects.find(
              (p) => p.repoSlug.trim().toLowerCase() === item.repo.full_name.toLowerCase()
            );
            await handleAddTask(title, linked?.id ?? '', kind, 'high', 'todo');
          }}
          onSyncLinkedProjects={handleSyncLinkedProjects}
          syncingLinked={syncingLinked}
        />
      )}

      {/* Inspector Slide-over */}
      <WorkspaceInspectorDrawer
        open={drawerOpen}
        project={editingProject}
        tasks={tasks}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSaveProject}
        onDelete={handleDeleteProject}
        onAddTask={(title, projectId, kind, priority) =>
          handleAddTask(title, projectId, kind, priority, 'todo')
        }
        onToggleTask={(t) => handleMoveTaskStatus(t, t.status === 'done' ? 'todo' : 'done')}
        onDeleteTask={(t) => deleteWorkspaceTask(t)}
        onSendToPortfolio={(proj) => {
          setDrawerOpen(false);
          onSendToPortfolio(proj);
        }}
      />

      {/* Task Detail Slide-over (subtasks, due dates, sprint, milestone) */}
      <TaskDetailDrawer
        open={Boolean(editingTask)}
        task={editingTask}
        projects={projects}
        sprints={sprints}
        onClose={() => setEditingTask(null)}
        onSave={async (task, patch) => {
          try {
            await patchWorkspaceTask(task, patch);
            onNotify('Task updated', 'success');
          } catch (err) {
            onNotify(err instanceof Error ? err.message : 'Unable to save task.', 'error');
          }
        }}
        onDelete={async (task) => {
          try {
            await deleteWorkspaceTask(task);
            onNotify('Task deleted', 'info');
          } catch (err) {
            onNotify(err instanceof Error ? err.message : 'Unable to delete task.', 'error');
          }
        }}
      />
    </div>
  );
};
