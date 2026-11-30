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
                <div className="px-3 py-1 text-[11px] font-medium tracking-normal text-muted-foreground">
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
                            ? 'bg-primary text-primary-foreground font-medium shadow-xs'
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
                                  ? 'text-primary-foreground'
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
            <div className="relative flex items-center justify-center w-9 h-9 rounded-md bg-secondary text-primary">
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary" />
              <UsersRoundCollaboration className="w-4 h-4" />
            </div>
          </div>
        ) : (
          <div className="px-3 py-2 rounded-md bg-secondary/70 border border-sidebar-border/60 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex rounded-full h-2 w-2 bg-primary shrink-0" />
              <div className="truncate">
                <div className="text-xs font-medium text-foreground leading-none">
                  AI Screening Active
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
                  Autonomous pipeline engine
                </div>
              </div>
            </div>
            <UsersRoundCollaboration className="w-3.5 h-3.5 text-primary shrink-0 ml-1" />
          </div>
        )}
      </div>
    </aside>
  );
};
