import React, { useEffect, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Printer,
  RotateCcw,
  User,
  Briefcase,
  GraduationCap,
  Code2,
  Award,
  Globe,
} from 'lucide-react';
import {
  CvConfig,
  CvEducationItem,
  CvExperienceItem,
  CvSkillGroup,
  DEFAULT_CV_CONFIG,
} from '../../data/cv';

interface CvEditorPanelProps {
  config: CvConfig;
  onSave: (next: CvConfig) => Promise<void>;
  saving: boolean;
}

export const CvEditorPanel: React.FC<CvEditorPanelProps> = ({
  config,
  onSave,
  saving,
}) => {
  const [draft, setDraft] = useState<CvConfig>(config);
  const [languagesText, setLanguagesText] = useState(config.languages.join(', '));
  const [certsText, setCertsText] = useState(config.certifications.join('\n'));

  useEffect(() => {
    setDraft(config);
    setLanguagesText(config.languages.join(', '));
    setCertsText(config.certifications.join('\n'));
  }, [config]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: CvConfig = {
      ...draft,
      languages: languagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      certifications: certsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    await onSave(cleaned);
  };

  const addExperience = () => {
    const item: CvExperienceItem = {
      id: `exp-${Date.now().toString(36)}`,
      role: 'New Role',
      organization: '',
      location: 'Chinhoyi, Zimbabwe',
      period: '2026 – Present',
      summary: '',
      highlights: [''],
    };
    setDraft((prev) => ({ ...prev, experience: [item, ...prev.experience] }));
  };

  const updateExperience = (idx: number, patch: Partial<CvExperienceItem>) => {
    setDraft((prev) => ({
      ...prev,
      experience: prev.experience.map((e, i) => (i === idx ? { ...e, ...patch } : e)),
    }));
  };

  const removeExperience = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== idx),
    }));
  };

  const addEducation = () => {
    const item: CvEducationItem = {
      id: `edu-${Date.now().toString(36)}`,
      qualification: '',
      institution: '',
      location: 'Chinhoyi, Zimbabwe',
      period: '',
      details: '',
    };
    setDraft((prev) => ({ ...prev, education: [...prev.education, item] }));
  };

  const updateEducation = (idx: number, patch: Partial<CvEducationItem>) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.map((e, i) => (i === idx ? { ...e, ...patch } : e)),
    }));
  };

  const removeEducation = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== idx),
    }));
  };

  const addSkillGroup = () => {
    const item: CvSkillGroup = {
      id: `sg-${Date.now().toString(36)}`,
      label: 'New Category',
      items: [],
    };
    setDraft((prev) => ({ ...prev, skillGroups: [...prev.skillGroups, item] }));
  };

  const updateSkillGroup = (idx: number, patch: Partial<CvSkillGroup>) => {
    setDraft((prev) => ({
      ...prev,
      skillGroups: prev.skillGroups.map((sg, i) => (i === idx ? { ...sg, ...patch } : sg)),
    }));
  };

  const removeSkillGroup = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      skillGroups: prev.skillGroups.filter((_, i) => i !== idx),
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            CV builder &amp; configuration
          </h2>
          <p className="mt-1 text-sm text-white/55">
            Every change saved here updates your downloadable, print-ready CV on www.praisetechzw.co.zw.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft(DEFAULT_CV_CONFIG);
              setLanguagesText(DEFAULT_CV_CONFIG.languages.join(', '));
              setCertsText(DEFAULT_CV_CONFIG.certifications.join('\n'));
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1C1C24] border border-white/[0.1] px-4 text-xs font-semibold text-white/75 hover:text-white transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset defaults</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#2563EB] px-5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving CV...' : 'Save live CV'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Editing sections */}
        <div className="xl:col-span-8 space-y-5">
          {/* Identity */}
          <section className="rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#4F6BFF]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-white">
                Personal details &amp; header
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="space-y-1">
                <span className="text-xs text-white/55">Full name</span>
                <input
                  type="text"
                  value={draft.fullName}
                  onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                  className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Brand name</span>
                <input
                  type="text"
                  value={draft.brandName}
                  onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                  className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs text-white/55">Professional headline</span>
                <input
                  type="text"
                  value={draft.headline}
                  onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                  className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Location</span>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Email</span>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Phone / WhatsApp (optional)</span>
                <input
                  type="text"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  placeholder="+263 ..."
                  className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Website</span>
                <input
                  type="url"
                  value={draft.website}
                  onChange={(e) => setDraft({ ...draft, website: e.target.value })}
                  className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs text-white/55">Executive summary</span>
                <textarea
                  rows={4}
                  value={draft.summary}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  className="w-full rounded-xl bg-[#131318] border border-white/[0.08] p-3.5 text-xs leading-relaxed text-white focus:outline-none focus:border-[#2563EB] resize-none"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs text-white/55">Availability line</span>
                <input
                  type="text"
                  value={draft.availability}
                  onChange={(e) => setDraft({ ...draft, availability: e.target.value })}
                  className="h-10 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
            </div>
          </section>

          {/* Experience */}
          <section className="rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#E6327C]" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-white">
                  Experience &amp; leadership ({draft.experience.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={addExperience}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#2B2B36] hover:bg-[#3A3A4A] px-3 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add role</span>
              </button>
            </div>

            <div className="space-y-3">
              {draft.experience.map((exp, idx) => (
                <div
                  key={exp.id}
                  className="rounded-2xl bg-[#131318] border border-white/[0.06] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-white/40">Role {idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeExperience(idx)}
                      className="text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 text-[11px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Role / Title"
                      value={exp.role}
                      onChange={(e) => updateExperience(idx, { role: e.target.value })}
                      className="h-9 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-3 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Organization"
                      value={exp.organization}
                      onChange={(e) => updateExperience(idx, { organization: e.target.value })}
                      className="h-9 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-3 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Location"
                      value={exp.location}
                      onChange={(e) => updateExperience(idx, { location: e.target.value })}
                      className="h-9 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-3 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Period (e.g. 2025 – Present)"
                      value={exp.period}
                      onChange={(e) => updateExperience(idx, { period: e.target.value })}
                      className="h-9 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-3 text-xs text-white"
                    />
                    <textarea
                      rows={2}
                      placeholder="Short summary..."
                      value={exp.summary}
                      onChange={(e) => updateExperience(idx, { summary: e.target.value })}
                      className="sm:col-span-2 rounded-lg bg-[#1C1C24] border border-white/[0.08] p-2.5 text-xs text-white resize-none"
                    />
                    <textarea
                      rows={2}
                      placeholder="Bullet achievements (one per line)"
                      value={exp.highlights.join('\n')}
                      onChange={(e) =>
                        updateExperience(idx, {
                          highlights: e.target.value.split('\n'),
                        })
                      }
                      className="sm:col-span-2 rounded-lg bg-[#1C1C24] border border-white/[0.08] p-2.5 text-xs text-white resize-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Education */}
          <section className="rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-white">
                  Education ({draft.education.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={addEducation}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#2B2B36] hover:bg-[#3A3A4A] px-3 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add education</span>
              </button>
            </div>

            {draft.education.length === 0 ? (
              <p className="text-xs text-white/45 rounded-2xl bg-[#131318] border border-dashed border-white/10 p-4 text-center">
                No education entries added yet. Add your university, college, or certificates here and they will appear automatically on your public CV.
              </p>
            ) : (
              <div className="space-y-3">
                {draft.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="rounded-2xl bg-[#131318] border border-white/[0.06] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-white/40">Entry {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeEducation(idx)}
                        className="text-rose-300 text-[11px] inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Degree / Qualification"
                        value={edu.qualification}
                        onChange={(e) => updateEducation(idx, { qualification: e.target.value })}
                        className="h-9 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Institution (e.g. Chinhoyi University of Technology)"
                        value={edu.institution}
                        onChange={(e) => updateEducation(idx, { institution: e.target.value })}
                        className="h-9 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Location"
                        value={edu.location}
                        onChange={(e) => updateEducation(idx, { location: e.target.value })}
                        className="h-9 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Period (e.g. 2022 – 2026)"
                        value={edu.period}
                        onChange={(e) => updateEducation(idx, { period: e.target.value })}
                        className="h-9 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Optional honors, GPA, or focus"
                        value={edu.details}
                        onChange={(e) => updateEducation(idx, { details: e.target.value })}
                        className="sm:col-span-2 h-9 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-3 text-xs text-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Skill groups */}
          <section className="rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-[#A855F7]" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-white">
                  Skill groups ({draft.skillGroups.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={addSkillGroup}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#2B2B36] hover:bg-[#3A3A4A] px-3 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add group</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {draft.skillGroups.map((sg, idx) => (
                <div
                  key={sg.id}
                  className="rounded-2xl bg-[#131318] border border-white/[0.06] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={sg.label}
                      onChange={(e) => updateSkillGroup(idx, { label: e.target.value })}
                      className="flex-1 h-8 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-2.5 text-xs font-semibold text-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeSkillGroup(idx)}
                      aria-label="Remove skill group"
                      className="text-rose-300 hover:text-rose-200 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Comma-separated skills"
                    value={sg.items.join(', ')}
                    onChange={(e) =>
                      updateSkillGroup(idx, {
                        items: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    className="w-full h-8 rounded-lg bg-[#1C1C24] border border-white/[0.08] px-2.5 text-xs text-white/85"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Extra toggles, Certifications, Live mini preview */}
        <div className="xl:col-span-4 space-y-5">
          <section className="rounded-[26px] bg-[#1C1C24] border border-white/[0.06] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-white">
                Languages, certs &amp; sections
              </h3>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-white/55">Languages (comma-separated)</span>
              <input
                type="text"
                value={languagesText}
                onChange={(e) => setLanguagesText(e.target.value)}
                placeholder="English, Shona"
                className="h-9 w-full rounded-xl bg-[#131318] border border-white/[0.08] px-3 text-xs text-white"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-white/55">Certifications (one per line)</span>
              <textarea
                rows={4}
                value={certsText}
                onChange={(e) => setCertsText(e.target.value)}
                placeholder="Add certificates or awards..."
                className="w-full rounded-xl bg-[#131318] border border-white/[0.08] p-3 text-xs text-white resize-none"
              />
            </label>

            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between gap-2 rounded-xl bg-[#131318] border border-white/[0.06] px-3.5 py-2.5 cursor-pointer text-xs">
                <span className="text-white/80">Include Featured Products</span>
                <input
                  type="checkbox"
                  checked={draft.showFeaturedProducts}
                  onChange={(e) =>
                    setDraft({ ...draft, showFeaturedProducts: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-xl bg-[#131318] border border-white/[0.06] px-3.5 py-2.5 cursor-pointer text-xs">
                <span className="text-white/80">Include Client Web Platforms</span>
                <input
                  type="checkbox"
                  checked={draft.showWebPlatforms}
                  onChange={(e) => setDraft({ ...draft, showWebPlatforms: e.target.checked })}
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>
            </div>
          </section>

          {/* Instant Paper Preview Card */}
          <section className="rounded-[26px] bg-white text-[#111116] p-6 space-y-3 shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-black/10 pb-3">
              <div>
                <p className="font-display text-lg font-extrabold leading-tight">
                  {draft.fullName || 'Praise Masunga'}
                </p>
                <p className="text-xs font-semibold text-[#6D28D9]">{draft.headline}</p>
                <p className="mt-1 text-[10px] text-black/60">
                  {draft.location} · {draft.email}
                  {draft.phone ? ` · ${draft.phone}` : ''}
                </p>
              </div>
              <Printer className="h-4 w-4 text-black/40 shrink-0" aria-hidden="true" />
            </div>

            <p className="text-[11px] leading-relaxed text-black/75 line-clamp-4">
              {draft.summary}
            </p>

            <div className="pt-2 border-t border-black/10 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                Experience
              </p>
              {draft.experience.slice(0, 3).map((e) => (
                <div key={e.id} className="text-[11px]">
                  <span className="font-bold">{e.role}</span> — {e.organization}{' '}
                  <span className="text-black/50">({e.period})</span>
                </div>
              ))}
            </div>

            {draft.education.length > 0 && (
              <div className="pt-2 border-t border-black/10 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                  Education
                </p>
                {draft.education.slice(0, 2).map((ed) => (
                  <p key={ed.id} className="text-[11px]">
                    <span className="font-bold">{ed.qualification}</span> — {ed.institution}
                  </p>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-black/10 flex items-center gap-1.5 text-[10px] text-black/50">
              <Globe className="h-3 w-3" aria-hidden="true" />
              <span className="truncate">{draft.website}</span>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
};
