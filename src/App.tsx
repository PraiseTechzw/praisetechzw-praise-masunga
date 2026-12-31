import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { registerSW } from 'virtual:pwa-register';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProjectsSection } from './components/ProjectsSection';
import { AboutSection } from './components/AboutSection';
import { Footer } from './components/Footer';
import { PortfolioModals } from './components/PortfolioModals';
import { StartProjectModal } from './components/StartProjectModal';
import { AdminDashboard } from './components/AdminDashboard';
import { LegalCenter } from './components/LegalCenter';
import { ChangelogPage } from './components/ChangelogPage';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import { ConsentManager } from './components/ConsentManager';
import { ToastProvider, useToast } from './components/FeedbackToast';
import { OfflineBanner } from './components/OfflineBanner';
import { UserFeedbackModal } from './components/UserFeedbackModal';
import { BirthdayCelebration, BirthdayCountdownBanner } from './components/BirthdayCelebration';
import { FirebaseProvider } from './contexts/FirebaseContext';
import { PROJECTS, ProjectItem, ResearchNote } from './data/portfolio';
import {
  ChangelogEntry,
  DEFAULT_CHANGELOG_ENTRIES,
  fetchPublishedChangelogPublic,
} from './lib/projectOsExtras';
import { CvConfig, DEFAULT_CV_CONFIG } from './data/cv';
import { LegalPageSlug, getLegalDocument, parseLegalHash } from './data/legal';
import {
  DEFAULT_SITE_SETTINGS,
  ManagedProjectRecord,
  SiteSettings,
  fetchCvConfig,
  fetchPublishedProjectsPublic,
  fetchSiteSettings,
  flushOfflineOutbox,
} from './lib/adminData';
import {
  setAnalyticsConsent,
  setAnalyticsEnabled,
  trackEvent,
  trackSessionPageView,
} from './lib/analytics';
import { CONSENT_EVENT_NAME, ConsentPreferences, hasAnalyticsConsent } from './lib/consent';
import { getOfflineQueue } from './lib/offlineCache';
import { setSoundEnabled } from './utils/sound';
import { startAnimatedFavicon } from './utils/favicon';

function managedToProjectItem(record: ManagedProjectRecord): ProjectItem {
  const accentMap: Record<ManagedProjectRecord['category'], string> = {
    Apps: '#0EA5E9',
    Games: '#A855F7',
    AI: '#10B981',
    Web: '#38BDF8',
  };
  const iconMap: Record<ManagedProjectRecord['category'], ProjectItem['iconKey']> = {
    Apps: 'code',
    Games: 'grid',
    AI: 'lotus',
    Web: 'school',
  };
  const safeLive = record.liveUrl.startsWith('http') ? record.liveUrl : undefined;
  const safeRepo = record.repoUrl.startsWith('http') ? record.repoUrl : undefined;
  let domain: string | undefined;
  if (safeLive) {
    try {
      domain = new URL(safeLive).hostname.replace(/^www\./, '');
    } catch {
      domain = undefined;
    }
  }
  const safeDownload =
    record.downloadUrl &&
    (record.downloadUrl.startsWith('http') ||
      (record.downloadUrl.startsWith('/') && !record.downloadUrl.startsWith('//')))
      ? record.downloadUrl
      : undefined;
  const safeScreenshot =
    record.screenshotUrl &&
    (record.screenshotUrl.startsWith('http') ||
      (record.screenshotUrl.startsWith('/') && !record.screenshotUrl.startsWith('//')))
      ? record.screenshotUrl
      : undefined;
  const platforms: ProjectItem['platforms'] =
    record.platforms && record.platforms.length > 0
      ? record.platforms
      : record.category === 'Apps' || record.category === 'Games'
        ? ['android', 'web']
        : ['web'];
  const fileNameFromUrl = safeDownload
    ? safeDownload.split('/').pop()?.split('?')[0] || `${record.name} Build`
    : '';
  const latestRelease: ProjectItem['latestRelease'] =
    safeDownload || record.releaseTag
      ? {
          tag_name: record.releaseTag || 'Latest',
          name: `${record.name} ${record.releaseTag || 'Release'}`,
          html_url: safeDownload || safeRepo || safeLive || '',
          source: 'release',
          assets: safeDownload
            ? [
                {
                  name: fileNameFromUrl,
                  size: 0,
                  browser_download_url: safeDownload,
                },
              ]
            : [],
        }
      : undefined;
  return {
    id: `cloud-${record.id}`,
    name: record.name,
    subtitle: record.subtitle,
    group: record.group,
    categoryLabel:
      record.group === 'product' ? 'Cloud-published product' : 'Client & web platform',
    category: record.category,
    status: record.status,
    version: record.releaseTag || undefined,
    platforms,
    year: record.year,
    domain,
    accentHex: accentMap[record.category],
    gradientClass: 'from-[#161036] via-[#241654] to-[#0E0A24]',
    iconKey: iconMap[record.category],
    featured: record.featured,
    summary: record.summary,
    highlights: [
      `Published via PraiseTechzw Admin (${record.status}).`,
      record.stack.length > 0
        ? `Built with ${record.stack.slice(0, 4).join(', ')}.`
        : 'Production build managed in Firestore.',
    ],
    stack: record.stack,
    liveUrl: safeLive,
    liveLabel: domain ? `Visit ${domain}` : 'Open live site',
    repoUrl: safeRepo,
    repoLabel: safeRepo ? `GitHub – ${record.name}` : undefined,
    githubRepo: record.repoSlug || undefined,
    latestRelease,
    coverImage: safeScreenshot,
    mockupTheme: 'web',
  };
}

