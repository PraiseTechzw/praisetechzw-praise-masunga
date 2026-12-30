import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Accessibility,
  Bug,
  CheckCircle2,
  Heart,
  Lightbulb,
  MessageSquarePlus,
  Send,
  WifiOff,
  X,
} from 'lucide-react';
import { FeedbackCategory, submitUserFeedbackToFirestore } from '../lib/adminData';
import { enqueueOfflineItem } from '../lib/offlineCache';
import { LegalPageSlug } from '../data/legal';
import { playChime, playClose, playPop, playPress, playTick } from '../utils/sound';

interface UserFeedbackModalProps {
  open: boolean;
  onClose: () => void;
  onOpenLegal: (slug: LegalPageSlug) => void;
  onSubmitted: (result: { queuedOffline: boolean }) => void;
}

const CATEGORIES: Array<{
  id: FeedbackCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'idea', label: 'Idea', icon: Lightbulb },
  { id: 'bug', label: 'Bug', icon: Bug },
  { id: 'compliment', label: 'Praise', icon: Heart },
  { id: 'accessibility', label: 'Access', icon: Accessibility },
  { id: 'other', label: 'Other', icon: MessageSquarePlus },
];

const SENTIMENTS: Array<{ value: 1 | 2 | 3 | 4 | 5; label: string; emoji: string }> = [
  { value: 1, label: 'Poor', emoji: '😕' },
  { value: 2, label: 'Fair', emoji: '😐' },
  { value: 3, label: 'Good', emoji: '🙂' },
  { value: 4, label: 'Great', emoji: '😄' },
  { value: 5, label: 'Love it', emoji: '🤩' },
];

