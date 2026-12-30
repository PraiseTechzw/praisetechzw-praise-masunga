import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  { id: 'All', label: 'All Branches', color: '#6D28D9' },
  { id: 'Languages', label: 'Languages', color: '#A855F7' },
  { id: 'Mobile', label: 'Mobile', color: '#3DDC84' },
  { id: 'Web', label: 'Web UI', color: '#38BDF8' },
  { id: 'Data', label: 'Backend & Data', color: '#F59E0B' },
  { id: 'Security', label: 'Security & Ops', color: '#0EA5E9' },
];

/** Curated spatial 3D orbital coordinates + honest proficiency metrics derived from shipped work */
const SKILL_NODES: SkillMeta[] = [
  // Languages (Upper Left arc)
  { name: 'Kotlin', branch: 'Languages', rating: 95, level: 'Expert', x: 26, y: 20, z: 34, architecture: 94, delivery: 96, production: 95 },
  { name: 'TypeScript', branch: 'Languages', rating: 90, level: 'Expert', x: 16, y: 40, z: 26, architecture: 90, delivery: 91, production: 90 },
  { name: 'Python', branch: 'Languages', rating: 78, level: 'Proficient', x: 15, y: 63, z: 18, architecture: 76, delivery: 80, production: 78 },

  // Mobile (Upper Right arc)
  { name: 'Android', branch: 'Mobile', rating: 94, level: 'Expert', x: 73, y: 19, z: 36, architecture: 93, delivery: 95, production: 94 },
  { name: 'Jetpack Compose', branch: 'Mobile', rating: 92, level: 'Expert', x: 85, y: 36, z: 28, architecture: 91, delivery: 93, production: 92 },
  { name: 'Flutter', branch: 'Mobile', rating: 81, level: 'Advanced', x: 84, y: 58, z: 20, architecture: 80, delivery: 83, production: 80 },

  // Web UI (Top Center crown)
  { name: 'React', branch: 'Web', rating: 92, level: 'Expert', x: 43, y: 15, z: 38, architecture: 91, delivery: 94, production: 92 },
  { name: 'Next.js', branch: 'Web', rating: 91, level: 'Expert', x: 58, y: 15, z: 36, architecture: 90, delivery: 92, production: 91 },
  { name: 'Tailwind CSS', branch: 'Web', rating: 95, level: 'Expert', x: 50, y: 31, z: 42, architecture: 92, delivery: 97, production: 96 },

  // Backend & Data (Lower orbital ring)
  { name: 'Firebase', branch: 'Data', rating: 90, level: 'Expert', x: 31, y: 72, z: 28, architecture: 89, delivery: 92, production: 90 },
  { name: 'Supabase', branch: 'Data', rating: 87, level: 'Advanced', x: 44, y: 83, z: 24, architecture: 86, delivery: 88, production: 87 },
  { name: 'PostgreSQL', branch: 'Data', rating: 84, level: 'Advanced', x: 58, y: 84, z: 22, architecture: 85, delivery: 83, production: 84 },
  { name: 'Room', branch: 'Data', rating: 88, level: 'Advanced', x: 70, y: 74, z: 26, architecture: 88, delivery: 89, production: 87 },
  { name: 'Node.js', branch: 'Data', rating: 82, level: 'Advanced', x: 33, y: 51, z: 30, architecture: 82, delivery: 84, production: 80 },

  // Security & Ops (Mid-right / lower outer orbit)
  { name: 'Cryptography', branch: 'Security', rating: 85, level: 'Advanced', x: 67, y: 51, z: 32, architecture: 86, delivery: 84, production: 85 },
  { name: 'Docker', branch: 'Security', rating: 76, level: 'Proficient', x: 24, y: 86, z: 14, architecture: 77, delivery: 75, production: 76 },
];

// Core node center coordinates (percentage)
const CORE = { x: 50, y: 52 };

