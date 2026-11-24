import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { orgApi } from '../../api/org.api';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';
import { useOrgStore } from '../../store/orgStore';
import { User } from '../../types';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

// Helper to safely decode JWT payload on the client without external dependencies
const decodeJwtPayload = (token: string): any => {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.warn('Failed to parse JWT payload', e);
    return null;
  }
};

export const OAuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setAuth = useAuthStore((state) => state.setAuth);
  const setOrganizations = useOrgStore((state) => state.setOrganizations);
  const setCurrentOrg = useOrgStore((state) => state.setCurrentOrg);

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const processOAuth = async () => {
      const token = searchParams.get('token');
      const provider = searchParams.get('provider') || 'Google';
      const error = searchParams.get('error') || searchParams.get('error_description');
      const email = searchParams.get('email');
      const userParam = searchParams.get('user');

      if (error) {
        if (!isMounted) return;
        setStatus('error');
        setErrorMessage(decodeURIComponent(error));
        setTimeout(() => {
          navigate(`/login?error=${encodeURIComponent(error)}`, { replace: true });
        }, 2000);
        return;
      }

      // Handle Magic link callback (email + token)
      if (email && token && !searchParams.get('provider')) {
        try {
          const res = await authApi.verifyMagicLink(email, token);
          const data = (res as any)?.data || res;
          if (data?.token && data?.user) {
            setAuth(data.user, data.token);
            if (data.organization) {
              setCurrentOrg(data.organization);
            }
            if (!isMounted) return;
            setStatus('success');
            navigate('/dashboard', { replace: true });
            return;
          }
        } catch (err: any) {
          if (!isMounted) return;
          setStatus('error');
          const msg = err.message || 'Magic link verification failed';
          setErrorMessage(msg);
          setTimeout(() => navigate(`/login?error=${encodeURIComponent(msg)}`, { replace: true }), 2000);
          return;
        }
      }

      // Handle OAuth callback (Google / Outlook with token)
      if (!token) {
        if (!isMounted) return;
        setStatus('error');
        const msg = 'No authentication token received from provider';
        setErrorMessage(msg);
        setTimeout(() => navigate(`/login?error=${encodeURIComponent(msg)}`, { replace: true }), 2000);
        return;
      }

      try {
        // 1. Resolve user profile either from URL param or by decoding the signed JWT payload
        let resolvedUser: User | null = null;
        if (userParam) {
          try {
            resolvedUser = JSON.parse(decodeURIComponent(userParam));
          } catch {
            resolvedUser = null;
          }
        }

        if (!resolvedUser) {
          const jwtPayload = decodeJwtPayload(token);
          if (jwtPayload) {
            resolvedUser = {
              id: jwtPayload.userId || 1,
              email: jwtPayload.email || '',
              name: jwtPayload.email ? jwtPayload.email.split('@')[0] : 'User',
              role: jwtPayload.role || 'member',
              createdAt: new Date().toISOString(),
            };
          }
        }

        if (!resolvedUser) {
          throw new Error('Unable to resolve user identity from authentication token');
        }

        // 2. CRUCIAL: IMMEDIATELY save auth state into Zustand store & localStorage
        // This ensures useAuthStore.isAuthenticated is true before any routing or API calls occur
        localStorage.setItem('auth_token', token);
        localStorage.setItem('auth_user', JSON.stringify(resolvedUser));
        setAuth(resolvedUser, token);

        // 3. Populate user organizations in parallel without blocking dashboard entry
        try {
          const orgsRes = await orgApi.getMyOrgs();
          const rawOrgs = (orgsRes as any)?.data || orgsRes || [];
          const orgList = Array.isArray(rawOrgs) ? rawOrgs : [];
          if (orgList.length > 0) {
            setOrganizations(orgList);
          }
        } catch (orgErr) {
          console.warn('Could not prefetch user orgs during oauth callback:', orgErr);
        }

        if (!isMounted) return;
        setStatus('success');

        // 4. Redirect immediately into dashboard or interviews
        const activeOrg = useOrgStore.getState().currentOrg;
        const targetRoute = activeOrg?.role === 'member' ? '/interviews' : '/dashboard';
        navigate(targetRoute, { replace: true });
      } catch (err: any) {
        console.error('OAuth Callback processing failed', err);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        if (!isMounted) return;
        setStatus('error');
        const msg = err.message || `Failed to complete ${provider} sign in`;
        setErrorMessage(msg);
        setTimeout(() => {
          navigate(`/login?error=${encodeURIComponent(msg)}`, { replace: true });
        }, 2000);
      }
    };

    processOAuth();

    return () => {
      isMounted = false;
    };
  }, [searchParams, navigate, setAuth, setOrganizations, setCurrentOrg]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-sm w-full p-6 rounded-xl border border-border bg-card shadow-subtle text-center space-y-4">
        {status === 'loading' && (
          <>
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-foreground">Completing Sign In</h2>
              <p className="text-xs text-muted-foreground">
                Authenticating your credentials and setting up your workspace session...
              </p>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-foreground">Authenticated!</h2>
              <p className="text-xs text-muted-foreground">Redirecting you to the dashboard...</p>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-destructive">Authentication Failed</h2>
              <p className="text-xs text-muted-foreground">
                {errorMessage || 'Unable to authenticate with Google. Redirecting to login...'}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
