import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, Plus, Minus, X } from 'lucide-react';
import { TECHNOLOGIES, PROJECTS, TechItem } from '../data/portfolio';
import { TechLogo } from './TechLogo';
import { Tooltip } from './Tooltip';
import { playPop, playTick } from '../utils/sound';

interface TechDockProps {
  activeTech: string | null;
  onSelectTech: (techName: string | null) => void;
}

export const TechDock: React.FC<TechDockProps> = ({ activeTech, onSelectTech }) => {
  const [expanded, setExpanded] = useState(false);

  const visibleTech: TechItem[] = expanded
    ? TECHNOLOGIES
    : TECHNOLOGIES.filter((t) => t.group === 'Core');

  const selectedDetail = TECHNOLOGIES.find((t) => t.name === activeTech);
  const matchingCount = activeTech
    ? PROJECTS.filter((p) =>
        p.stack.some((s) => s.toLowerCase().includes(activeTech.toLowerCase()))
      ).length
    : 0;

  return (
    <div
      id="technologies"
      className="neu-band-raised mt-11 scroll-mt-24 rounded-[28px] border border-violet-400/22 px-5 sm:px-6 py-4 backdrop-blur-xl backdrop-saturate-150 shadow-[-6px_-6px_18px_rgba(98,78,178,0.18),10px_14px_34px_rgba(4,2,14,0.68),inset_0_1px_0_rgba(255,255,255,0.12)]"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left Title Block */}
        <div className="flex items-center gap-3 shrink-0 lg:pr-6 lg:border-r lg:border-white/12">
          <div className="neu-band-inset-sm flex h-10 w-10 items-center justify-center rounded-xl text-[#F97316]">
            <Layers className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          </div>
          <h3 className="font-display text-sm sm:text-base font-bold text-white whitespace-nowrap">
            Technologies I Work With
          </h3>
        </div>

        {/* Tactile Tech Buttons with Proper Brand Logos */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 flex-1 lg:justify-between">
          {visibleTech.map((tech) => {
            const isActive = activeTech === tech.name;
            return (
              <Tooltip
                key={tech.name}
                content={isActive ? `Clear ${tech.name} filter` : `Filter projects using ${tech.name}`}
                position="top"
              >
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                  onClick={() => {
                    playPop();
                    onSelectTech(isActive ? null : tech.name);
                  }}
                  className={`group flex flex-col items-center justify-center rounded-2xl px-3 py-2 min-w-[66px] transition-all ${
                    isActive
                      ? 'bg-gradient-to-br from-[#7C3AED]/90 to-[#4C1D95]/95 text-white shadow-[0_8px_20px_rgba(109,40,217,0.5),inset_0_1px_0_rgba(255,255,255,0.28)]'
                      : 'text-white/82 hover:bg-white/[0.04] hover:text-white'
                  }`}
                  aria-pressed={isActive}
                  aria-label={isActive ? `Clear ${tech.name} filter` : `Filter projects by ${tech.name}`}
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
                      isActive ? 'bg-white/10' : 'neu-band-inset-sm'
                    }`}
                  >
                    <TechLogo name={tech.name} size={22} />
                  </span>
                  <span className="mt-1.5 text-[11px] font-medium whitespace-nowrap">
                    {tech.name}
                  </span>
                </motion.button>
              </Tooltip>
            );
          })}

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              playTick();
              setExpanded((prev) => !prev);
            }}
            className="neu-band-raised-sm inline-flex h-10 items-center gap-1.5 rounded-full border border-white/12 px-4 text-xs font-semibold text-white hover:border-orange-400/50 hover:text-[#FB923C] whitespace-nowrap shrink-0"
          >
            {expanded ? (
              <>
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Less</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>More</span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Smooth Animated Detail Drawer */}
      <AnimatePresence initial={false}>
        {selectedDetail && (
          <motion.div
            key={selectedDetail.name}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5 text-sm">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-white">
                <TechLogo name={selectedDetail.name} size={18} />
                <span className="font-display font-bold" style={{ color: selectedDetail.color }}>
                  {selectedDetail.name}
                </span>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="font-mono text-xs text-white/75">
                  {selectedDetail.experience}
                </span>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="font-mono text-xs text-emerald-300 tabular-nums">
                  {matchingCount} {matchingCount === 1 ? 'project' : 'projects'}
                </span>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="text-white/75">{selectedDetail.usage}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTick();
                  onSelectTech(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FB923C] hover:underline whitespace-nowrap shrink-0"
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
