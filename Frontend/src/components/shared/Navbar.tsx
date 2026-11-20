import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import {
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  Search,
  Bell,
  Sparkles,
  User,
  ChevronDown,
  Building2,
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
      <header className="h-12 border-b border-border bg-card/80 backdrop-blur px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 select-none">
        {/* Left: Mobile Toggle + Breadcrumb */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Open navigation"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 text-[13px]">
            <span className="text-muted-foreground/80 hidden sm:inline">Workspace</span>
            <span className="text-muted-foreground/40 hidden sm:inline">/</span>
            <span className="font-medium text-foreground">{currentTitle}</span>
          </div>
        </div>

        {/* Center: Search input */}
        <div className="hidden lg:flex items-center flex-1 max-w-sm mx-6">
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
            <input
              id="global-search-input"
              type="text"
              placeholder="Search jobs, candidates, interviews..."
              className="w-full h-8 pl-8 pr-12 rounded-md bg-secondary/60 hover:bg-secondary focus:bg-card border border-border/60 focus:border-ring text-xs text-foreground placeholder:text-muted-foreground/60 transition-colors focus:outline-none"
            />
            <kbd className="absolute right-2 top-2 text-[10px] text-muted-foreground font-mono bg-background border border-border px-1 rounded pointer-events-none">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right: Theme Toggle, User Profile & Logout */}
        <div className="flex items-center gap-1.5">
          {/* Dark Mode Toggle */}
          <Button
            variant="ghost"
            size="iconSm"
            onClick={toggleTheme}
            className="text-muted-foreground hover:text-foreground"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </Button>

          <div className="h-4 w-px bg-border mx-1"></div>

          {/* User Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors group cursor-pointer"
              title="Account & profile settings"
            >
              <div className="w-6 h-6 rounded-full bg-secondary border border-border flex items-center justify-center text-[11px] font-semibold text-foreground shrink-0">
                {user?.name
                  ? user.name.charAt(0).toUpperCase()
                  : user?.email
                  ? user.email.charAt(0).toUpperCase()
                  : 'U'}
              </div>
              <div className="hidden sm:flex flex-col text-left max-w-[130px]">
                <span className="font-medium text-foreground truncate text-[12px] leading-tight">
                  {user?.name || user?.email?.split('@')[0]}
                </span>
                <span className="text-[10px] text-muted-foreground truncate leading-tight">
                  {user?.email}
                </span>
              </div>
              <ChevronDown
                className={`w-3 h-3 text-muted-foreground/60 transition-transform ${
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
                <div className="absolute right-0 top-full mt-1.5 w-56 bg-popover border border-border rounded-lg shadow-popover z-50 py-1 text-xs animate-in fade-in-50 zoom-in-95">
                  {/* User info header */}
                  <div className="px-3 py-2 border-b border-border/60">
                    <span className="font-medium text-foreground block truncate text-xs">
                      {user?.name || 'Recruiter'}
                    </span>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      {user?.email}
                    </span>
                    {user?.role && (
                      <span className="inline-block mt-1 text-[10px] capitalize px-1.5 py-0.2 rounded bg-secondary text-secondary-foreground border border-border/60">
                        {user.role}
                      </span>
                    )}
                  </div>

                  {/* Dropdown Items */}
                  <div className="py-1">
                    <Link
                      to="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                    >
                      <User className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      to="/organization"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                    >
                      <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>Organization Settings</span>
                    </Link>
                  </div>

                  {/* Logout section */}
                  <div className="pt-1 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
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
            <Sidebar onMobileClose={() => setMobileOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
};
