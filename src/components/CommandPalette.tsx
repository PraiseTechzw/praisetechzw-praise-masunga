import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, CornerDownLeft, X } from 'lucide-react';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  shortcut?: string;
  keywords?: string;
  icon?: React.ReactNode;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  placeholder?: string;
  theme?: 'dark' | 'light';
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  items,
  placeholder = 'Type a command or search…',
  theme = 'dark',
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint ?? '').toLowerCase().includes(q) ||
        (item.keywords ?? '').toLowerCase().includes(q)
    );
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    for (const item of filtered) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
        return;
      }
      if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        const chosen = filtered[activeIndex];
        onClose();
        chosen.onSelect();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIndex, onClose]);

  const isLight = theme === 'light';
  let flatCounter = -1;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            role="dialog"
            aria-modal="true"
            aria-label="Command Palette"
            className={`relative z-10 w-full max-w-[580px] overflow-hidden rounded-2xl border shadow-2xl ${
              isLight
                ? 'bg-[#F8F7FC] border-[#110D2B]/12 text-[#110D2B]'
                : 'bg-[#151226] border-white/[0.12] text-white'
            }`}
          >
            <div
              className={`flex items-center gap-3 border-b px-4 py-3.5 ${
                isLight ? 'border-[#110D2B]/10' : 'border-white/[0.08]'
              }`}
            >
              <Search
                className={`h-4 w-4 shrink-0 ${isLight ? 'text-[#5D5978]' : 'text-white/45'}`}
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className={`w-full bg-transparent text-sm outline-none ${
                  isLight
                    ? 'text-[#110D2B] placeholder:text-[#5D5978]/70'
                    : 'text-white placeholder:text-white/40'
                }`}
              />
              <kbd
                className={`hidden sm:inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                  isLight
                    ? 'bg-[#E7E5F2] text-[#3C385A]'
                    : 'bg-white/[0.08] text-white/60'
                }`}
              >
                ESC
              </kbd>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className={`rounded-lg p-1 ${
                  isLight
                    ? 'text-[#5D5978] hover:bg-black/5'
                    : 'text-white/50 hover:bg-white/10 hover:text-white'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[58vh] overflow-y-auto py-2">
              {filtered.length === 0 ? (
                <div
                  className={`px-4 py-10 text-center text-sm ${
                    isLight ? 'text-[#5D5978]' : 'text-white/45'
                  }`}
                >
                  No matching commands for “{query}”
                </div>
              ) : (
                grouped.map(([group, groupItems]) => (
                  <div key={group} className="mb-1.5">
                    <p
                      className={`px-4 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${
                        isLight ? 'text-[#5D5978]' : 'text-white/40'
                      }`}
                    >
                      {group}
                    </p>
                    <div className="px-2 space-y-0.5">
                      {groupItems.map((item) => {
                        flatCounter += 1;
                        const idx = flatCounter;
                        const active = idx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => {
                              onClose();
                              item.onSelect();
                            }}
                            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                              active
                                ? isLight
                                  ? 'bg-[#5B21B6] text-white'
                                  : 'bg-violet-600/90 text-white'
                                : isLight
                                  ? 'text-[#110D2B] hover:bg-black/[0.04]'
                                  : 'text-white/85 hover:bg-white/[0.06]'
                            }`}
                          >
                            {item.icon && (
                              <span
                                className={`shrink-0 ${
                                  active
                                    ? 'text-white'
                                    : isLight
                                      ? 'text-[#5B21B6]'
                                      : 'text-violet-300'
                                }`}
                              >
                                {item.icon}
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs sm:text-[13px] font-semibold">
                                {item.label}
                              </p>
                              {item.hint && (
                                <p
                                  className={`truncate text-[11px] ${
                                    active
                                      ? 'text-white/80'
                                      : isLight
                                        ? 'text-[#5D5978]'
                                        : 'text-white/45'
                                  }`}
                                >
                                  {item.hint}
                                </p>
                              )}
                            </div>
                            {item.shortcut && (
                              <kbd
                                className={`hidden sm:inline-flex rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                                  active
                                    ? 'bg-white/20 text-white'
                                    : isLight
                                      ? 'bg-[#E7E5F2] text-[#3C385A]'
                                      : 'bg-white/[0.08] text-white/55'
                                }`}
                              >
                                {item.shortcut}
                              </kbd>
                            )}
                            {active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 opacity-80" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div
              className={`flex items-center justify-between border-t px-4 py-2 text-[10px] font-mono ${
                isLight
                  ? 'border-[#110D2B]/10 text-[#5D5978] bg-[#F1F0F8]'
                  : 'border-white/[0.07] text-white/40 bg-[#100E1E]'
              }`}
            >
              <span>↑↓ Navigate • ↵ Run • Esc Close</span>
              <span>⌘K / Ctrl+K</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
