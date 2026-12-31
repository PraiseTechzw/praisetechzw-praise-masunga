import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Mail,
  Globe,
  Smartphone,
  LayoutGrid,
  CalendarClock,
  Wrench,
  Sparkles,
  Clock,
  Send,
  FileText,
  History,
  Trash2,
} from 'lucide-react';
import { LiquidButton } from './LiquidButton';
import { SocialIcon } from './SocialIcons';
import { Tooltip } from './Tooltip';
import { playChime, playClose, playHover, playOpen, playPop, playPress, playTick } from '../utils/sound';
import { submitProjectBriefToFirestore } from '../lib/adminData';
import { enqueueOfflineItem } from '../lib/offlineCache';
import { trackEvent } from '../lib/analytics';

const CONTACT_EMAIL = 'praisetechzw@gmail.com';
const BRIEFS_STORAGE_KEY = 'praisetechzw-project-briefs';

export interface SavedProjectBrief {
  id: string;
  createdAt: string;
  projectType: string;
  features: string[];
  timeline: string;
  budget: string;
  referenceProject?: string;
  summary: string;
  name: string;
  email: string;
  organization: string;
  phone: string;
  contactMethod: 'Email' | 'WhatsApp / Phone' | 'Either';
  syncedToCloud?: boolean;
}

interface StartProjectModalProps {
  open: boolean;
  referenceProject?: string | null;
  contactEmail?: string;
  availabilityText?: string;
  acceptingProjects?: boolean;
  onClose: () => void;
  onBriefSaved?: (info: { briefCode: string; queuedOffline: boolean }) => void;
}

const PROJECT_TYPES = [
  {
    id: 'website',
    label: 'Website / Landing Page',
    desc: 'Fast institutional, business, or portfolio sites',
    icon: Globe,
  },
  {
    id: 'mobile',
    label: 'Mobile App',
    desc: 'Android & cross-platform offline-ready apps',
    icon: Smartphone,
  },
  {
    id: 'platform',
    label: 'Web Platform / SaaS',
    desc: 'Dashboards, portals, and full-stack products',
    icon: LayoutGrid,
  },
  {
    id: 'booking',
    label: 'Booking / School Portal',
    desc: 'Admissions, reservations, and payment flows',
    icon: CalendarClock,
  },
  {
    id: 'tool',
    label: 'Custom Tool / Automation',
    desc: 'Desktop utilities, encrypted tools, or APIs',
    icon: Wrench,
  },
  {
    id: 'redesign',
    label: 'UI/UX Polish & Redesign',
    desc: 'Upgrade an existing app or website experience',
    icon: Sparkles,
  },
];

const FEATURE_OPTIONS = [
  'Responsive Design',
  'Admin Dashboard',
  'Payments & Invoicing',
  'Online Booking / Forms',
  'Offline-First Sync',
  'Authentication & Roles',
  'SEO & Speed Optimization',
  'API Integrations',
  'Launch & Handover Training',
];

const TIMELINES = [
  { id: 'asap', label: 'ASAP', meta: '2–4 weeks' },
  { id: 'standard', label: 'Standard', meta: '1–2 months' },
  { id: 'flexible', label: 'Flexible', meta: '2–3+ months' },
  { id: 'retainer', label: 'Ongoing', meta: 'Monthly support' },
];

const BUDGETS = [
  { id: 'starter', label: '$300 – $800', meta: 'Focused site or MVP' },
  { id: 'growth', label: '$800 – $2,000', meta: 'Custom web or app build' },
  { id: 'scale', label: '$2,000 – $5,000', meta: 'Full-stack product' },
  { id: 'enterprise', label: '$5,000+', meta: 'Institutional / multi-module' },
  { id: 'discuss', label: "Let's Discuss", meta: 'Quote after brief review' },
];

function generateBriefId(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `PTZ-${year}-${suffix}`;
}

