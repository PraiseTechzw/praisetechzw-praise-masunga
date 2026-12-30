import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Move3d,
  Filter,
  Sparkles,
  Award,
  Layers,
  Play,
  Pause,
  Search,
  Link2,
} from 'lucide-react';
import { TECHNOLOGIES, PROJECTS, ProjectItem } from '../data/portfolio';
import { TechLogo } from './TechLogo';
import { Tooltip } from './Tooltip';
import { playClose, playHover, playOpen, playPop, playTick, playZoom } from '../utils/sound';

type BranchId = 'All' | 'Languages' | 'Mobile' | 'Web' | 'Data' | 'Security';

interface SkillMeta {
  name: string;
  branch: Exclude<BranchId, 'All'>;
  rating: number; // 0-100
  level: 'Expert' | 'Advanced' | 'Proficient';
  x: number; // % coordinates in 3D canvas (0..100)
  y: number; // % coordinates in 3D canvas (0..100)
  z: number; // translateZ px depth
  architecture: number;
  delivery: number;
  production: number;
}

const BRANCHES: Array<{ id: BranchId; label: string; color: string }> = [
  { id: 'All', label: 'All', color: '#6D28D9' },
  { id: 'Languages', label: 'Languages', color: '#A855F7' },
  { id: 'Mobile', label: 'Mobile', color: '#3DDC84' },
  { id: 'Web', label: 'Web UI', color: '#38BDF8' },
  { id: 'Data', label: 'Data & Cloud', color: '#F59E0B' },
  { id: 'Security', label: 'Security & Ops', color: '#0EA5E9' },
];

/** Curated spatial 3D orbital coordinates + honest proficiency metrics derived from shipped work */
const SKILL_NODES: SkillMeta[] = [
  // Languages (Left arc)
  { name: 'Kotlin', branch: 'Languages', rating: 95, level: 'Expert', x: 24, y: 19, z: 34, architecture: 94, delivery: 96, production: 95 },
  { name: 'TypeScript', branch: 'Languages', rating: 90, level: 'Expert', x: 14, y: 39, z: 26, architecture: 90, delivery: 91, production: 90 },
  { name: 'Python', branch: 'Languages', rating: 78, level: 'Proficient', x: 14, y: 63, z: 18, architecture: 76, delivery: 80, production: 78 },

  // Mobile (Right arc)
  { name: 'Android', branch: 'Mobile', rating: 94, level: 'Expert', x: 76, y: 19, z: 36, architecture: 93, delivery: 95, production: 94 },
  { name: 'Jetpack Compose', branch: 'Mobile', rating: 92, level: 'Expert', x: 86, y: 38, z: 28, architecture: 91, delivery: 93, production: 92 },
  { name: 'Flutter', branch: 'Mobile', rating: 81, level: 'Advanced', x: 86, y: 61, z: 20, architecture: 80, delivery: 83, production: 80 },

  // Web UI (Top Center crown)
  { name: 'React', branch: 'Web', rating: 92, level: 'Expert', x: 42, y: 13, z: 38, architecture: 91, delivery: 94, production: 92 },
  { name: 'Next.js', branch: 'Web', rating: 91, level: 'Expert', x: 58, y: 13, z: 36, architecture: 90, delivery: 92, production: 91 },
  { name: 'Tailwind CSS', branch: 'Web', rating: 95, level: 'Expert', x: 50, y: 29, z: 42, architecture: 92, delivery: 97, production: 96 },

  // Backend & Data (Lower orbital ring)
  { name: 'Firebase', branch: 'Data', rating: 90, level: 'Expert', x: 30, y: 74, z: 28, architecture: 89, delivery: 92, production: 90 },
  { name: 'Supabase', branch: 'Data', rating: 87, level: 'Advanced', x: 44, y: 85, z: 24, architecture: 86, delivery: 88, production: 87 },
  { name: 'PostgreSQL', branch: 'Data', rating: 84, level: 'Advanced', x: 59, y: 85, z: 22, architecture: 85, delivery: 83, production: 84 },
  { name: 'Room', branch: 'Data', rating: 88, level: 'Advanced', x: 72, y: 74, z: 26, architecture: 88, delivery: 89, production: 87 },
  { name: 'Node.js', branch: 'Data', rating: 82, level: 'Advanced', x: 31, y: 50, z: 30, architecture: 82, delivery: 84, production: 80 },

  // Security & Ops
  { name: 'Cryptography', branch: 'Security', rating: 85, level: 'Advanced', x: 69, y: 50, z: 32, architecture: 86, delivery: 84, production: 85 },
  { name: 'Docker', branch: 'Security', rating: 76, level: 'Proficient', x: 20, y: 85, z: 14, architecture: 77, delivery: 75, production: 76 },
];

