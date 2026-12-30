import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Save,
  Trash2,
  Calendar,
  Flag,
  CheckSquare,
  Square,
  Plus,
  Github,
  Layers,
  Tag,
  Timer,
} from 'lucide-react';
import {
  PRIORITY_META,
  TASK_KIND_META,
  TASK_STATUSES,
  TaskKind,
  TaskStatus,
  WorkspacePriority,
  WorkspaceProject,
  WorkspaceTask,
} from '../../lib/workspaceData';
import type { TaskSubtask, WorkspaceSprint } from '../../lib/projectOsExtras';

interface TaskDetailDrawerProps {
  open: boolean;
  task: WorkspaceTask | null;
  projects: WorkspaceProject[];
  sprints: WorkspaceSprint[];
  onClose: () => void;
  onSave: (
    task: WorkspaceTask,
    patch: Partial<Omit<WorkspaceTask, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>>
  ) => Promise<void>;
  onDelete: (task: WorkspaceTask) => Promise<void>;
}

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({
  open,
  task,
  projects,
  sprints,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<WorkspacePriority>('medium');
  const [kind, setKind] = useState<TaskKind>('feature');
  const [projectId, setProjectId] = useState('');
  const [sprintId, setSprintId] = useState('');
  const [milestone, setMilestone] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [githubRef, setGithubRef] = useState('');
  const [subtasks, setSubtasks] = useState<TaskSubtask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !task) return;
    setTitle(task.title);
    setDetails(task.details);
    setStatus(task.status);
    setPriority(task.priority);
    setKind(task.kind);
    setProjectId(task.projectId);
    setSprintId(task.sprintId ?? '');
    setMilestone(task.milestone ?? '');
    setDueDate(task.dueDate);
    setGithubRef(task.githubRef);
    setSubtasks(task.subtasks ?? []);
    setNewSubtask('');
  }, [open, task]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const completedSubtasks = subtasks.filter((s) => s.done).length;
  const subtaskPct =
    subtasks.length > 0 ? Math.round((completedSubtasks / subtasks.length) * 100) : 0;

  const isOverdue = Boolean(
    dueDate && status !== 'done' && dueDate < new Date().toISOString().slice(0, 10)
  );

  const handleAddSubtask = () => {
    const clean = newSubtask.trim().slice(0, 120);
    if (!clean || subtasks.length >= 20) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `sub-${Date.now().toString(36)}-${prev.length}`, title: clean, done: false },
    ]);
    setNewSubtask('');
  };

  const handleToggleSubtask = (id: string) => {
    setSubtasks((prev) => prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s)));
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !title.trim()) return;
    setSaving(true);
    try {
      await onSave(task, {
        title: title.trim(),
        details,
        status,
        priority,
        kind,
        projectId,
        sprintId,
        milestone: milestone.trim(),
        dueDate,
        githubRef: githubRef.trim(),
        subtasks,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && task && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-[520px] flex-col bg-[#12121A] border-l border-white/[0.08] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-300">
                  Task Inspector
                </p>
                <h3 className="truncate font-display text-base font-bold text-white">
                  {task.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close task drawer"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-white/75 hover:bg-white/[0.12] hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                  Task Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={140}
                  required
                  className="w-full rounded-xl bg-[#1A1A26] border border-white/[0.1] px-3.5 py-2.5 text-sm font-medium text-white outline-none focus:border-violet-400/60"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full rounded-xl bg-[#1A1A26] border border-white/[0.1] px-3 py-2 text-xs font-medium text-white outline-none focus:border-violet-400/60"
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                    <Flag className="h-3 w-3" /> Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as WorkspacePriority)}
                    className="w-full rounded-xl bg-[#1A1A26] border border-white/[0.1] px-3 py-2 text-xs font-medium text-white outline-none focus:border-violet-400/60"
                  >
                    {(Object.keys(PRIORITY_META) as WorkspacePriority[]).map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_META[p].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                    Type
                  </label>
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value as TaskKind)}
                    className="w-full rounded-xl bg-[#1A1A26] border border-white/[0.1] px-3 py-2 text-xs font-medium text-white outline-none focus:border-violet-400/60"
                  >
                    {(Object.keys(TASK_KIND_META) as TaskKind[]).map((k) => (
                      <option key={k} value={k}>
                        {TASK_KIND_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                    <Layers className="h-3 w-3" /> Linked Project
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full rounded-xl bg-[#1A1A26] border border-white/[0.1] px-3 py-2 text-xs font-medium text-white outline-none focus:border-violet-400/60"
                  >
                    <option value="">Unassigned</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                    <Timer className="h-3 w-3" /> Sprint Cycle
                  </label>
                  <select
                    value={sprintId}
                    onChange={(e) => setSprintId(e.target.value)}
                    className="w-full rounded-xl bg-[#1A1A26] border border-white/[0.1] px-3 py-2 text-xs font-medium text-white outline-none focus:border-violet-400/60"
                  >
                    <option value="">No sprint</option>
                    {sprints.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.status})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                    <Calendar className="h-3 w-3" /> Due Date
                    {isOverdue && (
                      <span className="ml-auto text-[10px] font-mono text-rose-400">OVERDUE</span>
                    )}
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={`w-full rounded-xl bg-[#1A1A26] border px-3 py-2 text-xs font-medium text-white outline-none focus:border-violet-400/60 ${
                      isOverdue ? 'border-rose-500/60' : 'border-white/[0.1]'
                    }`}
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                    <Tag className="h-3 w-3" /> Milestone Tag
                  </label>
                  <input
                    type="text"
                    value={milestone}
                    onChange={(e) => setMilestone(e.target.value)}
                    placeholder="e.g. v2.5 Beta"
                    maxLength={80}
                    className="w-full rounded-xl bg-[#1A1A26] border border-white/[0.1] px-3 py-2 text-xs text-white placeholder:text-white/30 outline-none focus:border-violet-400/60"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                  <Github className="h-3 w-3" /> GitHub Issue / PR / Commit
                </label>
                <input
                  type="text"
                  value={githubRef}
                  onChange={(e) => setGithubRef(e.target.value)}
                  placeholder="https://github.com/PraiseTechzw/... or #42"
                  maxLength={200}
                  className="w-full rounded-xl bg-[#1A1A26] border border-white/[0.1] px-3 py-2 text-xs font-mono text-white placeholder:text-white/30 outline-none focus:border-violet-400/60"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/55 mb-1.5">
                  Notes & Acceptance Criteria
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  maxLength={1000}
                  placeholder="Outline scope, edge cases, or links..."
                  className="w-full rounded-xl bg-[#1A1A26] border border-white/[0.1] px-3.5 py-2.5 text-xs leading-relaxed text-white placeholder:text-white/30 outline-none focus:border-violet-400/60 resize-none"
                />
              </div>

              {/* Subtasks checklist */}
              <div className="rounded-2xl bg-[#171722] border border-white/[0.07] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-violet-300" />
                    <span className="text-xs font-semibold text-white">Subtasks</span>
                    <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-white/70">
                      {completedSubtasks}/{subtasks.length}
                    </span>
                  </div>
                  {subtasks.length > 0 && (
                    <span className="font-mono text-[11px] font-semibold text-emerald-300">
                      {subtaskPct}%
                    </span>
                  )}
                </div>

                {subtasks.length > 0 && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-300"
                      style={{ width: `${subtaskPct}%` }}
                    />
                  </div>
                )}

                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {subtasks.length === 0 ? (
                    <p className="text-[11px] text-white/40">
                      Break this task into smaller checkable steps.
                    </p>
                  ) : (
                    subtasks.map((sub) => (
                      <div
                        key={sub.id}
                        className="group flex items-center gap-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] px-2.5 py-2 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleSubtask(sub.id)}
                          aria-label={sub.done ? 'Mark incomplete' : 'Mark complete'}
                          className="shrink-0 text-white/60 hover:text-emerald-300 transition-colors"
                        >
                          {sub.done ? (
                            <CheckSquare className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                        <span
                          className={`flex-1 text-xs leading-snug ${
                            sub.done ? 'line-through text-white/40' : 'text-white/90'
                          }`}
                        >
                          {sub.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSubtask(sub.id)}
                          aria-label="Remove subtask"
                          className="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 text-white/45 hover:text-rose-400 transition-all"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubtask();
                      }
                    }}
                    placeholder="Add a subtask step..."
                    maxLength={120}
                    className="flex-1 rounded-xl bg-[#101018] border border-white/[0.08] px-3 py-2 text-xs text-white placeholder:text-white/30 outline-none focus:border-violet-400/60"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubtask}
                    disabled={!newSubtask.trim() || subtasks.length >= 20}
                    className="inline-flex items-center gap-1 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-40 px-3 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            </form>

            <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] bg-[#101018] px-5 py-3.5">
              <button
                type="button"
                onClick={async () => {
                  await onDelete(task);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold text-white/70 hover:bg-white/[0.08] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={saving || !title.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 hover:from-violet-500 hover:to-indigo-400 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white shadow-lg transition-all"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Saving…' : 'Save Task'}
                </button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
