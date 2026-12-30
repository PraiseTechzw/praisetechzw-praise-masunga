import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Pin,
  Sparkles,
  CheckCircle2,
  Calendar,
  Tag,
  Search,
} from 'lucide-react';
import {
  CHANGELOG_CATEGORY_META,
  ChangelogCategory,
  ChangelogEntry,
} from '../lib/projectOsExtras';
import { BrandMark } from './BrandMark';

interface ChangelogPageProps {
  entries: ChangelogEntry[];
  onExit: () => void;
  onStartProject?: () => void;
}

export const ChangelogPage: React.FC<ChangelogPageProps> = ({
  entries,
  onExit,
  onStartProject,
}) => {
  const [filter, setFilter] = useState<'all' | ChangelogCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .filter((e) => e.published)
      .filter((e) => filter === 'all' || e.category === filter)
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.summary.toLowerCase().includes(q) ||
          e.projectName.toLowerCase().includes(q) ||
          e.version.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.dateKey.localeCompare(a.dateKey));
  }, [entries, filter, query]);

  return (
    <div className="min-h-screen bg-[#130E28] text-white">
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#130E28]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] px-3.5 py-2 text-xs font-semibold text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Portfolio
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <BrandMark size={28} />
              <span className="font-display text-sm font-bold tracking-tight">PraiseTechzw</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 px-3 py-1 text-[11px] font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> All builds live
            </span>
            {onStartProject && (
              <button
                type="button"
                onClick={onStartProject}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#EA580C] to-[#F97316] px-4 py-2 text-xs font-semibold text-white shadow-lg"
              >
                Start a Project <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1040px] px-6 py-12 sm:py-16">
        <div className="max-w-2xl">
          <p className="type-eyebrow text-[#FB923C] flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5" /> Build in Public
          </p>
          <h1
            className="mt-3 font-display font-extrabold text-white leading-[1.05]"
            style={{ fontSize: 'clamp(2rem, 4.5vw, 3.1rem)' }}
          >
            Changelog & Ship Log
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#B6B0D4] leading-relaxed">
            Every notable release, feature milestone, and platform upgrade shipped across
            PraiseTechzw mobile apps, web builds, and developer tooling.
          </p>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === 'all'
                  ? 'bg-violet-600 text-white'
                  : 'bg-white/[0.06] text-white/70 hover:text-white'
              }`}
            >
              All Updates
            </button>
            {(Object.keys(CHANGELOG_CATEGORY_META) as ChangelogCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filter === cat
                    ? 'bg-violet-600 text-white'
                    : 'bg-white/[0.06] text-white/70 hover:text-white'
                }`}
              >
                {CHANGELOG_CATEGORY_META[cat].label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/40" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search releases…"
              className="w-full rounded-full bg-white/[0.06] border border-white/[0.08] pl-9 pr-4 py-2 text-xs text-white placeholder:text-white/40 outline-none focus:border-violet-400/60"
            />
          </div>
        </div>

        <div className="mt-10 relative space-y-6 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-violet-500/60 before:via-white/10 before:to-transparent">
          {filtered.length === 0 ? (
            <div className="pl-10 py-10 text-sm text-white/55">
              No updates match your current filter.
            </div>
          ) : (
            filtered.map((entry, idx) => {
              const meta = CHANGELOG_CATEGORY_META[entry.category];
              return (
                <motion.article
                  key={entry.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.05, 0.25) }}
                  className="relative pl-10"
                >
                  <span
                    className="absolute left-[9px] top-6 h-3 w-3 rounded-full ring-4 ring-[#130E28]"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />

                  <div className="neu-band-raised rounded-3xl border border-white/[0.09] p-5 sm:p-7">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className="rounded-md px-2.5 py-0.5 font-mono font-semibold"
                        style={{ color: meta.color, backgroundColor: meta.bg }}
                      >
                        {meta.label}
                      </span>
                      {entry.version && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.07] px-2 py-0.5 font-mono text-white/85">
                          <Tag className="h-3 w-3" /> {entry.version}
                        </span>
                      )}
                      {entry.projectName && (
                        <span className="text-violet-200 font-semibold">{entry.projectName}</span>
                      )}
                      <span className="ml-auto inline-flex items-center gap-1 font-mono text-white/50">
                        <Calendar className="h-3 w-3" /> {entry.dateKey}
                      </span>
                      {entry.pinned && (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                          <Pin className="h-3 w-3" /> Highlight
                        </span>
                      )}
                    </div>

                    <h2 className="mt-3 font-display text-lg sm:text-xl font-bold text-white">
                      {entry.title}
                    </h2>
                    <p className="mt-2 text-sm text-[#C3BDDD] leading-relaxed">{entry.summary}</p>

                    {entry.highlights.length > 0 && (
                      <ul className="mt-4 space-y-1.5 text-sm text-white/80">
                        {entry.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {(entry.projectUrl || entry.releaseUrl) && (
                      <div className="mt-5 flex flex-wrap items-center gap-3 pt-4 border-t border-white/[0.08]">
                        {entry.projectUrl && (
                          <a
                            href={entry.projectUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
                          >
                            View Project <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {entry.releaseUrl && (
                          <a
                            href={entry.releaseUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] px-3.5 py-1.5 text-xs font-semibold text-violet-200 transition-colors"
                          >
                            Release Notes <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};
