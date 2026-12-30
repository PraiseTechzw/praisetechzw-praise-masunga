import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Save,
  Trash2,
  ExternalLink,
  Github,
  Globe,
  Tag,
  Lock,
  Lightbulb,
  CheckCircle2,
  Circle,
  Plus,
  Calendar,
  Layers,
  AlertCircle,
  CheckSquare,
  Square,
  Rocket,
} from 'lucide-react';
import {
  PROJECT_STAGES,
  PRIORITY_META,
  TASK_KIND_META,
  TaskKind,
  UpsertWorkspaceProjectInput,
  WorkspaceCategory,
  WorkspacePriority,
  WorkspaceProject,
  WorkspaceTask,
  WorkspaceVisibility,
  computeShipReadiness,
} from '../../lib/workspaceData';

interface WorkspaceInspectorDrawerProps {
  open: boolean;
  project: WorkspaceProject | null;
  tasks: WorkspaceTask[];
  onClose: () => void;
  onSave: (input: UpsertWorkspaceProjectInput, existing: WorkspaceProject | null) => Promise<void>;
  onDelete: (project: WorkspaceProject) => Promise<void>;
  onAddTask: (title: string, projectId: string, kind: TaskKind, priority: WorkspacePriority) => Promise<void>;
  onToggleTask: (task: WorkspaceTask) => Promise<void>;
  onDeleteTask: (task: WorkspaceTask) => Promise<void>;
  onSendToPortfolio: (project: WorkspaceProject) => void;
}

const DEFAULT_DRAFT: UpsertWorkspaceProjectInput = {
  title: '',
  tagline: '',
  stage: 'idea',
  priority: 'medium',
  visibility: 'concept',
  category: 'Web',
  repoSlug: '',
  repoUrl: '',
  liveUrl: '',
  releaseTag: '',
  targetDate: '',
  progress: 0,
  stack: [],
  platforms: [],
  screenshotUrl: '',
  downloadUrl: '',
  milestone: '',
  hasDeploy: false,
  hasRelease: false,
  hasTag: false,
  hasReadme: false,
  hasTests: false,
  onPortfolio: false,
  notes: '',
  portfolioId: '',
};

const PLATFORM_OPTIONS: Array<{ id: NonNullable<WorkspaceProject['platforms']>[number]; label: string }> = [
  { id: 'android', label: 'Android' },
  { id: 'playstore', label: 'Play Store' },
  { id: 'web', label: 'Web' },
  { id: 'linux', label: 'Linux' },
  { id: 'windows', label: 'Windows' },
  { id: 'desktop', label: 'Desktop' },
  { id: 'wearos', label: 'Wear OS' },
];

const READINESS_ITEMS: Array<{
  key: 'hasDeploy' | 'hasRelease' | 'hasTag' | 'hasReadme' | 'hasTests' | 'onPortfolio';
  label: string;
  hint: string;
}> = [
  { key: 'hasDeploy', label: 'Deployed live', hint: 'Production web URL or app store link' },
  { key: 'hasRelease', label: 'GitHub Release', hint: 'Formal release published with binaries/notes' },
  { key: 'hasTag', label: 'Version git tag', hint: 'Semantic tag pushed (e.g. v1.0.0)' },
  { key: 'hasReadme', label: 'README & docs', hint: 'Clear setup guide, screenshots & purpose' },
  { key: 'hasTests', label: 'QA / tests pass', hint: 'Verified builds and core flow testing' },
  { key: 'onPortfolio', label: 'Showcased live', hint: 'Published on praisetechzw.co.zw' },
];

