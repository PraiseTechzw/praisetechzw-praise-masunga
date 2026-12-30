import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProjectsSection } from './components/ProjectsSection';
import { Footer } from './components/Footer';
import { PortfolioModals } from './components/PortfolioModals';
import { StartProjectModal } from './components/StartProjectModal';
import { AdminDashboard } from './components/AdminDashboard';
import { LegalCenter } from './components/LegalCenter';
import { ConsentManager } from './components/ConsentManager';
import { FirebaseProvider } from './contexts/FirebaseContext';
import { ProjectItem, ResearchNote } from './data/portfolio';
import { CvConfig, DEFAULT_CV_CONFIG } from './data/cv';
import { LegalPageSlug, getLegalDocument, parseLegalHash } from './data/legal';
import {
  DEFAULT_SITE_SETTINGS,
  ManagedProjectRecord,
  SiteSettings,
  fetchCvConfig,
  fetchPublishedProjectsPublic,
  fetchSiteSettings,
} from './lib/adminData';
import {
  setAnalyticsConsent,
  setAnalyticsEnabled,
  trackEvent,
  trackSessionPageView,
} from './lib/analytics';
import { CONSENT_EVENT_NAME, ConsentPreferences, hasAnalyticsConsent } from './lib/consent';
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
  return {
    id: `cloud-${record.id}`,
    name: record.name,
    subtitle: record.subtitle,
    group: record.group,
    categoryLabel:
      record.group === 'product' ? 'Cloud-published product' : 'Client & web platform',
    category: record.category,
    status: record.status,
    platforms: record.category === 'Apps' || record.category === 'Games' ? ['android', 'web'] : ['web'],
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
    mockupTheme: 'web',
  };
}

const THEME_STORAGE_KEY = 'praisetechzw-theme';
const SOUND_STORAGE_KEY = 'praisetechzw-sound';

export default function App() {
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
  const [adminOpen, setAdminOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#admin';
  });
  const [legalSlug, setLegalSlug] = useState<LegalPageSlug | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseLegalHash(window.location.hash);
  });
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [cloudProjects, setCloudProjects] = useState<ProjectItem[]>([]);
  const [cvConfig, setCvConfig] = useState<CvConfig>(DEFAULT_CV_CONFIG);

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
    setAdminOpen(true);
    if (typeof window !== 'undefined' && window.location.hash !== '#admin') {
      window.history.pushState(null, '', '#admin');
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
    let active = true;
    (async () => {
      const [settings, published, cv] = await Promise.all([
        fetchSiteSettings(),
        fetchPublishedProjectsPublic(),
        fetchCvConfig(),
      ]);
      if (!active) return;
      setSiteSettings(settings);
      setCvConfig(cv);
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
      setLegalSlug(parseLegalHash(window.location.hash));
    };
    const onConsentEvent = (e: Event) => {
      const detail = (e as CustomEvent<ConsentPreferences | null>).detail;
      setAnalyticsConsent(Boolean(detail?.analytics));
    };
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    window.addEventListener(CONSENT_EVENT_NAME, onConsentEvent);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
      window.removeEventListener(CONSENT_EVENT_NAME, onConsentEvent);
    };
  }, []);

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
          <Navbar onOpenCV={handleOpenCV} />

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
        </main>

        <Footer
          onOpenCV={handleOpenCV}
          onStartProject={() => openStartProject()}
          onOpenAdmin={openAdmin}
          onOpenLegal={openLegal}
          onOpenConsent={() => setConsentModalOpen(true)}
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
          onClose={() => setStartProjectOpen(false)}
        />
        </div>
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
