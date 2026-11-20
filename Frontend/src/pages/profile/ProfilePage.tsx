import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useOrgStore } from '../../store/orgStore';
import { profileApi } from '../../api/profile.api';
import { Profile } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  User as UserIcon,
  Mail,
  Phone,
  Shield,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Edit2,
  Save,
  Building2,
  Calendar,
  Sparkles,
  X,
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const { currentOrg } = useOrgStore();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await profileApi.getMyProfile();
        const data = (res.data as any)?.data || res.data;
        if (data) {
          setProfile(data);
          setName(data.name || user?.name || '');
          setPhone(data.phone || '');
        }
      } catch (err: any) {
        // If 404, profile doesn't exist yet; fallback to user info
        if (err.response?.status === 404 || err.message?.includes('not found')) {
          setName(user?.name || '');
          setPhone('');
        } else {
          console.error('Failed to load profile', err);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const handleCancelEdit = () => {
    setName(profile?.name || user?.name || '');
    setPhone(profile?.phone || '');
    setIsEditing(false);
    setError(null);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Full name is required');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const res = await profileApi.upsertMyProfile({
        name: name.trim(),
        phone: phone.trim() || undefined,
      });

      const updated = (res.data as any)?.data || res.data;
      if (updated) {
        setProfile(updated);
        // Sync user state in authStore
        if (user) {
          setUser({ ...user, name: updated.name });
        }
      }

      setIsEditing(false);
      setSuccess('Profile updated successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error('Failed to save profile', err);
      setError(err.response?.data?.message || err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const userInitial = (name || user?.name || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/50">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-primary" />
            User Profile Settings
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage your personal profile details, contact preferences, and platform identity.
          </p>
        </div>
      </div>

      {/* Notifications */}
      {success && (
        <div className="p-3 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="w-full py-20 flex flex-col items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="text-xs">Loading profile details...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Profile Form Card */}
          <div className="lg:col-span-2 rounded-lg border border-border bg-card p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Personal Information</h2>
                <p className="text-xs text-muted-foreground">
                  Your name will be visible to candidates and interview team members.
                </p>
              </div>

              {!isEditing && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  className="gap-1.5 text-xs h-8"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Profile
                </Button>
              )}
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex items-center gap-4 pb-2">
                <div className="w-14 h-14 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center text-xl font-bold">
                  {userInitial}
                </div>
                <div>
                  <span className="text-xs font-medium text-foreground block">Profile</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium block mb-1 text-foreground">
                    Full Name <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <UserIcon className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
                    <Input
                      placeholder="Jane Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      disabled={!isEditing}
                      className={`pl-8 text-xs h-9 transition-colors ${!isEditing ? 'bg-muted/30 text-foreground cursor-default border-border/50' : ''
                        }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium block mb-1 text-foreground">
                    Contact Phone
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
                    <Input
                      placeholder={isEditing ? '+1 (555) 123-4567' : 'Not provided'}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={!isEditing}
                      className={`pl-8 text-xs h-9 transition-colors ${!isEditing ? 'bg-muted/30 text-foreground cursor-default border-border/50' : ''
                        }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium block mb-1 text-foreground">
                    Registered Email (Read-only)
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
                    <Input
                      value={user?.email || ''}
                      disabled
                      className="pl-8 text-xs h-9 bg-muted/40 cursor-not-allowed opacity-80"
                    />
                  </div>
                </div>
              </div>

              {isEditing && (
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCancelEdit}
                    disabled={saving}
                    className="gap-1 text-xs"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={saving}
                    className="gap-1.5 text-xs"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              )}
            </form>
          </div>

          {/* Right: Security & Account Metadata */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-4 h-fit">
            <div className="border-b border-border/60 pb-2">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-primary" />
                Account Details
              </h3>
              <p className="text-xs text-muted-foreground">Credentials and security status</p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-muted-foreground text-[11px] block mb-0.5">User ID</span>
                <code className="bg-muted px-2 py-0.5 rounded font-mono text-[11.5px] text-foreground border border-border/60">
                  #{user?.id || '—'}
                </code>
              </div>

              <div>
                <span className="text-muted-foreground text-[11px] block mb-0.5">Profile ID</span>
                <code className="bg-muted px-2 py-0.5 rounded font-mono text-[11.5px] text-foreground border border-border/60">
                  {profile?.id ? `#${profile.id}` : 'Uncreated'}
                </code>
              </div>

              <div>
                <span className="text-muted-foreground text-[11px] block mb-0.5">System Role</span>
                <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded bg-primary/10 text-primary capitalize">
                  {user?.role || 'User'}
                </span>
              </div>

              <div className="pt-3 border-t border-border/60 space-y-2">
                <span className="text-muted-foreground text-[11px] font-medium uppercase tracking-wider block">
                  Workspace Membership
                </span>
                <div className="p-3 rounded-md bg-muted/30 border border-border/60 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-primary" />
                      Organization
                    </span>
                    <span className="text-[12px] font-medium text-foreground truncate max-w-[130px]">
                      {currentOrg?.companyName || currentOrg?.name || 'Recruiter Workspace'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#5E6AD2]" />
                      Org Permission
                    </span>
                    <span className="text-[11px] font-medium capitalize text-primary bg-primary/10 px-2 py-0.5 rounded">
                      {currentOrg?.role || 'Member'}
                    </span>
                  </div>

                  {user?.createdAt && (
                    <div className="flex items-center justify-between pt-1 border-t border-border/40">
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground/70" />
                        Member Since
                      </span>
                      <span className="text-[11px] text-foreground font-medium">
                        {new Date(user.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
