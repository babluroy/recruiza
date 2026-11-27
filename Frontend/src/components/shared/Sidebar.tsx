import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  CalendarCheck,
  UserCheck,
  Settings,
  PanelLeftClose,
  User,
} from 'lucide-react';
import { UsersRoundCollaboration } from '../icons/UsersRoundCollaboration';
import { OrgSwitcher } from './OrgSwitcher';
import { cn } from '../../lib/utils';
import { useSidebarStore } from '../../store/sidebarStore';
import { useOrgStore } from '../../store/orgStore';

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
  isMobile?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ onMobileClose, isMobile = false }) => {
  const { isCollapsed, toggleSidebar } = useSidebarStore();
  const { currentOrg } = useOrgStore();
  const collapsed = isMobile ? false : isCollapsed;

  const isInterviewer = currentOrg?.role === 'member';

  const sectionsToRender: NavSection[] = isInterviewer
    ? [
        {
          title: 'Interviews',
          items: [
            { to: '/interviews', label: 'My Interviews', icon: CalendarCheck },
          ],
        },
        {
          title: 'Account',
          items: [
            { to: '/profile', label: 'Profile', icon: User },
          ],
        },
      ]
    : navSections;

  return (
    <aside
      className={cn(
        'bg-sidebar border-r border-sidebar-border flex flex-col justify-between h-full select-none shrink-0 transition-all duration-200 ease-in-out',
        collapsed ? 'w-16' : 'w-56'
      )}
    >
      <div className={cn('space-y-3', collapsed ? 'p-2' : 'p-3')}>
        {/* Workspace Switcher & Collapse Toggle */}
        <div
          className={cn(
            'pb-1.5 border-b border-sidebar-border',
            collapsed
              ? 'flex justify-center'
              : 'flex items-center justify-between gap-1.5'
          )}
        >
          <div className={cn('min-w-0', collapsed ? 'w-full flex justify-center' : 'flex-1')}>
            <OrgSwitcher isCollapsed={collapsed} />
          </div>
          {!isMobile && !collapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
              title="Close sidebar (⌘B)"
              aria-label="Close sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Nav Sections */}
        <nav className="space-y-3 pt-1">
          {sectionsToRender.map((section, idx) => (
            <div key={section.title} className="space-y-0.5">
              {collapsed ? (
                idx > 0 && <div className="h-px bg-sidebar-border/80 my-2 mx-1" />
              ) : (
                <div className="px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onMobileClose}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'rounded-md transition-colors group relative flex items-center',
                          collapsed
                            ? 'w-10 h-10 mx-auto justify-center'
                            : 'justify-between px-2.5 py-1.5 text-[13px] font-normal',
                          isActive
                            ? 'bg-secondary text-foreground font-medium shadow-subtle'
                            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <div
                            className={cn(
                              'flex items-center gap-2.5 min-w-0',
                              collapsed && 'justify-center'
                            )}
                          >
                            <Icon
                              className={cn(
                                'shrink-0 transition-colors',
                                collapsed ? 'w-4 h-4' : 'w-[15px] h-[15px]',
                                isActive
                                  ? 'text-foreground'
                                  : 'text-muted-foreground group-hover:text-foreground'
                              )}
                            />
                            {!collapsed && <span className="truncate">{item.label}</span>}
                          </div>

                          {/* Badge indicator */}
                          {item.badge && (
                            collapsed ? (
                              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-primary" />
                            ) : (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                                {item.badge}
                              </span>
                            )
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer: AI Status Indicator */}
      <div className={cn('border-t border-sidebar-border', collapsed ? 'p-2' : 'p-3')}>
        {collapsed ? (
          <div
            className="flex items-center justify-center py-1 cursor-default"
            title="AI Recruiter Active - Autonomous screening"
          >
            <div className="relative flex items-center justify-center w-9 h-9 rounded-md bg-muted/40 border border-border/50 text-[#5E6AD2]">
              <span className="animate-ping absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#5E6AD2] opacity-75" />
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#5E6AD2]" />
              <UsersRoundCollaboration className="w-4 h-4" />
            </div>
          </div>
        ) : (
          <div className="px-2.5 py-2 rounded-md bg-muted/30 border border-border/50 flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#5E6AD2] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#5E6AD2]" />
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
            <UsersRoundCollaboration className="w-3.5 h-3.5 text-[#5E6AD2] shrink-0" />
          </div>
        )}
      </div>
    </aside>
  );
};