export const WorkspaceInspectorDrawer: React.FC<WorkspaceInspectorDrawerProps> = ({
  open,
  project,
  tasks,
  onClose,
  onSave,
  onDelete,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onSendToPortfolio,
}) => {
  const [draft, setDraft] = useState<UpsertWorkspaceProjectInput>(DEFAULT_DRAFT);
  const [stackText, setStackText] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskKind, setNewTaskKind] = useState<TaskKind>('feature');
  const [addingTask, setAddingTask] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (project) {
      setDraft({
        title: project.title,
        tagline: project.tagline,
        stage: project.stage,
        priority: project.priority,
        visibility: project.visibility,
        category: project.category,
        repoSlug: project.repoSlug,
        repoUrl: project.repoUrl,
        liveUrl: project.liveUrl,
        releaseTag: project.releaseTag,
        targetDate: project.targetDate,
        progress: project.progress,
        stack: project.stack,
        platforms: project.platforms ?? [],
        screenshotUrl: project.screenshotUrl ?? '',
        downloadUrl: project.downloadUrl ?? '',
        milestone: project.milestone ?? '',
        hasDeploy: project.hasDeploy,
        hasRelease: project.hasRelease,
        hasTag: project.hasTag,
        hasReadme: project.hasReadme,
        hasTests: project.hasTests,
        onPortfolio: project.onPortfolio,
        notes: project.notes,
        portfolioId: project.portfolioId,
      });
      setStackText(project.stack.join(', '));
    } else {
      setDraft(DEFAULT_DRAFT);
      setStackText('');
    }
    setNewTaskTitle('');
  }, [open, project]);

  const linkedTasks = project ? tasks.filter((t) => t.projectId === project.id) : [];
  const doneCount = linkedTasks.filter((t) => t.status === 'done').length;
  const taskProgress =
    linkedTasks.length > 0 ? Math.round((doneCount / linkedTasks.length) * 100) : draft.progress;

  const previewProject: WorkspaceProject = {
    id: project?.id ?? 'draft',
    ownerId: project?.ownerId ?? '',
    createdAtMs: project?.createdAtMs ?? 0,
    updatedAtMs: project?.updatedAtMs ?? 0,
    ...draft,
    stack: stackText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10),
  };
  const readiness = computeShipReadiness(previewProject);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    setSaving(true);
    try {
      const normalizedRepoUrl =
        draft.repoUrl.trim() ||
        (draft.repoSlug.trim() ? `https://github.com/${draft.repoSlug.trim()}` : '');
      const normalizedSlug =
        draft.repoSlug.trim() ||
        draft.repoUrl
          .trim()
          .match(/github\.com\/([^/]+\/[^/?#]+)/i)?.[1]
          ?.replace(/\.git$/i, '') ||
        '';
      await onSave(
        {
          ...draft,
          repoUrl: normalizedRepoUrl,
          repoSlug: normalizedSlug,
          hasDeploy: draft.hasDeploy || Boolean(draft.liveUrl.trim()),
          hasTag: draft.hasTag || Boolean(draft.releaseTag.trim()),
          progress: linkedTasks.length > 0 ? taskProgress : draft.progress,
          stack: stackText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 10),
        },
        project
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTask = async () => {
    if (!project || !newTaskTitle.trim()) return;
    setAddingTask(true);
    try {
      await onAddTask(newTaskTitle.trim(), project.id, newTaskKind, draft.priority);
      setNewTaskTitle('');
    } finally {
      setAddingTask(false);
    }
  };

  const handleDelete = async () => {
    if (!project) return;
    setDeleting(true);
    try {
      await onDelete(project);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-full max-w-[620px] flex-col bg-[#1B1B24] text-white border-l border-white/[0.08] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-6 py-4 shrink-0 bg-[#1B1B24]/95 backdrop-blur-md">
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-wider text-white/45">
                  {project ? 'Project Inspector' : 'New Project / Idea'}
                </p>
                <h3 className="font-display text-lg font-bold truncate">
                  {draft.title || 'Untitled Project'}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {project && (
                  <button
                    type="button"
                    onClick={() => onSendToPortfolio(project)}
                    className="neu-admin-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold text-[#93C5FD] hover:text-white"
                    title="Promote to public portfolio"
                  >
                    <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Portfolio</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close inspector"
                  className="neu-admin-btn inline-flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Body */}
            <form id="workspace-project-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Ship Readiness Banner */}
              <div className="neu-admin-inset rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold tabular-nums border-2"
                    style={{
                      borderColor:
                        readiness.score >= 80
                          ? '#22C55E'
                          : readiness.score >= 45
                            ? '#F59E0B'
                            : '#F43F5E',
                      color:
                        readiness.score >= 80
                          ? '#4ADE80'
                          : readiness.score >= 45
                            ? '#FBBF24'
                            : '#FB7185',
                    }}
                  >
                    {readiness.score}%
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Ship readiness · {readiness.done}/{readiness.total} checks
                    </p>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      {readiness.missing.length === 0
                        ? 'All launch checks complete — ready for users.'
                        : `Missing: ${readiness.missing.join(', ')}`}
                    </p>
                  </div>
                </div>
                {draft.liveUrl && (
                  <a
                    href={draft.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="neu-admin-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-emerald-300 shrink-0"
                  >
                    <Globe className="h-3 w-3" aria-hidden="true" />
                    <span>Live</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>

              {/* Core identity */}
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs text-white/55">Project title</span>
                  <input
                    type="text"
                    required
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g. AirLink v2, AI Farm Advisor, PayYigi"
                    className="neu-admin-inset-sm h-10 w-full rounded-xl px-3.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs text-white/55">One-line tagline / problem it solves</span>
                  <input
                    type="text"
                    value={draft.tagline}
                    onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                    placeholder="Offline encrypted peer-to-peer file sharing..."
                    className="neu-admin-inset-sm h-9 w-full rounded-xl px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </label>
              </div>

              {/* Stage, Priority, Visibility, Category */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-white/50">Stage</span>
                  <select
                    value={draft.stage}
                    onChange={(e) =>
                      setDraft({ ...draft, stage: e.target.value as UpsertWorkspaceProjectInput['stage'] })
                    }
                    className="neu-admin-inset-sm h-9 w-full rounded-xl px-2.5 text-xs text-white bg-[#14141B] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  >
                    {PROJECT_STAGES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-white/50">Priority</span>
                  <select
                    value={draft.priority}
                    onChange={(e) =>
                      setDraft({ ...draft, priority: e.target.value as WorkspacePriority })
                    }
                    className="neu-admin-inset-sm h-9 w-full rounded-xl px-2.5 text-xs text-white bg-[#14141B] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  >
                    {(['urgent', 'high', 'medium', 'low'] as WorkspacePriority[]).map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_META[p].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-white/50">Visibility</span>
                  <select
                    value={draft.visibility}
                    onChange={(e) =>
                      setDraft({ ...draft, visibility: e.target.value as WorkspaceVisibility })
                    }
                    className="neu-admin-inset-sm h-9 w-full rounded-xl px-2.5 text-xs text-white bg-[#14141B] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  >
                    <option value="concept">Concept / Idea</option>
                    <option value="private">Private Repo</option>
                    <option value="public">Public Repo</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-white/50">Category</span>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value as WorkspaceCategory })
                    }
                    className="neu-admin-inset-sm h-9 w-full rounded-xl px-2.5 text-xs text-white bg-[#14141B] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  >
                    {(['Apps', 'Games', 'AI', 'Web', 'Tooling', 'Idea'] as WorkspaceCategory[]).map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </label>
              </div>

              {/* GitHub & Deployment Links */}
              <div className="neu-admin-raised rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Github className="h-3.5 w-3.5 text-[#4F6BFF]" aria-hidden="true" />
                    <span>GitHub, deploy &amp; release tracking</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-white/45">
                    {draft.visibility === 'private' ? (
                      <>
                        <Lock className="h-3 w-3 text-amber-300" aria-hidden="true" /> Private
                      </>
                    ) : draft.visibility === 'public' ? (
                      <>
                        <Globe className="h-3 w-3 text-emerald-300" aria-hidden="true" /> Public
                      </>
                    ) : (
                      <>
                        <Lightbulb className="h-3 w-3 text-violet-300" aria-hidden="true" /> Idea
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] text-white/50">Repo slug (owner/repo)</span>
                    <input
                      type="text"
                      value={draft.repoSlug}
                      onChange={(e) => setDraft({ ...draft, repoSlug: e.target.value })}
                      placeholder="PraiseTechzw/AirLink"
                      className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-white/50">Latest release / git tag</span>
                    <div className="relative">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/40" aria-hidden="true" />
                      <input
                        type="text"
                        value={draft.releaseTag}
                        onChange={(e) => setDraft({ ...draft, releaseTag: e.target.value })}
                        placeholder="v1.0.0"
                        className="neu-admin-inset-sm h-9 w-full rounded-xl pl-8 pr-3 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                      />
                    </div>
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-[11px] text-white/50">Live deploy URL (or Play Store)</span>
                    <input
                      type="text"
                      value={draft.liveUrl}
                      onChange={(e) => setDraft({ ...draft, liveUrl: e.target.value })}
                      placeholder="https://..."
                      className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-[11px] text-white/50">
                      <Calendar className="h-3 w-3" aria-hidden="true" /> Target launch date
                    </span>
                    <input
                      type="date"
                      value={draft.targetDate}
                      onChange={(e) => setDraft({ ...draft, targetDate: e.target.value })}
                      className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-[11px] text-white/50">
                      <Layers className="h-3 w-3" aria-hidden="true" /> Stack (comma-separated)
                    </span>
                    <input
                      type="text"
                      value={stackText}
                      onChange={(e) => setStackText(e.target.value)}
                      placeholder="Kotlin, Compose, Firebase"
                      className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </label>
                </div>

                {/* Portfolio Showcase Carry-Over: Platforms, Screenshot, Release Download */}
                <div className="space-y-2.5 border-t border-white/[0.06] pt-3">
                  <p className="text-[11px] font-semibold text-white/75">
                    Portfolio Showcase Details (carried over on promote)
                  </p>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-white/45 mb-1.5">
                      Platform Icons
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PLATFORM_OPTIONS.map((opt) => {
                        const selected = (draft.platforms ?? []).includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              const current = draft.platforms ?? [];
                              const next = selected
                                ? current.filter((p) => p !== opt.id)
                                : [...current, opt.id];
                              setDraft({ ...draft, platforms: next });
                            }}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                              selected
                                ? 'bg-violet-500/20 text-violet-200 border-violet-400/50'
                                : 'bg-white/[0.03] text-white/55 border-white/[0.08] hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-[11px] text-white/50">Screenshot URL</span>
                      <input
                        type="text"
                        value={draft.screenshotUrl ?? ''}
                        onChange={(e) => setDraft({ ...draft, screenshotUrl: e.target.value })}
                        placeholder="https://... or /og-cover.jpg"
                        className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-white/50">Direct Download URL</span>
                      <input
                        type="text"
                        value={draft.downloadUrl ?? ''}
                        onChange={(e) => setDraft({ ...draft, downloadUrl: e.target.value })}
                        placeholder="https://github.com/.../releases/..."
                        className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                      />
                    </label>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-white/50">Active Release Milestone</span>
                    <input
                      type="text"
                      value={draft.milestone ?? ''}
                      onChange={(e) => setDraft({ ...draft, milestone: e.target.value })}
                      placeholder="e.g. v2.0 Public Beta"
                      className="neu-admin-inset-sm h-9 w-full rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </label>
                  {draft.screenshotUrl &&
                    (draft.screenshotUrl.startsWith('http://') ||
                      draft.screenshotUrl.startsWith('https://') ||
                      (draft.screenshotUrl.startsWith('/') &&
                        !draft.screenshotUrl.startsWith('//'))) && (
                      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-black/30 aspect-[16/9] max-h-32">
                        <img
                          src={draft.screenshotUrl}
                          alt="Project screenshot preview"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                </div>

                {linkedTasks.length === 0 && (
                  <label className="block space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-white/55">
                      <span>Progress</span>
                      <span className="font-mono text-white">{draft.progress}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={draft.progress}
                      onChange={(e) => setDraft({ ...draft, progress: Number(e.target.value) })}
                      className="w-full accent-[#4F6BFF]"
                    />
                  </label>
                )}
              </div>

              {/* 6-Point Ship Readiness Checklist */}
              <div className="neu-admin-raised rounded-2xl p-4 space-y-3">
                <p className="text-xs font-semibold text-white">Ship-readiness checklist</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {READINESS_ITEMS.map((item) => {
                    const checked = Boolean(draft[item.key]);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setDraft({ ...draft, [item.key]: !checked })}
                        className={`flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors border ${
                          checked
                            ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-100'
                            : 'bg-white/[0.02] border-white/[0.06] text-white/70 hover:bg-white/[0.05]'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <Square className="h-4 w-4 text-white/35 shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold leading-tight">{item.label}</p>
                          <p className="text-[10px] text-white/45 mt-0.5">{item.hint}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes & Architecture Spec */}
              <label className="block space-y-1">
                <span className="text-xs text-white/55">Idea brief, specs &amp; next milestones</span>
                <textarea
                  rows={4}
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  placeholder="Write product goals, user flows, pricing, blockers, or launch notes..."
                  className="neu-admin-inset-sm w-full rounded-xl p-3 text-xs leading-relaxed text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB] resize-none"
                />
              </label>

              {/* Linked Tasks (when editing existing project) */}
              {project && (
                <div className="neu-admin-raised rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-white">
                      Linked tasks ({doneCount}/{linkedTasks.length} done)
                    </p>
                    <span className="font-mono text-[11px] text-white/45 tabular-nums">
                      {taskProgress}% complete
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleCreateTask();
                        }
                      }}
                      placeholder="Add task, bug, or release step..."
                      className="neu-admin-inset-sm flex-1 h-9 rounded-xl px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                    <select
                      value={newTaskKind}
                      onChange={(e) => setNewTaskKind(e.target.value as TaskKind)}
                      className="neu-admin-inset-sm h-9 rounded-xl px-2 text-[11px] text-white bg-[#14141B]"
                    >
                      {(Object.keys(TASK_KIND_META) as TaskKind[]).map((k) => (
                        <option key={k} value={k}>
                          {TASK_KIND_META[k].label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={addingTask || !newTaskTitle.trim()}
                      onClick={() => void handleCreateTask()}
                      className="neu-admin-btn-primary inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white disabled:opacity-50"
                      aria-label="Add task"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {linkedTasks.length === 0 ? (
                    <p className="text-[11px] text-white/40 py-2 text-center">
                      No tasks linked yet. Add your next build or release step above.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                      {linkedTasks.map((t) => {
                        const isDone = t.status === 'done';
                        return (
                          <div
                            key={t.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-3 py-2 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => void onToggleTask(t)}
                              className="flex items-center gap-2 text-left min-w-0 flex-1"
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                              ) : (
                                <Circle className="h-4 w-4 text-white/35 shrink-0" aria-hidden="true" />
                              )}
                              <span
                                className={`truncate ${
                                  isDone ? 'line-through text-white/40' : 'text-white/90'
                                }`}
                              >
                                {t.title}
                              </span>
                            </button>
                            <span
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                              style={{
                                color: TASK_KIND_META[t.kind].color,
                                backgroundColor: 'rgba(255,255,255,0.06)',
                              }}
                            >
                              {TASK_KIND_META[t.kind].label}
                            </span>
                            <button
                              type="button"
                              onClick={() => void onDeleteTask(t)}
                              aria-label="Delete task"
                              className="text-white/35 hover:text-rose-300 p-1 shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {!project && (
                <div className="flex items-start gap-2 rounded-xl bg-[#4F6BFF]/10 border border-[#4F6BFF]/20 px-3.5 py-2.5 text-[11px] text-[#B8C7FF]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Save this project first to attach tasks, release steps, and sprint items inside this inspector.
                  </span>
                </div>
              )}
            </form>

            {/* Sticky footer */}
            <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] px-6 py-4 shrink-0 bg-[#1B1B24]/95">
              {project ? (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition-colors disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{deleting ? 'Deleting...' : 'Delete'}</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="neu-admin-btn inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold text-white/75 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="workspace-project-form"
                  disabled={saving || !draft.title.trim()}
                  className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-55"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{saving ? 'Saving...' : project ? 'Save changes' : 'Create project'}</span>
                </button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
