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
  Download,
  Compass,
  Cpu,
  MapPin,
  Sparkles,
  Users,
  Languages,
  MousePointerClick,
} from 'lucide-react';
import { TrafficEventRecord } from '../../lib/adminData';
import { countryCodeToFlag, countryCodeToName } from '../../lib/analytics';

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
  cv_download: 'Downloaded CV',
  skill_tree_open: 'Explored 3D Skill Tree',
  note_open: 'Read note',
  brief_open: 'Started brief',
  brief_submit: 'Submitted brief',
  outbound_click: 'Clicked download / link',
};

const BAR_COLORS = ['#4F6BFF', '#E6327C', '#22C55E', '#A855F7', '#F59E0B', '#0EA5E9'];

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

function formatOutboundTarget(raw: string): string {
  if (!raw) return 'External link';
  if (raw.includes(':')) {
    const [proj, asset] = raw.split(':');
    return `${proj} · ${asset}`;
  }
  return raw;
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function topCounts<T extends string>(
  items: T[],
  limit = 6
): { label: string; count: number; pct: number }[] {
  const map = new Map<string, number>();
  items.forEach((item) => {
    const clean = item.trim();
    if (!clean) return;
    map.set(clean, (map.get(clean) ?? 0) + 1);
  });
  const total = Array.from(map.values()).reduce((sum, n) => sum + n, 0) || 1;
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / total) * 100),
    }));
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
    const cvDownloads = filteredEvents.filter((e) => e.type === 'cv_download').length;
    const outboundClicks = filteredEvents.filter((e) => e.type === 'outbound_click').length;
    const skillOpens = filteredEvents.filter((e) => e.type === 'skill_tree_open').length;
    const briefOpens = filteredEvents.filter((e) => e.type === 'brief_open').length;
    const briefSubmits = filteredEvents.filter((e) => e.type === 'brief_submit').length;
    const conversion =
      pageViews > 0 ? Math.round((briefSubmits / pageViews) * 1000) / 10 : 0;
    const returningCount = filteredEvents.filter((e) => e.returning === true).length;
    const newCount = filteredEvents.filter((e) => e.returning === false).length;
    const countriesSeen = new Set(
      filteredEvents.map((e) => e.country).filter((c): c is string => Boolean(c && c !== 'ZZ'))
    ).size;
    return {
      pageViews,
      projectOpens,
      cvOpens,
      cvDownloads,
      outboundClicks,
      skillOpens,
      briefOpens,
      briefSubmits,
      conversion,
      returningCount,
      newCount,
      countriesSeen,
    };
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

  const hourlyData = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, hour) => ({
      hour: `${String(hour).padStart(2, '0')}`,
      count: 0,
    }));
    filteredEvents.forEach((ev) => {
      if (!ev.createdAtMs) return;
      const h = new Date(ev.createdAtMs).getHours();
      if (hours[h]) hours[h].count += 1;
    });
    return hours;
  }, [filteredEvents]);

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
      { key: 'mobile', label: 'Mobile', count: counts.mobile, pct: Math.round((counts.mobile / total) * 100), color: '#E6327C', Icon: Smartphone },
      { key: 'desktop', label: 'Desktop', count: counts.desktop, pct: Math.round((counts.desktop / total) * 100), color: '#4F6BFF', Icon: Monitor },
      { key: 'tablet', label: 'Tablet', count: counts.tablet, pct: Math.round((counts.tablet / total) * 100), color: '#22C55E', Icon: Tablet },
    ];
  }, [filteredEvents]);

  const countryData = useMemo(() => {
    const map = new Map<string, number>();
    filteredEvents.forEach((e) => {
      const code = e.country && e.country !== 'ZZ' ? e.country.toUpperCase() : 'ZZ';
      map.set(code, (map.get(code) ?? 0) + 1);
    });
    const total = filteredEvents.length || 1;
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([code, count]) => ({
        code,
        flag: countryCodeToFlag(code),
        name: countryCodeToName(code),
        count,
        pct: Math.round((count / total) * 100),
      }));
  }, [filteredEvents]);

  const phoneModels = useMemo(
    () =>
      topCounts(
        filteredEvents.map((e) => e.deviceModel || '').filter(Boolean),
        7
      ),
    [filteredEvents]
  );

  const osBreakdown = useMemo(
    () =>
      topCounts(
        filteredEvents.map((e) => e.os || '').filter(Boolean),
        6
      ),
    [filteredEvents]
  );

  const browserBreakdown = useMemo(
    () =>
      topCounts(
        filteredEvents.map((e) => e.browser || '').filter(Boolean),
        6
      ),
    [filteredEvents]
  );

  const languageBreakdown = useMemo(
    () =>
      topCounts(
        filteredEvents.map((e) => e.language || '').filter(Boolean),
        5
      ),
    [filteredEvents]
  );

  const screenBreakdown = useMemo(
    () =>
      topCounts(
        filteredEvents.map((e) => e.screen || '').filter(Boolean),
        5
      ),
    [filteredEvents]
  );

  const topProjects = useMemo(
    () =>
      topCounts(
        filteredEvents
          .filter((e) => e.type === 'project_open' && e.target)
          .map((e) => e.target),
        6
      ),
    [filteredEvents]
  );

  const topDownloadsAndClicks = useMemo(
    () =>
      topCounts(
        filteredEvents
          .filter((e) => (e.type === 'outbound_click' || e.type === 'cv_download') && e.target)
          .map((e) =>
            e.type === 'cv_download' ? `CV · ${e.target}` : formatOutboundTarget(e.target)
          ),
        6
      ),
    [filteredEvents]
  );

  const topSkills = useMemo(
    () =>
      topCounts(
        filteredEvents
          .filter((e) => (e.type === 'skill_tree_open' || e.type === 'note_open') && e.target)
          .map((e) => e.target),
        6
      ),
    [filteredEvents]
  );

  const funnel = useMemo(() => {
    const steps = [
      { label: 'Portfolio visits', value: metrics.pageViews, color: '#4F6BFF' },
      { label: 'Project views', value: metrics.projectOpens, color: '#A855F7' },
      { label: 'Downloads & CV', value: metrics.outboundClicks + metrics.cvDownloads, color: '#E6327C' },
      { label: 'Started brief', value: metrics.briefOpens, color: '#F59E0B' },
      { label: 'Submitted brief', value: metrics.briefSubmits, color: '#22C55E' },
    ];
    const max = Math.max(1, ...steps.map((s) => s.value));
    return steps.map((s) => ({ ...s, pct: Math.round((s.value / max) * 100) }));
  }, [metrics]);

  const handleExportCsv = () => {
    const headers = [
      'Timestamp',
      'Day',
      'Event',
      'Target',
      'Source',
      'Country Code',
      'Country',
      'Device',
      'Phone / Model',
      'OS',
      'Browser',
      'Screen',
      'Language',
      'Timezone',
      'Returning',
    ];
    const rows = filteredEvents.map((ev) => [
      ev.createdAtMs ? new Date(ev.createdAtMs).toISOString() : '',
      ev.dayKey,
      EVENT_LABELS[ev.type],
      ev.target || '/',
      SOURCE_LABELS[ev.source].label,
      ev.country || '',
      ev.country ? countryCodeToName(ev.country) : '',
      ev.device,
      ev.deviceModel || '',
      ev.os || '',
      ev.browser || '',
      ev.screen || '',
      ev.language || '',
      ev.timezone || '',
      ev.returning === true ? 'Yes' : ev.returning === false ? 'No' : '',
    ]);
    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCsvCell).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `praisetechzw-traffic-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            Traffic &amp; visitor insights
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Live countries, phone models, browsers, and what visitors open or download — recorded privacy-first with zero raw IP storage.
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
          {filteredEvents.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="neu-admin-btn inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs font-semibold text-white/85 hover:text-white whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}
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
          {
            label: 'Page views',
            value: metrics.pageViews,
            sub: `${filteredEvents.length} events · ${metrics.countriesSeen} ${metrics.countriesSeen === 1 ? 'country' : 'countries'}`,
            Icon: Eye,
            color: 'text-[#4F6BFF]',
          },
          {
            label: 'Project views',
            value: metrics.projectOpens,
            sub: `${metrics.outboundClicks} downloads / link clicks`,
            Icon: FolderOpen,
            color: 'text-[#A855F7]',
          },
          {
            label: 'CV views & PDFs',
            value: metrics.cvOpens + metrics.cvDownloads,
            sub: `${metrics.cvOpens} opens · ${metrics.cvDownloads} downloads`,
            Icon: FileText,
            color: 'text-[#E6327C]',
          },
          {
            label: 'Brief conversion',
            value: `${metrics.conversion}%`,
            sub: `${metrics.briefSubmits} sent of ${metrics.briefOpens} started`,
            Icon: TrendingUp,
            color: 'text-[#22C55E]',
          },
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

      {/* Main trend chart + funnel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Visitor &amp; interaction trend
              </h3>
              <p className="text-xs text-white/50 mt-0.5">
                Page views compared against project opens, downloads, CV clicks, and brief actions.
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

      {/* Countries, Phone/Device Models, Operating Systems & Browsers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Countries */}
        <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">Countries</h3>
          </div>
          {countryData.length === 0 ? (
            <p className="text-xs text-white/45 py-8 text-center">
              Visitor countries appear here automatically as new traffic arrives.
            </p>
          ) : (
            <div className="space-y-3">
              {countryData.map((c, idx) => (
                <div key={c.code} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 text-white/85 truncate">
                      <span className="text-sm leading-none" aria-hidden="true">
                        {c.flag}
                      </span>
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="font-mono text-white/70 tabular-nums shrink-0 ml-2">
                      {c.count} ({c.pct}%)
                    </span>
                  </div>
                  <div className="neu-admin-inset-sm h-2 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(8, c.pct)}%` }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: BAR_COLORS[idx % BAR_COLORS.length] }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Phone & Device Models */}
        <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Smartphone className="h-4 w-4 text-[#E6327C]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Phones &amp; device models
            </h3>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {deviceData.map((d) => (
              <div
                key={d.key}
                className="neu-admin-inset-sm rounded-2xl px-2.5 py-2 text-center"
              >
                <d.Icon
                  className="mx-auto h-3.5 w-3.5 mb-1"
                  style={{ color: d.color }}
                  aria-hidden="true"
                />
                <p className="text-[11px] font-semibold text-white tabular-nums">{d.pct}%</p>
                <p className="text-[10px] text-white/45">{d.label}</p>
              </div>
            ))}
          </div>
          {phoneModels.length === 0 ? (
            <p className="text-xs text-white/45 py-4 text-center">
              Exact phone types (iPhone, Samsung, Pixel, Tecno, Windows PC, Mac) will rank here on new visits.
            </p>
          ) : (
            <div className="space-y-2.5">
              {phoneModels.map((m, idx) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate text-white/85">{m.label}</span>
                    <span className="font-mono text-white/60 tabular-nums shrink-0 ml-2">
                      {m.count} ({m.pct}%)
                    </span>
                  </div>
                  <div className="neu-admin-inset-sm h-1.5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(8, m.pct)}%` }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: BAR_COLORS[idx % BAR_COLORS.length] }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* OS & Browsers */}
        <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Cpu className="h-4 w-4 text-[#A855F7]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-white">
                Operating systems
              </h3>
            </div>
            {osBreakdown.length === 0 ? (
              <p className="text-xs text-white/45 py-3">
                OS versions (Android, iOS, Windows, macOS, Linux) appear on new visits.
              </p>
            ) : (
              <div className="space-y-2">
                {osBreakdown.map((item) => (
                  <div key={item.label} className="flex items-center justify-between text-xs">
                    <span className="text-white/80 truncate">{item.label}</span>
                    <span className="font-mono text-white/60 tabular-nums shrink-0 ml-2">
                      {item.count} · {item.pct}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-white/[0.06] pt-4">
            <div className="flex items-center gap-2 mb-3">
              <Compass className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
              <h3 className="font-display text-sm font-semibold text-white">Browsers</h3>
            </div>
            {browserBreakdown.length === 0 ? (
              <p className="text-xs text-white/45">No browser data yet.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {browserBreakdown.map((b) => (
                  <span
                    key={b.label}
                    className="neu-admin-inset-sm inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] text-white/80"
                  >
                    <span>{b.label}</span>
                    <span className="font-mono text-white/45 tabular-nums">{b.pct}%</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* What visitors like most */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4 text-[#4F6BFF]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Most viewed projects
            </h3>
          </div>
          {topProjects.length === 0 ? (
            <p className="text-xs text-white/45 py-8 text-center">
              Project views rank here automatically as visitors open case studies.
            </p>
          ) : (
            <div className="space-y-3">
              {topProjects.map((p) => (
                <div key={p.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate text-white/85">{p.label}</span>
                    <span className="font-mono text-white/60 tabular-nums shrink-0 ml-2">
                      {p.count}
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

        <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <MousePointerClick className="h-4 w-4 text-[#E6327C]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Top downloads &amp; links
            </h3>
          </div>
          {topDownloadsAndClicks.length === 0 ? (
            <p className="text-xs text-white/45 py-8 text-center">
              APK downloads, Play Store clicks, and CV PDF downloads appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {topDownloadsAndClicks.map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate text-white/85">{item.label}</span>
                    <span className="font-mono text-white/60 tabular-nums shrink-0 ml-2">
                      {item.count}
                    </span>
                  </div>
                  <div className="neu-admin-inset-sm h-2 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(10, item.pct)}%` }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-[#E6327C]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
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
      </div>

      {/* Peak Hours, Skills Explored, Audience Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 neu-admin-raised rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Peak visiting hours
              </h3>
              <p className="text-xs text-white/50 mt-0.5">
                When visitors browse and interact (your local time).
              </p>
            </div>
          </div>
          <div className="h-[150px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                <XAxis
                  dataKey="hour"
                  axisLine={false}
                  tickLine={false}
                  interval={3}
                  tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }}
                />
                <Tooltip
                  formatter={(v) => [`${v} events`, 'Activity']}
                  labelFormatter={(l) => `${l}:00`}
                  contentStyle={{
                    backgroundColor: '#2B2B36',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="count" fill="#4F6BFF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 neu-admin-raised rounded-[26px] p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">Audience</h3>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="neu-admin-inset-sm rounded-2xl p-3">
              <p className="text-[11px] text-white/45">New</p>
              <p className="font-display text-2xl font-semibold text-white tabular-nums">
                {metrics.newCount}
              </p>
            </div>
            <div className="neu-admin-inset-sm rounded-2xl p-3">
              <p className="text-[11px] text-white/45">Returning</p>
              <p className="font-display text-2xl font-semibold text-[#22C55E] tabular-nums">
                {metrics.returningCount}
              </p>
            </div>
          </div>
          <div className="pt-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/55 mb-1.5">
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Languages</span>
            </p>
            {languageBreakdown.length === 0 ? (
              <p className="text-[11px] text-white/40">No language data yet.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {languageBreakdown.map((l) => (
                  <span
                    key={l.label}
                    className="neu-admin-inset-sm rounded-full px-2.5 py-0.5 text-[11px] text-white/75"
                  >
                    {l.label} ({l.count})
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-3 neu-admin-raised rounded-[26px] p-5 sm:p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-white">
            Skills &amp; screens
          </h3>
          <div>
            <p className="text-[11px] text-white/45 mb-1.5">Top 3D Skill Tree clicks</p>
            {topSkills.length === 0 ? (
              <p className="text-[11px] text-white/40">No skill clicks yet.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {topSkills.map((s) => (
                  <span
                    key={s.label}
                    className="rounded-full bg-[#4F6BFF]/15 border border-[#4F6BFF]/25 px-2.5 py-0.5 text-[11px] text-[#B8C7FF]"
                  >
                    {s.label} · {s.count}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="border-t border-white/[0.06] pt-2.5">
            <p className="text-[11px] text-white/45 mb-1.5">Top screen sizes</p>
            {screenBreakdown.length === 0 ? (
              <p className="text-[11px] text-white/40">No screen data yet.</p>
            ) : (
              <div className="space-y-1">
                {screenBreakdown.slice(0, 3).map((s) => (
                  <div key={s.label} className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-white/75">{s.label}</span>
                    <span className="font-mono text-white/45">{s.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent anonymous events table */}
      <div className="neu-admin-raised rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-white/50" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Recent visitor activity
            </h3>
          </div>
          <span className="text-xs text-white/45 tabular-nums">
            Showing latest {Math.min(25, filteredEvents.length)} of {filteredEvents.length}
          </span>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="neu-admin-inset rounded-2xl p-6 text-center space-y-1.5">
            <p className="text-xs font-medium text-white/70">
              No recent visitor events recorded in this time window yet.
            </p>
            <p className="text-[11px] text-white/45">
              Events (country, phone model, OS, browser, downloads, project views) are logged automatically as soon as visitors accept analytics cookies on the live site.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] text-white/45">
                  <th className="py-2.5 pr-3 font-medium">Event</th>
                  <th className="py-2.5 px-3 font-medium">Target</th>
                  <th className="py-2.5 px-3 font-medium">Country</th>
                  <th className="py-2.5 px-3 font-medium">Phone / Device</th>
                  <th className="py-2.5 px-3 font-medium">OS / Browser</th>
                  <th className="py-2.5 px-3 font-medium">Source</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredEvents.slice(0, 25).map((ev) => (
                  <tr key={ev.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 font-medium text-white whitespace-nowrap">
                      {EVENT_LABELS[ev.type]}
                    </td>
                    <td className="py-2.5 px-3 text-white/70 truncate max-w-[180px]">
                      {ev.type === 'outbound_click'
                        ? formatOutboundTarget(ev.target)
                        : ev.target || '/'}
                    </td>
                    <td className="py-2.5 px-3 text-white/75 whitespace-nowrap">
                      {ev.country ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden="true">{countryCodeToFlag(ev.country)}</span>
                          <span>{countryCodeToName(ev.country)}</span>
                        </span>
                      ) : (
                        <span className="text-white/35">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-white/70 whitespace-nowrap">
                      {ev.deviceModel || ev.device}
                    </td>
                    <td className="py-2.5 px-3 text-white/55 whitespace-nowrap">
                      {[ev.os, ev.browser].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-white/60 whitespace-nowrap">
                      {SOURCE_LABELS[ev.source].label}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono text-white/45 tabular-nums whitespace-nowrap">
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
