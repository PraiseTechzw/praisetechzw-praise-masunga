import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import {
  Eye,
  FolderOpen,
  FileText,
  TrendingUp,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { TrafficEventRecord } from '../../lib/adminData';

interface TrafficPanelProps {
  events: TrafficEventRecord[];
  range: '7d' | '30d' | '12m';
  onChangeRange: (r: '7d' | '30d' | '12m') => void;
  onRefresh: () => void;
  loading: boolean;
  analyticsEnabled: boolean;
}

const SOURCE_LABELS: Record<TrafficEventRecord['source'], { label: string; color: string }> = {
  direct: { label: 'Direct', color: '#4F6BFF' },
  google: { label: 'Google Search', color: '#22C55E' },
  github: { label: 'GitHub', color: '#A855F7' },
  linkedin: { label: 'LinkedIn', color: '#0EA5E9' },
  x: { label: 'X / Twitter', color: '#F59E0B' },
  social: { label: 'Social Apps', color: '#E6327C' },
  referral: { label: 'Referrals', color: '#FB923C' },
};

const EVENT_LABELS: Record<TrafficEventRecord['type'], string> = {
  page_view: 'Page view',
  project_open: 'Opened project',
  cv_open: 'Viewed CV',
  skill_tree_open: 'Opened 3D Skill Tree',
  brief_open: 'Started brief',
  brief_submit: 'Submitted brief',
  outbound_click: 'Outbound click',
};

function formatTimeAgo(ms: number): string {
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const TrafficPanel: React.FC<TrafficPanelProps> = ({
  events,
  range,
  onChangeRange,
  onRefresh,
  loading,
  analyticsEnabled,
}) => {
  const filteredEvents = useMemo(() => {
    const now = Date.now();
    const cutoff =
      range === '7d'
        ? now - 7 * 86400000
        : range === '30d'
          ? now - 30 * 86400000
          : now - 365 * 86400000;
    return events.filter((ev) => ev.createdAtMs >= cutoff);
  }, [events, range]);

  const metrics = useMemo(() => {
    const pageViews = filteredEvents.filter((e) => e.type === 'page_view').length;
    const projectOpens = filteredEvents.filter((e) => e.type === 'project_open').length;
    const cvOpens = filteredEvents.filter((e) => e.type === 'cv_open').length;
    const skillOpens = filteredEvents.filter((e) => e.type === 'skill_tree_open').length;
    const briefOpens = filteredEvents.filter((e) => e.type === 'brief_open').length;
    const briefSubmits = filteredEvents.filter((e) => e.type === 'brief_submit').length;
    const conversion =
      pageViews > 0 ? Math.round((briefSubmits / pageViews) * 1000) / 10 : 0;
    return { pageViews, projectOpens, cvOpens, skillOpens, briefOpens, briefSubmits, conversion };
  }, [filteredEvents]);

  const trendData = useMemo(() => {
    const buckets = new Map<string, { label: string; views: number; interactions: number }>();
    if (range === '12m') {
      const now = new Date();
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-US', { month: 'short' });
        buckets.set(key, { label, views: 0, interactions: 0 });
      }
      filteredEvents.forEach((ev) => {
        const key = ev.dayKey.slice(0, 7);
        const slot = buckets.get(key);
        if (!slot) return;
        if (ev.type === 'page_view') slot.views += 1;
        else slot.interactions += 1;
      });
    } else {
      const days = range === '7d' ? 7 : 14;
      const now = new Date();
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        buckets.set(key, { label, views: 0, interactions: 0 });
      }
      filteredEvents.forEach((ev) => {
        const slot = buckets.get(ev.dayKey);
        if (!slot) return;
        if (ev.type === 'page_view') slot.views += 1;
        else slot.interactions += 1;
      });
    }
    return Array.from(buckets.values());
  }, [filteredEvents, range]);

  const sourceData = useMemo(() => {
    const map = new Map<TrafficEventRecord['source'], number>();
    filteredEvents.forEach((e) => {
      map.set(e.source, (map.get(e.source) ?? 0) + 1);
    });
    const total = filteredEvents.length || 1;
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([source, count]) => ({
        source,
        label: SOURCE_LABELS[source].label,
        color: SOURCE_LABELS[source].color,
        count,
        pct: Math.round((count / total) * 100),
      }));
  }, [filteredEvents]);

  const deviceData = useMemo(() => {
    const counts = { desktop: 0, mobile: 0, tablet: 0 };
    filteredEvents.forEach((e) => {
      counts[e.device] = (counts[e.device] ?? 0) + 1;
    });
    const total = filteredEvents.length || 1;
    return [
      { key: 'desktop', label: 'Desktop', count: counts.desktop, pct: Math.round((counts.desktop / total) * 100), color: '#4F6BFF', Icon: Monitor },
      { key: 'mobile', label: 'Mobile', count: counts.mobile, pct: Math.round((counts.mobile / total) * 100), color: '#E6327C', Icon: Smartphone },
      { key: 'tablet', label: 'Tablet', count: counts.tablet, pct: Math.round((counts.tablet / total) * 100), color: '#22C55E', Icon: Tablet },
    ];
  }, [filteredEvents]);

  const topProjects = useMemo(() => {
    const map = new Map<string, number>();
    filteredEvents
      .filter((e) => e.type === 'project_open' && e.target)
      .forEach((e) => {
        map.set(e.target, (map.get(e.target) ?? 0) + 1);
      });
    const max = Math.max(1, ...Array.from(map.values()));
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, views]) => ({ name, views, pct: Math.round((views / max) * 100) }));
  }, [filteredEvents]);

  const funnel = useMemo(() => {
    const steps = [
      { label: 'Portfolio visits', value: metrics.pageViews, color: '#4F6BFF' },
      { label: 'Project views', value: metrics.projectOpens, color: '#A855F7' },
      { label: 'Started brief', value: metrics.briefOpens, color: '#F59E0B' },
      { label: 'Submitted brief', value: metrics.briefSubmits, color: '#22C55E' },
    ];
    const max = Math.max(1, ...steps.map((s) => s.value));
    return steps.map((s) => ({ ...s, pct: Math.round((s.value / max) * 100) }));
  }, [metrics]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            Traffic &amp; visitor insights
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Anonymous interaction events recorded directly in Firestore with zero personal data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="neu-admin-inset-sm flex items-center gap-1 rounded-full p-1">
            {(['7d', '30d', '12m'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onChangeRange(r)}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  range === r ? 'text-white' : 'text-white/55 hover:text-white'
                }`}
              >
                {range === r && (
                  <motion.span
                    layoutId="traffic-range-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="neu-admin-raised-sm absolute inset-0 rounded-full"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">
                  {r === '12m' ? '12 months' : r === '30d' ? '30 days' : '7 days'}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="neu-admin-btn inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs font-semibold text-white/85 hover:text-white whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {!analyticsEnabled && (
        <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          Anonymous traffic tracking is currently paused in SEO &amp; Settings. Existing events remain shown below.
        </div>
      )}

      {/* Top 4 KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Page views', value: metrics.pageViews, sub: `${filteredEvents.length} total events`, Icon: Eye, color: 'text-[#4F6BFF]' },
          { label: 'Project views', value: metrics.projectOpens, sub: `${metrics.skillOpens} skill tree opens`, Icon: FolderOpen, color: 'text-[#A855F7]' },
          { label: 'CV views', value: metrics.cvOpens, sub: `${metrics.briefOpens} brief starts`, Icon: FileText, color: 'text-[#E6327C]' },
          { label: 'Brief conversion', value: `${metrics.conversion}%`, sub: `${metrics.briefSubmits} submitted`, Icon: TrendingUp, color: 'text-[#22C55E]' },
        ].map((card, idx) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: idx * 0.04 }}
            className="neu-admin-raised neu-admin-raised-hover rounded-[24px] p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white/55">{card.label}</span>
              <card.Icon className={`h-4 w-4 ${card.color}`} aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-4xl font-semibold text-white tabular-nums tracking-tight">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-white/45 tabular-nums">{card.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Main chart + funnel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Visitor &amp; interaction trend
              </h3>
              <p className="text-xs text-white/50 mt-0.5">
                Page views compared against project, CV, and brief actions.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#4F6BFF]" aria-hidden="true" />
                Views
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#E6327C]" aria-hidden="true" />
                Interactions
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F6BFF" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#4F6BFF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="interFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E6327C" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#E6327C" stopOpacity={0} />
                  </linearGradient>
                </defs>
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
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#2B2B36',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '14px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Views"
                  stroke="#4F6BFF"
                  strokeWidth={2.4}
                  fill="url(#viewsFill)"
                />
                <Area
                  type="monotone"
                  dataKey="interactions"
                  name="Interactions"
                  stroke="#E6327C"
                  strokeWidth={2.2}
                  fill="url(#interFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-white">Conversion funnel</h3>
          <p className="text-xs text-white/50 mt-0.5 mb-5">
            From landing on your portfolio to sending a brief.
          </p>

          <div className="space-y-4">
            {funnel.map((step) => (
              <div key={step.label}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-white/75">{step.label}</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {step.value}
                  </span>
                </div>
                <div className="neu-admin-inset-sm h-2.5 w-full rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${step.value > 0 ? Math.max(8, step.pct) : 0}%` }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: step.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sources, Devices, Top Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="h-4 w-4 text-[#4F6BFF]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">Traffic sources</h3>
          </div>
          {sourceData.length === 0 ? (
            <p className="text-xs text-white/45 py-8 text-center">
              No visits recorded in this window yet. Open the portfolio to capture your first event.
            </p>
          ) : (
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sourceData} layout="vertical" margin={{ left: 10, right: 12 }}>
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={92}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'rgba(255,255,255,0.75)', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#2B2B36',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Events" radius={[0, 8, 8, 0]} barSize={16}>
                    {sourceData.map((item) => (
                      <Cell key={item.source} fill={item.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-white mb-4">Devices</h3>
          <div className="space-y-4">
            {deviceData.map((d) => (
              <div key={d.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 text-white/80">
                    <d.Icon className="h-3.5 w-3.5" style={{ color: d.color }} aria-hidden="true" />
                    {d.label}
                  </span>
                  <span className="font-mono text-white tabular-nums">
                    {d.count} ({d.pct}%)
                  </span>
                </div>
                <div className="neu-admin-inset-sm h-2.5 w-full rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${d.count > 0 ? Math.max(6, d.pct) : 0}%` }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: d.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-white mb-4">
            Most viewed projects
          </h3>
          {topProjects.length === 0 ? (
            <p className="text-xs text-white/45 py-8 text-center">
              Project views will rank here automatically as visitors explore your case studies.
            </p>
          ) : (
            <div className="space-y-3">
              {topProjects.map((p) => (
                <div key={p.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate text-white/85">{p.name}</span>
                    <span className="font-mono text-white/60 tabular-nums shrink-0 ml-2">
                      {p.views}
                    </span>
                  </div>
                  <div className="neu-admin-inset-sm h-2 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(10, p.pct)}%` }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-[#2563EB]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent anonymous events table */}
      <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-white/50" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Recent visitor activity
            </h3>
          </div>
          <span className="text-xs text-white/45 tabular-nums">
            Showing latest {Math.min(18, filteredEvents.length)}
          </span>
        </div>

        {filteredEvents.length === 0 ? (
          <p className="text-xs text-white/45 py-6 text-center">
            No recent visitor events yet. Share your link to start measuring live traffic.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] text-white/45">
                  <th className="py-2.5 pr-4 font-medium">Event</th>
                  <th className="py-2.5 px-4 font-medium">Target</th>
                  <th className="py-2.5 px-4 font-medium">Source</th>
                  <th className="py-2.5 px-4 font-medium">Device</th>
                  <th className="py-2.5 pl-4 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredEvents.slice(0, 18).map((ev) => (
                  <tr key={ev.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-4 font-medium text-white">
                      {EVENT_LABELS[ev.type]}
                    </td>
                    <td className="py-2.5 px-4 text-white/65 truncate max-w-[200px]">
                      {ev.target || '/'}
                    </td>
                    <td className="py-2.5 px-4 text-white/65">
                      {SOURCE_LABELS[ev.source].label}
                    </td>
                    <td className="py-2.5 px-4 text-white/55 capitalize">{ev.device}</td>
                    <td className="py-2.5 pl-4 text-right font-mono text-white/45 tabular-nums whitespace-nowrap">
                      {formatTimeAgo(ev.createdAtMs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
