import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Copy, ExternalLink, Loader2, LogOut, ShieldCheck, X } from 'lucide-react';
import adminAuthIllustration from '../../assets/images/admin_auth_illustration_1798639782058.jpg';
import { BrandMark } from '../BrandMark';
import { FIREBASE_CONFIG_META } from '../../lib/firebase';
import { playChime, playPress, playTick } from '../../utils/sound';

/** Official 4-color Google "G" mark */
const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

interface AdminAuthLoadingProps {
  message?: string;
}

export const AdminAuthLoading: React.FC<AdminAuthLoadingProps> = ({
  message = 'Verifying workspace access…',
}) => (
  <div className="relative min-h-screen overflow-hidden bg-[#0A0716] text-white flex flex-col items-center justify-center p-6">
    <div
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_40%_at_50%_46%,rgba(109,40,217,0.22),transparent_72%)]"
      aria-hidden="true"
    />
    <div className="relative flex flex-col items-center">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <span
          className="absolute inset-0 rounded-full border-2 border-white/10 border-t-[#EA580C] animate-spin"
          aria-hidden="true"
        />
        <BrandMark size={44} />
      </div>
      <p className="mt-5 font-display text-base font-bold tracking-tight text-white">
        PraiseTechzw Admin
      </p>
      <p className="mt-1 text-xs text-white/55">{message}</p>
    </div>
  </div>
);

