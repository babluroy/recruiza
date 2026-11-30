import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useSidebarStore } from '../../store/sidebarStore';
import {
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  Bell,
  User,
  ChevronDown,
  Building2,
  PanelLeftOpen,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Sidebar } from './Sidebar';

const routeTitles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/jobs': 'Job Postings',
  '/jobs/create': 'Create Job Posting',
  '/applications': 'Candidates & ATS Pipeline',
  '/interviews': 'Interviews & Schedules',
  '/interviewers': 'Interviewer Pool',
  '/organization': 'Settings',
  '/profile': 'My Profile',
};

export const Navbar: React.FC = () => {
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const { isCollapsed, toggleSidebar } = useSidebarStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const getTitle = () => {
    if (routeTitles[location.pathname]) return routeTitles[location.pathname];
    if (location.pathname.startsWith('/jobs/') && location.pathname.endsWith('/edit')) {
      return 'Edit Job Posting';
    }
    if (location.pathname.startsWith('/jobs/') && location.pathname !== '/jobs/create') {
      return 'Job Details';
    }
    return 'Recruiter';
  };

  const currentTitle = getTitle();

  return (
    <>
      <header className="h-14 border-b border-border bg-card/80 backdrop-blur px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 select-none">
        {/* Left: Mobile Toggle + (Desktop Open Button when collapsed) + Breadcrumb */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          {isCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden md:flex p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Open sidebar (⌘B)"
              aria-label="Open sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <span className="text-muted-foreground/80 hidden sm:inline">Workspace</span>
            <span className="text-muted-foreground/40 hidden sm:inline">/</span>
            <span className="font-semibold text-foreground tracking-tight">{currentTitle}</span>
          </div>
        </div>

        {/* Right: Theme Toggle, User Profile & Logout */}
        <div className="flex items-center gap-2">
          {/* Dark Mode Toggle */}
          <Button
            variant="ghost"
            size="iconSm"
            onClick={toggleTheme}
            className="text-muted-foreground hover:text-foreground"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>

          <div className="h-4 w-px bg-border mx-1"></div>

          {/* User Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Account & profile settings"
            >
              <div className="w-7 h-7 rounded-full bg-secondary border border-border flex items-center justify-center text-xs font-semibold text-foreground shrink-0 shadow-subtle">
                {user?.name
                  ? user.name.charAt(0).toUpperCase()
                  : user?.email
                  ? user.email.charAt(0).toUpperCase()
                  : 'U'}
              </div>
              <div className="hidden sm:flex flex-col text-left max-w-[140px]">
                <span className="font-medium text-foreground truncate text-xs leading-tight">
                  {user?.name || user?.email?.split('@')[0]}
                </span>
                <span className="text-xs text-muted-foreground truncate leading-tight">
                  {user?.email}
                </span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-muted-foreground/80 transition-transform ${
                  userDropdownOpen ? 'rotate-180 text-foreground' : ''
                }`}
              />
            </button>

            {userDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setUserDropdownOpen(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-60 bg-popover border border-border rounded-xl shadow-popover z-50 p-1.5 text-sm animate-in fade-in-50 zoom-in-95">
                  {/* User info header */}
                  <div className="px-3 py-2.5 border-b border-border/80">
                    <span className="font-semibold text-foreground block truncate text-sm">
                      {user?.name || 'Recruiter'}
                    </span>
                    <span className="text-xs text-muted-foreground block truncate mt-0.5">
                      {user?.email}
                    </span>
                    {user?.role && (
                      <span className="inline-block mt-1.5 text-xs font-medium capitalize px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border/60">
                        {user.role}
                      </span>
                    )}
                  </div>

                  {/* Dropdown Items */}
                  <div className="py-1">
                    <Link
                      to="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm text-foreground/80 hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                    >
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      to="/organization"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm text-foreground/80 hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                    >
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      <span>Organization Settings</span>
                    </Link>
                  </div>

                  {/* Logout section */}
                  <div className="pt-1 border-t border-border/80">
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 bg-sidebar h-full shadow-popover flex flex-col z-10">
            <div className="p-3 flex justify-end border-b border-sidebar-border">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <Sidebar onMobileClose={() => setMobileOpen(false)} isMobile={true} />
          </div>
        </div>
      )}
    </>
  );
};
