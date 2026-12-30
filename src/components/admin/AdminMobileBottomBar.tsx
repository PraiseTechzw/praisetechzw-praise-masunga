import React from 'react';
import { BarChart3, FolderKanban, Inbox, Github, Search } from 'lucide-react';

export type MobileAdminTab = 'overview' | 'workspace' | 'briefs' | 'github';

interface AdminMobileBottomBarProps {
  activeTab: string;
  unreadBriefs?: number;
  onSelectTab: (tab: MobileAdminTab) => void;
  onOpenPalette: () => void;
}

export const AdminMobileBottomBar: React.FC<AdminMobileBottomBarProps> = ({
  activeTab,
  unreadBriefs = 0,
  onSelectTab,
  onOpenPalette,
}) => {
  const items: Array<{
    id: MobileAdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Home', icon: BarChart3 },
    { id: 'workspace', label: 'Project OS', icon: FolderKanban },
    { id: 'briefs', label: 'Briefs', icon: Inbox, badge: unreadBriefs },
    { id: 'github', label: 'GitHub', icon: Github },
  ];

  return (
    <nav
      aria-label="Mobile admin navigation"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-white/[0.09] bg-[#0F0E17]/92 backdrop-blur-2xl px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5"
    >
      <div className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition-colors ${
                active ? 'text-white bg-violet-600/25' : 'text-white/55 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-violet-300' : ''}`} />
              <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
              {Boolean(item.badge && item.badge > 0) && (
                <span className="absolute right-3 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenPalette}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-amber-200 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <Search className="h-4 w-4" />
          <span className="text-[10px] font-semibold tracking-tight">Jump</span>
        </button>
      </div>
    </nav>
  );
};
