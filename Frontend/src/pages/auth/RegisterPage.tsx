import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import { useOrgStore } from '../../store/orgStore';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Mail, Lock, User, Building2, ArrowRight } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const setCurrentOrg = useOrgStore((state) => state.setCurrentOrg);

  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await authApi.registerWithOrg({
        name,
        orgName,
        email,
        password,
      });

      if (res.data) {
        setAuth(res.data.user, res.data.token);
        const orgData = res.data.organization || res.data.org;
        if (orgData) {
          setCurrentOrg(orgData);
        }
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-foreground">Create your workspace</h2>
        <p className="text-xs text-muted-foreground">
          Set up your recruiter account and company organization
        </p>
      </div>

      {error && (
        <div className="p-2.5 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-xs font-medium block mb-1 text-foreground">Full Name</label>
          <div className="relative">
            <User className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
            <Input
              placeholder="Sarah Connor"
              className="pl-8 text-xs h-8"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium block mb-1 text-foreground">Company / Organization</label>
          <div className="relative">
            <Building2 className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
            <Input
              placeholder="Acme Recruiting Inc."
              className="pl-8 text-xs h-8"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium block mb-1 text-foreground">Work Email</label>
          <div className="relative">
            <Mail className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
            <Input
              type="email"
              placeholder="sarah@acme.com"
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
          {loading ? 'Creating workspace...' : 'Get Started'}
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </form>

      <div className="text-center text-xs text-muted-foreground pt-4 border-t border-border/60">
        Already have an account?{' '}
        <Link to="/login" className="text-primary font-medium hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
};
