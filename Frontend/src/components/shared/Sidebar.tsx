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
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      <div className={cn('space-y-4', collapsed ? 'p-2' : 'p-3')}>
        {/* Workspace Switcher & Collapse Toggle */}
        <div
          className={cn(
            'pb-2 border-b border-sidebar-border',
            collapsed
              ? 'flex justify-center'
              : 'flex items-center justify-between gap-2'
          )}
        >
          <div className={cn('min-w-0', collapsed ? 'w-full flex justify-center' : 'flex-1')}>
            <OrgSwitcher isCollapsed={collapsed} />
          </div>
          {!isMobile && !collapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Close sidebar (⌘B)"
              aria-label="Close sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Nav Sections */}
        <nav className="space-y-4 pt-1">
          {sectionsToRender.map((section, idx) => (
            <div key={section.title} className="space-y-1">
              {collapsed ? (
                idx > 0 && <div className="h-px bg-sidebar-border my-2 mx-1" />
              ) : (
                <div className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {section.title}
                </div>
              )}
              <div className="space-y-1">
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
                          'rounded-lg transition-all group relative flex items-center',
                          collapsed
                            ? 'w-10 h-10 mx-auto justify-center'
                            : 'justify-between px-3 py-2 text-sm font-normal',
                          isActive
                            ? 'bg-primary/10 text-primary font-medium border-l-2 border-primary shadow-subtle'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <div
                            className={cn(
                              'flex items-center gap-3 min-w-0',
                              collapsed && 'justify-center'
                            )}
                          >
                            <Icon
                              className={cn(
                                'shrink-0 transition-colors',
                                collapsed ? 'w-5 h-5' : 'w-4 h-4',
                                isActive
                                  ? 'text-primary'
                                  : 'text-muted-foreground group-hover:text-foreground'
                              )}
                            />
                            {!collapsed && <span className="truncate">{item.label}</span>}
                          </div>

                          {/* Badge indicator */}
                          {item.badge && (
                            collapsed ? (
                              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />
                            ) : (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-muted font-medium text-foreground">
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
            <div className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 text-primary">
              <span className="animate-ping absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-primary opacity-75" />
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-primary" />
              <UsersRoundCollaboration className="w-5 h-5" />
            </div>
          </div>
        ) : (
          <div className="px-3 py-2.5 rounded-lg bg-card border border-border shadow-subtle flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
              </span>
              <div className="truncate">
                <div className="text-xs font-semibold text-foreground leading-none">
                  AI Recruiter Active
                </div>
                <div className="text-xs text-muted-foreground mt-1 truncate">
                  Autonomous screening
                </div>
              </div>
            </div>
            <UsersRoundCollaboration className="w-4 h-4 text-primary shrink-0" />
          </div>
        )}
      </div>
    </aside>
  );
};
