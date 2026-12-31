import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CornerDownLeft,
  Download,
  FileText,
  Flag,
  FolderKanban,
  Github,
  Globe,
  Inbox,
  Layers,
  LayoutGrid,
  ListTodo,
  Megaphone,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Settings2,
} from 'lucide-react';
import {
  WorkspaceProject,
  WorkspaceSprint,
  WorkspaceTask,
} from '../../lib/workspaceData';

export interface CommandActionItem {
  id: string;
  group: 'Actions' | 'Navigation' | 'Projects' | 'Sprints' | 'Tasks';
  label: string;
  sublabel?: string;
  shortcut?: string;
  Icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

interface AdminCommandPaletteProps {
  open: boolean;
  onClose: () => void;
  projects: WorkspaceProject[];
  tasks: WorkspaceTask[];
  sprints: WorkspaceSprint[];
  onNavigateTab: (tab: string) => void;
  onSelectProject: (project: WorkspaceProject) => void;
  onSelectTask: (task: WorkspaceTask) => void;
  onQuickAction: (action: 'new_project' | 'new_workspace_project' | 'refresh_github' | 'export_csv' | 'open_changelog' | 'open_portfolio') => void;
}

export const AdminCommandPalette: React.FC<AdminCommandPaletteProps> = ({
  open,
  onClose,
  projects,
  tasks,
  sprints,
  onNavigateTab,
  onSelectProject,
  onSelectTask,
  onQuickAction,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const allItems = useMemo<CommandActionItem[]>(() => {
    const actions: CommandActionItem[] = [
      { id: 'act-new-ws', group: 'Actions', label: 'New Workspace Project / Idea', sublabel: 'Add to Project OS', shortcut: 'N', Icon: Plus, onSelect: () => onQuickAction('new_workspace_project') },
      { id: 'act-new-port', group: 'Actions', label: 'Publish Project to Portfolio', sublabel: 'Create cloud project card', Icon: Layers, onSelect: () => onQuickAction('new_project') },
      { id: 'act-sync-gh', group: 'Actions', label: 'Sync GitHub Repositories', sublabel: 'Refresh via server proxy', shortcut: 'R', Icon: RefreshCw, onSelect: () => onQuickAction('refresh_github') },
      { id: 'act-export', group: 'Actions', label: 'Export Workspace CSV', sublabel: 'Download projects & tasks', Icon: Download, onSelect: () => onQuickAction('export_csv') },
      { id: 'act-chg', group: 'Actions', label: 'Preview Public Changelog', sublabel: 'Open build-in-public log', Icon: Megaphone, onSelect: () => onQuickAction('open_changelog') },
      { id: 'act-site', group: 'Actions', label: 'Return to Public Portfolio', sublabel: 'Exit admin dashboard', Icon: Globe, onSelect: () => onQuickAction('open_portfolio') },
    ];

    const nav: CommandActionItem[] = [
      { id: 'nav-overview', group: 'Navigation', label: 'Overview', sublabel: 'Executive metrics & health', Icon: LayoutGrid, onSelect: () => onNavigateTab('overview') },
      { id: 'nav-workspace', group: 'Navigation', label: 'Workspace (Project OS)', sublabel: 'Kanban, sprints, tasks, repo audit', Icon: FolderKanban, onSelect: () => onNavigateTab('workspace') },
      { id: 'nav-traffic', group: 'Navigation', label: 'Traffic Analytics', sublabel: 'Countries, phones, referrers', Icon: BarChart3, onSelect: () => onNavigateTab('traffic') },
      { id: 'nav-briefs', group: 'Navigation', label: 'Client Briefs', sublabel: 'Incoming project inquiries', Icon: Inbox, onSelect: () => onNavigateTab('briefs') },
      { id: 'nav-feedback', group: 'Navigation', label: 'User Feedback', sublabel: 'Reviews & bug reports', Icon: MessageSquare, onSelect: () => onNavigateTab('feedback') },
      { id: 'nav-portfolio', group: 'Navigation', label: 'Portfolio CMS', sublabel: 'Manage cloud project cards', Icon: Layers, onSelect: () => onNavigateTab('portfolio') },
      { id: 'nav-cv', group: 'Navigation', label: 'CV & PDF Manager', sublabel: 'Upload & configure CV', Icon: FileText, onSelect: () => onNavigateTab('cv') },
      { id: 'nav-github', group: 'Navigation', label: 'GitHub Studio', sublabel: 'Repo stats & releases', Icon: Github, onSelect: () => onNavigateTab('github') },
      { id: 'nav-seo', group: 'Navigation', label: 'Settings & SEO', sublabel: 'Site metadata & availability', Icon: Settings2, onSelect: () => onNavigateTab('seo') },
      { id: 'nav-activity', group: 'Navigation', label: 'Activity Log', sublabel: 'Recent studio events', Icon: Activity, onSelect: () => onNavigateTab('activity') },
    ];

    const projItems: CommandActionItem[] = projects.slice(0, 25).map((p) => ({
      id: `proj-${p.id}`,
      group: 'Projects',
      label: p.title,
      sublabel: `${p.stage} · ${p.visibility}${p.releaseTag ? ` · ${p.releaseTag}` : ''}`,
      Icon: FolderKanban,
      onSelect: () => onSelectProject(p),
    }));

    const sprintItems: CommandActionItem[] = sprints.slice(0, 10).map((s) => ({
      id: `spr-${s.id}`,
      group: 'Sprints',
      label: s.name,
      sublabel: `${s.status}${s.targetReleaseTag ? ` · ${s.targetReleaseTag}` : ''}`,
      Icon: Flag,
      onSelect: () => onNavigateTab('workspace'),
    }));

    const taskItems: CommandActionItem[] = tasks.slice(0, 25).map((t) => ({
      id: `tsk-${t.id}`,
      group: 'Tasks',
      label: t.title,
      sublabel: `${t.status.replace('_', ' ')} · ${t.priority}`,
      Icon: ListTodo,
      onSelect: () => onSelectTask(t),
    }));

    return [...actions, ...nav, ...projItems, ...sprintItems, ...taskItems];
  }, [projects, tasks, sprints, onNavigateTab, onSelectProject, onSelectTask, onQuickAction]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 18);
    return allItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          (item.sublabel ?? '').toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  const groups = useMemo(() => {
    const map = new Map<string, Array<{ item: CommandActionItem; index: number }>>();
    filtered.forEach((item, index) => {
      const arr = map.get(item.group) ?? [];
      arr.push({ item, index });
      map.set(item.group, arr);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center pt-[10vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Global command palette"
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-[24px] border border-white/[0.1] bg-[#14151E] shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3.5">
              <Search className="h-4 w-4 text-white/45 shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a project, task, sprint, tab, or action..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
              />
              <kbd className="hidden sm:inline-block rounded-md bg-white/[0.08] px-1.5 py-0.5 font-mono text-[10px] text-white/55">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-3">
              {groups.length === 0 ? (
                <p className="py-10 text-center text-xs text-white/40">
                  No matches for &ldquo;{query}&rdquo;
                </p>
              ) : (
                groups.map(([groupName, entries]) => (
                  <div key={groupName} className="space-y-1">
                    <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-white/35">
                      {groupName}
                    </p>
                    {entries.map(({ item, index }) => {
                      const active = index === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => {
                            item.onSelect();
                            onClose();
                          }}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                            active
                              ? 'bg-[#4F6BFF]/22 text-white'
                              : 'text-white/75 hover:bg-white/[0.05]'
                          }`}
                        >
                          <item.Icon
                            className={`h-4 w-4 shrink-0 ${active ? 'text-blue-300' : 'text-white/45'}`}
                            aria-hidden="true"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold truncate">{item.label}</p>
                            {item.sublabel && (
                              <p className="text-[10px] text-white/45 truncate">{item.sublabel}</p>
                            )}
                          </div>
                          {item.shortcut && (
                            <kbd className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[9px] text-white/60">
                              {item.shortcut}
                            </kbd>
                          )}
                          {active && (
                            <CornerDownLeft className="h-3 w-3 text-blue-300 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-2 text-[10px] text-white/40 font-mono">
              <span>↑↓ navigate · Enter select</span>
              <span>⌘K / Ctrl+K anytime</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
