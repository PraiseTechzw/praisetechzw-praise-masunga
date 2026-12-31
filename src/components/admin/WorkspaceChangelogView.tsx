import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ExternalLink,
  Eye,
  EyeOff,
  Megaphone,
  Plus,
  Rocket,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CHANGELOG_CATEGORY_META,
  ChangelogCategory,
  ChangelogEntry,
  WorkspaceProject,
  deleteChangelogEntry,
  saveChangelogEntry,
} from '../../lib/workspaceData';

interface WorkspaceChangelogViewProps {
  entries: ChangelogEntry[];
  liveProjects: WorkspaceProject[];
  onOpenPublicChangelog: () => void;
  draftPreset?: {
    title: string;
    summary: string;
    versionTag: string;
    projectName: string;
    liveUrl?: string;
    category: ChangelogCategory;
  } | null;
  onClearDraftPreset?: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const PLATFORM_CHOICES = ['android', 'playstore', 'linux', 'windows', 'web', 'desktop'];

export const WorkspaceChangelogView: React.FC<WorkspaceChangelogViewProps> = ({
  entries,
  liveProjects,
  onOpenPublicChangelog,
  draftPreset,
  onClearDraftPreset,
  onNotify,
}) => {
  const [formOpen, setFormOpen] = useState(Boolean(draftPreset));
  const [editing, setEditing] = useState<ChangelogEntry | null>(null);
  const [title, setTitle] = useState(draftPreset?.title ?? '');
  const [summary, setSummary] = useState(draftPreset?.summary ?? '');
  const [versionTag, setVersionTag] = useState(draftPreset?.versionTag ?? '');
  const [category, setCategory] = useState<ChangelogCategory>(draftPreset?.category ?? 'release');
  const [projectName, setProjectName] = useState(draftPreset?.projectName ?? '');
  const [liveUrl, setLiveUrl] = useState(draftPreset?.liveUrl ?? '');
  const [platforms, setPlatforms] = useState<string[]>(['web']);
  const [releaseDate, setReleaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (!draftPreset) return;
    setEditing(null);
    setTitle(draftPreset.title);
    setSummary(draftPreset.summary);
    setVersionTag(draftPreset.versionTag);
    setCategory(draftPreset.category);
    setProjectName(draftPreset.projectName);
    setLiveUrl(draftPreset.liveUrl ?? '');
    setReleaseDate(new Date().toISOString().slice(0, 10));
    setPublished(true);
    setFormOpen(true);
    onClearDraftPreset?.();
  }, [draftPreset, onClearDraftPreset]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setSummary('');
    setVersionTag('');
    setCategory('release');
    setProjectName('');
    setLiveUrl('');
    setPlatforms(['web']);
    setReleaseDate(new Date().toISOString().slice(0, 10));
    setPublished(true);
    setFormOpen(true);
  };

  const openEdit = (entry: ChangelogEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setSummary(entry.summary);
    setVersionTag(entry.versionTag);
    setCategory(entry.category);
    setProjectName(entry.projectName);
    setLiveUrl(entry.liveUrl);
    setPlatforms(entry.platforms);
    setReleaseDate(entry.releaseDate);
    setPublished(entry.published);
    setFormOpen(true);
  };

  const draftFromProject = (proj: WorkspaceProject) => {
    setEditing(null);
    setTitle(`${proj.title} ${proj.releaseTag ? proj.releaseTag : 'is live'}`);
    setSummary(proj.tagline || `Shipped ${proj.title} to production.`);
    setVersionTag(proj.releaseTag || '');
    setCategory('release');
    setProjectName(proj.title);
    setLiveUrl(proj.liveUrl || proj.repoUrl || '');
    setPlatforms(proj.category === 'Apps' || proj.category === 'Games' ? ['android', 'web'] : ['web']);
    setReleaseDate(new Date().toISOString().slice(0, 10));
    setPublished(false);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    setSaving(true);
    try {
      await saveChangelogEntry(
        {
          title: title.trim(),
          summary: summary.trim(),
          versionTag: versionTag.trim(),
          category,
          projectName: projectName.trim(),
          liveUrl: liveUrl.trim(),
          platforms,
          releaseDate,
          published,
        },
        editing
      );
      onNotify(
        published ? `Published "${title}" to public changelog` : `Saved draft "${title}"`,
        'success'
      );
      setFormOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save changelog entry.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePlatform = (p: string) => {
    setPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Build-in-Public Changelog &amp; Status
          </h3>
          <p className="text-xs text-white/50">
            Publish release notes, shipped milestones, and live status updates directly to your public <code className="font-mono text-white/75">#changelog</code> page.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPublicChangelog}
            className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white/85 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Preview Public Page
          </button>
          <button
            type="button"
            onClick={openNew}
            className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Update
          </button>
        </div>
      </div>

      {/* Quick Draft from Live Projects */}
      {liveProjects.length > 0 && !formOpen && (
        <div className="neu-admin-inset rounded-2xl p-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-white/50 mr-1">Quick draft from live:</span>
          {liveProjects.slice(0, 5).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => draftFromProject(p)}
              className="neu-admin-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] text-white/75 hover:text-white"
            >
              <Rocket className="h-2.5 w-2.5 text-emerald-400" aria-hidden="true" />
              {p.title}
            </button>
          ))}
        </div>
      )}

