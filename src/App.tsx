import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProjectsSection } from './components/ProjectsSection';
import { Footer } from './components/Footer';
import { PortfolioModals } from './components/PortfolioModals';
import { StartProjectModal } from './components/StartProjectModal';
import { AdminDashboard } from './components/AdminDashboard';
import { FirebaseProvider } from './contexts/FirebaseContext';
import { ProjectItem, ResearchNote } from './data/portfolio';
import { setSoundEnabled } from './utils/sound';
import { startAnimatedFavicon } from './utils/favicon';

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

  const openStartProject = (reference?: string) => {
    setStartProjectRef(reference ?? null);
    setStartProjectOpen(true);
  };

  const openAdmin = () => {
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
    const syncHash = () => {
      setAdminOpen(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
    };
  }, []);

  return (
    <FirebaseProvider>
      <MotionConfig reducedMotion="user">
        {adminOpen ? (
          <AdminDashboard onExit={closeAdmin} />
        ) : (
        <div className="min-h-screen bg-[var(--band-bg)] text-[var(--ink-primary)]">
          <Navbar onOpenCV={() => setCvOpen(true)} />

        <main>
          <Hero
            theme={theme}
            onToggleTheme={() =>
              setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
            }
            soundOn={soundOn}
            onToggleSound={() => setSoundOn((prev) => !prev)}
            onStartProject={() => openStartProject()}
          />

          <ProjectsSection
            onSelectProject={setSelectedProject}
            onStartProject={(ref) => openStartProject(ref)}
          />
        </main>

        <Footer
          onOpenCV={() => setCvOpen(true)}
          onStartProject={() => openStartProject()}
          onOpenAdmin={openAdmin}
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
        />

        <StartProjectModal
          open={startProjectOpen}
          referenceProject={startProjectRef}
          onClose={() => setStartProjectOpen(false)}
        />
        </div>
        )}
      </MotionConfig>
    </FirebaseProvider>
  );
}
