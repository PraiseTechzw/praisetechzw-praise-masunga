import React, { useMemo, useState } from 'react';
import {
  Timer,
  Plus,
  CheckCircle2,
  Circle,
  Calendar,
  Flag,
  Trash2,
  Megaphone,
  Layers,
  Play,
  Archive,
} from 'lucide-react';
import {
  WorkspaceProject,
  WorkspaceTask,
  patchWorkspaceTask,
} from '../../lib/workspaceData';
import {
  SprintStatus,
  UpsertWorkspaceSprintInput,
  WorkspaceSprint,
  deleteWorkspaceSprint,
  saveWorkspaceSprint,
} from '../../lib/projectOsExtras';
import { SprintBurndownChart } from './SprintBurndownChart';

interface WorkspaceSprintsViewProps {
  sprints: WorkspaceSprint[];
  projects: WorkspaceProject[];
  tasks: WorkspaceTask[];
  onInspectTask: (task: WorkspaceTask) => void;
  onDraftChangelog: (sprint: WorkspaceSprint, doneTasks: WorkspaceTask[]) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const STATUS_BADGE: Record<SprintStatus, { label: string; cls: string }> = {
  planned: { label: 'Planned', cls: 'bg-sky-500/15 text-sky-300 border-sky-400/30' },
  active: { label: 'Active Sprint', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30' },
  completed: { label: 'Completed', cls: 'bg-violet-500/15 text-violet-300 border-violet-400/30' },
};

export const WorkspaceSprintsView: React.FC<WorkspaceSprintsViewProps> = ({
  sprints,
  projects,
  tasks,
  onInspectTask,
  onDraftChangelog,
  onNotify,
}) => {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [milestoneTag, setMilestoneTag] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => {
    const d = new Date(Date.now() + 14 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const projectMap = useMemo(() => {
    const map = new Map<string, WorkspaceProject>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const unassignedTasks = useMemo(
    () => tasks.filter((t) => !t.sprintId && t.status !== 'done').slice(0, 10),
    [tasks]
  );

  const sortedSprints = useMemo(() => {
    const rank: Record<SprintStatus, number> = { active: 0, planned: 1, completed: 2 };
    return [...sprints].sort(
      (a, b) => rank[a.status] - rank[b.status] || b.updatedAtMs - a.updatedAtMs
    );
  }, [sprints]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload: UpsertWorkspaceSprintInput = {
        name: name.trim(),
        goal: goal.trim(),
        status: sprints.some((s) => s.status === 'active') ? 'planned' : 'active',
        startDate,
        endDate,
        milestoneTag: milestoneTag.trim(),
        projectIds: selectedProjects,
      };
      await saveWorkspaceSprint(payload);
      setName('');
      setGoal('');
      setMilestoneTag('');
      setSelectedProjects([]);
      setCreating(false);
      onNotify(`Created sprint "${payload.name}"`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save sprint.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (sprint: WorkspaceSprint, nextStatus: SprintStatus) => {
    try {
      await saveWorkspaceSprint(
        {
          name: sprint.name,
          goal: sprint.goal,
          status: nextStatus,
          startDate: sprint.startDate,
          endDate: sprint.endDate,
          milestoneTag: sprint.milestoneTag,
          projectIds: sprint.projectIds,
        },
        sprint
      );
      onNotify(`Sprint marked ${nextStatus}`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleAssignTask = async (task: WorkspaceTask, sprintId: string) => {
    try {
      await patchWorkspaceTask(task, { sprintId });
      onNotify(`Assigned "${task.title}" to sprint`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not assign task.', 'error');
    }
  };

  const toggleProjectChoice = (id: string) => {
    setSelectedProjects((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 20)
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Timer className="h-4 w-4 text-violet-300" />
            Sprint Cycles & Release Milestones
          </h3>
          <p className="text-xs text-white/55 mt-0.5">
            Group tasks into focused 1–2 week shipping windows and track milestone readiness.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 hover:from-violet-500 hover:to-indigo-400 px-3.5 py-2 text-xs font-semibold text-white shadow-lg transition-all"
        >
          <Plus className="h-3.5 w-3.5" />
          {creating ? 'Close Form' : 'New Sprint'}
        </button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#161622] border border-violet-400/25 p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sprint name (e.g. Sprint 04 — Q1 Ship)"
              required
              maxLength={100}
              className="sm:col-span-2 rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3.5 py-2 text-xs text-white placeholder:text-white/35 outline-none focus:border-violet-400/60"
            />
            <input
              type="text"
              value={milestoneTag}
              onChange={(e) => setMilestoneTag(e.target.value)}
              placeholder="Milestone tag (e.g. v2.5.0)"
              maxLength={60}
              className="rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3.5 py-2 text-xs font-mono text-white placeholder:text-white/35 outline-none focus:border-violet-400/60"
            />
          </div>

          <input
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Primary goal for this cycle..."
            maxLength={400}
            className="w-full rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3.5 py-2 text-xs text-white placeholder:text-white/35 outline-none focus:border-violet-400/60"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-white/45 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3 py-2 text-xs text-white outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-white/45 mb-1">
                Target End
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3 py-2 text-xs text-white outline-none focus:border-violet-400/60"
              />
            </div>
          </div>

          {projects.length > 0 && (
            <div>
              <label className="block text-[10px] font-mono uppercase text-white/45 mb-1.5">
                Link Workspace Projects
              </label>
              <div className="flex flex-wrap gap-1.5">
                {projects.slice(0, 12).map((p) => {
                  const active = selectedProjects.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProjectChoice(p.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                        active
                          ? 'bg-violet-500/20 text-violet-200 border-violet-400/50'
                          : 'bg-white/[0.03] text-white/60 border-white/[0.08] hover:text-white'
                      }`}
                    >
                      {p.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white/60 hover:bg-white/[0.08]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-1.5 text-xs font-semibold text-white"
            >
              {saving ? 'Creating…' : 'Create Sprint'}
            </button>
          </div>
        </form>
      )}

      {sortedSprints.length > 0 && (
        <SprintBurndownChart sprints={sortedSprints} tasks={tasks} />
      )}

      {sortedSprints.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.02] p-8 text-center space-y-3">
          <Timer className="h-8 w-8 mx-auto text-violet-300/70" />
          <div>
            <p className="text-sm font-semibold text-white/90">No sprint cycles yet</p>
            <p className="text-xs text-white/50 mt-1 max-w-md mx-auto">
              Create your first sprint to unlock the live Recharts burndown curve, sprint velocity
              bars, and milestone completion tracking.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!name) setName('Sprint 01 — Launch Focus');
              if (!milestoneTag) setMilestoneTag('v1.0');
              if (!goal) setGoal('Ship top priority tasks and validate release readiness.');
              setCreating(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Start First Sprint</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sortedSprints.map((sprint) => {
            const sprintTasks = tasks.filter((t) => t.sprintId === sprint.id);
            const doneTasks = sprintTasks.filter((t) => t.status === 'done');
            const pct =
              sprintTasks.length > 0
                ? Math.round((doneTasks.length / sprintTasks.length) * 100)
                : 0;
            const badge = STATUS_BADGE[sprint.status];

            return (
              <div
                key={sprint.id}
                className="rounded-2xl bg-[#161622] border border-white/[0.08] p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      {sprint.milestoneTag && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-amber-300">
                          <Flag className="h-2.5 w-2.5" /> {sprint.milestoneTag}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-2 font-display text-sm font-bold text-white truncate">
                      {sprint.name}
                    </h4>
                    {sprint.goal && (
                      <p className="mt-0.5 text-xs text-white/60 leading-relaxed">{sprint.goal}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void deleteWorkspaceSprint(sprint)}
                    aria-label={`Delete ${sprint.name}`}
                    className="rounded-lg p-1.5 text-white/35 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {(sprint.startDate || sprint.endDate) && (
                  <div className="flex items-center gap-2 text-[11px] font-mono text-white/50">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                      {sprint.startDate || 'TBD'} → {sprint.endDate || 'TBD'}
                    </span>
                  </div>
                )}

                {sprint.projectIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Layers className="h-3 w-3 text-white/40" />
                    {sprint.projectIds.map((pid) => {
                      const p = projectMap.get(pid);
                      if (!p) return null;
                      return (
                        <span
                          key={pid}
                          className="rounded-md bg-white/[0.05] border border-white/[0.06] px-2 py-0.5 text-[10px] text-white/75"
                        >
                          {p.title}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-white/55">
                      {doneTasks.length}/{sprintTasks.length} tasks completed
                    </span>
                    <span className="font-mono font-semibold text-emerald-300">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 via-sky-400 to-emerald-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {sprintTasks.length > 0 && (
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {sprintTasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onInspectTask(t)}
                        className="w-full flex items-center gap-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] px-2.5 py-1.5 text-left transition-colors"
                      >
                        {t.status === 'done' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 shrink-0 text-white/35" />
                        )}
                        <span
                          className={`truncate text-xs flex-1 ${
                            t.status === 'done' ? 'line-through text-white/40' : 'text-white/85'
                          }`}
                        >
                          {t.title}
                        </span>
                        {t.subtasks && t.subtasks.length > 0 && (
                          <span className="font-mono text-[10px] text-white/45 shrink-0">
                            {t.subtasks.filter((s) => s.done).length}/{t.subtasks.length}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                  <div className="flex items-center gap-1.5">
                    {sprint.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(sprint, 'active')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 transition-colors"
                      >
                        <Play className="h-3 w-3" /> Start
                      </button>
                    )}
                    {sprint.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(sprint, 'completed')}
                        className="inline-flex items-center gap-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 px-2.5 py-1 text-[11px] font-semibold text-violet-200 transition-colors"
                      >
                        <Archive className="h-3 w-3" /> Complete
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDraftChangelog(sprint, doneTasks)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition-colors"
                  >
                    <Megaphone className="h-3 w-3" /> Draft Changelog
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {unassignedTasks.length > 0 && sprints.length > 0 && (
        <div className="rounded-2xl bg-[#161622] border border-white/[0.07] p-4 space-y-2.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50">
            Quick-assign backlog tasks to a sprint
          </p>
          <div className="space-y-1.5">
            {unassignedTasks.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => onInspectTask(t)}
                  className="text-xs font-medium text-white/85 hover:text-violet-300 truncate text-left"
                >
                  {t.title}
                </button>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) void handleAssignTask(t, e.target.value);
                  }}
                  className="rounded-lg bg-[#0F0F17] border border-white/[0.1] px-2.5 py-1 text-[11px] text-white/80 outline-none focus:border-violet-400/60"
                >
                  <option value="">Assign sprint…</option>
                  {sprints.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
