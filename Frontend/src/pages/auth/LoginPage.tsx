import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import { useOrgStore } from '../../store/orgStore';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Mail, Lock, ArrowRight, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const setCurrentOrg = useOrgStore((state) => state.setCurrentOrg);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Magic link state
  const [magicModalOpen, setMagicModalOpen] = useState(false);
  const [magicEmail, setMagicEmail] = useState('');
  const [magicSent, setMagicSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await authApi.login({ email, password });
      if (res.data) {
        setAuth(res.data.user, res.data.token);
        if (res.data.organization) {
          setCurrentOrg(res.data.organization);
        }
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'outlook') => {
    try {
      const res =
        provider === 'google'
          ? await authApi.getGoogleAuthUrl()
          : await authApi.getOutlookAuthUrl();
      if (res.data?.url) {
        window.location.href = res.data.url;
      }
    } catch (err: any) {
      setError(`Failed to initiate ${provider} login: ${err.message}`);
    }
  };

  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!magicEmail) return;
    try {
      await authApi.sendMagicLink(magicEmail);
      setMagicSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send magic link');
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-foreground">Sign in to your account</h2>
        <p className="text-xs text-muted-foreground">
          Continue with your work email or single sign-on
        </p>
      </div>

      {error && (
        <div className="p-2.5 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-xs font-medium block mb-1 text-foreground">Work Email</label>
          <div className="relative">
            <Mail className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
            <Input
              type="email"
              placeholder="recruiter@company.com"
              className="pl-8 text-xs h-8"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium block mb-1 text-foreground">Password</label>
          <div className="relative">
            <Lock className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
            <Input
              type="password"
              placeholder="••••••••"
              className="pl-8 text-xs h-8"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <Button type="submit" size="sm" className="w-full gap-1.5 text-xs mt-1" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </form>

      <div className="relative my-3">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border"></div>
        </div>
        <div className="relative flex justify-center text-[10px] uppercase tracking-wider">
          <span className="bg-card px-2 text-muted-foreground font-medium">Or continue with</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs flex items-center justify-center gap-1.5 h-8 font-normal"
          onClick={() => handleOAuth('google')}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Google</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs flex items-center justify-center gap-1.5 h-8 font-normal"
          onClick={() => handleOAuth('outlook')}
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
            <path fill="#f25022" d="M1 1h10v10H1z" />
            <path fill="#00a4ef" d="M1 13h10v10H1z" />
            <path fill="#7fba00" d="M13 1h10v10H13z" />
            <path fill="#ffb900" d="M13 13h10v10H13z" />
          </svg>
          <span>Outlook</span>
        </Button>
      </div>

      <div className="text-center pt-1">
        <button
          type="button"
          onClick={() => setMagicModalOpen(true)}
          className="text-xs text-primary hover:underline flex items-center justify-center gap-1 mx-auto"
        >
          <Sparkles className="w-3 h-3 text-[#5E6AD2]" />
          <span>Passwordless magic link</span>
        </button>
      </div>

      <div className="text-center text-xs text-muted-foreground pt-1 border-t border-border/60">
        Don't have an account?{' '}
        <Link to="/register" className="text-primary font-medium hover:underline">
          Create organization
        </Link>
      </div>

      {/* Magic Link Modal */}
      <Dialog open={magicModalOpen} onOpenChange={setMagicModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Magic Link</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Sign in instantly without a password via your work inbox.
            </p>
          </DialogHeader>
          {magicSent ? (
            <div className="py-4 text-center space-y-2">
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Magic link sent!
              </p>
              <p className="text-xs text-muted-foreground">
                Check your inbox at <span className="font-semibold text-foreground">{magicEmail}</span>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSendMagicLink} className="space-y-3.5 pt-1">
              <div>
                <label className="text-xs font-medium block mb-1 text-foreground">Your Email Address</label>
                <Input
                  type="email"
                  placeholder="name@company.com"
                  value={magicEmail}
                  onChange={(e) => setMagicEmail(e.target.value)}
                  required
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMagicModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm">Send Magic Link</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
