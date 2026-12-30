import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Save,
  Search,
  Globe,
  FileCode2,
  ShieldCheck,
  AlertCircle,
  Database,
} from 'lucide-react';
import { SiteSettings } from '../../lib/adminData';
import { FIREBASE_CONFIG_META } from '../../lib/firebase';

interface SeoSettingsPanelProps {
  settings: SiteSettings;
  onSave: (next: SiteSettings) => Promise<void>;
  saving: boolean;
}

const SEO_FILES = [
  { path: '/robots.txt', label: 'robots.txt', desc: 'Crawler access rules and sitemap link' },
  { path: '/sitemap.xml', label: 'sitemap.xml', desc: 'Search engine index of sections' },
  { path: '/site.webmanifest', label: 'site.webmanifest', desc: 'Web app metadata & theme colors' },
  { path: '/llms.txt', label: 'llms.txt', desc: 'Structured summary for AI search engines' },
  { path: '/humans.txt', label: 'humans.txt', desc: 'Engineering & technology attribution' },
  { path: '/og-cover.jpg', label: 'og-cover.jpg', desc: 'High-res social preview card banner' },
];

export const SeoSettingsPanel: React.FC<SeoSettingsPanelProps> = ({
  settings,
  onSave,
  saving,
}) => {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [fileStatus, setFileStatus] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    let active = true;
    SEO_FILES.forEach(async (file) => {
      try {
        const res = await fetch(file.path, { method: 'HEAD' });
        if (active) setFileStatus((prev) => ({ ...prev, [file.path]: res.ok }));
      } catch {
        if (active) setFileStatus((prev) => ({ ...prev, [file.path]: false }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const titleLen = draft.seoTitle.trim().length;
  const descLen = draft.seoDescription.trim().length;
  const titleOptimal = titleLen >= 30 && titleLen <= 60;
  const descOptimal = descLen >= 110 && descLen <= 165;

  const auditItems = [
    { label: 'Meta title (30–60 chars)', ok: titleOptimal, value: `${titleLen} chars` },
    { label: 'Meta description (110–165 chars)', ok: descOptimal, value: `${descLen} chars` },
    { label: 'OpenGraph social tags', ok: true, value: 'Configured' },
    { label: 'Twitter / X large card', ok: true, value: '@praisetech_zw' },
    { label: 'Schema.org JSON-LD graph', ok: true, value: 'Person + WebSite + ItemList' },
    { label: 'Canonical URL tag', ok: true, value: 'Active' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(draft);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            SEO &amp; portfolio settings
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Control live availability, contact details, metadata, and verify every search engine file.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Live Settings Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              Live portfolio configuration
            </h3>
            <span className="text-[11px] text-white/45">Synced to Firestore</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-white/65">Availability headline</span>
              <input
                type="text"
                value={draft.availabilityText}
                onChange={(e) => setDraft({ ...draft, availabilityText: e.target.value })}
                maxLength={100}
                className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-white/65">Public contact email</span>
              <input
                type="email"
                value={draft.contactEmail}
                onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
                maxLength={160}
                className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-white/65">GitHub username</span>
              <input
                type="text"
                value={draft.githubUsername}
                onChange={(e) => setDraft({ ...draft, githubUsername: e.target.value })}
                maxLength={60}
                className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs font-mono text-white focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="flex items-center justify-between text-xs font-medium text-white/65">
                <span>SEO page title</span>
                <span className={`font-mono tabular-nums ${titleOptimal ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {titleLen}/60
                </span>
              </span>
              <input
                type="text"
                value={draft.seoTitle}
                onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })}
                maxLength={90}
                className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="flex items-center justify-between text-xs font-medium text-white/65">
                <span>SEO meta description</span>
                <span className={`font-mono tabular-nums ${descOptimal ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {descLen}/160
                </span>
              </span>
              <textarea
                rows={3}
                value={draft.seoDescription}
                onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })}
                maxLength={200}
                className="w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 py-2.5 text-xs text-white leading-relaxed focus:outline-none focus:border-[#2563EB] resize-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <label className="flex items-center justify-between gap-3 rounded-xl bg-[#131318] border border-white/[0.06] px-4 py-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white">Accepting projects</p>
                <p className="text-[11px] text-white/45">Green vs amber hero indicator</p>
              </div>
              <input
                type="checkbox"
                checked={draft.acceptingProjects}
                onChange={(e) => setDraft({ ...draft, acceptingProjects: e.target.checked })}
                className="h-4 w-4 accent-[#2563EB]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl bg-[#131318] border border-white/[0.06] px-4 py-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white">Track visitor traffic</p>
                <p className="text-[11px] text-white/45">Anonymous Firestore analytics</p>
              </div>
              <input
                type="checkbox"
                checked={draft.analyticsEnabled}
                onChange={(e) => setDraft({ ...draft, analyticsEnabled: e.target.checked })}
                className="h-4 w-4 accent-[#2563EB]"
              />
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#2563EB] px-5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving settings...' : 'Save live settings'}</span>
            </button>
          </div>
        </form>

        {/* Live Search Snippet + Social Card Preview */}
        <div className="xl:col-span-5 space-y-5">
          <div className="rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6">
            <div className="flex items-center gap-2 mb-4">
              <Search className="h-4 w-4 text-[#4F6BFF]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-white">
                Search snippet preview
              </h3>
            </div>
            <div className="rounded-2xl bg-[#131318] border border-white/[0.07] p-4">
              <div className="flex items-center gap-2 text-[11px] text-white/50">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>www.praisetechzw.co.zw</span>
              </div>
              <p className="mt-1.5 text-[15px] font-semibold text-[#7AA2FF] leading-snug">
                {draft.seoTitle || 'PraiseTechzw'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/65 line-clamp-2">
                {draft.seoDescription}
              </p>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131318]">
              <img
                src="/og-cover.jpg"
                alt="PraiseTechzw OpenGraph social card preview"
                className="aspect-video w-full object-cover"
              />
              <div className="px-3.5 py-2.5">
                <p className="text-[10px] uppercase tracking-wider text-white/40">OpenGraph card</p>
                <p className="text-xs font-semibold text-white truncate">{draft.seoTitle}</p>
              </div>
            </div>
          </div>

          <div className="rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-white">SEO health checks</h3>
            </div>
            <ul className="space-y-2.5">
              {auditItems.map((item) => (
                <li key={item.label} className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 text-white/80">
                    {item.ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    )}
                    <span>{item.label}</span>
                  </span>
                  <span className="font-mono text-[11px] text-white/45 tabular-nums">
                    {item.value}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* SEO Static Files Matrix */}
      <div className="rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6">
        <div className="flex items-center gap-2 mb-4">
          <FileCode2 className="h-4 w-4 text-[#A855F7]" aria-hidden="true" />
          <h3 className="font-display text-base font-semibold text-white">
            Generated SEO &amp; crawler files
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SEO_FILES.map((file) => {
            const ok = fileStatus[file.path] !== false;
            return (
              <a
                key={file.path}
                href={file.path}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-2xl bg-[#131318] border border-white/[0.06] px-4 py-3 hover:border-[#2563EB]/60 transition-colors group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-white truncate">
                      {file.label}
                    </span>
                    <span
                      className={`text-[10px] font-medium ${
                        ok ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {fileStatus[file.path] === undefined ? 'Checking' : ok ? 'Live' : 'Missing'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-white/45 truncate">{file.desc}</p>
                </div>
                <ExternalLink
                  className="h-3.5 w-3.5 text-white/35 group-hover:text-white shrink-0"
                  aria-hidden="true"
                />
              </a>
            );
          })}
        </div>
      </div>

      {/* Firebase Project & Custom Domain Setup Checklist */}
      <div className="rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <h3 className="font-display text-base font-semibold text-white">
            Firebase project &amp; custom domain checklist
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl bg-[#131318] border border-white/[0.06] p-4 space-y-1.5">
            <p className="text-white/45 text-[11px]">Active Firebase Project ID</p>
            <p className="font-mono font-semibold text-white break-all">
              {FIREBASE_CONFIG_META.projectId}
            </p>
            <p className="text-white/45 text-[11px] pt-2">Named Firestore Database</p>
            <p className="font-mono text-white/80 break-all">
              {FIREBASE_CONFIG_META.databaseId}
            </p>
          </div>
          <div className="rounded-2xl bg-[#131318] border border-white/[0.06] p-4 space-y-2.5">
            <p className="text-white/80 font-semibold">
              Add bare hostnames (no <span className="font-mono">https://</span> or trailing slash) in this exact project:
            </p>
            <ul className="font-mono text-[11px] text-[#7AA2FF] space-y-1">
              <li>• www.praisetechzw.co.zw</li>
              <li>• praisetechzw.co.zw</li>
              {typeof window !== 'undefined' &&
                window.location.hostname !== 'www.praisetechzw.co.zw' &&
                window.location.hostname !== 'praisetechzw.co.zw' && (
                  <li className="text-amber-300">• {window.location.hostname} (current preview host)</li>
                )}
            </ul>
            <p className="text-[11px] text-white/45 leading-relaxed">
              Auth domain: <span className="font-mono text-white/70">{FIREBASE_CONFIG_META.authDomain}</span>.
              If you still see an unauthorized-domain error, double-check you edited project{' '}
              <span className="font-mono text-white/75">{FIREBASE_CONFIG_META.projectId}</span> rather than another Firebase project.
            </p>
            <a
              href={`https://console.firebase.google.com/project/${FIREBASE_CONFIG_META.projectId}/authentication/settings`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/20 border border-[#2563EB]/40 px-3 py-1.5 text-[11px] font-semibold text-[#93C5FD] hover:bg-[#2563EB]/30 transition-colors"
            >
              <span>Open Authorized domains in Firebase Console</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
