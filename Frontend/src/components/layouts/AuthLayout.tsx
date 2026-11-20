import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { Bot, Sun, Moon } from 'lucide-react';
import { Button } from '../ui/button';

export const AuthLayout: React.FC = () => {
  const { isAuthenticated } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background select-none relative">
      {/* Top right theme toggle */}
      <div className="absolute top-4 right-4">
        <Button
          variant="ghost"
          size="iconSm"
          onClick={toggleTheme}
          className="text-muted-foreground hover:text-foreground"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </Button>
      </div>

      <div className="w-full max-w-sm space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-primary text-primary-foreground shadow-subtle mb-1">
            <Bot className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            RecruitAI
          </h1>
          <p className="text-xs text-muted-foreground">
            Autonomous talent acquisition and scheduling platform
          </p>
        </div>

        {/* Card Form Container */}
        <div className="bg-card border border-border rounded-lg p-5 sm:p-6 shadow-subtle">
          <Outlet />
        </div>

        {/* Footer info */}
        <p className="text-center text-[11px] text-muted-foreground/70">
          Protected by enterprise-grade security & calendar encryption
        </p>
      </div>
    </div>
  );
};
