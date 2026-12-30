import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
  searchQuery?: string;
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
  searchQuery = '',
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
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterStatus !== 'all' && item.status !== filterStatus) return false;
      if (!q) return true;
      return (
        item.message.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.contactEmail ?? '').toLowerCase().includes(q) ||
        (item.pageContext ?? '').toLowerCase().includes(q) ||
        (item.adminNotes ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, filterStatus, searchQuery]);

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

        <div className="neu-admin-inset-sm flex flex-wrap items-center gap-1 rounded-full p-1">
          {(['all', 'new', 'reviewed', 'resolved', 'archived'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 ${
                filterStatus === status
                  ? 'text-white'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              {filterStatus === status && (
                <motion.span
                  layoutId="feedback-filter-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="neu-admin-btn-primary absolute inset-0 rounded-full"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{status}</span>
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
        ].map((card, idx) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: idx * 0.04 }}
            className="neu-admin-raised neu-admin-raised-hover rounded-2xl p-4"
          >
            <p className="text-[11px] text-white/50">{card.label}</p>
            <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${card.accent}`}>
              {card.value}
            </p>
          </motion.div>
        ))}
      </div>

      {!isOnline && (
        <div className="neu-admin-inset-sm rounded-2xl px-4 py-3 text-xs text-amber-100">
          Offline mode — showing cached feedback entries. Status changes will sync when back online.
        </div>
      )}

      {/* Feedback List */}
      {filtered.length === 0 ? (
        <div className="neu-admin-raised rounded-[24px] p-12 text-center">
          <MessageSquare className="mx-auto h-8 w-8 text-white/25" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-white/80">
            {searchQuery.trim() ? 'No feedback matches your search' : 'No feedback entries here yet'}
          </p>
          <p className="mt-1 text-xs text-white/45">
            {searchQuery.trim()
              ? 'Try another keyword or clear the global search box.'
              : 'Visitors can send feedback anytime using the Feedback button in the footer.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          <AnimatePresence initial={false}>
            {filtered.map((item, idx) => {
              const isEditing = editingId === item.id;
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.2) }}
                  className="neu-admin-raised rounded-[24px] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg leading-none" aria-label={`Sentiment ${item.sentiment} of 5`}>
                        {SENTIMENT_EMOJI[item.sentiment] ?? '🙂'}
                      </span>
                      <span className="neu-admin-inset-sm rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize text-white/85">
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
                          className="neu-admin-btn rounded-full px-3.5 py-1 text-[11px] font-semibold text-white/85 hover:text-white"
                        >
                          Triage
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void onDelete(item.id, item.category)}
                        aria-label="Delete feedback"
                        className="neu-admin-btn inline-flex h-7 w-7 items-center justify-center rounded-full text-white/50 hover:text-rose-300 transition-colors"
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
                    <p className="neu-admin-inset-sm rounded-xl px-3.5 py-2 text-xs text-white/65">
                      <strong className="text-white/85">Note:</strong> {item.adminNotes}
                    </p>
                  )}

                  <AnimatePresence initial={false}>
                    {isEditing && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="neu-admin-inset rounded-2xl p-4 space-y-3 mt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {(['new', 'reviewed', 'resolved', 'archived'] as FeedbackStatus[]).map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setDraftStatus(s)}
                                className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize transition-all ${
                                  draftStatus === s
                                    ? 'neu-admin-btn-primary text-white'
                                    : 'neu-admin-btn text-white/60 hover:text-white'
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
                            className="neu-admin-inset-sm w-full rounded-xl px-3 py-2 text-xs text-white focus:ring-1 focus:ring-[#2563EB] focus:outline-none resize-none"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="neu-admin-btn rounded-full px-3.5 py-1.5 text-xs font-semibold text-white/70 hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleSave(item)}
                              className="neu-admin-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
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
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