interface AdminAuthGateProps {
  signedInEmail?: string | null;
  ownerEmail: string;
  authError?: string | null;
  authErrorCode?: string | null;
  onClearError: () => void;
  onSignIn: () => Promise<void> | void;
  onSignOut: () => Promise<void> | void;
  onExit: () => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  signedInEmail,
  ownerEmail,
  authError,
  authErrorCode,
  onClearError,
  onSignIn,
  onSignOut,
  onExit,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);
  const currentHostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const isUnauthorizedDomain = authErrorCode === 'auth/unauthorized-domain';
  const firebaseAuthSettingsUrl = `https://console.firebase.google.com/project/${FIREBASE_CONFIG_META.projectId}/authentication/settings`;

  const handleCopyHostname = async () => {
    playChime();
    try {
      await navigator.clipboard.writeText(currentHostname);
    } catch {
      // Clipboard may be restricted
    }
    setCopiedHost(true);
    window.setTimeout(() => setCopiedHost(false), 2000);
  };

  const handleGoogleClick = async () => {
    if (submitting) return;
    playPress();
    setSubmitting(true);
    try {
      await onSignIn();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOutClick = async () => {
    if (submitting) return;
    playTick();
    setSubmitting(true);
    try {
      await onSignOut();
    } finally {
      setSubmitting(false);
    }
  };

  const isRestricted = Boolean(signedInEmail);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0A0716] text-white font-sans antialiased flex items-center justify-center p-4 sm:p-6 lg:p-10">
      {/* Subtle architectural ambient blooms */}
      <div
        className="pointer-events-none absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-[#6D28D9]/[0.18] blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-28 -right-20 h-[380px] w-[380px] rounded-full bg-[#EA580C]/[0.14] blur-[120px]"
        aria-hidden="true"
      />

      <motion.main
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[1000px] overflow-hidden rounded-[28px] sm:rounded-[34px] border border-white/[0.11] bg-[#120D24] shadow-[0_36px_110px_rgba(2,1,12,0.88),inset_0_1px_0_rgba(255,255,255,0.1)] grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left Visual Illustration Panel */}
        <section
          aria-hidden="true"
          className="relative lg:col-span-6 h-56 sm:h-72 lg:h-auto lg:min-h-[600px] overflow-hidden bg-[#0D091D]"
        >
          <img
            src={adminAuthIllustration}
            alt="Encrypted studio control vault surrounded by analytics charts and orbital nodes"
            className="h-full w-full object-cover object-center scale-[1.02]"
          />

          {/* Seamless vignette blending illustration into the dark auth surface */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120D24] via-[#120D24]/25 to-[#0A0716]/35 lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#120D24]/85" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0D091D]/95 via-[#0D091D]/55 to-transparent" />

          {/* Clean editorial caption on desktop */}
          <div className="hidden lg:block absolute inset-x-8 bottom-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FB923C]">
              Studio Operations Vault
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.02em] text-white leading-tight">
              Manage every build, brief, and metric from one place.
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-white/65 max-w-[38ch]">
              Real-time client inquiries, live portfolio publishing, CV editor, GitHub repository imports, and anonymous traffic insights.
            </p>
          </div>
        </section>

        {/* Right Sign-In Console */}
        <section className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-11">
          {/* Top Brand + Back Link */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <BrandMark size={38} />
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold tracking-tight text-white leading-none">
                  PraiseTechzw
                </p>
                <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-white/50">
                  Admin Console
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playTick();
                onExit();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 text-xs font-semibold text-white/80 hover:border-white/30 hover:bg-white/[0.08] hover:text-white transition-colors shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Portfolio</span>
            </button>
          </div>

          {/* Main Auth Copy & Controls */}
          <div className="my-8 lg:my-10">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FB923C]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRestricted ? 'Unauthorized Account' : 'Protected Workspace'}</span>
            </div>

            <h1 className="mt-3 font-display text-3xl sm:text-[34px] font-extrabold tracking-[-0.025em] text-white leading-[1.08]">
              {isRestricted ? 'Access restricted' : 'Sign in to continue'}
            </h1>

            <p className="mt-3 text-sm leading-[1.65] text-white/68">
              {isRestricted
                ? `You are currently signed in as ${signedInEmail}. Only the verified portfolio owner (${ownerEmail}) is authorized to manage this console.`
                : 'Use your verified Google account to access client briefs, traffic metrics, GitHub imports, portfolio projects, CV configuration, and SEO settings.'}
            </p>

            {/* Quiet Unboxed Scope Line */}
            {!isRestricted && (
              <p className="mt-5 font-mono text-[11px] text-[#C4B5FD]/75">
                Briefs · Analytics · Projects · CV · GitHub · SEO
              </p>
            )}

            {/* Auth Error Notice */}
            {authError && (
              <div
                role="alert"
                className="mt-5 rounded-2xl border border-rose-400/35 bg-rose-500/12 px-4 py-3 text-xs leading-relaxed text-rose-100 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <span>{authError}</span>
                  <button
                    type="button"
                    onClick={onClearError}
                    aria-label="Dismiss error message"
                    className="mt-0.5 rounded-full p-0.5 text-rose-200/80 hover:bg-rose-400/20 hover:text-white transition-colors shrink-0"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                {isUnauthorizedDomain && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-rose-300/20 pt-2.5">
                    {currentHostname && (
                      <button
                        type="button"
                        onClick={() => void handleCopyHostname()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/20 transition-colors"
                      >
                        {copiedHost ? (
                          <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{copiedHost ? 'Copied hostname' : `Copy ${currentHostname}`}</span>
                      </button>
                    )}
                    <a
                      href={firebaseAuthSettingsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#18181B] hover:bg-rose-50 transition-colors"
                    >
                      <span>Open Firebase Auth Settings</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Primary Auth Action */}
            <div className="mt-7 space-y-3">
              {!isRestricted ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleGoogleClick()}
                  className="group relative flex h-12 w-full items-center justify-center gap-3 rounded-full bg-white px-6 text-sm font-semibold text-[#18181B] shadow-[0_10px_28px_rgba(0,0,0,0.42)] transition-all duration-200 hover:bg-[#F4F4F5] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#120D24]"
                >
                  {submitting ? (
                    <Loader2 className="h-[18px] w-[18px] animate-spin text-[#6D28D9]" aria-hidden="true" />
                  ) : (
                    <GoogleIcon className="h-[18px] w-[18px] shrink-0" />
                  )}
                  <span>{submitting ? 'Opening Google Sign-In…' : 'Continue with Google'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSignOutClick()}
                  className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#EA580C] px-6 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(234,88,12,0.34)] transition-colors hover:bg-[#C2410C] disabled:opacity-70"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{submitting ? 'Signing out…' : 'Sign out & switch account'}</span>
                </button>
              )}

              <p className="text-center text-[11.5px] text-white/45">
                Secured by Firebase Authentication · Owner-only access rules enforced
              </p>
            </div>
          </div>

          {/* Subtle Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-5 font-mono text-[10.5px] text-white/45">
            <span>www.praisetechzw.co.zw</span>
            <span>Chinhoyi, Zimbabwe</span>
          </div>
        </section>
      </motion.main>
    </div>
  );
};
