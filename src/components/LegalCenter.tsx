import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Accessibility,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Cookie,
  Copy,
  Database,
  FileText,
  Lock,
  Mail,
  Printer,
  Scale,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import {
  LEGAL_DOCUMENTS,
  LEGAL_META,
  LegalPageSlug,
  getLegalDocument,
} from '../data/legal';
import { playChime, playPress, playTick } from '../utils/sound';

const PAGE_ICONS: Record<LegalPageSlug, React.ComponentType<{ className?: string }>> = {
  'privacy-policy': ShieldCheck,
  'terms-of-service': Scale,
  'cookie-policy': Cookie,
  'data-protection': Database,
  'acceptable-use': FileText,
  disclaimer: AlertTriangle,
  'security-policy': Lock,
  accessibility: Accessibility,
};

interface LegalCenterProps {
  activeSlug: LegalPageSlug;
  onSelectPage: (slug: LegalPageSlug) => void;
  onExit: () => void;
  onOpenConsent: () => void;
  contactEmail?: string;
}

export const LegalCenter: React.FC<LegalCenterProps> = ({
  activeSlug,
  onSelectPage,
  onExit,
  onOpenConsent,
  contactEmail = LEGAL_META.contactEmail,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const doc = getLegalDocument(activeSlug);
  const ActiveIcon = PAGE_ICONS[doc.slug];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeSlug]);

  const handleCopyEmail = async () => {
    playChime();
    try {
      await navigator.clipboard.writeText(contactEmail);
    } catch {
      // Clipboard may be restricted in some frames
    }
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2200);
  };

  const handlePrint = () => {
    playPress();
    window.print();
  };

  const categories = ['Privacy & Data', 'Terms & Governance', 'Trust & Safety'] as const;

  return (
    <div className="min-h-screen bg-[var(--band-bg)] text-[var(--band-ink)] font-sans antialiased">
      {/* Subtle ambient glow */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(45%_65%_at_18%_0%,rgba(109,40,217,0.22),transparent_70%),radial-gradient(38%_60%_at_84%_0%,rgba(234,88,12,0.14),transparent_68%)] print:hidden"
        aria-hidden="true"
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#110C24]/90 backdrop-blur-xl backdrop-saturate-150 print:hidden">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                playTick();
                onExit();
              }}
              className="flex items-center gap-2.5 text-white hover:text-[#FDBA74] transition-colors shrink-0"
            >
              <BrandMark size={34} />
              <div className="flex flex-col text-left leading-none">
                <span className="font-display text-sm sm:text-[15px] font-extrabold tracking-tight">
                  PraiseTechzw
                </span>
                <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#B6B0D4]">
                  Legal &amp; Trust Center
                </span>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playPress();
                onOpenConsent();
              }}
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.05] px-3.5 text-xs font-semibold text-white/90 hover:border-orange-400/50 hover:text-white transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#FB923C]" aria-hidden="true" />
              <span>Consent Preferences</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.05] px-3.5 text-xs font-semibold text-white/90 hover:border-white/30 hover:text-white transition-colors"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playTick();
                onExit();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#EA580C] px-4 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(234,88,12,0.3)] hover:bg-[#C2410C] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Portfolio</span>
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-[1240px] px-5 sm:px-8 py-8 sm:py-12">
        {/* Mobile Policy Switcher */}
        <div className="lg:hidden mb-6 print:hidden">
          <label htmlFor="legal-page-select" className="block type-eyebrow text-[#FB923C] mb-2">
            Browse policy documents
          </label>
          <select
            id="legal-page-select"
            value={doc.slug}
            onChange={(e) => {
              playTick();
              onSelectPage(e.target.value as LegalPageSlug);
            }}
            className="w-full h-11 rounded-2xl border border-white/14 bg-[#1B1436] px-4 text-sm font-semibold text-white focus:border-[#EA580C] focus:outline-none"
          >
            {LEGAL_DOCUMENTS.map((item) => (
              <option key={item.slug} value={item.slug} className="bg-[#130E28] text-white">
                {item.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Sticky Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24 space-y-6 print:hidden">
            {categories.map((category) => {
              const items = LEGAL_DOCUMENTS.filter((d) => d.category === category);
              return (
                <div key={category}>
                  <p className="px-3 mb-2 type-eyebrow text-[#9B95BC]">{category}</p>
                  <nav aria-label={category} className="space-y-1">
                    {items.map((item) => {
                      const Icon = PAGE_ICONS[item.slug];
                      const active = item.slug === doc.slug;
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => {
                            playTick();
                            onSelectPage(item.slug);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                            active
                              ? 'border border-orange-400/35 bg-gradient-to-r from-[#EA580C]/20 to-[#6D28D9]/20 text-white shadow-[0_6px_18px_rgba(4,2,14,0.36)]'
                              : 'border border-transparent text-[#B6B0D4] hover:bg-white/[0.05] hover:text-white'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? 'text-[#FB923C]' : 'text-[#8F87B4]'
                            }`}
                          />
                          <span className="truncate">{item.shortTitle}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>
              );
            })}

            {/* Legal Contact Card */}
            <div className="rounded-2xl border border-white/[0.09] bg-[#181232] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-white">
                <Shield className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                <span className="font-display text-xs font-bold">Privacy &amp; Legal Contact</span>
              </div>
              <p className="text-[11.5px] leading-relaxed text-[#B6B0D4]">
                Questions, Data Subject Requests, or vulnerability reports:
              </p>
              <p className="font-mono text-[11px] text-white break-all">{contactEmail}</p>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-white hover:border-orange-400/45 transition-colors"
              >
                {copiedEmail ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">Email copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy email</span>
                  </>
                )}
              </button>
            </div>
          </aside>

          {/* Main Legal Document Article */}
          <motion.article
            key={doc.slug}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-9 rounded-[28px] border border-white/[0.1] bg-[#171130]/95 p-6 sm:p-10 shadow-[0_24px_64px_rgba(4,2,14,0.62)] print:border-0 print:bg-white print:text-black print:shadow-none print:p-0"
          >
            {/* Header Block */}
            <header className="border-b border-white/[0.09] pb-7 print:border-black/15">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-[#EA580C]/15 px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#FB923C] print:text-black print:border-black/20">
                  <ActiveIcon className="h-3.5 w-3.5" />
                  <span>{doc.category}</span>
                </span>
                <span className="type-meta text-[#9B95BC] print:text-black/70">
                  Version {doc.version} · {doc.readingTime}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-white leading-[1.1] print:text-black">
                {doc.title}
              </h1>
              <p className="mt-3 text-sm sm:text-base leading-[1.7] text-[#C7C2E2] max-w-[68ch] print:text-black/80">
                {doc.summary}
              </p>

              {/* Metadata Strip */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 text-xs print:border-black/15 print:bg-black/5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#9B95BC]">
                    Effective Date
                  </p>
                  <p className="mt-1 font-semibold text-white print:text-black">
                    {doc.effectiveDate}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#9B95BC]">
                    Last Updated
                  </p>
                  <p className="mt-1 font-semibold text-white print:text-black">
                    {doc.lastUpdated}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#9B95BC]">
                    Jurisdiction
                  </p>
                  <p className="mt-1 font-semibold text-white print:text-black">
                    Zimbabwe (CDPA)
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#9B95BC]">
                    Entity
                  </p>
                  <p className="mt-1 font-semibold text-white print:text-black">
                    {LEGAL_META.brandName}
                  </p>
                </div>
              </div>

              {/* Plain-English Key Takeaways */}
              <div className="mt-5 rounded-2xl border border-violet-400/20 bg-[#6D28D9]/[0.09] p-4.5">
                <p className="type-eyebrow text-[#C4B5FD] mb-2.5">Key highlights</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs leading-relaxed text-[#E9E6FA]">
                  {doc.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Direct Consent CTA inside Cookie & Data Protection pages */}
              {(doc.slug === 'cookie-policy' || doc.slug === 'data-protection') && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-400/30 bg-[#EA580C]/10 p-4 print:hidden">
                  <p className="text-xs sm:text-sm text-[#FFE4D1]">
                    Want to inspect, change, or withdraw your consent right now?
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playPress();
                      onOpenConsent();
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#EA580C] px-4 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors shrink-0"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Manage Consent Preferences</span>
                  </button>
                </div>
              )}
            </header>

            {/* Quick Section Jump Links */}
            <nav
              aria-label="On this page"
              className="mt-6 flex flex-wrap gap-2 border-b border-white/[0.07] pb-6 print:hidden"
            >
              {doc.sections.map((section) => (
                <a
                  key={section.id}
                  href={`#legal-sec-${section.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    playTick();
                    document
                      .getElementById(`legal-sec-${section.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] font-medium text-[#C7C2E2] hover:border-orange-400/45 hover:text-white transition-colors"
                >
                  {section.heading}
                </a>
              ))}
            </nav>

            {/* Document Body Sections */}
            <div className="mt-8 space-y-9">
              {doc.sections.map((section) => (
                <section
                  key={section.id}
                  id={`legal-sec-${section.id}`}
                  className="scroll-mt-24 space-y-3.5"
                >
                  <h2 className="font-display text-xl sm:text-[22px] font-bold tracking-[-0.015em] text-white print:text-black">
                    {section.heading}
                  </h2>
                  {section.paragraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className="text-sm leading-[1.78] text-[#CBC6E4] print:text-black/85"
                    >
                      {p}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="space-y-2 pt-1 pl-1">
                      {section.bullets.map((b, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm leading-[1.7] text-[#CBC6E4] print:text-black/85"
                        >
                          <span
                            className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FB923C]"
                            aria-hidden="true"
                          />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {section.table && (
                    <div className="mt-4 overflow-x-auto rounded-2xl border border-white/[0.1]">
                      <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-white/[0.1] bg-white/[0.04]">
                            {section.table.headers.map((h) => (
                              <th
                                key={h}
                                className="px-4 py-3 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#FDBA74] print:text-black"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {section.table.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-white/[0.02]">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-4 py-3 leading-relaxed align-top ${
                                    cIdx === 0
                                      ? 'font-semibold text-white print:text-black'
                                      : 'text-[#C7C2E2] print:text-black/80'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* Footer Actions & Related Policies */}
            <footer className="mt-10 border-t border-white/[0.09] pt-7 space-y-6 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Need to exercise a right or ask a question?
                  </h3>
                  <p className="mt-1 text-xs text-[#B6B0D4]">
                    Contact {LEGAL_META.ownerName} ({LEGAL_META.brandName}) in{' '}
                    {LEGAL_META.location}.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                      `Legal / Privacy Inquiry — ${doc.title}`
                    )}`}
                    onClick={() => playPress()}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#6D28D9] px-5 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Email Legal Contact</span>
                  </a>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-white/14 bg-white/[0.05] px-4 text-xs font-semibold text-white hover:border-white/30 transition-colors"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Print Copy</span>
                  </button>
                </div>
              </div>

              <div>
                <p className="type-eyebrow text-[#9B95BC] mb-3">Related policies</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {doc.related.map((relSlug) => {
                    const rel = getLegalDocument(relSlug);
                    const RelIcon = PAGE_ICONS[rel.slug];
                    return (
                      <button
                        key={rel.slug}
                        type="button"
                        onClick={() => {
                          playTick();
                          onSelectPage(rel.slug);
                        }}
                        className="group flex items-center justify-between gap-3 rounded-2xl border border-white/[0.09] bg-white/[0.03] px-4 py-3.5 text-left hover:border-orange-400/45 hover:bg-white/[0.06] transition-all"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <RelIcon className="h-4 w-4 shrink-0 text-[#FB923C]" />
                          <span className="text-xs font-semibold text-white truncate">
                            {rel.shortTitle}
                          </span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9B95BC] group-hover:text-white transition-colors" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </footer>
          </motion.article>
        </div>
      </div>
    </div>
  );
};