const THEME_STORAGE_KEY = 'praisetechzw-theme';
const SOUND_STORAGE_KEY = 'praisetechzw-sound';

function AppShell() {
  const { showToast } = useToast();
  const flushingRef = useRef(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [soundOn, setSoundOn] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  });

  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [selectedNote, setSelectedNote] = useState<ResearchNote | null>(null);
  const [cvOpen, setCvOpen] = useState(false);
  const [startProjectOpen, setStartProjectOpen] = useState(false);
  const [startProjectRef, setStartProjectRef] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [syncingCount, setSyncingCount] = useState(0);
  const [adminOpen, setAdminOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#admin';
  });
  const [changelogOpen, setChangelogOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#changelog';
  });
  const [changelogEntries, setChangelogEntries] = useState<ChangelogEntry[]>(
    DEFAULT_CHANGELOG_ENTRIES
  );
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [legalSlug, setLegalSlug] = useState<LegalPageSlug | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseLegalHash(window.location.hash);
  });
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [cloudProjects, setCloudProjects] = useState<ProjectItem[]>([]);
  const [cvConfig, setCvConfig] = useState<CvConfig>(DEFAULT_CV_CONFIG);
  const [birthdayPreview, setBirthdayPreview] = useState(false);

  const syncOfflineQueue = useCallback(async () => {
    if (flushingRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const pending = getOfflineQueue().length;
    if (pending === 0) return;

    flushingRef.current = true;
    setSyncingCount(pending);
    try {
      const { synced, remaining } = await flushOfflineOutbox();
      if (synced > 0) {
        showToast({
          title: `Synced ${synced} queued item${synced === 1 ? '' : 's'}`,
          description:
            remaining > 0
              ? `${remaining} item${remaining === 1 ? '' : 's'} will retry when the connection stabilizes.`
              : 'Your offline submissions are now saved online.',
          tone: 'success',
        });
      }
    } finally {
      setSyncingCount(0);
      flushingRef.current = false;
    }
  }, [showToast]);

  const openStartProject = (reference?: string) => {
    setStartProjectRef(reference ?? null);
    setStartProjectOpen(true);
    void trackEvent('brief_open', reference ?? 'general');
  };

  const handleSelectProject = (project: ProjectItem) => {
    setSelectedProject(project);
    void trackEvent('project_open', project.name);
  };

  const handleOpenCV = () => {
    setCvOpen(true);
    void trackEvent('cv_open', 'resume');
  };

  const openAdmin = () => {
    setLegalSlug(null);
    setChangelogOpen(false);
    setAdminOpen(true);
    if (typeof window !== 'undefined' && window.location.hash !== '#admin') {
      window.history.pushState(null, '', '#admin');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openChangelog = () => {
    setLegalSlug(null);
    setAdminOpen(false);
    setChangelogOpen(true);
    if (typeof window !== 'undefined' && window.location.hash !== '#changelog') {
      window.history.pushState(null, '', '#changelog');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const closeChangelog = () => {
    setChangelogOpen(false);
    if (typeof window !== 'undefined' && window.location.hash === '#changelog') {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const closeAdmin = () => {
    setAdminOpen(false);
    if (typeof window !== 'undefined' && window.location.hash === '#admin') {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
  };

  const openLegal = (slug: LegalPageSlug) => {
    setAdminOpen(false);
    setChangelogOpen(false);
    setLegalSlug(slug);
    const nextHash = `#legal/${slug}`;
    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const closeLegal = () => {
    setLegalSlug(null);
    if (typeof window !== 'undefined' && parseLegalHash(window.location.hash)) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    if (siteSettings.seoTitle) {
      document.title = siteSettings.seoTitle;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleConsentChange = (prefs: ConsentPreferences | null) => {
    const allowed = Boolean(prefs?.analytics);
    setAnalyticsConsent(allowed);
    if (allowed) {
      trackSessionPageView();
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    setSoundEnabled(soundOn);
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(soundOn));
  }, [soundOn]);

  useEffect(() => {
    return startAnimatedFavicon();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (import.meta.env.DEV) return;
    try {
      registerSW({
        immediate: true,
        onOfflineReady() {
          showToast({
            title: 'Ready for offline use',
            description: 'Pages and assets are cached for browsing without a connection.',
            tone: 'success',
          });
        },
        onNeedRefresh() {
          showToast({
            title: 'Update available',
            description: 'Refreshing will load the latest cached version of the site.',
            tone: 'info',
          });
        },
        onRegisterError() {
          // Silently ignore SW registration errors in restricted iframe environments.
        },
      });
    } catch {
      // Ignore if service workers are blocked in the current browsing context.
    }
  }, [showToast]);

  useEffect(() => {
    void syncOfflineQueue();
    const handleOnline = () => {
      void syncOfflineQueue();
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [syncOfflineQueue]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [settings, published, cv, changelog] = await Promise.all([
        fetchSiteSettings(),
        fetchPublishedProjectsPublic(),
        fetchCvConfig(),
        fetchPublishedChangelogPublic(),
      ]);
      if (!active) return;
      setSiteSettings(settings);
      setCvConfig(cv);
      setChangelogEntries(changelog);
      setAnalyticsEnabled(settings.analyticsEnabled);
      setAnalyticsConsent(hasAnalyticsConsent());
      if (settings.seoTitle && !parseLegalHash(window.location.hash)) {
        document.title = settings.seoTitle;
      }
      if (settings.seoDescription) {
        const desc = document.querySelector('meta[name="description"]');
        if (desc) desc.setAttribute('content', settings.seoDescription);
      }
      setCloudProjects(published.map(managedToProjectItem));
      trackSessionPageView();
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const syncHash = () => {
      setAdminOpen(window.location.hash === '#admin');
      setChangelogOpen(window.location.hash === '#changelog');
      setLegalSlug(parseLegalHash(window.location.hash));
    };
    const onKey = (e: KeyboardEvent) => {
      if (adminOpen) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdPaletteOpen((prev) => !prev);
      }
    };
    const onConsentEvent = (e: Event) => {
      const detail = (e as CustomEvent<ConsentPreferences | null>).detail;
      setAnalyticsConsent(Boolean(detail?.analytics));
    };
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    window.addEventListener('keydown', onKey);
    window.addEventListener(CONSENT_EVENT_NAME, onConsentEvent);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(CONSENT_EVENT_NAME, onConsentEvent);
    };
  }, [adminOpen]);

  useEffect(() => {
    if (legalSlug) {
      const doc = getLegalDocument(legalSlug);
      document.title = `${doc.title} — PraiseTechzw`;
    } else if (siteSettings.seoTitle) {
      document.title = siteSettings.seoTitle;
    }
  }, [legalSlug, siteSettings.seoTitle]);

  return (
    <FirebaseProvider>
      <MotionConfig reducedMotion="user">
        {adminOpen ? (
          <AdminDashboard
            onExit={() => {
              closeAdmin();
              fetchSiteSettings().then((s) => {
                setSiteSettings(s);
                setAnalyticsEnabled(s.analyticsEnabled);
                if (s.seoTitle) document.title = s.seoTitle;
              });
              fetchPublishedProjectsPublic().then((list) =>
                setCloudProjects(list.map(managedToProjectItem))
              );
              fetchCvConfig().then((cv) => setCvConfig(cv));
            }}
          />
        ) : changelogOpen ? (
          <ChangelogPage
            entries={changelogEntries}
            onExit={closeChangelog}
            onStartProject={() => openStartProject('Changelog')}
          />
        ) : legalSlug ? (
          <LegalCenter
            activeSlug={legalSlug}
            onSelectPage={openLegal}
            onExit={closeLegal}
            onOpenConsent={() => setConsentModalOpen(true)}
            contactEmail={siteSettings.contactEmail}
          />
        ) : (
        <div className="min-h-screen bg-[var(--band-bg)] text-[var(--ink-primary)]">
          <BirthdayCountdownBanner
            previewActive={birthdayPreview}
            onPreviewBirthday={() => setBirthdayPreview(true)}
            onExitPreview={() => setBirthdayPreview(false)}
          />
          <Navbar onOpenCV={handleOpenCV} onOpenFeedback={() => setFeedbackOpen(true)} />

        <main>
          <Hero
            theme={theme}
            onToggleTheme={() =>
              setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
            }
            soundOn={soundOn}
            onToggleSound={() => setSoundOn((prev) => !prev)}
            onStartProject={() => openStartProject()}
            availabilityText={siteSettings.availabilityText}
            acceptingProjects={siteSettings.acceptingProjects}
          />

          <ProjectsSection
            onSelectProject={handleSelectProject}
            onStartProject={(ref) => openStartProject(ref)}
            cloudProjects={cloudProjects}
          />

          <AboutSection
            onOpenCV={handleOpenCV}
            onStartProject={(ref) => openStartProject(ref)}
          />
        </main>

        <Footer
          onOpenCV={handleOpenCV}
          onStartProject={() => openStartProject()}
          onOpenAdmin={openAdmin}
          onOpenChangelog={openChangelog}
          onOpenLegal={openLegal}
          onOpenConsent={() => setConsentModalOpen(true)}
          onOpenFeedback={() => setFeedbackOpen(true)}
          contactEmail={siteSettings.contactEmail}
        />

        <PortfolioModals
          selectedProject={selectedProject}
          onCloseProject={() => setSelectedProject(null)}
          selectedNote={selectedNote}
          onCloseNote={() => setSelectedNote(null)}
          cvOpen={cvOpen}
          onCloseCV={() => setCvOpen(false)}
          onStartProject={(ref) => {
            setSelectedProject(null);
            window.setTimeout(() => openStartProject(ref), 160);
          }}
          cvConfig={cvConfig}
        />

        <StartProjectModal
          open={startProjectOpen}
          referenceProject={startProjectRef}
          contactEmail={siteSettings.contactEmail}
          availabilityText={siteSettings.availabilityText}
          acceptingProjects={siteSettings.acceptingProjects}
          onClose={() => setStartProjectOpen(false)}
          onBriefSaved={({ briefCode, queuedOffline }) => {
            showToast(
              queuedOffline
                ? {
                    title: 'Brief saved offline',
                    description: `Reference ${briefCode} is queued and will sync automatically when you reconnect.`,
                    tone: 'warning',
                  }
                : {
                    title: 'Project brief sent',
                    description: `Reference ${briefCode} is saved and ready for review.`,
                    tone: 'success',
                  }
            );
          }}
        />
        </div>
        )}

        <UserFeedbackModal
          open={feedbackOpen}
          onClose={() => setFeedbackOpen(false)}
          onOpenLegal={openLegal}
          onSubmitted={({ queuedOffline }) => {
            showToast(
              queuedOffline
                ? {
                    title: 'Feedback saved offline',
                    description: 'It will sync automatically once your connection returns.',
                    tone: 'warning',
                  }
                : {
                    title: 'Thanks for your feedback!',
                    description: 'Your note was delivered to the admin dashboard.',
                    tone: 'success',
                  }
            );
          }}
        />

        <OfflineBanner syncingCount={syncingCount} />

        {!adminOpen && (
          <CommandPalette
            open={cmdPaletteOpen}
            onClose={() => setCmdPaletteOpen(false)}
            theme={theme}
            placeholder="Search projects, jump to changelog, open CV…"
            items={((): CommandItem[] => {
              const allProjects = [...cloudProjects, ...PROJECTS];
              return [
                {
                  id: 'go-projects',
                  label: 'Browse Projects',
                  group: 'Navigate',
                  onSelect: () => {
                    closeChangelog();
                    closeLegal();
                    window.location.hash = '#projects';
                  },
                },
                {
                  id: 'go-about',
                  label: 'About Praise Masunga',
                  group: 'Navigate',
                  hint: 'Bio, ventures, Chinhoyi ZW & focus areas',
                  keywords: 'praise masunga about bio founder chinhoyi zimbabwe software engineer profile',
                  onSelect: () => {
                    closeChangelog();
                    closeLegal();
                    window.location.hash = '#about';
                  },
                },
                {
                  id: 'go-changelog',
                  label: 'Changelog & Build-in-Public Status',
                  group: 'Navigate',
                  hint: 'See recent releases and ship log',
                  onSelect: openChangelog,
                },
                {
                  id: 'go-cv',
                  label: 'Open Resume / CV',
                  group: 'Actions',
                  onSelect: handleOpenCV,
                },
                {
                  id: 'go-start-project',
                  label: 'Start a Project Brief',
                  group: 'Actions',
                  onSelect: () => openStartProject(),
                },
                {
                  id: 'go-theme',
                  label: `Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`,
                  group: 'Preferences',
                  onSelect: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
                },
                {
                  id: 'go-sound',
                  label: soundOn ? 'Mute UI Sounds' : 'Enable UI Sounds',
                  group: 'Preferences',
                  onSelect: () => setSoundOn((prev) => !prev),
                },
                {
                  id: 'go-birthday',
                  label: 'Preview Jan 1 Birthday Celebration',
                  group: 'Actions',
                  hint: '3D confetti, fireworks & holographic card',
                  keywords: 'birthday january 1 fireworks confetti celebration new year',
                  onSelect: () => setBirthdayPreview(true),
                },
                {
                  id: 'go-admin',
                  label: 'Open Project OS / Admin Dashboard',
                  group: 'Studio',
                  shortcut: '⌘',
                  onSelect: openAdmin,
                },
                ...allProjects.slice(0, 14).map((p) => ({
                  id: `proj-${p.id}`,
                  label: p.name,
                  group: 'Projects',
                  hint: p.subtitle,
                  keywords: p.stack.join(' '),
                  onSelect: () => {
                    closeChangelog();
                    closeLegal();
                    handleSelectProject(p);
                  },
                })),
              ];
            })()}
          />
        )}

        {!adminOpen && (
          <BirthdayCelebration
            forcePreview={birthdayPreview}
            onExitPreview={() => setBirthdayPreview(false)}
          />
        )}

        {!adminOpen && (
          <ConsentManager
            preferencesOpen={consentModalOpen}
            onOpenPreferences={() => setConsentModalOpen(true)}
            onClosePreferences={() => setConsentModalOpen(false)}
            onOpenLegal={openLegal}
            onConsentChange={handleConsentChange}
          />
        )}
      </MotionConfig>
    </FirebaseProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}
