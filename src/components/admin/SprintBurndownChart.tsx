import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import { TrendingDown, BarChart3, Flag, Calendar, CheckCircle2, Gauge } from 'lucide-react';
import type { WorkspaceTask } from '../../lib/workspaceData';
import type { WorkspaceSprint } from '../../lib/projectOsExtras';

interface SprintBurndownChartProps {
  sprints: WorkspaceSprint[];
  tasks: WorkspaceTask[];
}

type ChartMode = 'burndown' | 'velocity' | 'milestones';

function parseDateMs(dateStr: string): number | null {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function formatShortDay(ms: number): string {
  const dt = new Date(ms);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function toUtcDayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

const DAY_MS = 86400000;

export const SprintBurndownChart: React.FC<SprintBurndownChartProps> = ({ sprints, tasks }) => {
  const [mode, setMode] = useState<ChartMode>('burndown');
  const [selectedSprintId, setSelectedSprintId] = useState<string>('');

  const activeSprint = useMemo(() => {
    if (sprints.length === 0) return null;
    if (selectedSprintId) {
      const found = sprints.find((s) => s.id === selectedSprintId);
      if (found) return found;
    }
    return sprints.find((s) => s.status === 'active') ?? sprints[0];
  }, [sprints, selectedSprintId]);

  const burndownStats = useMemo(() => {
    if (!activeSprint) return null;
    const sprintTasks = tasks.filter((t) => t.sprintId === activeSprint.id);
    const total = sprintTasks.length;
    const doneTasks = sprintTasks.filter((t) => t.status === 'done');
    const doneCount = doneTasks.length;
    const remaining = Math.max(0, total - doneCount);
    const completionRate = total > 0 ? Math.round((doneCount / total) * 100) : 0;

    // Determine date span (use sprint dates or fall back to a 14-day window ending today + 7d)
    const nowDayMs = parseDateMs(toUtcDayKey(Date.now()))!;
    let startMs = parseDateMs(activeSprint.startDate);
    let endMs = parseDateMs(activeSprint.endDate);

    if (!startMs) {
      const earliestTask = sprintTasks.reduce(
        (min, t) => Math.min(min, t.createdAtMs || nowDayMs),
        nowDayMs - 6 * DAY_MS
      );
      startMs = parseDateMs(toUtcDayKey(earliestTask))!;
    }
    if (!endMs || endMs <= startMs) {
      endMs = startMs + 13 * DAY_MS;
    }

    const totalDays = Math.min(60, Math.max(1, Math.round((endMs - startMs) / DAY_MS)));
    const todayKey = toUtcDayKey(nowDayMs);

    // Group completions by UTC day key
    const completionsByDay = new Map<string, number>();
    for (const t of doneTasks) {
      const dayKey = toUtcDayKey(t.updatedAtMs || nowDayMs);
      // Clamp completions that occurred before startDate onto day 0 so curve starts accurately
      const clampedKey = dayKey < toUtcDayKey(startMs) ? toUtcDayKey(startMs) : dayKey;
      completionsByDay.set(clampedKey, (completionsByDay.get(clampedKey) ?? 0) + 1);
    }

    let cumulativeDone = 0;
    const points: Array<{
      dayKey: string;
      label: string;
      ideal: number;
      actual: number | null;
      completed: number;
    }> = [];

    for (let i = 0; i <= totalDays; i += 1) {
      const dayMs = startMs + i * DAY_MS;
      const dayKey = toUtcDayKey(dayMs);
      const completedOnDay = completionsByDay.get(dayKey) ?? 0;
      cumulativeDone += completedOnDay;

      const ideal = Number(Math.max(0, total - (total * i) / totalDays).toFixed(1));
      const isFuture = dayMs > nowDayMs && activeSprint.status !== 'completed';
      const actual = isFuture ? null : Math.max(0, total - cumulativeDone);

      points.push({
        dayKey,
        label: formatShortDay(dayMs),
        ideal,
        actual,
        completed: completedOnDay,
      });
    }

    // Pace calculations
    const elapsedDays = Math.max(1, Math.min(totalDays, Math.round((nowDayMs - startMs) / DAY_MS) + 1));
    const daysLeft = Math.max(0, Math.round((endMs - nowDayMs) / DAY_MS));
    const currentPace = Number((doneCount / elapsedDays).toFixed(2));
    const neededPace = daysLeft > 0 ? Number((remaining / daysLeft).toFixed(2)) : remaining;
    const todayLabel =
      nowDayMs >= startMs && nowDayMs <= endMs
        ? points.find((p) => p.dayKey === todayKey)?.label ?? null
        : null;

    return {
      total,
      doneCount,
      remaining,
      completionRate,
      currentPace,
      neededPace,
      daysLeft,
      todayLabel,
      points,
    };
  }, [activeSprint, tasks]);

  const velocityData = useMemo(() => {
    return sprints.slice(0, 8).map((s) => {
      const sTasks = tasks.filter((t) => t.sprintId === s.id);
      const done = sTasks.filter((t) => t.status === 'done').length;
      const remaining = Math.max(0, sTasks.length - done);
      const rate = sTasks.length > 0 ? Math.round((done / sTasks.length) * 100) : 0;
      return {
        name: s.name.length > 16 ? `${s.name.slice(0, 15)}…` : s.name,
        fullName: s.name,
        done,
        remaining,
        rate,
      };
    });
  }, [sprints, tasks]);

  const milestoneData = useMemo(() => {
    const groups = new Map<string, { total: number; done: number }>();
    for (const t of tasks) {
      const sprintTag = t.sprintId
        ? sprints.find((s) => s.id === t.sprintId)?.milestoneTag
        : '';
      const key = (t.milestone || sprintTag || '').trim();
      if (!key) continue;
      const cur = groups.get(key) ?? { total: 0, done: 0 };
      cur.total += 1;
      if (t.status === 'done') cur.done += 1;
      groups.set(key, cur);
    }
    return Array.from(groups.entries())
      .map(([milestone, stats]) => ({
        milestone: milestone.length > 18 ? `${milestone.slice(0, 17)}…` : milestone,
        fullName: milestone,
        done: stats.done,
        remaining: Math.max(0, stats.total - stats.done),
        rate: Math.round((stats.done / stats.total) * 100),
      }))
      .sort((a, b) => b.rate - a.rate || b.done - a.done)
      .slice(0, 8);
  }, [sprints, tasks]);

  if (sprints.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl bg-[#161622] border border-white/[0.08] p-4 sm:p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h4 className="font-display text-sm sm:text-[15px] font-bold text-white flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-sky-300" />
            Sprint Burndown &amp; Velocity
          </h4>
          <p className="text-[11px] text-white/50 mt-0.5">
            Track remaining work against the ideal shipping curve, sprint throughput, and milestone completion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'burndown' && sprints.length > 1 && (
            <select
              value={activeSprint?.id ?? ''}
              onChange={(e) => setSelectedSprintId(e.target.value)}
              aria-label="Select sprint for burndown chart"
              className="rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3 py-1.5 text-xs text-white outline-none focus:border-violet-400/60"
            >
              {sprints.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex items-center rounded-xl bg-[#0F0F17] border border-white/[0.08] p-0.5">
            {(
              [
                { id: 'burndown', label: 'Burndown', Icon: TrendingDown },
                { id: 'velocity', label: 'Velocity', Icon: BarChart3 },
                { id: 'milestones', label: 'Milestones', Icon: Flag },
              ] as const
            ).map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-violet-600/80 text-white'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <item.Icon className="h-3 w-3" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Summary metrics for selected sprint */}
      {burndownStats && mode === 'burndown' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-[#0F0F17] border border-white/[0.06] px-3 py-2.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-white/45 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-emerald-400" /> Completion
            </p>
            <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
              {burndownStats.completionRate}%
            </p>
            <p className="text-[10px] text-white/45 tabular-nums">
              {burndownStats.doneCount}/{burndownStats.total} tasks done
            </p>
          </div>
          <div className="rounded-xl bg-[#0F0F17] border border-white/[0.06] px-3 py-2.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-white/45">
              Remaining
            </p>
            <p className="mt-1 font-display text-lg font-bold text-amber-200 tabular-nums">
              {burndownStats.remaining}
            </p>
            <p className="text-[10px] text-white/45">Open sprint tasks</p>
          </div>
          <div className="rounded-xl bg-[#0F0F17] border border-white/[0.06] px-3 py-2.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-white/45 flex items-center gap-1">
              <Gauge className="h-3 w-3 text-violet-300" /> Daily Pace
            </p>
            <p className="mt-1 font-display text-lg font-bold text-violet-200 tabular-nums">
              {burndownStats.currentPace}/d
            </p>
            <p className="text-[10px] text-white/45 tabular-nums">
              Need {burndownStats.neededPace}/d to finish
            </p>
          </div>
          <div className="rounded-xl bg-[#0F0F17] border border-white/[0.06] px-3 py-2.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-white/45 flex items-center gap-1">
              <Calendar className="h-3 w-3 text-sky-300" /> Window
            </p>
            <p className="mt-1 font-display text-lg font-bold text-sky-200 tabular-nums">
              {burndownStats.daysLeft}d
            </p>
            <p className="text-[10px] text-white/45 truncate">
              {activeSprint?.endDate ? `Due ${activeSprint.endDate}` : 'Rolling sprint'}
            </p>
          </div>
        </div>
      )}

      {/* Chart Canvas */}
      <div className="h-[250px] w-full pt-1">
        {mode === 'burndown' && burndownStats ? (
          burndownStats.total === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] text-center px-4">
              <TrendingDown className="h-6 w-6 text-white/25 mb-2" />
              <p className="text-xs font-semibold text-white/75">
                Assign tasks to “{activeSprint?.name}” to plot its burndown curve
              </p>
              <p className="text-[11px] text-white/45 mt-1">
                Use the quick-assign list below or open any task card to link it to this sprint.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={burndownStats.points}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="sprintRemainingFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                  tickLine={false}
                  minTickGap={18}
                />
                <YAxis
                  allowDecimals={false}
                  domain={[0, 'auto']}
                  tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#110E21',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '11px', color: 'rgba(255,255,255,0.65)', paddingTop: '6px' }}
                />
                {burndownStats.todayLabel && (
                  <ReferenceLine
                    x={burndownStats.todayLabel}
                    stroke="#38BDF8"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Today',
                      position: 'top',
                      fill: '#38BDF8',
                      fontSize: 10,
                    }}
                  />
                )}
                <Area
                  type="linear"
                  dataKey="ideal"
                  name="Ideal Pace"
                  stroke="#64748B"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  fill="transparent"
                  dot={false}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  name="Remaining Tasks"
                  stroke="#A78BFA"
                  strokeWidth={2.5}
                  fill="url(#sprintRemainingFill)"
                  connectNulls={false}
                  activeDot={{ r: 4, fill: '#C4B5FD', stroke: '#130E28', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )
        ) : mode === 'velocity' ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={velocityData}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 10 }}
                axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#110E21',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: '11px', color: 'rgba(255,255,255,0.65)', paddingTop: '6px' }}
              />
              <Bar dataKey="done" name="Completed" stackId="a" fill="#34D399" radius={[0, 0, 4, 4]} />
              <Bar
                dataKey="remaining"
                name="Remaining"
                stackId="a"
                fill="#4F46E5"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : milestoneData.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] text-center px-4">
            <Flag className="h-6 w-6 text-white/25 mb-2" />
            <p className="text-xs font-semibold text-white/75">No milestone tags yet</p>
            <p className="text-[11px] text-white/45 mt-1">
              Add a milestone tag on a sprint or task (e.g. v2.5 Beta) to visualize completion rates here.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={milestoneData}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="milestone"
                tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 10 }}
                axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                unit="%"
                tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value) => [`${String(value ?? 0)}%`, 'Completion Rate']}
                contentStyle={{
                  backgroundColor: '#110E21',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Bar
                dataKey="rate"
                name="Milestone Completion %"
                fill="#FBBF24"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
};
