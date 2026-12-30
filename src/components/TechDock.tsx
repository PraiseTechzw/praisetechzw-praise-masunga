import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, X, Orbit } from 'lucide-react';
import { TECHNOLOGIES, PROJECTS } from '../data/portfolio';
import { TechLogo } from './TechLogo';
import { Tooltip } from './Tooltip';
import { playHover, playOpen, playPop, playTick } from '../utils/sound';

interface TechDockProps {
  activeTech: string | null;
  onSelectTech: (techName: string | null) => void;
  onOpenSkillTree?: (initialTech?: string | null) => void;
}

export const TechDock: React.FC<TechDockProps> = ({
  activeTech,
  onSelectTech,
  onOpenSkillTree,
}) => {
  const selectedDetail = TECHNOLOGIES.find((t) => t.name === activeTech);
  const matchingCount = activeTech
    ? PROJECTS.filter((p) =>
        p.stack.some((s) => s.toLowerCase().includes(activeTech.toLowerCase()))
      ).length
    : 0;

  return (
    <div
      id="technologies"
      className="relative overflow-hidden neu-band-raised mt-12 scroll-mt-24 rounded-[30px] border border-violet-400/24 px-5 sm:px-7 py-6 sm:py-7 backdrop-blur-xl backdrop-saturate-150 shadow-[-6px_-6px_20px_rgba(98,78,178,0.18),12px_16px_38px_rgba(4,2,14,0.7),inset_0_1px_0_rgba(255,255,255,0.12)]"
    >
      {/* Subtle luminous top specular edge */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/45 to-amber-400/35"
        aria-hidden="true"
      />

      {/* Polished Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08] pb-5">
        <div className="flex items-center gap-3.5">
          <div className="neu-band-inset-sm flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[#FBBF24]">
            <Layers className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div>
            <p className="type-eyebrow text-[#A78BFA]">
              Full Engineering Stack
            </p>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight">
              Technologies I Work With
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {activeTech && (
            <button
              type="button"
              onClick={() => {
                playTick();
                onSelectTech(null);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-[#FDE68A] hover:border-amber-400/50 hover:bg-white/[0.1] transition-colors"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              <span>Clear {activeTech}</span>
            </button>
          )}
          <span className="type-meta hidden sm:inline text-[var(--band-ink-muted)]">
            {TECHNOLOGIES.length} technologies
          </span>
          {onOpenSkillTree && (
            <Tooltip content="Launch interactive 3D skill tree explorer" position="top">
              <button
                type="button"
                onClick={() => {
                  playOpen();
                  onOpenSkillTree(activeTech);
                }}
                className="group inline-flex items-center gap-2 rounded-full bg-[#6D28D9] px-4 py-2 font-sans text-xs font-semibold text-white shadow-[0_8px_20px_rgba(109,40,217,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] hover:bg-[#5B21B6] transition-all"
              >
                <Orbit
                  className="h-3.5 w-3.5 text-[#FDE68A] transition-transform duration-300 group-hover:rotate-90"
                  aria-hidden="true"
                />
                <span>3D Skill Tree</span>
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* All 16 Technologies Displayed Immediately in a Balanced 8×2 Grid */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
        {TECHNOLOGIES.map((tech) => {
          const isActive = activeTech === tech.name;
          const count = PROJECTS.filter((p) =>
            p.stack.some((s) => s.toLowerCase().includes(tech.name.toLowerCase()))
          ).length;

          return (
            <Tooltip
              key={tech.name}
              content={
                isActive
                  ? `Clear ${tech.name} filter`
                  : `${tech.name} · ${count > 0 ? `${count} project${count === 1 ? '' : 's'}` : tech.experience}`
              }
              position="top"
              className="w-full"
            >
              <motion.button
                type="button"
                whileHover={{ y: -3, scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                onMouseEnter={() => playHover()}
                onClick={() => {
                  playPop();
                  onSelectTech(isActive ? null : tech.name);
                }}
                aria-pressed={isActive}
                aria-label={
                  isActive
                    ? `Clear ${tech.name} filter`
                    : `Filter projects by ${tech.name}`
                }
                className={`group relative flex w-full flex-col items-center justify-center rounded-2xl border px-2 py-3.5 text-center transition-all duration-200 ${
                  isActive
                    ? 'border-amber-300/65 bg-[#6D28D9] text-white shadow-[0_10px_24px_rgba(109,40,217,0.5),inset_0_1px_0_rgba(255,255,255,0.28)]'
                    : 'border-white/[0.06] bg-white/[0.025] text-white/85 hover:border-violet-400/45 hover:bg-white/[0.065] hover:text-white hover:shadow-[0_10px_24px_rgba(6,3,18,0.5),inset_0_1px_0_rgba(255,255,255,0.14)]'
                }`}
              >
                {count > 0 && (
                  <span
                    className={`absolute right-2 top-2 font-mono text-[9.5px] font-semibold tabular-nums leading-none ${
                      isActive
                        ? 'text-[#FDE68A]'
                        : 'text-white/40 group-hover:text-[#FDBA74]'
                    }`}
                    aria-hidden="true"
                  >
                    {count}
                  </span>
                )}

                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${
                    isActive
                      ? 'bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                      : 'neu-band-inset-sm'
                  }`}
                >
                  <TechLogo name={tech.name} size={23} />
                </span>

                <span className="mt-2 text-[11px] font-semibold leading-tight tracking-[-0.01em] line-clamp-1">
                  {tech.name}
                </span>
              </motion.button>
            </Tooltip>
          );
        })}
      </div>

      {/* Smooth Animated Detail Drawer on Selection */}
      <AnimatePresence initial={false}>
        {selectedDetail && (
          <motion.div
            key={selectedDetail.name}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0B071C]/65 px-4 py-3 text-sm backdrop-blur-md">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-white">
                <TechLogo name={selectedDetail.name} size={18} />
                <span className="font-display font-bold" style={{ color: selectedDetail.color }}>
                  {selectedDetail.name}
                </span>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="type-meta text-white/75">
                  {selectedDetail.experience}
                </span>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="type-meta text-emerald-300">
                  {matchingCount} {matchingCount === 1 ? 'project' : 'projects'}
                </span>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="text-white/80 text-xs sm:text-sm">{selectedDetail.usage}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTick();
                  onSelectTech(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FBBF24] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
