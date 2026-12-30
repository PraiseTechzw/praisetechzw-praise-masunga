import React, { useEffect, useRef, useState } from 'react';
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
  FileUp,
  FileText,
  ExternalLink,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Link2,
} from 'lucide-react';
import {
  CvConfig,
  CvEducationItem,
  CvExperienceItem,
  CvSkillGroup,
  DEFAULT_CV_CONFIG,
  formatPdfSize,
  normalizeCvPdfUrl,
  validatePdfFile,
} from '../../data/cv';
import {
  removeCvPdfFromStorage,
  uploadCvPdfToStorage,
} from '../../lib/adminData';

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
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfDragActive, setPdfDragActive] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<{
    tone: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(config);
    setLanguagesText(config.languages.join(', '));
    setCertsText(config.certifications.join('\n'));
  }, [config]);

  const normalizedPdf = normalizeCvPdfUrl(draft.pdfUrl);
  const hasPdfInput = Boolean((draft.pdfUrl ?? '').trim());
  const hasValidPdf = hasPdfInput && normalizedPdf.isSafe;

  const buildCleanedDraft = (override?: Partial<CvConfig>): CvConfig => ({
    ...draft,
    ...override,
    languages: languagesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    certifications: certsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
  });

  const handlePdfFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setPdfNotice(null);

    const check = await validatePdfFile(file);
    if (!check.valid) {
      setPdfNotice({ tone: 'error', text: check.reason });
      return;
    }

    setUploadingPdf(true);
    try {
      const uploaded = await uploadCvPdfToStorage(file);
      const nextPatch: Partial<CvConfig> = {
        pdfUrl: uploaded.url,
        pdfFileName: uploaded.fileName,
        pdfSizeBytes: uploaded.sizeBytes,
        pdfUpdatedAtMs: uploaded.updatedAtMs,
        preferUploadedPdf: true,
      };
      const cleaned = buildCleanedDraft(nextPatch);
      setDraft((prev) => ({ ...prev, ...nextPatch }));
      await onSave(cleaned);
      setPdfNotice({
        tone: 'success',
        text: `Uploaded and published "${uploaded.fileName}" (${formatPdfSize(uploaded.sizeBytes)}). Visitors can now preview and download it live.`,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to upload PDF. Try pasting a direct PDF URL instead.';
      setPdfNotice({ tone: 'error', text: message });
    } finally {
      setUploadingPdf(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePdf = async () => {
    const previousUrl = draft.pdfUrl ?? '';
    const nextPatch: Partial<CvConfig> = {
      pdfUrl: '',
      pdfFileName: '',
      pdfSizeBytes: 0,
      pdfUpdatedAtMs: 0,
    };
    setDraft((prev) => ({ ...prev, ...nextPatch }));
    setPdfNotice({
      tone: 'info',
      text: 'PDF CV removed from draft. Click "Save live CV" to publish this change.',
    });
    if (previousUrl.includes('firebasestorage.googleapis.com')) {
      await removeCvPdfFromStorage();
    }
  };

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
            className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white/75 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset defaults</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving CV...' : 'Save live CV'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Editing sections */}
        <div className="xl:col-span-8 space-y-5">
          {/* Official PDF CV Upload & Link */}
          <section className="neu-admin-raised rounded-[26px] p-6 space-y-4 border border-white/[0.06]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="neu-admin-inset-sm flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#EA580C]">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    Official PDF CV
                  </h3>
                  <p className="mt-0.5 text-xs text-white/55">
                    Upload your real PDF resume (up to 10 MB) or paste a direct PDF link so visitors can view and download it directly. Keep filling in the sections below for anything you want to add or keep searchable.
                  </p>
                </div>
              </div>
              {hasValidPdf && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300 border border-emerald-400/20">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>PDF linked</span>
                </span>
              )}
            </div>

            {/* Drag & drop PDF upload zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setPdfDragActive(true);
              }}
              onDragLeave={() => setPdfDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setPdfDragActive(false);
                const dropped = e.dataTransfer.files?.[0];
                void handlePdfFileSelected(dropped);
              }}
              className={`rounded-2xl border border-dashed p-5 transition-colors ${
                pdfDragActive
                  ? 'border-[#4F6BFF] bg-[#4F6BFF]/10'
                  : 'border-white/15 bg-black/20'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => void handlePdfFileSelected(e.target.files?.[0])}
              />
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-white/80">
                    {uploadingPdf ? (
                      <Loader2 className="h-5 w-5 animate-spin text-[#4F6BFF]" aria-hidden="true" />
                    ) : (
                      <FileUp className="h-5 w-5 text-[#4F6BFF]" aria-hidden="true" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {uploadingPdf
                        ? 'Uploading PDF to Firebase Storage...'
                        : hasValidPdf
                          ? draft.pdfFileName || 'Custom PDF attached'
                          : 'Drop your CV PDF here'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-white/50">
                      {hasValidPdf
                        ? [
                            formatPdfSize(draft.pdfSizeBytes),
                            draft.pdfUpdatedAtMs
                              ? `Updated ${new Date(draft.pdfUpdatedAtMs).toLocaleDateString()}`
                              : '',
                            normalizedPdf.isGoogleDrive ? 'Google Drive preview ready' : '',
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Ready to preview & download'
                        : 'Only real .pdf files are accepted (max 10 MB). Stored securely in Firebase Storage.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={uploadingPdf}
                    onClick={() => fileInputRef.current?.click()}
                    className="neu-admin-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{hasValidPdf ? 'Replace PDF' : 'Upload PDF'}</span>
                  </button>
                  {hasValidPdf && (
                    <button
                      type="button"
                      onClick={() => void handleRemovePdf()}
                      className="neu-admin-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-rose-300 hover:text-rose-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Direct URL option */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <label className="space-y-1 sm:col-span-8">
                <span className="inline-flex items-center gap-1.5 text-xs text-white/55">
                  <Link2 className="h-3.5 w-3.5 text-[#4F6BFF]" aria-hidden="true" />
                  <span>Or paste a PDF URL (Google Drive, Dropbox, GitHub, or /cv.pdf)</span>
                </span>
                <input
                  type="text"
                  value={draft.pdfUrl ?? ''}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      pdfUrl: nextUrl,
                      pdfFileName:
                        prev.pdfFileName ||
                        (nextUrl.trim().toLowerCase().endsWith('.pdf')
                          ? nextUrl.trim().split('/').pop()?.split('?')[0] ?? ''
                          : ''),
                    }));
                  }}
                  placeholder="https://drive.google.com/file/d/.../view or /cv.pdf"
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>
              <label className="space-y-1 sm:col-span-4">
                <span className="text-xs text-white/55">Download file name</span>
                <input
                  type="text"
                  value={draft.pdfFileName ?? ''}
                  onChange={(e) => setDraft({ ...draft, pdfFileName: e.target.value })}
                  placeholder="Praise-Masunga-CV.pdf"
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </label>
            </div>

            {hasPdfInput && !normalizedPdf.isSafe && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Enter a safe relative path starting with <code>/</code> (like <code>/cv.pdf</code>) or a full <code>https://</code> link.
                </span>
              </div>
            )}

            {pdfNotice && (
              <div
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  pdfNotice.tone === 'success'
                    ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
                    : pdfNotice.tone === 'error'
                      ? 'border-rose-400/25 bg-rose-500/10 text-rose-200'
                      : 'border-white/10 bg-white/5 text-white/75'
                }`}
              >
                {pdfNotice.tone === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{pdfNotice.text}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs text-white/80">
                <input
                  type="checkbox"
                  checked={draft.preferUploadedPdf !== false}
                  onChange={(e) =>
                    setDraft({ ...draft, preferUploadedPdf: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#2563EB]"
                />
                <span>Show uploaded PDF to visitors by default</span>
              </label>

              {hasValidPdf && (
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={normalizedPdf.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="neu-admin-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold text-white/85 hover:text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview PDF</span>
                  </a>
                  <a
                    href={normalizedPdf.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={draft.pdfFileName || 'Praise-Masunga-CV.pdf'}
                    className="neu-admin-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold text-white/85 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Test download</span>
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* Identity */}
          <section className="neu-admin-raised rounded-[26px] p-6 space-y-4">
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
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Brand name</span>
                <input
                  type="text"
                  value={draft.brandName}
                  onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs text-white/55">Professional headline</span>
                <input
                  type="text"
                  value={draft.headline}
                  onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Location</span>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Email</span>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Phone / WhatsApp (optional)</span>
                <input
                  type="text"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  placeholder="+263 ..."
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-white/55">Website</span>
                <input
                  type="url"
                  value={draft.website}
                  onChange={(e) => setDraft({ ...draft, website: e.target.value })}
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs text-white/55">Executive summary</span>
                <textarea
                  rows={4}
                  value={draft.summary}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  className="w-full rounded-xl neu-admin-inset-sm p-3.5 text-xs leading-relaxed text-white focus:outline-none focus:border-[#2563EB] resize-none"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs text-white/55">Availability line</span>
                <input
                  type="text"
                  value={draft.availability}
                  onChange={(e) => setDraft({ ...draft, availability: e.target.value })}
                  className="h-10 w-full rounded-xl neu-admin-inset-sm px-3.5 text-xs text-white focus:outline-none focus:border-[#2563EB]"
                />
              </label>
            </div>
          </section>

          {/* Experience */}
          <section className="neu-admin-raised rounded-[26px] p-6 space-y-4">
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
                className="neu-admin-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add role</span>
              </button>
            </div>

            <div className="space-y-3">
              {draft.experience.map((exp, idx) => (
                <div
                  key={exp.id}
                  className="neu-admin-inset rounded-2xl p-4 space-y-3"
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
                      className="h-9 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Organization"
                      value={exp.organization}
                      onChange={(e) => updateExperience(idx, { organization: e.target.value })}
                      className="h-9 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Location"
                      value={exp.location}
                      onChange={(e) => updateExperience(idx, { location: e.target.value })}
                      className="h-9 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Period (e.g. 2025 – Present)"
                      value={exp.period}
                      onChange={(e) => updateExperience(idx, { period: e.target.value })}
                      className="h-9 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                    />
                    <textarea
                      rows={2}
                      placeholder="Short summary..."
                      value={exp.summary}
                      onChange={(e) => updateExperience(idx, { summary: e.target.value })}
                      className="sm:col-span-2 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] p-2.5 text-xs text-white resize-none"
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
                      className="sm:col-span-2 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] p-2.5 text-xs text-white resize-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Education */}
          <section className="neu-admin-raised rounded-[26px] p-6 space-y-4">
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
                className="neu-admin-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add education</span>
              </button>
            </div>

            {draft.education.length === 0 ? (
              <p className="neu-admin-inset text-xs text-white/45 rounded-2xl p-4 text-center">
                No education entries added yet. Add your university, college, or certificates here and they will appear automatically on your public CV.
              </p>
            ) : (
              <div className="space-y-3">
                {draft.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="neu-admin-inset rounded-2xl p-4 space-y-2.5"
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
                        className="h-9 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Institution (e.g. Chinhoyi University of Technology)"
                        value={edu.institution}
                        onChange={(e) => updateEducation(idx, { institution: e.target.value })}
                        className="h-9 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Location"
                        value={edu.location}
                        onChange={(e) => updateEducation(idx, { location: e.target.value })}
                        className="h-9 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Period (e.g. 2022 – 2026)"
                        value={edu.period}
                        onChange={(e) => updateEducation(idx, { period: e.target.value })}
                        className="h-9 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Optional honors, GPA, or focus"
                        value={edu.details}
                        onChange={(e) => updateEducation(idx, { details: e.target.value })}
                        className="sm:col-span-2 h-9 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Skill groups */}
          <section className="neu-admin-raised rounded-[26px] p-6 space-y-4">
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
                className="neu-admin-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add group</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {draft.skillGroups.map((sg, idx) => (
                <div
                  key={sg.id}
                  className="neu-admin-inset rounded-2xl p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={sg.label}
                      onChange={(e) => updateSkillGroup(idx, { label: e.target.value })}
                      className="flex-1 h-8 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-2.5 text-xs font-semibold text-white"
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
                    className="w-full h-8 rounded-lg neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-2.5 text-xs text-white/85"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Extra toggles, Certifications, Live mini preview */}
        <div className="xl:col-span-4 space-y-5">
          <section className="neu-admin-raised rounded-[26px] p-6 space-y-4">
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
                className="h-9 w-full rounded-xl neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] px-3 text-xs text-white"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-white/55">Certifications (one per line)</span>
              <textarea
                rows={4}
                value={certsText}
                onChange={(e) => setCertsText(e.target.value)}
                placeholder="Add certificates or awards..."
                className="w-full rounded-xl neu-admin-inset-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] p-3 text-xs text-white resize-none"
              />
            </label>

            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between gap-2 rounded-xl neu-admin-inset-sm px-3.5 py-2.5 cursor-pointer text-xs">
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
              <label className="flex items-center justify-between gap-2 rounded-xl neu-admin-inset-sm px-3.5 py-2.5 cursor-pointer text-xs">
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