export const UserFeedbackModal: React.FC<UserFeedbackModalProps> = ({
  open,
  onClose,
  onOpenLegal,
  onSubmitted,
}) => {
  const [category, setCategory] = useState<FeedbackCategory>('idea');
  const [sentiment, setSentiment] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [doneState, setDoneState] = useState<'none' | 'sent' | 'queued'>('none');

  useEffect(() => {
    if (open) {
      setError('');
      setDoneState('none');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playClose();
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    const trimmedEmail = contactEmail.trim();
    if (trimmed.length < 3) {
      setError('Please write a short note (at least 3 characters).');
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address, or leave it blank.');
      return;
    }
    setError('');
    setSubmitting(true);

    const payload = {
      category,
      sentiment,
      message: trimmed,
      contactEmail: trimmedEmail,
      pageContext: typeof window !== 'undefined' ? `${window.location.pathname}${window.location.hash}` : '/',
    };

    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        enqueueOfflineItem({ kind: 'feedback', payload });
        setDoneState('queued');
        setMessage('');
        setContactEmail('');
        playChime();
        onSubmitted({ queuedOffline: true });
        return;
      }

      await submitUserFeedbackToFirestore(payload);
      setDoneState('sent');
      setMessage('');
      setContactEmail('');
      playChime();
      onSubmitted({ queuedOffline: false });
    } catch {
      enqueueOfflineItem({ kind: 'feedback', payload });
      setDoneState('queued');
      setMessage('');
      setContactEmail('');
      playChime();
      onSubmitted({ queuedOffline: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Send feedback"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            playClose();
            onClose();
          }}
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#060312]/72 sm:p-6 backdrop-blur-xl backdrop-saturate-150"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[520px] overflow-hidden rounded-t-[28px] sm:rounded-[28px] border border-white/[0.14] bg-[#140F2A] text-white shadow-[0_28px_84px_rgba(3,1,12,0.82)]"
          >
            <header className="flex items-start justify-between gap-4 border-b border-white/[0.09] px-6 py-4.5">
              <div>
                <p className="type-eyebrow text-[#FB923C]">Quick Feedback</p>
                <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-white">
                  {doneState !== 'none' ? 'Thanks for sharing!' : 'Help improve PraiseTechzw'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClose();
                  onClose();
                }}
                aria-label="Close feedback dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white/80 hover:border-orange-400/50 hover:text-white transition-colors shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="px-6 py-5">
              {doneState !== 'none' ? (
                <div className="space-y-4 py-3 text-center">
                  <div
                    className={`mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border ${
                      doneState === 'queued'
                        ? 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                        : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {doneState === 'queued' ? (
                      <WifiOff className="h-7 w-7" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-[#D8D3F0] max-w-[40ch] mx-auto">
                    {doneState === 'queued'
                      ? 'You appear to be offline — your feedback is saved safely in this browser and will sync automatically once your connection returns.'
                      : 'Your feedback was delivered straight to the PraiseTechzw Admin Dashboard. Every note helps refine future builds.'}
                  </p>
                  <div className="flex items-center justify-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        playTick();
                        setDoneState('none');
                      }}
                      className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white hover:bg-white/[0.12]"
                    >
                      Send another
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClose();
                        onClose();
                      }}
                      className="rounded-full bg-[#EA580C] px-5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4.5" noValidate>
                  {/* Sentiment Picker */}
                  <div>
                    <p className="text-xs font-semibold text-[#C7C2E2]">How is your experience?</p>
                    <div className="mt-2 grid grid-cols-5 gap-2">
                      {SENTIMENTS.map((item) => {
                        const active = sentiment === item.value;
                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => {
                              playPop();
                              setSentiment(item.value);
                            }}
                            aria-pressed={active}
                            className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-2.5 transition-all ${
                              active
                                ? 'border-[#EA580C] bg-[#EA580C]/20 text-white shadow-[0_6px_16px_rgba(234,88,12,0.22)]'
                                : 'border-white/[0.08] bg-white/[0.03] text-[#B6B0D4] hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <span className="text-lg leading-none" aria-hidden="true">
                              {item.emoji}
                            </span>
                            <span className="text-[10.5px] font-semibold">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Category Picker */}
                  <div>
                    <p className="text-xs font-semibold text-[#C7C2E2]">Topic</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {CATEGORIES.map((item) => {
                        const Icon = item.icon;
                        const active = category === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              playTick();
                              setCategory(item.id);
                            }}
                            aria-pressed={active}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                              active
                                ? 'border-[#7C3AED] bg-[#6D28D9] text-white'
                                : 'border-white/10 bg-white/[0.04] text-[#C7C2E2] hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <label htmlFor="feedback-message" className="block text-xs font-semibold text-[#C7C2E2]">
                      Your note *
                    </label>
                    <textarea
                      id="feedback-message"
                      rows={4}
                      maxLength={1000}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Spotted a bug, have an idea, or want to share a quick thought?"
                      className="mt-1.5 w-full rounded-2xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#EA580C] focus:outline-none resize-none"
                    />
                  </div>

                  {/* Optional Email */}
                  <div>
                    <label htmlFor="feedback-email" className="block text-xs font-semibold text-[#C7C2E2]">
                      Email (optional, if you'd like a reply)
                    </label>
                    <input
                      id="feedback-email"
                      type="email"
                      maxLength={160}
                      value={contactEmail}
                      onChange={(e) => {
                        setContactEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="you@example.com"
                      className="mt-1.5 h-10 w-full rounded-xl border border-white/12 bg-black/25 px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#EA580C] focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-100"
                    >
                      {error}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-[11px] text-[#9B95BC]">
                      Works offline ·{' '}
                      <button
                        type="button"
                        onClick={() => {
                          playTick();
                          onClose();
                          onOpenLegal('privacy-policy');
                        }}
                        className="underline underline-offset-2 text-[#C4B5FD] hover:text-white"
                      >
                        Privacy Policy
                      </button>
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      onClick={() => playPress()}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#EA580C] px-5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(234,88,12,0.34)] hover:bg-[#C2410C] disabled:opacity-60 transition-colors"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{submitting ? 'Sending…' : 'Send Feedback'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
