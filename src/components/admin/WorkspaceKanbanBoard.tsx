import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Github,
  Globe,
  Layers,
  Lightbulb,
  ListTodo,
  Lock,
  Plus,
  Rocket,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import {
  PRIORITY_META,
  PROJECT_STAGES,
  ProjectStage,
  WorkspaceCategory,
  WorkspacePriority,
  WorkspaceProject,
  WorkspaceTask,
  WorkspaceVisibility,
  computeShipReadiness,
} from '../../lib/workspaceData';

type BoardMode = 'lanes' | 'stages';
type SwimlaneMode = 'none' | 'priority' | 'visibility' | 'category';
type SortMode = 'updated' | 'priority' | 'readiness' | 'target';

interface KanbanColumnDef {
  id: string;
  label: string;
  subtitle: string;
  color: string;
  stages: ProjectStage[];
  defaultStage: ProjectStage;
  isActiveBuilds?: boolean;
  isCompleted?: boolean;
  wipTracked?: boolean;
}

interface SwimlaneRowDef {
  id: string;
  label: string;
  color: string;
  match: (p: WorkspaceProject) => boolean;
  patchOnDrop?: Partial<Pick<WorkspaceProject, 'priority' | 'visibility' | 'category'>>;
}

export interface WorkspaceKanbanBoardProps {
  projects: WorkspaceProject[];
  tasks: WorkspaceTask[];
  onOpenProject: (project: WorkspaceProject) => void;
  onMoveProject: (
    project: WorkspaceProject,
    patch: Partial<Pick<WorkspaceProject, 'stage' | 'priority' | 'visibility' | 'category'>>,
    reason?: string
  ) => Promise<void>;
  onQuickCreateProject: (
    title: string,
    stage: ProjectStage,
    priority: WorkspacePriority,
    extra?: Partial<Pick<WorkspaceProject, 'visibility' | 'category'>>
  ) => Promise<void>;
  onToggleTask: (task: WorkspaceTask) => Promise<void>;
  onSendToPortfolio: (project: WorkspaceProject) => void;
}

const PRIORITY_RANK: Record<WorkspacePriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const STAGE_COLOR: Record<ProjectStage, string> = PROJECT_STAGES.reduce(
  (acc, s) => {
    acc[s.id] = s.color;
    return acc;
  },
  {} as Record<ProjectStage, string>
);

const STAGE_LABEL: Record<ProjectStage, string> = PROJECT_STAGES.reduce(
  (acc, s) => {
    acc[s.id] = s.label;
    return acc;
  },
  {} as Record<ProjectStage, string>
);

const LANE_COLUMNS: KanbanColumnDef[] = [
  {
    id: 'idea_pipeline',
    label: 'Idea Pipeline',
    subtitle: 'Concepts & planning',
    color: '#A855F7',
    stages: ['idea', 'planning'],
    defaultStage: 'idea',
  },
  {
    id: 'active_builds',
    label: 'Active Builds',
    subtitle: 'Building, testing & shipping',
    color: '#4F6BFF',
    stages: ['building', 'testing', 'shipping'],
    defaultStage: 'building',
    isActiveBuilds: true,
    wipTracked: true,
  },
  {
    id: 'completed_releases',
    label: 'Completed Releases',
    subtitle: 'Live & deployed',
    color: '#22C55E',
    stages: ['live'],
    defaultStage: 'live',
    isCompleted: true,
  },
];

const HOLD_LANE: KanbanColumnDef = {
  id: 'on_hold',
  label: 'Paused / Archived',
  subtitle: 'Parked initiatives',
  color: '#71717A',
  stages: ['paused', 'archived'],
  defaultStage: 'paused',
};

const STAGE_COLUMNS: KanbanColumnDef[] = [
  { id: 'idea', label: 'Ideas', subtitle: 'Raw concepts', color: '#A855F7', stages: ['idea'], defaultStage: 'idea' },
  { id: 'planning', label: 'Planning', subtitle: 'Specs & scope', color: '#0EA5E9', stages: ['planning'], defaultStage: 'planning' },
  { id: 'building', label: 'Building', subtitle: 'Active code', color: '#4F6BFF', stages: ['building'], defaultStage: 'building', isActiveBuilds: true, wipTracked: true },
  { id: 'testing', label: 'Testing', subtitle: 'QA & fixes', color: '#F59E0B', stages: ['testing'], defaultStage: 'testing', isActiveBuilds: true, wipTracked: true },
  { id: 'shipping', label: 'Shipping', subtitle: 'Release prep', color: '#E6327C', stages: ['shipping'], defaultStage: 'shipping', isActiveBuilds: true, wipTracked: true },
  { id: 'live', label: 'Live', subtitle: 'Released', color: '#22C55E', stages: ['live'], defaultStage: 'live', isCompleted: true },
];