      {/* Editor Form */}
      <AnimatePresence initial={false}>
        {formOpen && (
          <motion.form
            onSubmit={handleSave}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="neu-admin-raised rounded-[24px] p-5 space-y-4 border border-emerald-500/25"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-white">
                {editing ? 'Edit changelog update' : 'Publish build-in-public update'}
              </span>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close changelog form"
                className="text-white/45 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] text-white/55">Headline</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="AirLink v1.8 — Faster LAN file transfers"
                  className="h-9 w-full rounded-xl neu-admin-inset-sm px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-white/55">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ChangelogCategory)}
                  className="h-9 w-full rounded-xl neu-admin-inset-sm px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                >
                  {(Object.keys(CHANGELOG_CATEGORY_META) as ChangelogCategory[]).map((k) => (
                    <option key={k} value={k} className="bg-[#12131A]">
                      {CHANGELOG_CATEGORY_META[k].label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-white/55">Version tag</span>
                <input
                  type="text"
                  value={versionTag}
                  onChange={(e) => setVersionTag(e.target.value)}
                  placeholder="v1.8.0"
                  className="h-9 w-full rounded-xl neu-admin-inset-sm px-3 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </label>

              <label className="space-y-1 sm:col-span-2 lg:col-span-4">
                <span className="text-[11px] text-white/55">What shipped</span>
                <textarea
                  rows={3}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Summarize improvements, fixes, and download availability..."
                  className="w-full rounded-xl neu-admin-inset-sm p-3 text-xs text-white resize-none focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-white/55">Project name</span>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="AirLink"
                  className="h-9 w-full rounded-xl neu-admin-inset-sm px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] text-white/55">Link (live app or release URL)</span>
                <input
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-9 w-full rounded-xl neu-admin-inset-sm px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-white/55">Date</span>
                <input
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className="h-9 w-full rounded-xl neu-admin-inset-sm px-3 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-white/45 mr-1">Platforms:</span>
                {PLATFORM_CHOICES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize transition-colors ${
                      platforms.includes(p)
                        ? 'bg-[#4F6BFF] text-white'
                        : 'bg-white/[0.05] text-white/50 hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="h-4 w-4 accent-emerald-400"
                />
                Visible on public changelog
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="neu-admin-btn h-8 rounded-full px-4 text-xs font-semibold text-white/75"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="neu-admin-btn-primary h-8 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {saving ? 'Saving...' : published ? 'Publish live' : 'Save draft'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Feed List */}
      {entries.length === 0 ? (
        <div className="neu-admin-raised rounded-[24px] p-10 text-center space-y-2">
          <Megaphone className="h-6 w-6 mx-auto text-white/30" aria-hidden="true" />
          <p className="text-sm font-semibold text-white/75">No changelog updates yet</p>
          <p className="text-xs text-white/45">
            Share what you ship publicly so visitors, recruiters, and clients can follow your momentum.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => {
            const meta = CHANGELOG_CATEGORY_META[entry.category];
            return (
              <div
                key={entry.id}
                className="neu-admin-raised rounded-[22px] p-4 flex flex-wrap items-start justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-[220px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: meta.color, backgroundColor: `${meta.color}22` }}
                    >
                      {meta.label}
                    </span>
                    {entry.versionTag && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] text-violet-300">
                        <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                        {entry.versionTag}
                      </span>
                    )}
                    {entry.projectName && (
                      <span className="text-[11px] font-semibold text-white/65">{entry.projectName}</span>
                    )}
                    <span className="font-mono text-[10px] text-white/40">{entry.releaseDate}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        entry.published
                          ? 'bg-emerald-500/12 text-emerald-300'
                          : 'bg-white/[0.06] text-white/45'
                      }`}
                    >
                      {entry.published ? (
                        <><Eye className="h-2.5 w-2.5" aria-hidden="true" /> Public</>
                      ) : (
                        <><EyeOff className="h-2.5 w-2.5" aria-hidden="true" /> Draft</>
                      )}
                    </span>
                  </div>
                  <h4 className="font-display text-sm font-bold text-white">{entry.title}</h4>
                  <p className="text-xs text-white/65 leading-relaxed">{entry.summary}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    className="neu-admin-btn h-8 rounded-full px-3 text-[11px] font-semibold text-white/80 hover:text-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteChangelogEntry(entry);
                      onNotify('Deleted changelog entry', 'info');
                    }}
                    aria-label="Delete changelog entry"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/12 text-rose-300 hover:bg-rose-500/22"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