function loadSavedBriefs(): SavedProjectBrief[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BRIEFS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatBriefText(brief: SavedProjectBrief): string {
  const lines = [
    `PROJECT BRIEF — ${brief.id}`,
    `Submitted: ${new Date(brief.createdAt).toLocaleString()}`,
    '',
    `Client: ${brief.name}${brief.organization ? ` (${brief.organization})` : ''}`,
    `Email: ${brief.email}`,
    ...(brief.phone ? [`Phone / WhatsApp: ${brief.phone}`] : []),
    `Preferred Contact: ${brief.contactMethod}`,
    '',
    `Project Type: ${brief.projectType}`,
    ...(brief.referenceProject ? [`Inspired By: ${brief.referenceProject}`] : []),
    `Timeline: ${brief.timeline}`,
    `Budget Range: ${brief.budget}`,
    ...(brief.features.length ? [`Features: ${brief.features.join(', ')}`] : []),
    '',
    'Project Overview:',
    brief.summary.trim() || '(No extra notes provided)',
  ];
  return lines.join('\n');
}

export const StartProjectModal: React.FC<StartProjectModalProps> = ({
  open,
  referenceProject,
  contactEmail = CONTACT_EMAIL,
  availabilityText,
  acceptingProjects = true,
  onClose,
  onBriefSaved,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [viewMode, setViewMode] = useState<'form' | 'submitted' | 'history'>('form');
  const [savedBriefs, setSavedBriefs] = useState<SavedProjectBrief[]>(() => loadSavedBriefs());
  const [latestBrief, setLatestBrief] = useState<SavedProjectBrief | null>(null);
  const [deliveryState, setDeliveryState] = useState<'idle' | 'sending' | 'delivered' | 'queued'>('idle');

  const [projectType, setProjectType] = useState<string>(PROJECT_TYPES[0].label);
  const [refTag, setRefTag] = useState<string>('');
  const [features, setFeatures] = useState<string[]>(['Responsive Design']);
  const [timeline, setTimeline] = useState<string>('Standard (1–2 months)');
  const [budget, setBudget] = useState<string>("Let's Discuss");
  const [summary, setSummary] = useState<string>('');

  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [organization, setOrganization] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [contactMethod, setContactMethod] = useState<SavedProjectBrief['contactMethod']>('Email');
  const [legalConsent, setLegalConsent] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Sync reference project whenever opened from a case study
  useEffect(() => {
    if (open) {
      setRefTag(referenceProject ?? '');
      setLegalConsent(false);
      setError('');
      setViewMode('form');
      setStep(1);
    }
  }, [open, referenceProject]);

  // Body scroll lock + Escape key handling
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

  const toggleFeature = (label: string) => {
    playTick();
    setFeatures((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const resetForm = () => {
    setStep(1);
    setViewMode('form');
    setProjectType(PROJECT_TYPES[0].label);
    setRefTag('');
    setFeatures(['Responsive Design']);
    setTimeline('Standard (1–2 months)');
    setBudget("Let's Discuss");
    setSummary('');
    setName('');
    setEmail('');
    setOrganization('');
    setPhone('');
    setContactMethod('Email');
    setLegalConsent(false);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName) {
      setError('Please enter your name so I know who to address.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!legalConsent) {
      setError('Please confirm the Privacy Policy & Terms consent checkbox before submitting.');
      return;
    }
    setError('');

    const brief: SavedProjectBrief = {
      id: generateBriefId(),
      createdAt: new Date().toISOString(),
      projectType,
      features,
      timeline,
      budget,
      referenceProject: refTag || undefined,
      summary: summary.trim(),
      name: trimmedName,
      email: trimmedEmail,
      organization: organization.trim(),
      phone: phone.trim(),
      contactMethod,
      syncedToCloud: false,
    };

    const nextBriefs = [brief, ...savedBriefs].slice(0, 10);
    setSavedBriefs(nextBriefs);
    setLatestBrief(brief);
    try {
      window.localStorage.setItem(BRIEFS_STORAGE_KEY, JSON.stringify(nextBriefs));
    } catch {
      // Ignore storage quota issues
    }
    const briefPayload = {
      briefCode: brief.id,
      projectType: brief.projectType,
      features: brief.features,
      timeline: brief.timeline,
      budget: brief.budget,
      referenceProject: brief.referenceProject,
      summary: brief.summary,
      clientName: brief.name,
      clientEmail: brief.email,
      organization: brief.organization,
      phone: brief.phone,
      contactMethod: brief.contactMethod,
    };

    const markSynced = () => {
      setDeliveryState('delivered');
      setLatestBrief((curr) => (curr && curr.id === brief.id ? { ...curr, syncedToCloud: true } : curr));
      setSavedBriefs((prev) => {
        const updated = prev.map((b) => (b.id === brief.id ? { ...b, syncedToCloud: true } : b));
        try {
          window.localStorage.setItem(BRIEFS_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage quota issues
        }
        return updated;
      });
    };

    // Persist directly to Firestore, or queue offline for automatic sync when reconnected
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDeliveryState('queued');
      enqueueOfflineItem({ kind: 'brief', payload: briefPayload });
      onBriefSaved?.({ briefCode: brief.id, queuedOffline: true });
    } else {
      setDeliveryState('sending');
      submitProjectBriefToFirestore(briefPayload)
        .then(() => {
          markSynced();
          onBriefSaved?.({ briefCode: brief.id, queuedOffline: false });
        })
        .catch(() => {
          setDeliveryState('queued');
          enqueueOfflineItem({ kind: 'brief', payload: briefPayload });
          onBriefSaved?.({ briefCode: brief.id, queuedOffline: true });
        });
    }
    void trackEvent('brief_submit', brief.projectType);
    playChime();
    setViewMode('submitted');
  };

  const handleCopyBrief = async (brief: SavedProjectBrief) => {
    playChime();
    try {
      await navigator.clipboard.writeText(formatBriefText(brief));
    } catch {
      // Clipboard may be restricted in some frames
    }
    setCopiedId(brief.id);
    window.setTimeout(() => setCopiedId(null), 2200);
  };

  const handleDownloadBrief = (brief: SavedProjectBrief) => {
    playPress();
    const blob = new Blob([formatBriefText(brief)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brief.id.toLowerCase()}-project-brief.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDeleteBrief = (id: string) => {
    playTick();
    const next = savedBriefs.filter((b) => b.id !== id);
    setSavedBriefs(next);
    try {
      window.localStorage.setItem(BRIEFS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    if (next.length === 0 && viewMode === 'history') {
      setViewMode('form');
    }
  };

  const resolvedEmail = contactEmail.trim() || CONTACT_EMAIL;

  const mailtoUrl = useMemo(() => {
    if (!latestBrief) return `mailto:${resolvedEmail}`;
    const subject = encodeURIComponent(
      `New Project Brief [${latestBrief.id}] — ${latestBrief.projectType}`
    );
    const body = encodeURIComponent(formatBriefText(latestBrief));
    return `mailto:${resolvedEmail}?subject=${subject}&body=${body}`;
  }, [latestBrief, resolvedEmail]);

  const whatsappBriefUrl = useMemo(() => {
    if (!latestBrief) return 'https://wa.me/263786223289';
    const text = encodeURIComponent(formatBriefText(latestBrief));
    return `https://wa.me/263786223289?text=${text}`;
  }, [latestBrief]);

  const progressPct = viewMode === 'submitted' ? 100 : (step / 3) * 100;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Start a project digitally"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => {
            playClose();
            onClose();
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060312]/68 sm:p-6 backdrop-blur-xl backdrop-saturate-150"
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92dvh] w-full max-w-[680px] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-white/50 dark:border-white/[0.12] bg-[var(--surface-raised)] text-[var(--ink-primary)] shadow-[0_28px_80px_rgba(4,2,16,0.62)]"
          >
            {/* Mobile Grabber */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="h-1.5 w-11 rounded-full bg-[#110D2B]/20 dark:bg-white/25" />
            </div>

            {/* Header */}
            <header className="relative flex items-center justify-between gap-3 border-b border-[var(--hairline)] px-6 py-4 shrink-0">
              <div className="min-w-0">
                <p className="type-eyebrow text-[var(--accent-orange)]">
                  Digital Project Kickoff
                </p>
                <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] truncate">
                  {viewMode === 'submitted'
                    ? 'Project Brief Ready'
                    : viewMode === 'history'
                    ? 'Saved Project Briefs'
                    : 'Start Your Project'}
                </h2>
                {viewMode === 'form' && availabilityText && (
                  <p className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)] truncate">
                    {acceptingProjects ? availabilityText : `${availabilityText} · Responses may take slightly longer`}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {savedBriefs.length > 0 && viewMode !== 'history' && (
                  <Tooltip content="View your saved digital briefs" position="bottom">
                    <button
                      type="button"
                      onClick={() => {
                        playOpen();
                        setViewMode('history');
                      }}
                      className="neu-raised-sm neu-raised-hover inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold text-[var(--ink-primary)] hover:text-[#6D28D9] dark:hover:text-[#C4B5FD]"
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="tabular-nums">{savedBriefs.length}</span>
                    </button>
                  </Tooltip>
                )}
                <Tooltip content="Close (Esc)" position="bottom">
                  <button
                    type="button"
                    onClick={() => {
                      playClose();
                      onClose();
                    }}
                    aria-label="Close project starter"
                    className="neu-raised-sm neu-raised-hover inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-primary)] hover:text-[#EA580C]"
                  >
                    <X className="h-4.5 w-4.5" aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>

              {/* Solid Color Step Progress Bar */}
              {viewMode === 'form' && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-black/[0.06] dark:bg-white/[0.08]">
                  <motion.div
                    initial={false}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                    className="h-full bg-[#EA580C]"
                  />
                </div>
              )}
            </header>

            {/* Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5 sm:py-6">
              {viewMode === 'form' && (
                <form id="start-project-form" onSubmit={handleSubmit} noValidate>
                  {/* Step Pills */}
                  <div className="mb-5 flex items-center gap-2">
                    {[
                      { num: 1 as const, label: '1. Scope' },
                      { num: 2 as const, label: '2. Timeline & Budget' },
                      { num: 3 as const, label: '3. Launch Brief' },
                    ].map((item) => {
                      const active = step === item.num;
                      const done = step > item.num;
                      return (
                        <button
                          key={item.num}
                          type="button"
                          onClick={() => {
                            playTick();
                            setStep(item.num);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-all ${
                            active
                              ? 'bg-[#6D28D9] text-white shadow-[0_6px_16px_rgba(109,40,217,0.35)]'
                              : done
                              ? 'bg-[#EA580C]/14 text-[#EA580C] dark:text-[#FB923C]'
                              : 'neu-inset-sm text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {done && <Check className="h-3 w-3" aria-hidden="true" />}
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Optional Inspired-By Project Tag */}
                  {refTag && (
                    <div className="mb-5 flex items-center justify-between gap-2 rounded-2xl border border-[#6D28D9]/25 bg-[#6D28D9]/[0.08] px-4 py-2.5 text-xs">
                      <span className="font-medium text-[var(--ink-primary)]">
                        Inspired by:{' '}
                        <strong className="font-bold text-[#6D28D9] dark:text-[#C4B5FD]">
                          {refTag}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playTick();
                          setRefTag('');
                        }}
                        aria-label="Remove reference project"
                        className="rounded-full p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  {/* STEP 1: Scope & Type */}
                  {step === 1 && (
                    <motion.div
                      key="step-1"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-5"
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                          What are we building?
                        </p>
                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {PROJECT_TYPES.map((item) => {
                            const Icon = item.icon;
                            const active = projectType === item.label;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onMouseEnter={() => playHover()}
                                onClick={() => {
                                  playPop();
                                  setProjectType(item.label);
                                }}
                                aria-pressed={active}
                                className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                                  active
                                    ? 'border-[#6D28D9] bg-[#6D28D9] text-white shadow-[0_10px_24px_rgba(109,40,217,0.34)]'
                                    : 'border-[var(--hairline)] neu-raised-sm text-[var(--ink-primary)] hover:border-[#6D28D9]/45'
                                }`}
                              >
                                <span
                                  className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                    active
                                      ? 'bg-white/15 text-[#FDE68A]'
                                      : 'neu-inset-sm text-[#EA580C]'
                                  }`}
                                >
                                  <Icon className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <span className="min-w-0">
                                  <span className="block font-sans text-sm font-bold leading-snug">
                                    {item.label}
                                  </span>
                                  <span
                                    className={`mt-0.5 block text-[11.5px] leading-snug ${
                                      active ? 'text-white/82' : 'text-[var(--ink-muted)]'
                                    }`}
                                  >
                                    {item.desc}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                          Key features needed{' '}
                          <span className="font-sans text-xs font-normal text-[var(--ink-muted)]">
                            (pick any)
                          </span>
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {FEATURE_OPTIONS.map((feat) => {
                            const selected = features.includes(feat);
                            return (
                              <button
                                key={feat}
                                type="button"
                                onClick={() => toggleFeature(feat)}
                                aria-pressed={selected}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                  selected
                                    ? 'border-[#EA580C] bg-[#EA580C] text-white shadow-[0_6px_14px_rgba(234,88,12,0.3)]'
                                    : 'border-[var(--hairline)] neu-raised-sm text-[var(--ink-secondary)] hover:border-[#EA580C]/45 hover:text-[var(--ink-primary)]'
                                }`}
                              >
                                {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                                <span>{feat}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 2: Timeline & Budget */}
                  {step === 2 && (
                    <motion.div
                      key="step-2"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-5"
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                          Ideal launch timeline
                        </p>
                        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                          {TIMELINES.map((item) => {
                            const val = `${item.label} (${item.meta})`;
                            const active = timeline === val;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  playPop();
                                  setTimeline(val);
                                }}
                                aria-pressed={active}
                                className={`rounded-2xl border px-3 py-3 text-left transition-all ${
                                  active
                                    ? 'border-[#6D28D9] bg-[#6D28D9] text-white shadow-[0_8px_20px_rgba(109,40,217,0.32)]'
                                    : 'border-[var(--hairline)] neu-raised-sm text-[var(--ink-primary)] hover:border-[#6D28D9]/45'
                                }`}
                              >
                                <span className="flex items-center gap-1.5 font-sans text-sm font-bold">
                                  <Clock
                                    className={`h-3.5 w-3.5 ${
                                      active ? 'text-[#FDE68A]' : 'text-[#EA580C]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  {item.label}
                                </span>
                                <span
                                  className={`mt-1 block text-[11px] ${
                                    active ? 'text-white/80' : 'text-[var(--ink-muted)]'
                                  }`}
                                >
                                  {item.meta}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                          Estimated budget range (USD)
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {BUDGETS.map((item) => {
                            const active = budget === item.label;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  playPop();
                                  setBudget(item.label);
                                }}
                                aria-pressed={active}
                                className={`rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                                  active
                                    ? 'border-[#EA580C] bg-[#EA580C] text-white shadow-[0_8px_18px_rgba(234,88,12,0.3)]'
                                    : 'border-[var(--hairline)] neu-raised-sm text-[var(--ink-primary)] hover:border-[#EA580C]/45'
                                }`}
                              >
                                <span className="block font-sans text-xs sm:text-sm font-bold">
                                  {item.label}
                                </span>
                                <span
                                  className={`block text-[10.5px] ${
                                    active ? 'text-white/85' : 'text-[var(--ink-muted)]'
                                  }`}
                                >
                                  {item.meta}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="project-summary"
                          className="block font-sans text-sm font-bold text-[var(--ink-primary)]"
                        >
                          Tell me about your goal
                        </label>
                        <textarea
                          id="project-summary"
                          rows={4}
                          value={summary}
                          onChange={(e) => setSummary(e.target.value)}
                          placeholder="What problem should this solve, who are your users, and do you have any existing links or references?"
                          className="mt-2 w-full rounded-2xl border border-[var(--hairline)] neu-inset-sm px-4 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:border-[#6D28D9] focus:outline-none"
                        />
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 3: Contact Details & Review */}
                  {step === 3 && (
                    <motion.div
                      key="step-3"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="client-name"
                            className="block text-xs font-semibold text-[var(--ink-secondary)]"
                          >
                            Your Name *
                          </label>
                          <input
                            id="client-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => {
                              setName(e.target.value);
                              if (error) setError('');
                            }}
                            placeholder="e.g. Tatenda Moyo"
                            className="mt-1.5 w-full rounded-xl border border-[var(--hairline)] neu-inset-sm px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/70 focus:border-[#6D28D9] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="client-email"
                            className="block text-xs font-semibold text-[var(--ink-secondary)]"
                          >
                            Email Address *
                          </label>
                          <input
                            id="client-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (error) setError('');
                            }}
                            placeholder="you@company.com"
                            className="mt-1.5 w-full rounded-xl border border-[var(--hairline)] neu-inset-sm px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/70 focus:border-[#6D28D9] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="client-org"
                            className="block text-xs font-semibold text-[var(--ink-secondary)]"
                          >
                            Organization / Brand
                          </label>
                          <input
                            id="client-org"
                            type="text"
                            value={organization}
                            onChange={(e) => setOrganization(e.target.value)}
                            placeholder="Optional"
                            className="mt-1.5 w-full rounded-xl border border-[var(--hairline)] neu-inset-sm px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/70 focus:border-[#6D28D9] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="client-phone"
                            className="block text-xs font-semibold text-[var(--ink-secondary)]"
                          >
                            WhatsApp / Phone
                          </label>
                          <input
                            id="client-phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="Optional"
                            className="mt-1.5 w-full rounded-xl border border-[var(--hairline)] neu-inset-sm px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/70 focus:border-[#6D28D9] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                          Preferred reply channel
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {(['Email', 'WhatsApp / Phone', 'Either'] as const).map((method) => {
                            const active = contactMethod === method;
                            return (
                              <button
                                key={method}
                                type="button"
                                onClick={() => {
                                  playTick();
                                  setContactMethod(method);
                                }}
                                aria-pressed={active}
                                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                  active
                                    ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                                    : 'border-[var(--hairline)] neu-raised-sm text-[var(--ink-secondary)]'
                                }`}
                              >
                                {method}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Compact Live Brief Summary Card */}
                      <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-inset)] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 type-eyebrow text-[#6D28D9] dark:text-[#C4B5FD]">
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Live Brief Summary</span>
                          </span>
                          <span className="type-meta font-semibold text-[#EA580C]">
                            {budget}
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-bold text-[var(--ink-primary)]">
                          {projectType}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                          {timeline}
                          {features.length > 0 ? ` · ${features.length} feature${features.length === 1 ? '' : 's'} selected` : ''}
                        </p>
                      </div>

                      {/* Explicit Privacy & Terms Consent */}
                      <label className="flex items-start gap-2.5 rounded-2xl border border-[var(--hairline)] bg-[var(--surface-raised)] p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)] cursor-pointer hover:border-[#6D28D9]/40 transition-colors">
                        <input
                          type="checkbox"
                          checked={legalConsent}
                          onChange={(e) => {
                            setLegalConsent(e.target.checked);
                            if (error) setError('');
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#6D28D9]"
                        />
                        <span>
                          I agree to the{' '}
                          <a
                            href="#legal/privacy-policy"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#6D28D9] dark:text-[#C4B5FD] underline underline-offset-2 hover:text-[#EA580C]"
                          >
                            Privacy Policy
                          </a>{' '}
                          and{' '}
                          <a
                            href="#legal/terms-of-service"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#6D28D9] dark:text-[#C4B5FD] underline underline-offset-2 hover:text-[#EA580C]"
                          >
                            Terms of Service
                          </a>
                          , and consent to PraiseTechzw storing and using this brief to respond to my
                          inquiry.
                        </span>
                      </label>

                      {error && (
                        <p
                          role="alert"
                          className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300"
                        >
                          {error}
                        </p>
                      )}
                    </motion.div>
                  )}
                </form>
              )}

              {/* SUBMITTED / DIGITAL KICKOFF CONFIRMATION */}
              {viewMode === 'submitted' && latestBrief && (
                <motion.div
                  key="submitted"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-5"
                >
                  <div
                    className={`flex items-start gap-3.5 rounded-2xl border p-4 transition-colors ${
                      deliveryState === 'queued'
                        ? 'border-amber-500/35 bg-amber-500/[0.08]'
                        : 'border-emerald-500/30 bg-emerald-500/[0.08]'
                    }`}
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-6 w-6 shrink-0 ${
                        deliveryState === 'queued' ? 'text-amber-500' : 'text-emerald-500'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-display text-base font-extrabold text-[var(--ink-primary)]">
                        {deliveryState === 'sending'
                          ? `Sending brief ${latestBrief.id}…`
                          : deliveryState === 'queued'
                            ? `Saved offline — Ref ${latestBrief.id}`
                            : `Delivered to PraiseTechzw — Ref ${latestBrief.id}`}
                      </p>
                      <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {deliveryState === 'sending'
                          ? 'Connecting to the PraiseTechzw Admin Dashboard and keeping a local backup in this browser.'
                          : deliveryState === 'queued'
                            ? 'Your connection appears offline — this brief is safely queued in your browser and will deliver straight to the Admin Dashboard automatically once you reconnect.'
                            : 'Your brief is now live inside the PraiseTechzw Admin Dashboard and backed up locally in this browser. You can also send a direct email copy below.'}
                      </p>
                    </div>
                  </div>

                  {/* Structured Digital Receipt */}
                  <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-inset)] p-4.5 space-y-2 text-xs sm:text-[13px]">
                    <div className="flex flex-wrap justify-between gap-2 border-b border-[var(--hairline)] pb-2">
                      <span className="type-meta font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                        {latestBrief.id}
                      </span>
                      <span className="type-meta text-[var(--ink-muted)]">
                        {new Date(latestBrief.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p>
                      <strong className="text-[var(--ink-primary)]">Build:</strong>{' '}
                      <span className="text-[var(--ink-secondary)]">{latestBrief.projectType}</span>
                    </p>
                    <p>
                      <strong className="text-[var(--ink-primary)]">Timeline &amp; Budget:</strong>{' '}
                      <span className="text-[var(--ink-secondary)]">
                        {latestBrief.timeline} · {latestBrief.budget}
                      </span>
                    </p>
                    {latestBrief.features.length > 0 && (
                      <p>
                        <strong className="text-[var(--ink-primary)]">Scope:</strong>{' '}
                        <span className="text-[var(--ink-secondary)]">
                          {latestBrief.features.join(', ')}
                        </span>
                      </p>
                    )}
                    <p>
                      <strong className="text-[var(--ink-primary)]">Contact:</strong>{' '}
                      <span className="text-[var(--ink-secondary)]">
                        {latestBrief.name} ({latestBrief.email})
                        {latestBrief.phone ? ` · ${latestBrief.phone}` : ''}
                      </span>
                    </p>
                    {latestBrief.summary && (
                      <p className="pt-1 text-[var(--ink-secondary)] leading-relaxed">
                        {latestBrief.summary}
                      </p>
                    )}
                  </div>

                  {/* Digital Handoff Actions */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <LiquidButton
                      href={mailtoUrl}
                      variant="gold"
                      surface="auto"
                      onClick={() => playPress()}
                      className="px-5 py-2.5 text-xs sm:text-sm"
                    >
                      <Mail className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                      <span>Send Brief via Email</span>
                    </LiquidButton>

                    <a
                      href={whatsappBriefUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playPress()}
                      className="neu-raised-sm neu-raised-hover inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:border-emerald-400/65"
                    >
                      <SocialIcon platform="whatsapp" className="h-4 w-4 text-emerald-500" />
                      <span>Send via WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopyBrief(latestBrief)}
                      className="neu-raised-sm neu-raised-hover inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)]"
                    >
                      {copiedId === latestBrief.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                          <span>Brief Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" aria-hidden="true" />
                          <span>Copy Brief</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadBrief(latestBrief)}
                      className="neu-raised-sm neu-raised-hover inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                      <span>Download .txt</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* SAVED BRIEFS HISTORY */}
              {viewMode === 'history' && (
                <div className="space-y-3">
                  {savedBriefs.map((brief) => (
                    <div
                      key={brief.id}
                      className="rounded-2xl border border-[var(--hairline)] neu-raised-sm p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="type-meta font-semibold text-[#EA580C]">
                            {brief.id} · {new Date(brief.createdAt).toLocaleDateString()}
                          </p>
                          <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                            {brief.projectType}
                          </p>
                          <p className="text-xs text-[var(--ink-muted)]">
                            {brief.timeline} · {brief.budget}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteBrief(brief.id)}
                          aria-label={`Delete brief ${brief.id}`}
                          className="rounded-full p-1.5 text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            playOpen();
                            setLatestBrief(brief);
                            setDeliveryState(brief.syncedToCloud ? 'delivered' : 'idle');
                            setViewMode('submitted');
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#6D28D9] px-3 py-1 text-[11px] font-semibold text-white"
                        >
                          <span>Open Brief</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyBrief(brief)}
                          className="inline-flex items-center gap-1 rounded-full neu-inset-sm px-3 py-1 text-[11px] font-semibold text-[var(--ink-secondary)]"
                        >
                          {copiedId === brief.id ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <footer className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] px-6 py-4 shrink-0">
              {viewMode === 'form' && (
                <>
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        playTick();
                        setStep((prev) => (prev === 3 ? 2 : 1));
                      }}
                      className="neu-raised-sm neu-raised-hover inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <span className="type-meta text-[var(--ink-muted)]">
                      No sign-up needed · ~60 sec
                    </span>
                  )}

                  {step < 3 ? (
                    <LiquidButton
                      variant="violet"
                      surface="auto"
                      onClick={() => {
                        playPress();
                        setStep((prev) => (prev === 1 ? 2 : 3));
                      }}
                      className="px-6 py-2.5 text-xs sm:text-sm"
                    >
                      <span>Continue</span>
                      <ArrowRight className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                    </LiquidButton>
                  ) : (
                    <LiquidButton
                      type="submit"
                      form="start-project-form"
                      variant="gold"
                      surface="auto"
                      className="px-6 py-2.5 text-xs sm:text-sm"
                    >
                      <Send className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                      <span>Start Project Now</span>
                    </LiquidButton>
                  )}
                </>
              )}

              {viewMode === 'submitted' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playTick();
                      resetForm();
                    }}
                    className="neu-raised-sm neu-raised-hover rounded-full px-4 py-2 text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Start Another
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClose();
                      onClose();
                    }}
                    className="rounded-full bg-[#6D28D9] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors"
                  >
                    Done
                  </button>
                </>
              )}

              {viewMode === 'history' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playTick();
                      resetForm();
                    }}
                    className="rounded-full bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors"
                  >
                    New Project Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTick();
                      setViewMode('form');
                    }}
                    className="neu-raised-sm rounded-full px-4 py-2 text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Back
                  </button>
                </>
              )}
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