interface SkillTreeModalProps {
  open: boolean;
  initialTech?: string | null;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onFilterByTech: (techName: string) => void;
}

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  open,
  initialTech,
  onClose,
  onSelectProject,
  onFilterByTech,
}) => {
  const [branch, setBranch] = useState<BranchId>('All');
  const [selectedName, setSelectedName] = useState<string>('Kotlin');
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  // 3D Orbit Camera State
  const [rotX, setRotX] = useState(8);
  const [rotY, setRotY] = useState(-6);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; rotX: number; rotY: number } | null>(null);

  // Sync initial focused technology when modal opens
  useEffect(() => {
    if (open) {
      if (initialTech && SKILL_NODES.some((n) => n.name === initialTech)) {
        setSelectedName(initialTech);
      }
      setBranch('All');
      setRotX(8);
      setRotY(-6);
      setZoom(1);
    }
  }, [open, initialTech]);

  // Body scroll lock + Escape & Arrow keyboard navigation
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playClose();
        onClose();
      } else if (e.key === 'ArrowRight') {
        const list =
          branch === 'All'
            ? SKILL_NODES
            : SKILL_NODES.filter((n) => n.branch === branch);
        if (!list.length) return;
        const idx = list.findIndex((n) => n.name === selectedName);
        const next = list[(idx + 1) % list.length];
        playTick();
        setSelectedName(next.name);
      } else if (e.key === 'ArrowLeft') {
        const list =
          branch === 'All'
            ? SKILL_NODES
            : SKILL_NODES.filter((n) => n.branch === branch);
        if (!list.length) return;
        const idx = list.findIndex((n) => n.name === selectedName);
        const prev = list[(idx - 1 + list.length) % list.length];
        playTick();
        setSelectedName(prev.name);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, branch, selectedName]);

  const visibleNodes = useMemo(
    () => (branch === 'All' ? SKILL_NODES : SKILL_NODES.filter((n) => n.branch === branch)),
    [branch]
  );

  const activeNode = useMemo(
    () => SKILL_NODES.find((n) => n.name === selectedName) ?? SKILL_NODES[0],
    [selectedName]
  );

  const activeTechData = useMemo(
    () => TECHNOLOGIES.find((t) => t.name === activeNode.name),
    [activeNode.name]
  );

  const connectedProjects = useMemo(
    () =>
      PROJECTS.filter((p) =>
        p.stack.some((s) => s.toLowerCase().includes(activeNode.name.toLowerCase()))
      ),
    [activeNode.name]
  );

  const avgProficiency = useMemo(() => {
    const sum = SKILL_NODES.reduce((acc, n) => acc + n.rating, 0);
    return Math.round(sum / SKILL_NODES.length);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, rotX, rotY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const nextY = Math.max(-32, Math.min(32, dragStartRef.current.rotY + dx * 0.16));
    const nextX = Math.max(-24, Math.min(24, dragStartRef.current.rotX - dy * 0.14));
    setRotX(nextX);
    setRotY(nextY);
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const resetView = () => {
    playZoom();
    setRotX(8);
    setRotY(-6);
    setZoom(1);
  };

  const stepSkill = (delta: number) => {
    const idx = visibleNodes.findIndex((n) => n.name === selectedName);
    const nextIdx =
      idx === -1
        ? 0
        : (idx + delta + visibleNodes.length) % visibleNodes.length;
    playTick();
    setSelectedName(visibleNodes[nextIdx].name);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Interactive 3D skill tree explorer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={() => {
            playClose();
            onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060312]/80 p-3 sm:p-5 backdrop-blur-2xl backdrop-saturate-150"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[94dvh] w-full max-w-[1220px] flex-col overflow-hidden rounded-[28px] border border-white/14 bg-[#120D24] text-white shadow-[0_32px_100px_rgba(2,1,12,0.88)]"
          >
            {/* Header Bar */}
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] bg-[#0B071C]/90 px-5 sm:px-6 py-4 backdrop-blur-xl shrink-0">
              <div className="min-w-0">
                <p className="type-eyebrow text-[#FB923C]">
                  Interactive 3D Explorer
                </p>
                <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    Engineering Skill Tree
                  </h2>
                  <span className="type-meta hidden sm:inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[#DDD6FE]">
                    {SKILL_NODES.length} skills · {avgProficiency}% avg
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 type-meta text-white/70">
                  <Move3d className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                  <span>Drag to orbit</span>
                </div>
                <Tooltip content="Close skill tree (Esc)" position="bottom">
                  <button
                    type="button"
                    onClick={() => {
                      playClose();
                      onClose();
                    }}
                    aria-label="Close 3D skill tree"
                    className="neu-band-raised-sm inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 text-white hover:border-[#EA580C]/60 hover:text-[#FB923C]"
                  >
                    <X className="h-4.5 w-4.5" aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>
            </header>

            {/* Branch Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0F0B21]/75 px-5 sm:px-6 py-3 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Skill branches">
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
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-sans text-xs font-semibold transition-all ${
                        active
                          ? 'border-[#6D28D9] bg-[#6D28D9] text-white shadow-[0_6px_16px_rgba(109,40,217,0.45)]'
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

              {/* Zoom & Reset Controls */}
              <div className="flex items-center gap-1.5">
                <Tooltip content="Zoom out" position="bottom">
                  <button
                    type="button"
                    onClick={() => {
                      playZoom();
                      setZoom((z) => Math.max(0.78, Number((z - 0.1).toFixed(2))));
                    }}
                    aria-label="Zoom out skill tree"
                    className="neu-band-raised-sm inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/80 hover:text-white"
                  >
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
                <span className="type-meta w-11 text-center text-white/70">
                  {Math.round(zoom * 100)}%
                </span>
                <Tooltip content="Zoom in" position="bottom">
                  <button
                    type="button"
                    onClick={() => {
                      playZoom();
                      setZoom((z) => Math.min(1.22, Number((z + 0.1).toFixed(2))));
                    }}
                    aria-label="Zoom in skill tree"
                    className="neu-band-raised-sm inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/80 hover:text-white"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
                <Tooltip content="Reset 3D angle" position="bottom">
                  <button
                    type="button"
                    onClick={resetView}
                    aria-label="Reset 3D orbit angle"
                    className="neu-band-raised-sm inline-flex h-8 items-center gap-1 rounded-full border border-white/10 px-3 text-[11px] font-semibold text-white/80 hover:border-[#EA580C]/50 hover:text-[#FDE68A]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </Tooltip>
              </div>
            </div>

            {/* Main 2-Column Layout: 3D Interactive Canvas + Inspector Panel */}
            <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.85fr)] lg:overflow-hidden">
              {/* LEFT: CSS 3D Orbital Skill Graph */}
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`relative min-h-[420px] sm:min-h-[500px] lg:min-h-0 flex items-center justify-center overflow-hidden bg-[#0E0A1F] select-none touch-none ${
                  isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
                style={{ perspective: '1150px' }}
              >
                {/* Subtle orbital radar guide rings */}
                <div
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_52%,rgba(109,40,217,0.22),transparent_72%)]"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute h-[68%] w-[68%] max-w-[490px] aspect-square rounded-full border border-white/[0.06]"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute h-[44%] w-[44%] max-w-[310px] aspect-square rounded-full border border-dashed border-violet-400/20"
                  aria-hidden="true"
                />

                {/* 3D Rotatable Stage */}
                <motion.div
                  animate={{ rotateX: rotX, rotateY: rotY, scale: zoom }}
                  transition={
                    isDragging
                      ? { duration: 0.04 }
                      : { type: 'spring', stiffness: 180, damping: 24 }
                  }
                  className="relative h-full w-full min-h-[440px] max-w-[760px]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Animated SVG Branch Connections */}
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    style={{ transform: 'translateZ(2px)' }}
                    aria-hidden="true"
                  >
                    {SKILL_NODES.map((node) => {
                      const inBranch = branch === 'All' || node.branch === branch;
                      const isHighlighted =
                        node.name === activeNode.name || node.name === hoveredName;
                      const stroke = isHighlighted
                        ? '#F59E0B'
                        : inBranch
                        ? 'rgba(167,139,250,0.42)'
                        : 'rgba(255,255,255,0.06)';
                      const midX = (CORE.x + node.x) / 2;
                      const midY = (CORE.y + node.y) / 2 - (node.y < CORE.y ? 5 : -5);
                      return (
                        <path
                          key={`edge-${node.name}`}
                          d={`M ${CORE.x} ${CORE.y} Q ${midX} ${midY} ${node.x} ${node.y}`}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={isHighlighted ? 0.65 : 0.3}
                          strokeDasharray={isHighlighted ? '2 1.2' : undefined}
                        />
                      );
                    })}
                  </svg>

                  {/* Central Nucleus Hub Node */}
                  <div
                    style={{
                      left: `${CORE.x}%`,
                      top: `${CORE.y}%`,
                      transform: 'translate(-50%, -50%) translateZ(48px)',
                    }}
                    className="pointer-events-none absolute z-10 flex h-20 w-20 sm:h-24 sm:w-24 flex-col items-center justify-center rounded-full border-2 border-[#EA580C]/80 bg-[#1B1436] text-center shadow-[0_0_38px_rgba(109,40,217,0.55),0_12px_28px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)]"
                  >
                    <Layers className="h-5 w-5 text-[#FBBF24]" aria-hidden="true" />
                    <span className="mt-1 font-display text-[11px] sm:text-xs font-extrabold leading-tight text-white">
                      Core Stack
                    </span>
                    <span className="type-meta text-[9.5px] text-[#C4B5FD]">
                      {visibleNodes.length} nodes
                    </span>
                  </div>

                  {/* Interactive 3D Floating Skill Nodes */}
                  {SKILL_NODES.map((node) => {
                    const tech = TECHNOLOGIES.find((t) => t.name === node.name);
                    if (!tech) return null;
                    const inBranch = branch === 'All' || node.branch === branch;
                    const isSelected = node.name === activeNode.name;
                    const isHovered = node.name === hoveredName;
                    const count = PROJECTS.filter((p) =>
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
                            isSelected ? node.z + 24 : isHovered ? node.z + 12 : node.z
                          }px)`,
                        }}
                        whileTap={{ scale: 0.94 }}
                        aria-pressed={isSelected}
                        aria-label={`${tech.name}, ${node.rating}% proficiency, ${count} connected projects`}
                        className={`absolute flex items-center gap-2 rounded-2xl border px-2.5 py-2 sm:px-3 sm:py-2 text-left transition-all duration-200 ${
                          isSelected
                            ? 'z-30 border-[#FBBF24] bg-[#6D28D9] text-white shadow-[0_14px_34px_rgba(109,40,217,0.68),0_0_22px_rgba(251,191,36,0.38)]'
                            : inBranch
                            ? 'z-20 border-white/14 bg-[#1A1334]/92 text-white/90 hover:border-[#EA580C]/70 hover:bg-[#231947] shadow-[0_10px_24px_rgba(0,0,0,0.52)]'
                            : 'z-0 opacity-22 scale-90 border-white/5 bg-[#120D24]/70 text-white/50 pointer-events-none'
                        }`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.08]">
                          <TechLogo name={tech.name} size={18} />
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block whitespace-nowrap font-sans text-[11px] sm:text-xs font-bold">
                            {tech.name === 'Jetpack Compose'
                              ? 'Compose'
                              : tech.name === 'Tailwind CSS'
                              ? 'Tailwind'
                              : tech.name === 'Cryptography'
                              ? 'Crypto'
                              : tech.name}
                          </span>
                          <span
                            className={`type-meta block text-[10px] ${
                              isSelected ? 'text-[#FDE68A]' : 'text-white/60'
                            }`}
                          >
                            {node.rating}% · {count}p
                          </span>
                        </span>
                      </motion.button>
                    );
                  })}
                </motion.div>

                {/* Bottom subtle orbit hint pill */}
                <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0B071C]/80 px-3 py-1 type-meta text-white/65 backdrop-blur-md">
                  <span>{Math.round(rotX)}° / {Math.round(rotY)}°</span>
                  <span aria-hidden="true">·</span>
                  <span>Arrow keys cycle skills</span>
                </div>
              </div>

              {/* RIGHT: Selected Skill Proficiency & Connected Projects Inspector */}
              <aside className="flex flex-col border-t border-white/[0.09] bg-[#16102E] lg:border-t-0 lg:border-l lg:overflow-y-auto">
                <div className="p-5 sm:p-6 space-y-5 flex-1">
                  {/* Skill Identity Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="neu-band-inset-sm flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-white/10">
                        <TechLogo name={activeNode.name} size={28} />
                      </span>
                      <div className="min-w-0">
                        <span className="type-eyebrow text-[#FB923C]">
                          {activeNode.branch}
                        </span>
                        <h3 className="mt-0.5 font-display text-2xl font-extrabold text-white leading-tight truncate">
                          {activeNode.name}
                        </h3>
                        <p className="type-meta text-[#C4B5FD]/85">
                          {activeTechData?.experience}
                        </p>
                      </div>
                    </div>

                    {/* Step Prev/Next */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => stepSkill(-1)}
                        aria-label="Previous skill"
                        className="neu-band-raised-sm inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/80 hover:text-white"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepSkill(1)}
                        aria-label="Next skill"
                        className="neu-band-raised-sm inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/80 hover:text-white"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Proficiency Rating Card */}
                  <div className="rounded-2xl border border-white/[0.09] bg-[#0F0B22] p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-white">
                        <Award className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
                        <span>Proficiency Rating</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#6D28D9] px-2.5 py-0.5 font-sans text-[10.5px] font-bold text-white">
                          {activeNode.level}
                        </span>
                        <span className="font-display text-lg font-extrabold text-[#FBBF24] tabular-nums">
                          {activeNode.rating}%
                        </span>
                      </div>
                    </div>

                    {/* Main Solid Bar */}
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.09]">
                      <motion.div
                        key={`main-${activeNode.name}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${activeNode.rating}%` }}
                        transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
                        className="h-full rounded-full bg-[#EA580C]"
                      />
                    </div>

                    {/* Sub-skill Breakdown */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {[
                        { label: 'Architecture', val: activeNode.architecture },
                        { label: 'Delivery', val: activeNode.delivery },
                        { label: 'Production', val: activeNode.production },
                      ].map((metric) => (
                        <div
                          key={metric.label}
                          className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-2.5 py-2"
                        >
                          <p className="type-meta text-[9.5px] text-white/55 truncate">
                            {metric.label}
                          </p>
                          <p className="mt-0.5 font-display text-sm font-bold text-white tabular-nums">
                            {metric.val}%
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Real Usage Summary */}
                  {activeTechData?.usage && (
                    <p className="font-sans text-xs sm:text-[13.5px] leading-[1.6] text-[var(--band-ink-muted)]">
                      {activeTechData.usage}
                    </p>
                  )}

                  {/* Connected Projects List */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="type-eyebrow text-[#A78BFA]">
                        Connected Projects
                      </span>
                      <span className="type-meta text-emerald-300">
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
                            className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3.5 py-2.5 text-left transition-all hover:border-[#EA580C]/55 hover:bg-white/[0.07]"
                          >
                            <div className="min-w-0">
                              <p className="font-sans text-sm font-bold text-white truncate group-hover:text-[#FDE68A] transition-colors">
                                {project.name}
                              </p>
                              <p className="type-meta text-[10.5px] text-white/60 truncate">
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
                        <p className="mt-1.5 font-sans text-xs text-white/70">
                          Used across internal tooling, automation, and upcoming builds.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sticky Inspector Footer */}
                <div className="border-t border-white/[0.08] bg-[#0B071C]/85 px-5 py-3.5 shrink-0">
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
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#EA580C] px-4 py-2.5 font-sans text-xs font-semibold text-white shadow-[0_8px_20px_rgba(234,88,12,0.34)] hover:bg-[#C2410C] transition-colors"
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
};
