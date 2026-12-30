import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Plus,
  ExternalLink,
  Trash2,
  Pin,
  Eye,
  EyeOff,
  Save,
  Edit3,
} from 'lucide-react';
import {
  CHANGELOG_CATEGORY_META,
  ChangelogCategory,
  ChangelogEntry,
  UpsertChangelogInput,
  deleteChangelogEntry,
  saveChangelogEntry,
} from '../../lib/projectOsExtras';

interface WorkspaceChangelogPanelProps {
  entries: ChangelogEntry[];
  draftSeed?: Partial<UpsertChangelogInput> | null;
  onClearSeed?: () => void;
  onOpenPublicChangelog?: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const EMPTY_DRAFT: UpsertChangelogInput = {
  title: '',
  version: '',
  category: 'release',
  summary: '',
  highlights: [],
  projectName: '',
  projectUrl: '',
  releaseUrl: '',
  dateKey: new Date().toISOString().slice(0, 10),
  published: true,
  pinned: false,
};

export const WorkspaceChangelogPanel: React.FC<WorkspaceChangelogPanelProps> = ({
  entries,
  draftSeed,
  onClearSeed,
  onOpenPublicChangelog,
  onNotify,
}) => {
  const [editing, setEditing] = useState<ChangelogEntry | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<UpsertChangelogInput>(EMPTY_DRAFT);
  const [highlightsText, setHighlightsText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!draftSeed) return;
    setEditing(null);
    setDraft({
      ...EMPTY_DRAFT,
      ...draftSeed,
      dateKey: draftSeed.dateKey || new Date().toISOString().slice(0, 10),
    });
    setHighlightsText((draftSeed.highlights ?? []).join('\n'));
    setShowForm(true);
    onClearSeed?.();
  }, [draftSeed, onClearSeed]);

  const openEdit = (entry: ChangelogEntry) => {
    setEditing(entry);
    setDraft({
      title: entry.title,
      version: entry.version,
      category: entry.category,
      summary: entry.summary,
      highlights: entry.highlights,
      projectName: entry.projectName,
      projectUrl: entry.projectUrl,
      releaseUrl: entry.releaseUrl,
      dateKey: entry.dateKey,
      published: entry.published,
      pinned: entry.pinned,
    });
    setHighlightsText(entry.highlights.join('\n'));
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.summary.trim()) return;
    setSaving(true);
    try {
      const highlights = highlightsText
        .split('\n')
        .map((line) => line.replace(/^[-•*]\s*/, '').trim())
        .filter(Boolean)
        .slice(0, 12);
      await saveChangelogEntry({ ...draft, highlights }, editing);
      setShowForm(false);
      setEditing(null);
      setDraft(EMPTY_DRAFT);
      setHighlightsText('');
      onNotify(
        editing ? 'Changelog entry updated' : 'Changelog entry published',
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save entry.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const sorted = [...entries].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.dateKey.localeCompare(a.dateKey)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-amber-300" />
            Build-in-Public Changelog
          </h3>
          <p className="text-xs text-white/55 mt-0.5">
            Share releases, milestones, and fixes on your public status page.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenPublicChangelog && (
            <button
              type="button"
              onClick={onOpenPublicChangelog}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] px-3 py-2 text-xs font-semibold text-white/85 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" /> View Public Page
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setDraft(EMPTY_DRAFT);
              setHighlightsText('');
              setShowForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 hover:from-violet-500 hover:to-indigo-400 px-3.5 py-2 text-xs font-semibold text-white shadow-lg transition-all"
          >
            <Plus className="h-3.5 w-3.5" /> New Update
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-[#161622] border border-violet-400/25 p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="Headline (e.g. AirLink v1.5 Released)"
              required
              maxLength={120}
              className="sm:col-span-2 rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3.5 py-2 text-xs text-white placeholder:text-white/35 outline-none focus:border-violet-400/60"
            />
            <input
              type="text"
              value={draft.version}
              onChange={(e) => setDraft({ ...draft, version: e.target.value })}
              placeholder="Version (v1.5.0)"
              maxLength={40}
              className="rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3 py-2 text-xs font-mono text-white placeholder:text-white/35 outline-none focus:border-violet-400/60"
            />
            <select
              value={draft.category}
              onChange={(e) =>
                setDraft({ ...draft, category: e.target.value as ChangelogCategory })
              }
              className="rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3 py-2 text-xs text-white outline-none focus:border-violet-400/60"
            >
              {(Object.keys(CHANGELOG_CATEGORY_META) as ChangelogCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CHANGELOG_CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </div>

          <textarea
            rows={2}
            value={draft.summary}
            onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
            placeholder="Short summary of what shipped and why it matters..."
            required
            maxLength={1200}
            className="w-full rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3.5 py-2 text-xs text-white placeholder:text-white/35 outline-none focus:border-violet-400/60 resize-none"
          />

          <textarea
            rows={3}
            value={highlightsText}
            onChange={(e) => setHighlightsText(e.target.value)}
            placeholder="One bullet highlight per line..."
            className="w-full rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3.5 py-2 text-xs font-mono text-white placeholder:text-white/35 outline-none focus:border-violet-400/60 resize-none"
          />

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={draft.projectName}
              onChange={(e) => setDraft({ ...draft, projectName: e.target.value })}
              placeholder="Project name"
              maxLength={80}
              className="rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3 py-2 text-xs text-white placeholder:text-white/35 outline-none focus:border-violet-400/60"
            />
            <input
              type="date"
              value={draft.dateKey}
              onChange={(e) => setDraft({ ...draft, dateKey: e.target.value })}
              className="rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3 py-2 text-xs text-white outline-none focus:border-violet-400/60"
            />
            <input
              type="url"
              value={draft.projectUrl}
              onChange={(e) => setDraft({ ...draft, projectUrl: e.target.value })}
              placeholder="Live URL (https://...)"
              className="rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3 py-2 text-xs text-white placeholder:text-white/35 outline-none focus:border-violet-400/60"
            />
            <input
              type="url"
              value={draft.releaseUrl}
              onChange={(e) => setDraft({ ...draft, releaseUrl: e.target.value })}
              placeholder="Release URL (https://...)"
              className="rounded-xl bg-[#0F0F17] border border-white/[0.1] px-3 py-2 text-xs text-white placeholder:text-white/35 outline-none focus:border-violet-400/60"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-4 text-xs text-white/75">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.published}
                  onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
                  className="accent-violet-500"
                />
                Published publicly
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.pinned}
                  onChange={(e) => setDraft({ ...draft, pinned: e.target.checked })}
                  className="accent-amber-400"
                />
                Pin to top
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white/60 hover:bg-white/[0.08]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-1.5 text-xs font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Publish Update'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {sorted.map((entry) => {
          const meta = CHANGELOG_CATEGORY_META[entry.category];
          return (
            <div
              key={entry.id}
              className="rounded-2xl bg-[#161622] border border-white/[0.08] p-4 flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold"
                    style={{ color: meta.color, backgroundColor: meta.bg }}
                  >
                    {meta.label}
                  </span>
                  {entry.version && (
                    <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-white/80">
                      {entry.version}
                    </span>
                  )}
                  <span className="font-mono text-[10px] text-white/45">{entry.dateKey}</span>
                  {entry.pinned && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                      <Pin className="h-3 w-3" /> Pinned
                    </span>
                  )}
                  {entry.published ? (
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300">
                      <Eye className="h-3 w-3" /> Public
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] text-white/45">
                      <EyeOff className="h-3 w-3" /> Draft
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    className="rounded-lg p-1.5 text-white/55 hover:bg-white/[0.08] hover:text-white"
                    aria-label="Edit entry"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteChangelogEntry(entry)}
                    className="rounded-lg p-1.5 text-white/40 hover:bg-rose-500/15 hover:text-rose-300"
                    aria-label="Delete entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <h4 className="font-display text-sm font-bold text-white">{entry.title}</h4>
              <p className="text-xs text-white/65 leading-relaxed">{entry.summary}</p>
              {entry.highlights.length > 0 && (
                <ul className="space-y-1 pl-4 list-disc text-xs text-white/55">
                  {entry.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
