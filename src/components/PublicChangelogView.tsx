import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Calendar,
  Megaphone,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import {
  CHANGELOG_CATEGORY_META,
  ChangelogCategory,
  ChangelogEntry,
  fetchPublicChangelog,
} from '../lib/workspaceData';

interface PublicChangelogViewProps {
  open: boolean;
  onClose: () => void;
  acceptingProjects?: boolean;
  availabilityText?: string;
}

function safeHref(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
}

export const PublicChangelogView: React.FC<PublicChangelogViewProps> = ({
  open,
  onClose,
  acceptingProjects = true,
  availabilityText = 'Building & shipping weekly',
}) => {
  const [entries, setEntries] = useState<ChangelogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | ChangelogCategory>('all');

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    fetchPublicChangelog()
      .then((items) => {
        if (active) setEntries(items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const filtered = useMemo(
    () => (filter === 'all' ? entries : entries.filter((e) => e.category === filter)),
    [entries, filter]
  );

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#070511]/80 backdrop-blur-md"
          />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label="Build-in-public changelog and studio status"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border border-white/[0.12] bg-[#120D24] text-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5 bg-gradient-to-r from-[#1A1236] via-[#140E2A] to-[#1A1236]">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  <Activity className="h-3 w-3" aria-hidden="true" />
                  <span>{acceptingProjects ? 'Studio Active · Shipping' : 'Studio Status'}</span>
                </div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
                  Changelog &amp; Build-in-Public Log
                </h2>
                <p className="text-xs text-white/60">
                  {availabilityText} · Live release notes, new features, and milestones straight from the PraiseTechzw workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close changelog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/75 hover:bg-white/[0.12] hover:text-white transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] px-6 py-3 bg-[#100B20]">
              {(['all', 'release', 'feature', 'milestone', 'fix', 'status'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize transition-colors ${
                    filter === id
                      ? 'bg-white text-[#120D24]'
                      : 'bg-white/[0.06] text-white/60 hover:bg-white/[0.12] hover:text-white'
                  }`}
                >
                  {id === 'all' ? 'All updates' : CHANGELOG_CATEGORY_META[id].label}
                </button>
              ))}
            </div>

            {/* Timeline Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {loading ? (
                <div className="py-12 text-center text-xs text-white/50">
                  Loading live studio updates...
                </div>
              ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/[0.1] py-14 text-center space-y-2">
                  <Sparkles className="h-6 w-6 mx-auto text-violet-300/70" aria-hidden="true" />
                  <p className="text-sm font-semibold text-white/80">Fresh build log warming up</p>
                  <p className="text-xs text-white/45 max-w-sm mx-auto">
                    Published release notes, feature drops, and milestone updates from PraiseTechzw will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="relative pl-5 space-y-6 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-violet-400/50 before:via-blue-400/30 before:to-transparent">
                  {filtered.map((entry) => {
                    const meta = CHANGELOG_CATEGORY_META[entry.category];
                    const href = safeHref(entry.liveUrl);
                    return (
                      <article key={entry.id} className="relative space-y-2">
                        <span
                          className="absolute -left-5 top-1.5 h-3.5 w-3.5 rounded-full ring-4 ring-[#120D24]"
                          style={{ backgroundColor: meta.color }}
                          aria-hidden="true"
                        />
                        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                style={{ color: meta.color, backgroundColor: `${meta.color}22` }}
                              >
                                {meta.label}
                              </span>
                              {entry.versionTag && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/18 px-2 py-0.5 font-mono text-[10px] text-violet-200">
                                  <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                                  {entry.versionTag}
                                </span>
                              )}
                              {entry.projectName && (
                                <span className="text-[11px] font-semibold text-white/75">
                                  {entry.projectName}
                                </span>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-white/45">
                              <Calendar className="h-3 w-3" aria-hidden="true" />
                              {entry.releaseDate}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-bold text-white">
                            {entry.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-white/70 whitespace-pre-line">
                            {entry.summary}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="flex flex-wrap gap-1.5">
                              {entry.platforms.map((p) => (
                                <span
                                  key={p}
                                  className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-white/60 capitalize"
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                            {href && (
                              <a
                                href={href}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-violet-300 hover:text-violet-200 transition-colors"
                              >
                                <span>View release</span>
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.06] px-6 py-3 bg-[#0E0A1D] text-[11px] text-white/45">
              <span className="inline-flex items-center gap-1.5">
                <Megaphone className="h-3 w-3 text-violet-300" aria-hidden="true" />
                Live from PraiseTechzw Project OS
              </span>
              <span className="font-mono">{entries.length} published</span>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
};