const CORE = { x: 50, y: 51 };

const SHORT_LABEL: Record<string, string> = {
  'Jetpack Compose': 'Compose',
  'Tailwind CSS': 'Tailwind',
  Cryptography: 'Crypto',
};

interface SkillTreeModalProps {
  open: boolean;
  initialTech?: string | null;
  projects?: ProjectItem[];
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onFilterByTech: (techName: string) => void;
}

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  open,
  initialTech,
  projects = PROJECTS,
  onClose,
  onSelectProject,
  onFilterByTech,
}) => {
  const [branch, setBranch] = useState<BranchId>('All');
  const [query, setQuery] = useState('');
  const [selectedName, setSelectedName] = useState<string>('Kotlin');
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'map' | 'details'>('map');
  const [autoOrbit, setAutoOrbit] = useState(true);

  // 3D Orbit Camera State
  const [rotX, setRotX] = useState(8);
  const [rotY, setRotY] = useState(-6);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; rotX: number; rotY: number } | null>(null);
  const orbitPausedRef = useRef(false);

  // Keep refs fresh inside RAF orbit loop
  useEffect(() => {
    orbitPausedRef.current = isDragging || hoveredName !== null;
  }, [isDragging, hoveredName]);

  // Sync initial focused technology when modal opens
  useEffect(() => {
    if (open) {
      if (initialTech && SKILL_NODES.some((n) => n.name === initialTech)) {
        setSelectedName(initialTech);
      }
      setBranch('All');
      setQuery('');
      setMobilePane('map');
      setRotX(8);
      setRotY(-6);
      setZoom(1);
      setAutoOrbit(true);
    }
  }, [open, initialTech]);

  // Gentle live auto-orbit sway when enabled (paused while dragging/hovering)
  useEffect(() => {
    if (!open || !autoOrbit) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (!orbitPausedRef.current) {
        const t = (now - start) * 0.00055;
        setRotY(Number((Math.sin(t) * 10).toFixed(2)));
        setRotX(Number((7 + Math.cos(t * 0.75) * 4).toFixed(2)));
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, autoOrbit]);

  const normalizedQuery = query.trim().toLowerCase();

  const matchingNodes = useMemo(() => {
    return SKILL_NODES.filter((n) => {
      if (branch !== 'All' && n.branch !== branch) return false;
      if (normalizedQuery) {
        const tech = TECHNOLOGIES.find((t) => t.name === n.name);
        const haystack = `${n.name} ${n.branch} ${n.level} ${tech?.experience ?? ''}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      }
      return true;
    });
  }, [branch, normalizedQuery]);

  const activeNode = useMemo(
    () => SKILL_NODES.find((n) => n.name === selectedName) ?? SKILL_NODES[0],
    [selectedName]
  );

  const activeTechData = useMemo(
    () => TECHNOLOGIES.find((t) => t.name === activeNode.name),
    [activeNode.name]
  );

  const focusName = hoveredName ?? activeNode.name;

  const connectedProjects = useMemo(
    () =>
      projects.filter((p) =>
        p.stack.some((s) => s.toLowerCase().includes(activeNode.name.toLowerCase()))
      ),
    [projects, activeNode.name]
  );

  // Skills that share at least one real project with the focused skill
  const relatedSkillNames = useMemo(() => {
    const related = new Set<string>();
    const focusProjects = projects.filter((p) =>
      p.stack.some((s) => s.toLowerCase().includes(focusName.toLowerCase()))
    );
    for (const p of focusProjects) {
      for (const node of SKILL_NODES) {
        if (node.name === focusName) continue;
        if (p.stack.some((s) => s.toLowerCase().includes(node.name.toLowerCase()))) {
          related.add(node.name);
        }
      }
    }
    return related;
  }, [projects, focusName]);

  const avgProficiency = useMemo(() => {
    const sum = SKILL_NODES.reduce((acc, n) => acc + n.rating, 0);
    return Math.round(sum / SKILL_NODES.length);
  }, []);

  const resetView = () => {
    playZoom();
    setRotX(8);
    setRotY(-6);
    setZoom(1);
    setBranch('All');
    setQuery('');
  };

  const stepSkill = (delta: number) => {
    const list = matchingNodes.length > 0 ? matchingNodes : SKILL_NODES;
    const idx = list.findIndex((n) => n.name === selectedName);
    const nextIdx = idx === -1 ? 0 : (idx + delta + list.length) % list.length;
    playTick();
    setSelectedName(list[nextIdx].name);
  };

  // Body scroll lock + keyboard shortcuts
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        playClose();
        onClose();
      } else if (!inInput && e.key === 'ArrowRight') {
        stepSkill(1);
      } else if (!inInput && e.key === 'ArrowLeft') {
        stepSkill(-1);
      } else if (!inInput && (e.key === '+' || e.key === '=')) {
        playZoom();
        setZoom((z) => Math.min(1.28, Number((z + 0.1).toFixed(2))));
      } else if (!inInput && e.key === '-') {
        playZoom();
        setZoom((z) => Math.max(0.76, Number((z - 0.1).toFixed(2))));
      } else if (!inInput && e.key.toLowerCase() === 'r') {
        resetView();
      } else if (!inInput && e.code === 'Space') {
        e.preventDefault();
        playTick();
        setAutoOrbit((prev) => !prev);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, matchingNodes, selectedName]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setAutoOrbit(false);
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, rotX, rotY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const nextY = Math.max(-34, Math.min(34, dragStartRef.current.rotY + dx * 0.18));
    const nextX = Math.max(-24, Math.min(24, dragStartRef.current.rotX - dy * 0.15));
    setRotX(nextX);
    setRotY(nextY);
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && Math.abs(e.deltaY) < 4) return;
    e.preventDefault();
    setZoom((z) => {
      const next = e.deltaY < 0 ? z + 0.06 : z - 0.06;
      return Math.max(0.76, Math.min(1.28, Number(next.toFixed(2))));
    });
  };

  const focusNodeMeta = SKILL_NODES.find((n) => n.name === focusName) ?? activeNode;

  const modalContent = (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Interactive 3D skill tree explorer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => {
            playClose();
            onClose();
          }}
          className="fixed inset-0 z-[9990] flex items-center justify-center bg-[#050210]/86 sm:p-4 lg:p-6 backdrop-blur-2xl backdrop-saturate-150"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#110C22] text-white sm:h-[min(90dvh,780px)] sm:max-w-[1260px] sm:rounded-[28px] sm:border sm:border-white/[0.14] shadow-[0_32px_110px_rgba(2,1,12,0.92)]"
          >
            {/* Header Bar */}
            <header className="flex items-center justify-between gap-3 border-b border-white/[0.09] bg-[#0B071C]/95 px-4 sm:px-6 py-3 sm:py-3.5 shrink-0">
              <div className="min-w-0">
                <p className="type-eyebrow text-[#FB923C] text-[10px]">
                  Interactive 3D Explorer
                </p>
                <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                  <h2 className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-white truncate">
                    Engineering Skill Tree
                  </h2>
                  <span className="hidden md:inline font-mono text-[11px] text-white/55 tabular-nums">
                    {SKILL_NODES.length} skills · {avgProficiency}% avg · {relatedSkillNames.size} linked
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] text-white/70">
                  <Move3d className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                  <span>Drag to orbit · Scroll to zoom</span>
                </div>

                {/* Mobile Map / Details Switcher */}
                <div
                  role="tablist"
                  aria-label="Mobile view switcher"
                  className="inline-flex lg:hidden items-center rounded-full border border-white/12 bg-white/[0.04] p-0.5"
                >
                  {(['map', 'details'] as const).map((pane) => {
                    const active = mobilePane === pane;
                    return (
                      <button
                        key={pane}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          playTick();
                          setMobilePane(pane);
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#6D28D9] text-white'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        {pane === 'map' ? '3D Map' : 'Details'}
                      </button>
                    );
                  })}
                </div>

                <Tooltip content="Close skill tree (Esc)" position="bottom">
                  <button
                    type="button"
                    onClick={() => {
                      playClose();
                      onClose();
                    }}
                    aria-label="Close 3D skill tree"
                    className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-white hover:border-[#EA580C] hover:bg-[#EA580C] transition-colors"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>
            </header>

            {/* Branch Filter Rail + Quick Search + Orbit Controls */}
            <div className="flex flex-col gap-2.5 border-b border-white/[0.07] bg-[#0F0B21]/85 px-4 sm:px-6 py-2.5 md:flex-row md:items-center md:justify-between shrink-0">
              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-0.5 md:pb-0 no-scrollbar"
                role="tablist"
                aria-label="Skill branches"
              >
                {BRANCHES.map((b) => {
                  const active = branch === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        playTick();
                        setBranch(b.id);
                        if (b.id !== 'All') {
                          const first = SKILL_NODES.find((n) => n.branch === b.id);
                          if (first) setSelectedName(first.name);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-sans text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                          : 'border-white/10 bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: active ? '#FDE68A' : b.color }}
                        aria-hidden="true"
                      />
                      <span>{b.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 md:justify-end">
                {/* Search Input */}
                <div className="relative flex-1 md:flex-initial md:w-[175px]">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/45"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find skill…"
                    aria-label="Filter skills by name"
                    className="w-full rounded-full border border-white/12 bg-white/[0.05] py-1 pl-8 pr-3 text-xs text-white placeholder:text-white/45 focus:border-[#EA580C] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                  />
                </div>

                {/* Auto-Orbit + Zoom + Reset */}
                <div className="hidden sm:flex items-center gap-1 shrink-0">
                  <Tooltip content={autoOrbit ? 'Pause orbit (Space)' : 'Auto orbit (Space)'} position="bottom">
                    <button
                      type="button"
                      onClick={() => {
                        playTick();
                        setAutoOrbit((prev) => !prev);
                      }}
                      aria-pressed={autoOrbit}
                      aria-label={autoOrbit ? 'Pause auto orbit' : 'Start auto orbit'}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                        autoOrbit
                          ? 'border-[#EA580C]/60 bg-[#EA580C]/20 text-[#FDBA74]'
                          : 'border-white/10 bg-white/[0.04] text-white/75 hover:text-white'
                      }`}
                    >
                      {autoOrbit ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5 ml-0.5" aria-hidden="true" />
                      )}
                    </button>
                  </Tooltip>

                  <Tooltip content="Zoom out (-)" position="bottom">
                    <button
                      type="button"
                      onClick={() => {
                        playZoom();
                        setZoom((z) => Math.max(0.76, Number((z - 0.1).toFixed(2))));
                      }}
                      aria-label="Zoom out skill tree"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/80 hover:border-white/25 hover:text-white"
                    >
                      <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </Tooltip>

                  <span className="font-mono text-[11px] w-10 text-center text-white/65 tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>

                  <Tooltip content="Zoom in (+)" position="bottom">
                    <button
                      type="button"
                      onClick={() => {
                        playZoom();
                        setZoom((z) => Math.min(1.28, Number((z + 0.1).toFixed(2))));
                      }}
                      aria-label="Zoom in skill tree"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/80 hover:border-white/25 hover:text-white"
                    >
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </Tooltip>

                  <Tooltip content="Reset view (R)" position="bottom">
                    <button
                      type="button"
                      onClick={resetView}
                      aria-label="Reset 3D orbit angle"
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 text-[11px] font-semibold text-white/80 hover:border-[#EA580C] hover:text-[#FDBA74] transition-colors"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span className="hidden xl:inline">Reset</span>
                    </button>
                  </Tooltip>
                </div>
              </div>
            </div>

            {/* Main 2-Column Content Area */}
            <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(340px,0.85fr)] overflow-hidden">
              {/* LEFT: Interactive 3D Orbital Graph (always shown on lg+, toggled on mobile/tablet) */}
              <div
                className={`${
                  mobilePane === 'map' ? 'flex' : 'hidden lg:flex'
                } relative flex-col min-h-0 flex-1 overflow-y-auto lg:overflow-hidden bg-[#0C081C]`}
              >
                {/* 3D Orbit Viewport (Desktop / Tablet non-overlapping constellation) */}
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onWheel={handleWheel}
                  className={`hidden sm:flex relative flex-1 min-h-[440px] lg:min-h-0 w-full items-center justify-center overflow-hidden select-none touch-none ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                  style={{ perspective: '1200px' }}
                >
                  {/* Subtle radial depth & orbital guide rings */}
                  <div
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(48%_48%_at_50%_51%,rgba(109,40,217,0.24),transparent_72%)]"
                    aria-hidden="true"
                  />
                  <div
                    className="pointer-events-none absolute h-[74%] max-h-[510px] aspect-square rounded-full border border-white/[0.06]"
                    aria-hidden="true"
                  />
                  <div
                    className="pointer-events-none absolute h-[48%] max-h-[325px] aspect-square rounded-full border border-dashed border-violet-400/22"
                    aria-hidden="true"
                  />

                  {/* 3D Rotatable Stage */}
                  <motion.div
                    animate={{ rotateX: rotX, rotateY: rotY, scale: zoom }}
                    transition={
                      isDragging || autoOrbit
                        ? { duration: 0.05 }
                        : { type: 'spring', stiffness: 180, damping: 24 }
                    }
                    className="relative h-full w-full min-h-[440px] max-w-[780px] max-h-[600px]"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    {/* Dynamic SVG Core + Shared-Project Constellation Edges */}
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      style={{ transform: 'translateZ(2px)' }}
                      aria-hidden="true"
                    >
                      {/* Radial lines from Core Stack to every skill */}
                      {SKILL_NODES.map((node) => {
                        const matched = matchingNodes.some((m) => m.name === node.name);
                        const isFocused = node.name === focusName;
                        const isRelated = relatedSkillNames.has(node.name);
                        const stroke = isFocused
                          ? '#EA580C'
                          : isRelated
                            ? 'rgba(251,191,36,0.52)'
                            : matched
                              ? 'rgba(167,139,250,0.26)'
                              : 'rgba(255,255,255,0.04)';
                        const midX = (CORE.x + node.x) / 2;
                        const midY = (CORE.y + node.y) / 2 - (node.y < CORE.y ? 4 : -4);
                        return (
                          <path
                            key={`edge-${node.name}`}
                            d={`M ${CORE.x} ${CORE.y} Q ${midX} ${midY} ${node.x} ${node.y}`}
                            fill="none"
                            stroke={stroke}
                            strokeWidth={isFocused ? 0.55 : isRelated ? 0.34 : 0.22}
                          />
                        );
                      })}

                      {/* Live cross-project synergy arcs from focused skill to related skills */}
                      {SKILL_NODES.filter((n) => relatedSkillNames.has(n.name)).map((target) => {
                        const midX = (focusNodeMeta.x + target.x) / 2;
                        const midY = (focusNodeMeta.y + target.y) / 2 - 4;
                        return (
                          <path
                            key={`link-${focusNodeMeta.name}-${target.name}`}
                            d={`M ${focusNodeMeta.x} ${focusNodeMeta.y} Q ${midX} ${midY} ${target.x} ${target.y}`}
                            fill="none"
                            stroke="rgba(251,146,60,0.38)"
                            strokeWidth={0.26}
                            strokeDasharray="1.4 1.2"
                          />
                        );
                      })}
                    </svg>

                    {/* Clickable Central Nucleus Hub */}
                    <button
                      type="button"
                      onClick={resetView}
                      aria-label="Reset skill tree to show all branches"
                      style={{
                        left: `${CORE.x}%`,
                        top: `${CORE.y}%`,
                        transform: 'translate(-50%, -50%) translateZ(48px)',
                      }}
                      className="group absolute z-10 flex h-20 w-20 md:h-24 md:w-24 flex-col items-center justify-center rounded-full border-2 border-[#EA580C]/85 bg-[#1B1436] text-center shadow-[0_0_40px_rgba(109,40,217,0.55),0_12px_28px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.2)] transition-transform duration-200 hover:scale-105"
                    >
                      <Layers className="h-5 w-5 text-[#FBBF24] transition-transform duration-200 group-hover:rotate-12" aria-hidden="true" />
                      <span className="mt-1 font-display text-[11px] font-extrabold leading-tight text-white">
                        Core Stack
                      </span>
                      <span className="font-mono text-[9.5px] text-[#C4B5FD] tabular-nums">
                        {matchingNodes.length}/{SKILL_NODES.length}
                      </span>
                    </button>

                    {/* Interactive 3D Floating Skill Nodes */}
                    {SKILL_NODES.map((node) => {
                      const tech = TECHNOLOGIES.find((t) => t.name === node.name);
                      if (!tech) return null;
                      const isMatched = matchingNodes.some((m) => m.name === node.name);
                      const isSelected = node.name === activeNode.name;
                      const isHovered = node.name === hoveredName;
                      const isRelated = relatedSkillNames.has(node.name);
                      const projectCount = projects.filter((p) =>
                        p.stack.some((s) => s.toLowerCase().includes(tech.name.toLowerCase()))
                      ).length;

                      return (
                        <motion.button
                          key={node.name}
                          type="button"
                          onMouseEnter={() => {
                            playHover();
                            setHoveredName(node.name);
                          }}
                          onMouseLeave={() => setHoveredName(null)}
                          onClick={() => {
                            playPop();
                            setSelectedName(node.name);
                          }}
                          style={{
                            left: `${node.x}%`,
                            top: `${node.y}%`,
                            transform: `translate(-50%, -50%) translateZ(${
                              isSelected ? node.z + 28 : isHovered ? node.z + 18 : isRelated ? node.z + 8 : node.z
                            }px)`,
                          }}
                          whileTap={{ scale: 0.94 }}
                          aria-pressed={isSelected}
                          aria-label={`${tech.name}, ${node.rating}% proficiency, ${projectCount} connected projects`}
                          className={`absolute flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 md:px-3 md:py-2 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
                            isSelected
                              ? 'z-30 border-[#FBBF24] bg-[#6D28D9] text-white shadow-[0_14px_34px_rgba(109,40,217,0.72),0_0_22px_rgba(251,191,36,0.34)]'
                              : isRelated && isMatched
                                ? 'z-20 border-[#FB923C]/60 bg-[#241845]/95 text-white shadow-[0_10px_24px_rgba(0,0,0,0.55)]'
                                : isMatched
                                  ? 'z-20 border-white/14 bg-[#191231]/92 text-white/90 hover:border-[#EA580C]/80 hover:bg-[#231947] shadow-[0_10px_24px_rgba(0,0,0,0.5)]'
                                  : 'z-0 opacity-20 scale-90 border-white/5 bg-[#120D24]/70 text-white/45 pointer-events-none'
                          }`}
                        >
                          <span className="flex h-6 w-6 md:h-7 md:w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.09]">
                            <TechLogo name={tech.name} size={16} />
                          </span>
                          <span className="min-w-0 leading-tight">
                            <span className="block whitespace-nowrap font-sans text-[11px] md:text-xs font-bold">
                              {SHORT_LABEL[tech.name] ?? tech.name}
                            </span>
                            <span
                              className={`font-mono text-[9.5px] tabular-nums block ${
                                isSelected ? 'text-[#FDE68A]' : 'text-white/55'
                              }`}
                            >
                              {node.rating}% · {projectCount}p
                            </span>
                          </span>
                        </motion.button>
                      );
                    })}
                  </motion.div>

                  {/* Bottom Orbit Telemetry Legend */}
                  <div className="pointer-events-none absolute inset-x-4 bottom-3 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono text-white/60">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0B071C]/82 px-3 py-1 backdrop-blur-md tabular-nums">
                      <span>{Math.round(rotX)}° / {Math.round(rotY)}°</span>
                      <span className="text-white/25" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#FDBA74]">
                        <Link2 className="h-3 w-3" aria-hidden="true" />
                        {relatedSkillNames.size} shared-stack links
                      </span>
                    </span>
                    <span className="hidden xl:inline rounded-full border border-white/10 bg-[#0B071C]/82 px-3 py-1 backdrop-blur-md">
                      ← → cycle · R reset · Space orbit
                    </span>
                  </div>
                </div>

                {/* Mobile Clean Non-Overlapping Interactive Grid (< 640px) */}
                <div className="sm:hidden p-4 space-y-4">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#140F2A] p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#FB923C]">
                        Active Focus
                      </p>
                      <p className="font-display text-lg font-extrabold text-white">
                        {activeNode.name}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-xl font-extrabold text-[#FBBF24] tabular-nums">
                        {activeNode.rating}%
                      </p>
                      <p className="font-mono text-[10px] text-white/55">
                        {relatedSkillNames.size} linked
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {matchingNodes.map((node) => {
                      const tech = TECHNOLOGIES.find((t) => t.name === node.name);
                      if (!tech) return null;
                      const isSelected = node.name === activeNode.name;
                      const isRelated = relatedSkillNames.has(node.name);
                      const count = projects.filter((p) =>
                        p.stack.some((s) => s.toLowerCase().includes(tech.name.toLowerCase()))
                      ).length;

                      return (
                        <button
                          key={node.name}
                          type="button"
                          onClick={() => {
                            playPop();
                            setSelectedName(node.name);
                            setMobilePane('details');
                          }}
                          className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-colors ${
                            isSelected
                              ? 'border-[#FBBF24] bg-[#6D28D9] text-white'
                              : isRelated
                                ? 'border-[#FB923C]/50 bg-[#1F173B] text-white'
                                : 'border-white/10 bg-[#150F2B] text-white/90 hover:border-white/25'
                          }`}
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.08]">
                            <TechLogo name={tech.name} size={18} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">
                              {SHORT_LABEL[tech.name] ?? tech.name}
                            </p>
                            <p className={`font-mono text-[10px] tabular-nums ${isSelected ? 'text-[#FDE68A]' : 'text-white/55'}`}>
                              {node.rating}% · {count} proj
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {matchingNodes.length === 0 && (
                    <p className="py-8 text-center text-xs text-white/55">
                      No skills match “{query}”. Clear the search to view all nodes.
                    </p>
                  )}
                </div>
              </div>

              {/* RIGHT: Selected Skill Proficiency, Linked Skills & Connected Projects Inspector */}
              <aside
                className={`${
                  mobilePane === 'details' ? 'flex' : 'hidden lg:flex'
                } flex-col min-h-0 border-t border-white/[0.09] bg-[#15102C] lg:border-t-0 lg:border-l overflow-hidden`}
              >
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                  {/* Skill Identity Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.05]">
                        <TechLogo name={activeNode.name} size={26} />
                      </span>
                      <div className="min-w-0">
                        <span className="type-eyebrow text-[#FB923C] text-[10px]">
                          {activeNode.branch}
                        </span>
                        <h3 className="mt-0.5 font-display text-2xl font-extrabold text-white leading-tight truncate">
                          {activeNode.name}
                        </h3>
                        <p className="font-mono text-[11px] text-[#C4B5FD]/80">
                          {activeTechData?.experience}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => stepSkill(-1)}
                        aria-label="Previous skill"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/80 hover:border-white/30 hover:text-white transition-colors"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepSkill(1)}
                        aria-label="Next skill"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/80 hover:border-white/30 hover:text-white transition-colors"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Proficiency Card */}
                  <div className="rounded-2xl border border-white/[0.09] bg-[#0F0B22] p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                        <Award className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
                        <span>Proficiency</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#6D28D9] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                          {activeNode.level}
                        </span>
                        <span className="font-display text-lg font-extrabold text-[#FBBF24] tabular-nums">
                          {activeNode.rating}%
                        </span>
                      </div>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.09]">
                      <motion.div
                        key={`main-${activeNode.name}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${activeNode.rating}%` }}
                        transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1] }}
                        className="h-full rounded-full bg-[#EA580C]"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-0.5">
                      {[
                        { label: 'Architecture', val: activeNode.architecture },
                        { label: 'Delivery', val: activeNode.delivery },
                        { label: 'Production', val: activeNode.production },
                      ].map((metric) => (
                        <div
                          key={metric.label}
                          className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-2.5 py-2"
                        >
                          <p className="font-mono text-[9.5px] text-white/55 truncate">
                            {metric.label}
                          </p>
                          <p className="mt-0.5 font-display text-sm font-bold text-white tabular-nums">
                            {metric.val}%
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {activeTechData?.usage && (
                    <p className="text-xs sm:text-[13px] leading-[1.6] text-white/75">
                      {activeTechData.usage}
                    </p>
                  )}

                  {/* Clickable Related Skills (jump through the constellation!) */}
                  {relatedSkillNames.size > 0 && (
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50 mb-2">
                        Often paired with
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from(relatedSkillNames).slice(0, 6).map((relName) => (
                          <button
                            key={relName}
                            type="button"
                            onClick={() => {
                              playTick();
                              setBranch('All');
                              setSelectedName(relName);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/85 hover:border-[#EA580C] hover:bg-[#EA580C]/20 hover:text-white transition-colors"
                          >
                            <TechLogo name={relName} size={12} />
                            <span>{SHORT_LABEL[relName] ?? relName}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Connected Projects List */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="type-eyebrow text-[#A78BFA] text-[10px]">
                        Connected Projects
                      </span>
                      <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
                        {connectedProjects.length} matched
                      </span>
                    </div>

                    {connectedProjects.length > 0 ? (
                      <div className="space-y-2">
                        {connectedProjects.map((project) => (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => {
                              playOpen();
                              onClose();
                              onSelectProject(project);
                            }}
                            className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3.5 py-2.5 text-left transition-all hover:border-[#EA580C]/60 hover:bg-white/[0.07]"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate group-hover:text-[#FDBA74] transition-colors">
                                {project.name}
                              </p>
                              <p className="font-mono text-[10.5px] text-white/55 truncate">
                                {project.categoryLabel} · {project.year}
                              </p>
                            </div>
                            <ArrowUpRight
                              className="h-4 w-4 shrink-0 text-white/45 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FB923C]"
                              aria-hidden="true"
                            />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-4 text-center">
                        <Sparkles className="mx-auto h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                        <p className="mt-1.5 text-xs text-white/70">
                          Used across internal tooling, automation, and upcoming builds.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sticky Inspector Footer */}
                <div className="border-t border-white/[0.08] bg-[#0B071C]/90 px-5 py-3.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playPop();
                      onFilterByTech(activeNode.name);
                      onClose();
                      window.setTimeout(() => {
                        document
                          .getElementById('projects')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }, 150);
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#EA580C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors"
                  >
                    <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Filter Portfolio by {activeNode.name}</span>
                  </button>
                </div>
              </aside>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
