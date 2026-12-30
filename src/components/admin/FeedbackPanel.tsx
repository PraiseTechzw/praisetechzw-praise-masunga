import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MessageSquare,
  Save,
  Trash2,
} from 'lucide-react';
import {
  FeedbackCategory,
  FeedbackStatus,
  UserFeedbackRecord,
} from '../../lib/adminData';

interface FeedbackPanelProps {
  items: UserFeedbackRecord[];
  onUpdate: (
    id: string,
    category: FeedbackCategory,
    patch: { status: FeedbackStatus; adminNotes: string }
  ) => Promise<void>;
  onDelete: (id: string, category: FeedbackCategory) => Promise<void>;
  isOnline: boolean;
}

const SENTIMENT_EMOJI: Record<number, string> = {
  1: '😕',
  2: '😐',
  3: '🙂',
  4: '😄',
  5: '🤩',
};

const STATUS_STYLE: Record<FeedbackStatus, string> = {
  new: 'bg-[#2563EB]/20 text-[#93C5FD] border-[#2563EB]/40',
  reviewed: 'bg-amber-500/20 text-amber-200 border-amber-400/35',
  resolved: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35',
  archived: 'bg-white/10 text-white/60 border-white/15',
};

export const FeedbackPanel: React.FC<FeedbackPanelProps> = ({
  items,
  onUpdate,
  onDelete,
  isOnline,
}) => {
  const [filterStatus, setFilterStatus] = useState<'all' | FeedbackStatus>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<FeedbackStatus>('reviewed');
  const [draftNotes, setDraftNotes] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filterStatus === 'all') return items;
    return items.filter((item) => item.status === filterStatus);
  }, [items, filterStatus]);

  const counts = useMemo(() => {
    const avg =
      items.length > 0
        ? (items.reduce((sum, i) => sum + i.sentiment, 0) / items.length).toFixed(1)
        : '—';
    return {
      total: items.length,
      unread: items.filter((i) => i.status === 'new').length,
      resolved: items.filter((i) => i.status === 'resolved').length,
      avg,
    };
  }, [items]);

  const startEdit = (item: UserFeedbackRecord) => {
    setEditingId(item.id);
    setDraftStatus(item.status);
    setDraftNotes(item.adminNotes);
  };

  const handleSave = async (item: UserFeedbackRecord) => {
    setBusyId(item.id);
    try {
      await onUpdate(item.id, item.category, {
        status: draftStatus,
        adminNotes: draftNotes,
      });
      setEditingId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            User feedback
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Review ideas, bug reports, praise, and accessibility notes from portfolio visitors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'new', 'reviewed', 'resolved', 'archived'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                filterStatus === status
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#1C1C24] border border-white/[0.08] text-white/65 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total entries', value: String(counts.total), accent: 'text-white' },
          { label: 'New unread', value: String(counts.unread), accent: 'text-[#93C5FD]' },
          { label: 'Resolved', value: String(counts.resolved), accent: 'text-emerald-300' },
          { label: 'Avg sentiment', value: counts.avg === '—' ? '—' : `${counts.avg} / 5`, accent: 'text-amber-300' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl bg-[#1C1C24] border border-white/[0.06] p-4"
          >
            <p className="text-[11px] text-white/50">{card.label}</p>
            <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${card.accent}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {!isOnline && (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
          Offline mode — showing cached feedback entries. Status changes will sync when back online.
        </div>
      )}

      {/* Feedback List */}
      {filtered.length === 0 ? (
        <div className="rounded-[24px] bg-[#1C1C24] border border-white/[0.06] p-12 text-center">
          <MessageSquare className="mx-auto h-8 w-8 text-white/25" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-white/80">No feedback entries here yet</p>
          <p className="mt-1 text-xs text-white/45">
            Visitors can send feedback anytime using the Feedback button in the footer.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-[22px] bg-[#1C1C24] border border-white/[0.06] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg leading-none" aria-label={`Sentiment ${item.sentiment} of 5`}>
                      {SENTIMENT_EMOJI[item.sentiment] ?? '🙂'}
                    </span>
                    <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-white/85">
                      {item.category}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_STYLE[item.status]}`}
                    >
                      {item.status}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-white/45">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {new Date(item.createdAtMs).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="rounded-full bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/80 hover:bg-white/[0.12]"
                      >
                        Triage
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void onDelete(item.id, item.category)}
                      aria-label="Delete feedback"
                      className="rounded-full p-1.5 text-white/45 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-white/90 whitespace-pre-wrap">
                  {item.message}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/45 font-mono">
                  <span>Page: {item.pageContext || '/'}</span>
                  {item.contactEmail && (
                    <a
                      href={`mailto:${item.contactEmail}`}
                      className="text-[#93C5FD] hover:underline"
                    >
                      {item.contactEmail}
                    </a>
                  )}
                </div>

                {item.adminNotes && !isEditing && (
                  <p className="rounded-xl bg-[#131318] border border-white/[0.06] px-3.5 py-2 text-xs text-white/65">
                    <strong className="text-white/85">Note:</strong> {item.adminNotes}
                  </p>
                )}

                {isEditing && (
                  <div className="rounded-2xl bg-[#131318] border border-white/[0.08] p-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {(['new', 'reviewed', 'resolved', 'archived'] as FeedbackStatus[]).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setDraftStatus(s)}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${
                            draftStatus === s
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-white/[0.06] text-white/60 hover:text-white'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      value={draftNotes}
                      onChange={(e) => setDraftNotes(e.target.value)}
                      maxLength={1000}
                      placeholder="Internal admin note…"
                      className="w-full rounded-xl bg-[#1C1C24] border border-white/[0.08] px-3 py-2 text-xs text-white focus:border-[#2563EB] focus:outline-none resize-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-white/65 hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleSave(item)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                      >
                        {busyId === item.id ? (
                          <CheckCircle2 className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                        ) : (
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
