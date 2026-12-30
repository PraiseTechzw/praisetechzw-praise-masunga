import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Cookie,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ConsentPreferences,
  detectPrivacySignal,
  loadConsent,
  resetConsentAndOptionalData,
  saveConsent,
} from '../lib/consent';
import { LegalPageSlug } from '../data/legal';
import { playClose, playPop, playPress, playTick } from '../utils/sound';

interface ConsentManagerProps {
  preferencesOpen: boolean;
  onOpenPreferences: () => void;
  onClosePreferences: () => void;
  onOpenLegal: (slug: LegalPageSlug) => void;
  onConsentChange: (prefs: ConsentPreferences | null) => void;
}

export const ConsentManager: React.FC<ConsentManagerProps> = ({
  preferencesOpen,
  onOpenPreferences,
  onClosePreferences,
  onOpenLegal,
  onConsentChange,
}) => {
  const [savedConsent, setSavedConsent] = useState<ConsentPreferences | null>(() => loadConsent());
  const [bannerVisible, setBannerVisible] = useState<boolean>(() => loadConsent() === null);
  const [privacySignal] = useState(() => detectPrivacySignal());

  const [draftPreferences, setDraftPreferences] = useState<boolean>(true);
  const [draftAnalytics, setDraftAnalytics] = useState<boolean>(false);

  // Sync modal toggles whenever opened
  useEffect(() => {
    if (preferencesOpen) {
      const current = loadConsent();
      setSavedConsent(current);
      if (current) {
        setDraftPreferences(current.preferences);
        setDraftAnalytics(current.analytics);
      } else {
        setDraftPreferences(true);
        setDraftAnalytics(false);
      }
    }
  }, [preferencesOpen]);

  // Escape key closes modal
  useEffect(() => {
    if (!preferencesOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playClose();
        onClosePreferences();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [preferencesOpen, onClosePreferences]);

  const handleAcceptAll = () => {
    playPress();
    const next = saveConsent({ preferences: true, analytics: true }, 'accept_all');
    setSavedConsent(next);
    setBannerVisible(false);
    onClosePreferences();
    onConsentChange(next);
  };

  const handleRejectOptional = () => {
    playTick();
    const next = saveConsent({ preferences: false, analytics: false }, 'reject_optional');
    setSavedConsent(next);
    setBannerVisible(false);
    onClosePreferences();
    onConsentChange(next);
  };

  const handleSaveCustom = () => {
    playPress();
    const next = saveConsent(
      { preferences: draftPreferences, analytics: draftAnalytics },
      'custom'
    );
    setSavedConsent(next);
    setBannerVisible(false);
    onClosePreferences();
    onConsentChange(next);
  };

  const handleReset = () => {
    playTick();
    resetConsentAndOptionalData();
    setSavedConsent(null);
    setDraftPreferences(true);
    setDraftAnalytics(false);
    setBannerVisible(true);
    onClosePreferences();
    onConsentChange(null);
  };

  return (
    <>
      {/* Non-intrusive GDPR / CDPA Consent Banner */}
      <AnimatePresence>
        {bannerVisible && !preferencesOpen && (
          <motion.aside
            role="region"
            aria-label="Cookie and privacy consent"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-4 bottom-20 md:bottom-5 z-40 mx-auto max-w-[920px]"
          >
            <div className="relative overflow-hidden rounded-[24px] border border-white/[0.14] bg-[#140F2A]/95 p-4.5 sm:p-5 text-white shadow-[0_24px_64px_rgba(3,1,12,0.72),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl backdrop-saturate-150">
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/55 to-orange-400/45"
                aria-hidden="true"
              />

              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-orange-400/25 bg-[#EA580C]/15 text-[#FB923C]">
                    <Cookie className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-sm sm:text-[15px] font-bold text-white leading-snug">
                        Your privacy choices
                      </h2>
                      {(privacySignal.gpc || privacySignal.dnt) && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          <span>{privacySignal.gpc ? 'GPC Signal Honored' : 'DNT Signal Honored'}</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#C7C2E2]">
                      We use essential browser storage to keep this portfolio running smoothly, and
                      strictly optional anonymous analytics only if you agree. Zero ad trackers.
                      Read our{' '}
                      <button
                        type="button"
                        onClick={() => {
                          playTick();
                          onOpenLegal('privacy-policy');
                        }}
                        className="font-semibold text-[#FDBA74] underline underline-offset-2 hover:text-white transition-colors"
                      >
                        Privacy Policy
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={() => {
                          playTick();
                          onOpenLegal('cookie-policy');
                        }}
                        className="font-semibold text-[#C4B5FD] underline underline-offset-2 hover:text-white transition-colors"
                      >
                        Cookie Policy
                      </button>
                      .
                    </p>
                  </div>
                </div>

                {/* Equal-weight dark-pattern-free controls */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 lg:justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      playPop();
                      onOpenPreferences();
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-semibold text-white/90 hover:border-white/30 hover:bg-white/[0.12] transition-colors"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Customize</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRejectOptional}
                    className="inline-flex h-9 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] px-4 text-xs font-semibold text-white hover:bg-white/[0.16] transition-colors"
                  >
                    Reject optional
                  </button>
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="inline-flex h-9 items-center justify-center rounded-full bg-[#EA580C] px-4 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(234,88,12,0.36)] hover:bg-[#C2410C] transition-colors"
                  >
                    Accept all
                  </button>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Granular Consent Preferences Modal */}
      <AnimatePresence>
        {preferencesOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Cookie and consent preferences"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              playClose();
              onClosePreferences();
            }}
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#060312]/72 sm:p-6 backdrop-blur-xl backdrop-saturate-150"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[90dvh] w-full max-w-[600px] flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] border border-white/[0.14] bg-[#140F2A] text-white shadow-[0_28px_84px_rgba(3,1,12,0.82)]"
            >
              <header className="flex items-start justify-between gap-4 border-b border-white/[0.09] px-6 py-5 shrink-0">
                <div>
                  <p className="type-eyebrow text-[#FB923C]">Consent &amp; Privacy</p>
                  <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    Manage your preferences
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#B6B0D4]">
                    Control which browser storage and anonymous analytics PraiseTechzw may use.
                    Changes apply immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playClose();
                    onClosePreferences();
                  }}
                  aria-label="Close privacy preferences"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white/80 hover:border-orange-400/50 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3.5">
                {(privacySignal.gpc || privacySignal.dnt) && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-100">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>
                      Your browser is sending a{' '}
                      <strong>
                        {privacySignal.gpc ? 'Global Privacy Control (GPC)' : 'Do Not Track (DNT)'}
                      </strong>{' '}
                      signal. Optional analytics stay off by default unless you choose to enable them.
                    </span>
                  </div>
                )}

                {/* Strictly Necessary */}
                <div className="rounded-2xl border border-white/[0.09] bg-white/[0.03] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-sm font-bold text-white">
                        Strictly Necessary Storage
                      </p>
                      <p className="mt-0.5 text-xs text-[#B6B0D4] leading-relaxed">
                        Stores your consent decision and protects admin login sessions. Required for
                        reliable site operation.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-emerald-300 shrink-0">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Always on</span>
                    </span>
                  </div>
                </div>

                {/* Preferences */}
                <div className="flex items-start justify-between gap-4 rounded-2xl border border-white/[0.09] bg-white/[0.03] p-4 hover:border-violet-400/35 transition-colors">
                  <div>
                    <p className="font-display text-sm font-bold text-white">
                      UI Preferences &amp; Saved Drafts
                    </p>
                    <p className="mt-0.5 text-xs text-[#B6B0D4] leading-relaxed">
                      Remembers Light/Dark theme, optional interface sound effects, and local copies
                      of project briefs you create.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftPreferences}
                    aria-label="Toggle UI Preferences storage"
                    onClick={() => {
                      playTick();
                      setDraftPreferences((v) => !v);
                    }}
                    className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      draftPreferences ? 'bg-[#6D28D9]' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                        draftPreferences ? 'translate-x-[22px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>

                {/* Analytics */}
                <div className="flex items-start justify-between gap-4 rounded-2xl border border-white/[0.09] bg-white/[0.03] p-4 hover:border-orange-400/35 transition-colors">
                  <div>
                    <p className="font-display text-sm font-bold text-white">
                      Anonymous First-Party Analytics
                    </p>
                    <p className="mt-0.5 text-xs text-[#B6B0D4] leading-relaxed">
                      Records aggregate, non-identifying counts (page views, project opens, device
                      class, referrer category) in Firestore. No IPs, names, emails, or ad tracking.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftAnalytics}
                    aria-label="Toggle Anonymous Analytics"
                    onClick={() => {
                      playTick();
                      setDraftAnalytics((v) => !v);
                    }}
                    className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      draftAnalytics ? 'bg-[#EA580C]' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                        draftAnalytics ? 'translate-x-[22px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>

                {/* Current decision metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-[#9B95BC]">
                  <span className="font-mono">
                    {savedConsent
                      ? `Last saved: ${new Date(savedConsent.updatedAt).toLocaleString()} (v${savedConsent.version})`
                      : 'No choice saved yet — optional analytics currently off'}
                  </span>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 font-semibold text-rose-300 hover:text-rose-200 transition-colors"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset &amp; clear optional data</span>
                  </button>
                </div>

                {/* Quick links to policies */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/[0.08] pt-3 text-[11.5px]">
                  {[
                    { slug: 'privacy-policy' as const, label: 'Privacy Policy' },
                    { slug: 'cookie-policy' as const, label: 'Cookie Policy' },
                    { slug: 'data-protection' as const, label: 'Data Protection' },
                    { slug: 'terms-of-service' as const, label: 'Terms of Service' },
                  ].map((link) => (
                    <button
                      key={link.slug}
                      type="button"
                      onClick={() => {
                        playTick();
                        onClosePreferences();
                        onOpenLegal(link.slug);
                      }}
                      className="text-[#C4B5FD] hover:text-white underline underline-offset-2 transition-colors"
                    >
                      {link.label}
                    </button>
                  ))}
                </div>
              </div>

              <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.09] px-6 py-4 shrink-0">
                <button
                  type="button"
                  onClick={handleRejectOptional}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-white hover:bg-white/[0.12] transition-colors"
                >
                  Reject optional
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveCustom}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-violet-400/40 bg-[#6D28D9] px-4 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors"
                  >
                    Save preferences
                  </button>
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-[#EA580C] px-4 text-xs font-semibold text-white shadow-[0_8px_18px_rgba(234,88,12,0.35)] hover:bg-[#C2410C] transition-colors"
                  >
                    Accept all
                  </button>
                </div>
              </footer>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
