import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  CalendarCheck,
  UserCheck,
  Settings,
  Sparkles,
  Command,
} from 'lucide-react';
import { OrgSwitcher } from './OrgSwitcher';
import { cn } from '../../lib/utils';

interface NavSection {
  title: string;
  items: {
    to: string;
    label: string;
    icon: React.ElementType;
    badge?: string;
  }[];
}

const navSections: NavSection[] = [
  {
    title: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/jobs', label: 'Jobs', icon: Briefcase },
      { to: '/applications', label: 'Candidates', icon: Users },
      { to: '/interviews', label: 'Interviews', icon: CalendarCheck },
    ],
  },
  {
    title: 'Management',
    items: [
      { to: '/interviewers', label: 'Interviewers', icon: UserCheck },
      { to: '/organization', label: 'Settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  onMobileClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onMobileClose }) => {
  return (
    <aside className="w-56 bg-sidebar border-r border-sidebar-border flex flex-col justify-between h-full select-none shrink-0">
      <div className="p-3 space-y-3">
        {/* Workspace Switcher */}
        <div className="pb-1 border-b border-sidebar-border">
          <OrgSwitcher />
        </div>

        {/* Quick Search Button (Linear Command style) */}
        <button
          type="button"
          onClick={() => {
            // Focus global search or show quick dialog
            const searchInput = document.getElementById('global-search-input');
            if (searchInput) searchInput.focus();
          }}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[12.5px] text-muted-foreground bg-muted/40 hover:bg-muted/80 hover:text-foreground border border-border/40 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Command className="w-3.5 h-3.5" />
            <span>Search or jump to...</span>
          </span>
          <kbd className="text-[10px] bg-background border border-border px-1.5 py-0.2 rounded text-muted-foreground font-mono">
            ⌘K
          </kbd>
        </button>

        {/* Nav Sections */}
        <nav className="space-y-4 pt-1">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-0.5">
              <div className="px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
                {section.title}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onMobileClose}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between px-2.5 py-1.5 rounded-md text-[13px] font-normal transition-colors group',
                          isActive
                            ? 'bg-secondary text-foreground font-medium shadow-subtle'
                            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                        )
                      }
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-[15px] h-[15px] shrink-0 text-muted-foreground group-hover:text-foreground group-[.font-medium]:text-foreground transition-colors" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer: AI Status Indicator & Linear Style Status */}
      <div className="p-3 border-t border-sidebar-border space-y-2">
        <div className="px-2.5 py-2 rounded-md bg-muted/30 border border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#5E6AD2] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#5E6AD2]"></span>
            </span>
            <div className="truncate">
              <div className="text-[11.5px] font-medium text-foreground leading-none">
                AI Recruiter Active
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5 truncate">
                Autonomous screening
              </div>
            </div>
          </div>
          <Sparkles className="w-3.5 h-3.5 text-[#5E6AD2] shrink-0" />
        </div>
      </div>
    </aside>
  );
};