const HOLD_STAGE_COLUMNS: KanbanColumnDef[] = [
  { id: 'paused', label: 'Paused', subtitle: 'On hold', color: '#71717A', stages: ['paused'], defaultStage: 'paused' },
  { id: 'archived', label: 'Archived', subtitle: 'Retired', color: '#52525B', stages: ['archived'], defaultStage: 'archived' },
];

function safeHref(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const WorkspaceKanbanBoard: React.FC<WorkspaceKanbanBoardProps> = ({
  projects,
  tasks,
  onOpenProject,
  onMoveProject,
  onQuickCreateProject,
  onToggleTask,
  onSendToPortfolio,
}) => {
  const [boardMode, setBoardMode] = useState<BoardMode>('lanes');
  const [swimlaneMode, setSwimlaneMode] = useState<SwimlaneMode>('none');
  const [sortMode, setSortMode] = useState<SortMode>('priority');
  const [showHold, setShowHold] = useState(false);
  const [wipLimit, setWipLimit] = useState(5);

  const [collapsedCols, setCollapsedCols] = useState<Record<string, boolean>>({});
  const [collapsedRows, setCollapsedRows] = useState<Record<string, boolean>>({});
  const [expandedTaskCard, setExpandedTaskCard] = useState<Record<string, boolean>>({});

  // Inline quick-add state per column
  const [addingInCol, setAddingInCol] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftPriority, setDraftPriority] = useState<WorkspacePriority>('medium');
  const [draftSubmitting, setDraftSubmitting] = useState(false);

  // Drag & drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropKey, setDropKey] = useState<string | null>(null);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const columns = useMemo<KanbanColumnDef[]>(() => {
    if (boardMode === 'lanes') {
      return showHold ? [...LANE_COLUMNS, HOLD_LANE] : LANE_COLUMNS;
    }
    return showHold ? [...STAGE_COLUMNS, ...HOLD_STAGE_COLUMNS] : STAGE_COLUMNS;
  }, [boardMode, showHold]);

  const tasksByProject = useMemo(() => {
    const map = new Map<string, WorkspaceTask[]>();
    for (const t of tasks) {
      if (!t.projectId) continue;
      const list = map.get(t.projectId);
      if (list) list.push(t);
      else map.set(t.projectId, [t]);
    }
    return map;
  }, [tasks]);

  const projectMap = useMemo(() => {
    const map = new Map<string, WorkspaceProject>();
    for (const p of projects) map.set(p.id, p);
    return map;
  }, [projects]);

  const sortProjects = (list: WorkspaceProject[]): WorkspaceProject[] => {
    return [...list].sort((a, b) => {
      if (sortMode === 'priority') {
        const diff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (diff !== 0) return diff;
        return b.updatedAtMs - a.updatedAtMs;
      }
      if (sortMode === 'readiness') {
        return computeShipReadiness(b).score - computeShipReadiness(a).score;
      }
      if (sortMode === 'target') {
        if (a.targetDate && b.targetDate) return a.targetDate.localeCompare(b.targetDate);
        if (a.targetDate) return -1;
        if (b.targetDate) return 1;
        return b.updatedAtMs - a.updatedAtMs;
      }
      return b.updatedAtMs - a.updatedAtMs;
    });
  };

  // Executive pipeline distribution stats
  const summary = useMemo(() => {
    const ideaCount = projects.filter((p) => p.stage === 'idea' || p.stage === 'planning').length;
    const activeCount = projects.filter(
      (p) => p.stage === 'building' || p.stage === 'testing' || p.stage === 'shipping'
    ).length;
    const liveCount = projects.filter((p) => p.stage === 'live').length;
    const total = Math.max(1, ideaCount + activeCount + liveCount);
    const overWip = activeCount > wipLimit;
    return {
      ideaCount,
      activeCount,
      liveCount,
      ideaPct: Math.round((ideaCount / total) * 100),
      activePct: Math.round((activeCount / total) * 100),
      livePct: Math.round((liveCount / total) * 100),
      totalVisible: ideaCount + activeCount + liveCount,
      overWip,
    };
  }, [projects, wipLimit]);

  const swimlanes = useMemo<SwimlaneRowDef[]>(() => {
    if (swimlaneMode === 'priority') {
      return (['urgent', 'high', 'medium', 'low'] as WorkspacePriority[]).map((p) => ({
        id: `priority:${p}`,
        label: PRIORITY_META[p].label,
        color: PRIORITY_META[p].color,
        match: (proj) => proj.priority === p,
        patchOnDrop: { priority: p },
      }));
    }
    if (swimlaneMode === 'visibility') {
      const defs: Array<{ id: WorkspaceVisibility; label: string; color: string }> = [
        { id: 'private', label: 'Private Repos', color: '#FBBF24' },
        { id: 'public', label: 'Public Repos', color: '#22C55E' },
        { id: 'concept', label: 'Concepts & Ideas', color: '#A855F7' },
      ];
      return defs.map((d) => ({
        id: `visibility:${d.id}`,
        label: d.label,
        color: d.color,
        match: (proj) => proj.visibility === d.id,
        patchOnDrop: { visibility: d.id },
      }));
    }
    if (swimlaneMode === 'category') {
      const cats: Array<{ id: WorkspaceCategory; color: string }> = [
        { id: 'Apps', color: '#4F6BFF' },
        { id: 'Web', color: '#0EA5E9' },
        { id: 'AI', color: '#E6327C' },
        { id: 'Games', color: '#F59E0B' },
        { id: 'Tooling', color: '#22C55E' },
        { id: 'Idea', color: '#A855F7' },
      ];
      return cats.map((c) => ({
        id: `category:${c.id}`,
        label: c.id,
        color: c.color,
        match: (proj) => proj.category === c.id,
        patchOnDrop: { category: c.id },
      }));
    }
    return [];
  }, [swimlaneMode]);

  const handleDropIntoCell = async (
    col: KanbanColumnDef,
    swimlane?: SwimlaneRowDef,
    fallbackId?: string
  ) => {
    setDropKey(null);
    const id = draggingId || fallbackId;
    setDraggingId(null);
    if (!id) return;
    const proj = projectMap.get(id);
    if (!proj) return;

    const patch: Partial<Pick<WorkspaceProject, 'stage' | 'priority' | 'visibility' | 'category'>> = {};
    if (!col.stages.includes(proj.stage)) {
      patch.stage = col.defaultStage;
    }
    if (swimlane?.patchOnDrop) {
      if (swimlane.patchOnDrop.priority && proj.priority !== swimlane.patchOnDrop.priority) {
        patch.priority = swimlane.patchOnDrop.priority;
      }
      if (swimlane.patchOnDrop.visibility && proj.visibility !== swimlane.patchOnDrop.visibility) {
        patch.visibility = swimlane.patchOnDrop.visibility;
      }
      if (swimlane.patchOnDrop.category && proj.category !== swimlane.patchOnDrop.category) {
        patch.category = swimlane.patchOnDrop.category;
      }
    }

    if (Object.keys(patch).length === 0) return;

    const reasonParts: string[] = [];
    if (patch.stage) reasonParts.push(col.label);
    if (patch.priority) reasonParts.push(`${PRIORITY_META[patch.priority].label} priority`);
    if (patch.visibility) reasonParts.push(patch.visibility);
    if (patch.category) reasonParts.push(patch.category);

    await onMoveProject(proj, patch, reasonParts.join(' · '));
  };

  const handleStepColumn = async (proj: WorkspaceProject, direction: -1 | 1) => {
    const idx = columns.findIndex((c) => c.stages.includes(proj.stage));
    if (idx === -1) return;
    const target = columns[idx + direction];
    if (!target) return;
    await onMoveProject(proj, { stage: target.defaultStage }, target.label);
  };

  const handleSubmitQuickAdd = async (
    col: KanbanColumnDef,
    extra?: Partial<Pick<WorkspaceProject, 'visibility' | 'category'>>,
    priorityOverride?: WorkspacePriority
  ) => {
    const clean = draftTitle.trim();
    if (!clean) return;
    setDraftSubmitting(true);
    try {
      await onQuickCreateProject(clean, col.defaultStage, priorityOverride ?? draftPriority, extra);
      setDraftTitle('');
      setAddingInCol(null);
    } finally {
      setDraftSubmitting(false);
    }
  };

  const renderCard = (proj: WorkspaceProject, col: KanbanColumnDef, colIdx: number) => {
    const ready = computeShipReadiness(proj);
    const linkedTasks = tasksByProject.get(proj.id) ?? [];
    const doneTasks = linkedTasks.filter((t) => t.status === 'done').length;
    const isDragging = draggingId === proj.id;
    const isOverdue = Boolean(proj.targetDate) && proj.targetDate < today && proj.stage !== 'live';
    const isTasksExpanded = Boolean(expandedTaskCard[proj.id]);
    const pMeta = PRIORITY_META[proj.priority];
    const stageColor = STAGE_COLOR[proj.stage];
    const canMovePrev = colIdx > 0;
    const canMoveNext = colIdx < columns.length - 1;

    const missingBadges: Array<{ label: string; className: string }> = [];
    if (proj.stage !== 'idea' && proj.stage !== 'archived') {
      if (!proj.hasDeploy && !proj.liveUrl.trim()) {
        missingBadges.push({
          label: 'No deploy',
          className: 'bg-rose-500/15 text-rose-300 border-rose-500/20',
        });
      }
      if (!proj.hasRelease) {
        missingBadges.push({
          label: 'No release',
          className: 'bg-pink-500/15 text-pink-300 border-pink-500/20',
        });
      }
      if (!proj.hasTag && !proj.releaseTag.trim()) {
        missingBadges.push({
          label: 'No tag',
          className: 'bg-amber-500/15 text-amber-300 border-amber-500/20',
        });
      }
    }

    return (
      <motion.article
        key={proj.id}
        layout
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: isDragging ? 0.45 : 1, y: 0, scale: isDragging ? 0.98 : 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        draggable
        onDragStart={(e) => {
          const dt = (e as unknown as React.DragEvent).dataTransfer;
          setDraggingId(proj.id);
          if (dt) {
            dt.effectAllowed = 'move';
            dt.setData('text/project-id', proj.id);
          }
        }}
        onDragEnd={() => {
          setDraggingId(null);
          setDropKey(null);
        }}
        className="group neu-admin-raised neu-admin-raised-hover relative rounded-2xl p-3 cursor-grab active:cursor-grabbing overflow-hidden border border-white/[0.04] transition-all"
      >
        {/* Left Priority Accent Stripe */}
        <span
          className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full opacity-85"
          style={{ backgroundColor: pMeta.color }}
          aria-hidden="true"
        />

        <div className="pl-1.5 space-y-2.5">
          {/* Top Metadata Row */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1 min-w-0">
              <span
                className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider shrink-0"
                style={{ color: pMeta.color, backgroundColor: pMeta.bg }}
              >
                {proj.priority === 'urgent' && <Flame className="h-2.5 w-2.5" aria-hidden="true" />}
                {pMeta.label}
              </span>

              {boardMode === 'lanes' && col.stages.length > 1 && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold shrink-0"
                  style={{
                    color: stageColor,
                    backgroundColor: `${stageColor}20`,
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: stageColor }}
                    aria-hidden="true"
                  />
                  {STAGE_LABEL[proj.stage]}
                </span>
              )}

              <span className="inline-flex items-center gap-0.5 text-[10px] text-white/45 shrink-0">
                {proj.visibility === 'private' ? (
                  <Lock className="h-2.5 w-2.5 text-amber-300" aria-label="Private repository" />
                ) : proj.visibility === 'public' ? (
                  <Globe className="h-2.5 w-2.5 text-emerald-300" aria-label="Public repository" />
                ) : (
                  <Lightbulb className="h-2.5 w-2.5 text-violet-300" aria-label="Concept" />
                )}
              </span>
            </div>

            {/* External quick links */}
            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
              {proj.repoUrl && (
                <a
                  href={safeHref(proj.repoUrl)}
                  target="_blank"
                  rel="noreferrer"
                  title={proj.repoSlug || 'Open GitHub repository'}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-md text-white/40 hover:bg-white/[0.08] hover:text-white transition-colors"
                >
                  <Github className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
              {proj.liveUrl && (
                <a
                  href={safeHref(proj.liveUrl)}
                  target="_blank"
                  rel="noreferrer"
                  title="Open live deploy"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-md text-emerald-300/75 hover:bg-emerald-500/15 hover:text-emerald-200 transition-colors"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Clickable Title & Tagline */}
          <button
            type="button"
            onClick={() => onOpenProject(proj)}
            className="block w-full text-left space-y-1 focus:outline-none"
          >
            <h4 className="font-display text-[13px] font-bold text-white leading-snug line-clamp-2 group-hover:text-blue-200 transition-colors">
              {proj.title}
            </h4>
            {proj.tagline && (
              <p className="text-[11px] text-white/50 line-clamp-1 leading-relaxed">
                {proj.tagline}
              </p>
            )}
          </button>

          {/* Status Chips: Release Tag, Category, Target Date, Gaps */}
          <div className="flex flex-wrap items-center gap-1">
            {proj.category && (
              <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-white/60">
                {proj.category}
              </span>
            )}

            {proj.releaseTag && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-violet-300">
                <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                {proj.releaseTag}
              </span>
            )}

            {proj.targetDate && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                  isOverdue
                    ? 'bg-rose-500/18 text-rose-300 font-semibold'
                    : 'bg-white/[0.05] text-white/55'
                }`}
              >
                {isOverdue ? (
                  <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                ) : (
                  <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
                )}
                {proj.targetDate.slice(5)}
              </span>
            )}

            {missingBadges.slice(0, 2).map((b) => (
              <span
                key={b.label}
                className={`rounded-md border px-1.5 py-0.5 text-[9px] font-semibold ${b.className}`}
              >
                {b.label}
              </span>
            ))}
          </div>

          {/* Expandable Linked Tasks Preview */}
          {linkedTasks.length > 0 && (
            <div className="rounded-xl bg-black/25 p-2 space-y-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpandedTaskCard((prev) => ({
                    ...prev,
                    [proj.id]: !prev[proj.id],
                  }));
                }}
                className="flex w-full items-center justify-between text-[10px] font-medium text-white/60 hover:text-white transition-colors"
              >
                <span className="inline-flex items-center gap-1">
                  <ListTodo className="h-3 w-3 text-[#4F6BFF]" aria-hidden="true" />
                  Tasks · {doneTasks}/{linkedTasks.length}
                </span>
                {isTasksExpanded ? (
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-3 w-3" aria-hidden="true" />
                )}
              </button>
              <AnimatePresence initial={false}>
                {isTasksExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="overflow-hidden space-y-1 pt-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {linkedTasks.slice(0, 3).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => void onToggleTask(t)}
                        className="flex w-full items-center gap-1.5 text-left text-[10px] text-white/75 hover:text-white transition-colors"
                      >
                        {t.status === 'done' ? (
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Circle className="h-3 w-3 shrink-0 text-white/30" aria-hidden="true" />
                        )}
                        <span className={t.status === 'done' ? 'line-through text-white/35 truncate' : 'truncate'}>
                          {t.title}
                        </span>
                      </button>
                    ))}
                    {linkedTasks.length > 3 && (
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj)}
                        className="text-[10px] text-[#60A5FA] hover:underline"
                      >
                        +{linkedTasks.length - 3} more in inspector
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Ship Readiness Progress */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
              <span className="text-white/45">Ship readiness</span>
              <span
                className={
                  ready.score >= 80
                    ? 'text-emerald-300 font-semibold'
                    : ready.score >= 45
                      ? 'text-amber-300 font-semibold'
                      : 'text-white/60'
                }
              >
                {ready.score}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-black/40 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(6, ready.score)}%`,
                  backgroundColor:
                    ready.score >= 80
                      ? '#22C55E'
                      : ready.score >= 45
                        ? col.color
                        : '#F43F5E',
                }}
              />
            </div>
          </div>

          {/* Touch & Keyboard Move Controls + Portfolio Promote */}
          <div
            className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/[0.05]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!canMovePrev}
                onClick={() => void handleStepColumn(proj, -1)}
                title={canMovePrev ? `Move to ${columns[colIdx - 1].label}` : 'First lane'}
                aria-label="Move to previous column"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.04] text-white/55 hover:bg-white/[0.1] hover:text-white disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
              >
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={!canMoveNext}
                onClick={() => void handleStepColumn(proj, 1)}
                title={canMoveNext ? `Move to ${columns[colIdx + 1].label}` : 'Last lane'}
                aria-label="Move to next column"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.04] text-white/55 hover:bg-white/[0.1] hover:text-white disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
              >
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
              <select
                value={proj.stage}
                onChange={(e) => {
                  const next = e.target.value as ProjectStage;
                  if (next !== proj.stage) {
                    void onMoveProject(proj, { stage: next }, STAGE_LABEL[next]);
                  }
                }}
                aria-label={`Change stage for ${proj.title}`}
                className="h-6 rounded-lg bg-black/30 px-1.5 text-[10px] font-medium text-white/70 hover:text-white focus:outline-none focus:ring-1 focus:ring-[#4F6BFF] cursor-pointer"
              >
                {PROJECT_STAGES.map((st) => (
                  <option key={st.id} value={st.id} className="bg-[#111218] text-white">
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            {proj.stage === 'live' && !proj.onPortfolio ? (
              <button
                type="button"
                onClick={() => onSendToPortfolio(proj)}
                className="inline-flex h-6 items-center gap-1 rounded-lg bg-emerald-500/15 px-2 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/25 transition-colors"
              >
                <Rocket className="h-2.5 w-2.5" aria-hidden="true" />
                Portfolio
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenProject(proj)}
                className="text-[10px] font-medium text-white/40 hover:text-white transition-colors px-1"
              >
                Edit
              </button>
            )}
          </div>
        </div>
      </motion.article>
    );
  };

  const renderQuickAddForm = (
    col: KanbanColumnDef,
    keyId: string,
    extra?: Partial<Pick<WorkspaceProject, 'visibility' | 'category'>>,
    priorityOverride?: WorkspacePriority
  ) => (
    <motion.div
      key={`add-${keyId}`}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className="neu-admin-raised rounded-2xl p-2.5 space-y-2 border border-[#4F6BFF]/35"
    >
      <input
        autoFocus
        type="text"
        value={draftTitle}
        onChange={(e) => setDraftTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            void handleSubmitQuickAdd(col, extra, priorityOverride);
          } else if (e.key === 'Escape') {
            setAddingInCol(null);
            setDraftTitle('');
          }
        }}
        placeholder={`Add to ${col.label}...`}
        className="h-8 w-full rounded-xl bg-black/35 px-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-[#4F6BFF]"
      />
      <div className="flex items-center justify-between gap-2">
        {!priorityOverride ? (
          <div className="flex items-center gap-1">
            {(['urgent', 'high', 'medium', 'low'] as WorkspacePriority[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setDraftPriority(p)}
                className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase transition-colors ${
                  draftPriority === p ? 'ring-1 ring-white/40' : 'opacity-45 hover:opacity-80'
                }`}
                style={{ color: PRIORITY_META[p].color, backgroundColor: PRIORITY_META[p].bg }}
              >
                {p[0]}
              </button>
            ))}
          </div>
        ) : (
          <span className="text-[10px] text-white/45">
            {PRIORITY_META[priorityOverride].label}
          </span>
        )}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setAddingInCol(null);
              setDraftTitle('');
            }}
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-white/45 hover:text-white"
            aria-label="Cancel quick add"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={draftSubmitting || !draftTitle.trim()}
            onClick={() => void handleSubmitQuickAdd(col, extra, priorityOverride)}
            className="neu-admin-btn-primary inline-flex h-6 items-center rounded-lg px-2.5 text-[10px] font-semibold text-white disabled:opacity-45"
          >
            {draftSubmitting ? 'Saving...' : 'Add'}
          </button>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-4">
      {/* Executive Distribution Bar */}
      <div className="neu-admin-raised rounded-[22px] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-white/80 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-[#A855F7]" aria-hidden="true" />
              Idea Pipeline
              <span className="font-mono text-white font-bold tabular-nums">{summary.ideaCount}</span>
              <span className="text-white/40 text-[10px]">({summary.ideaPct}%)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-white/80 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4F6BFF]" aria-hidden="true" />
              Active Builds
              <span className="font-mono text-white font-bold tabular-nums">{summary.activeCount}</span>
              <span className="text-white/40 text-[10px]">({summary.activePct}%)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-white/80 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" aria-hidden="true" />
              Completed Releases
              <span className="font-mono text-white font-bold tabular-nums">{summary.liveCount}</span>
              <span className="text-white/40 text-[10px]">({summary.livePct}%)</span>
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            {summary.overWip ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/25 px-2.5 py-0.5 font-semibold text-amber-300">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                WIP {summary.activeCount}/{wipLimit} — consider shipping one
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-300">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Healthy WIP · {summary.activeCount}/{wipLimit}
              </span>
            )}
          </div>
        </div>

        {/* Segmented Progress Bar */}
        <div className="h-2 w-full rounded-full bg-black/40 overflow-hidden flex gap-0.5">
          {summary.ideaCount > 0 && (
            <motion.div
              layout
              className="h-full bg-[#A855F7] first:rounded-l-full last:rounded-r-full"
              style={{ width: `${(summary.ideaCount / Math.max(1, summary.totalVisible)) * 100}%` }}
            />
          )}
          {summary.activeCount > 0 && (
            <motion.div
              layout
              className="h-full bg-[#4F6BFF] first:rounded-l-full last:rounded-r-full"
              style={{ width: `${(summary.activeCount / Math.max(1, summary.totalVisible)) * 100}%` }}
            />
          )}
          {summary.liveCount > 0 && (
            <motion.div
              layout
              className="h-full bg-[#22C55E] first:rounded-l-full last:rounded-r-full"
              style={{ width: `${(summary.liveCount / Math.max(1, summary.totalVisible)) * 100}%` }}
            />
          )}
        </div>
      </div>

      {/* Board Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode: 3 Lanes vs 6 Stages */}
          <div className="neu-admin-inset-sm inline-flex items-center rounded-full p-0.5">
            {(
              [
                ['lanes', '3 Lanes'],
                ['stages', '6 Stages'],
              ] as Array<[BoardMode, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setBoardMode(id)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  boardMode === id ? 'bg-white text-[#111116]' : 'text-white/55 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Swimlane Grouping */}
          <div className="neu-admin-inset-sm inline-flex items-center gap-1 rounded-full pl-2.5 pr-1 py-0.5">
            <Layers className="h-3 w-3 text-white/45 shrink-0" aria-hidden="true" />
            <span className="text-[10px] text-white/45 mr-0.5 hidden sm:inline">Group:</span>
            <select
              value={swimlaneMode}
              onChange={(e) => setSwimlaneMode(e.target.value as SwimlaneMode)}
              aria-label="Group Kanban cards by swimlane"
              className="h-6 rounded-full bg-transparent pr-2 text-[11px] font-semibold text-white focus:outline-none cursor-pointer"
            >
              <option value="none" className="bg-[#111218]">Flat Board</option>
              <option value="priority" className="bg-[#111218]">Priority</option>
              <option value="visibility" className="bg-[#111218]">Visibility</option>
              <option value="category" className="bg-[#111218]">Category</option>
            </select>
          </div>

          {/* Sort Mode */}
          <div className="neu-admin-inset-sm inline-flex items-center gap-1 rounded-full pl-2.5 pr-1 py-0.5">
            <SlidersHorizontal className="h-3 w-3 text-white/45 shrink-0" aria-hidden="true" />
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort Kanban cards"
              className="h-6 rounded-full bg-transparent pr-2 text-[11px] font-semibold text-white focus:outline-none cursor-pointer"
            >
              <option value="priority" className="bg-[#111218]">Sort: Priority</option>
              <option value="readiness" className="bg-[#111218]">Sort: Ship Score</option>
              <option value="target" className="bg-[#111218]">Sort: Target Date</option>
              <option value="updated" className="bg-[#111218]">Sort: Updated</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* WIP Limit Adjuster */}
          <div className="neu-admin-inset-sm inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium text-white/55">
            <span>WIP limit</span>
            <button
              type="button"
              onClick={() => setWipLimit((v) => Math.max(2, v - 1))}
              className="h-4 w-4 rounded-full bg-white/[0.06] text-white/80 hover:bg-white/[0.12] flex items-center justify-center"
              aria-label="Decrease WIP limit"
            >
              −
            </button>
            <span className="font-mono font-bold text-white tabular-nums w-4 text-center">{wipLimit}</span>
            <button
              type="button"
              onClick={() => setWipLimit((v) => Math.min(15, v + 1))}
              className="h-4 w-4 rounded-full bg-white/[0.06] text-white/80 hover:bg-white/[0.12] flex items-center justify-center"
              aria-label="Increase WIP limit"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowHold((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              showHold
                ? 'bg-white text-[#111116]'
                : 'neu-admin-btn text-white/60 hover:text-white'
            }`}
          >
            {showHold ? <Eye className="h-3 w-3" aria-hidden="true" /> : <EyeOff className="h-3 w-3" aria-hidden="true" />}
            <span>{showHold ? 'Hiding Hold: Off' : 'Show Paused'}</span>
          </button>
        </div>
      </div>

      {/* ─────────────── MODE A: FLAT KANBAN BOARD ─────────────── */}
      {swimlaneMode === 'none' ? (
        <div
          className={`flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory ${
            boardMode === 'lanes' ? 'lg:grid lg:grid-cols-3 lg:overflow-visible' : ''
          } ${boardMode === 'lanes' && showHold ? 'lg:grid-cols-4' : ''}`}
        >
          {columns.map((col, colIdx) => {
            const colProjects = sortProjects(projects.filter((p) => col.stages.includes(p.stage)));
            const isCollapsed = Boolean(collapsedCols[col.id]);
            const dropId = `col:${col.id}`;
            const isOver = dropKey === dropId;
            const avgScore =
              colProjects.length > 0
                ? Math.round(
                    colProjects.reduce((sum, p) => sum + computeShipReadiness(p).score, 0) /
                      colProjects.length
                  )
                : 0;
            const isOverWip = Boolean(col.wipTracked) && colProjects.length > wipLimit;

            if (isCollapsed) {
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setCollapsedCols((prev) => ({ ...prev, [col.id]: false }))}
                  className="neu-admin-inset rounded-[22px] p-3 flex flex-col items-center justify-between gap-4 min-h-[320px] w-14 shrink-0 hover:bg-white/[0.03] transition-colors snap-start"
                  title={`Expand ${col.label}`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: col.color }}
                    aria-hidden="true"
                  />
                  <span className="font-display text-xs font-bold text-white/75 [writing-mode:vertical-rl] rotate-180 tracking-wide">
                    {col.label}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-white tabular-nums rounded-full bg-white/[0.08] px-1.5 py-0.5">
                    {colProjects.length}
                  </span>
                </button>
              );
            }

            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dropKey !== dropId) setDropKey(dropId);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDropKey(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropIntoCell(col, undefined, e.dataTransfer.getData('text/project-id'));
                }}
                className={`neu-admin-inset rounded-[22px] p-3 flex flex-col gap-3 min-h-[420px] snap-start transition-all ${
                  boardMode === 'stages'
                    ? 'w-[285px] sm:w-[295px] shrink-0'
                    : 'w-[300px] sm:w-[320px] shrink-0 lg:w-auto'
                } ${
                  isOver
                    ? 'ring-2 ring-[#4F6BFF] bg-[#4F6BFF]/[0.06] shadow-[0_0_24px_rgba(79,107,255,0.18)]'
                    : ''
                }`}
              >
                {/* Sticky Column Header */}
                <div className="flex items-start justify-between gap-2 px-0.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: col.color }}
                        aria-hidden="true"
                      />
                      <h3 className="font-display text-sm font-bold text-white truncate">
                        {col.label}
                      </h3>
                      <span
                        className={`font-mono text-[10px] font-bold tabular-nums rounded-full px-2 py-0.5 ${
                          isOverWip
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-white/[0.06] text-white/65'
                        }`}
                      >
                        {colProjects.length}
                        {col.wipTracked && boardMode === 'lanes' ? `/${wipLimit}` : ''}
                      </span>
                    </div>
                    <p className="text-[10px] text-white/40 pl-4.5 mt-0.5">{col.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingInCol(addingInCol === col.id ? null : col.id);
                        setDraftTitle('');
                      }}
                      title={`Quick add to ${col.label}`}
                      aria-label={`Quick add to ${col.label}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.05] text-white/65 hover:bg-white/[0.12] hover:text-white transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCollapsedCols((prev) => ({ ...prev, [col.id]: true }))}
                      title="Collapse column"
                      aria-label={`Collapse ${col.label}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-white/35 hover:bg-white/[0.08] hover:text-white transition-colors"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Inline Quick Add Form */}
                <AnimatePresence initial={false}>
                  {addingInCol === col.id && renderQuickAddForm(col, col.id)}
                </AnimatePresence>

                {/* Cards Stack */}
                <div className="space-y-2.5 flex-1">
                  <AnimatePresence initial={false}>
                    {colProjects.map((proj) => renderCard(proj, col, colIdx))}
                  </AnimatePresence>

                  {isOver && (
                    <div className="rounded-2xl border-2 border-dashed border-[#4F6BFF]/70 bg-[#4F6BFF]/10 py-4 text-center text-[11px] font-semibold text-blue-200">
                      Release to move to {col.label}
                    </div>
                  )}

                  {colProjects.length === 0 && !isOver && addingInCol !== col.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddingInCol(col.id);
                        setDraftTitle('');
                      }}
                      className="w-full rounded-2xl border border-dashed border-white/[0.08] py-10 px-4 text-center space-y-1.5 hover:border-white/20 hover:bg-white/[0.02] transition-colors group"
                    >
                      <Plus className="h-4 w-4 mx-auto text-white/25 group-hover:text-white/60 transition-colors" aria-hidden="true" />
                      <p className="text-[11px] font-medium text-white/35 group-hover:text-white/65">
                        Drop project or add to {col.label}
                      </p>
                    </button>
                  )}
                </div>

                {/* Column Footer Summary */}
                <div className="flex items-center justify-between border-t border-white/[0.05] pt-2 px-1 text-[10px] text-white/40 font-mono tabular-nums">
                  <span>
                    {colProjects.length} {colProjects.length === 1 ? 'item' : 'items'}
                    {colProjects.length > 0 ? ` · avg ${avgScore}%` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingInCol(col.id);
                      setDraftTitle('');
                    }}
                    className="inline-flex items-center gap-0.5 text-white/45 hover:text-white font-sans font-semibold transition-colors"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ─────────────── MODE B: SWIMLANE GROUPED BOARD ─────────────── */
        <div className="space-y-4 overflow-x-auto pb-2">
          {/* Column Header Row */}
          <div
            className="grid gap-3 min-w-[780px] px-1"
            style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(210px, 1fr))` }}
          >
            {columns.map((col) => (
              <div key={col.id} className="flex items-center justify-between px-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: col.color }}
                    aria-hidden="true"
                  />
                  {col.label}
                </span>
                <span className="font-mono text-[10px] text-white/45 tabular-nums">
                  {projects.filter((p) => col.stages.includes(p.stage)).length}
                </span>
              </div>
            ))}
          </div>

          {swimlanes.map((row) => {
            const rowProjects = projects.filter(row.match);
            const isRowCollapsed = Boolean(collapsedRows[row.id]);
            return (
              <div key={row.id} className="neu-admin-raised rounded-[22px] p-3 space-y-2.5 min-w-[780px]">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedRows((prev) => ({ ...prev, [row.id]: !prev[row.id] }))
                  }
                  className="flex w-full items-center justify-between px-1 text-left"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                    {isRowCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 text-white/45" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-white/45" aria-hidden="true" />
                    )}
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: row.color }}
                      aria-hidden="true"
                    />
                    {row.label}
                    <span className="font-mono text-[10px] font-semibold text-white/50 tabular-nums rounded-full bg-white/[0.06] px-2 py-0.5">
                      {rowProjects.length}
                    </span>
                  </span>
                  <span className="text-[10px] text-white/35">
                    Drop into any cell to re-stage &amp; assign
                  </span>
                </button>

                {!isRowCollapsed && (
                  <div
                    className="grid gap-2.5"
                    style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(210px, 1fr))` }}
                  >
                    {columns.map((col, colIdx) => {
                      const cellProjects = sortProjects(
                        rowProjects.filter((p) => col.stages.includes(p.stage))
                      );
                      const cellKey = `${row.id}::${col.id}`;
                      const isOver = dropKey === cellKey;
                      const extraPatch = row.patchOnDrop
                        ? {
                            visibility: row.patchOnDrop.visibility,
                            category: row.patchOnDrop.category,
                          }
                        : undefined;

                      return (
                        <div
                          key={cellKey}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dropKey !== cellKey) setDropKey(cellKey);
                          }}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                              setDropKey(null);
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            void handleDropIntoCell(
                              col,
                              row,
                              e.dataTransfer.getData('text/project-id')
                            );
                          }}
                          className={`neu-admin-inset rounded-2xl p-2 flex flex-col gap-2 min-h-[110px] transition-all ${
                            isOver ? 'ring-2 ring-[#4F6BFF] bg-[#4F6BFF]/[0.07]' : ''
                          }`}
                        >
                          <AnimatePresence initial={false}>
                            {cellProjects.map((proj) => renderCard(proj, col, colIdx))}
                          </AnimatePresence>

                          {addingInCol === cellKey &&
                            renderQuickAddForm(col, cellKey, extraPatch, row.patchOnDrop?.priority)}

                          {cellProjects.length === 0 && addingInCol !== cellKey && (
                            <button
                              type="button"
                              onClick={() => {
                                setAddingInCol(cellKey);
                                setDraftTitle('');
                              }}
                              className="flex-1 rounded-xl border border-dashed border-white/[0.06] py-5 text-[10px] text-white/25 hover:text-white/55 hover:border-white/15 transition-colors"
                            >
                              + Add
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
