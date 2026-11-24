import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOrgStore } from '../../store/orgStore';
import { useAuthStore } from '../../store/authStore';
import { orgApi } from '../../api/org.api';
import { OrgMember, Organization } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { extractArray } from '../../lib/utils';
import { OrgMembersSkeleton } from '../../components/shared/SkeletonLoaders';
import {
  Building2,
  UserPlus,
  Shield,
  Trash2,
  Mail,
  CheckCircle2,
  Copy,
  Sparkles,
  Edit2,
  AlertTriangle,
  Check,
  Plus,
  Users,
  Settings,
  Phone,
  Layers,
  ArrowRight,
  Search,
  Save,
  X,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';

export const OrgSettingsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<string>(tabParam || 'general');

  useEffect(() => {
    if (tabParam && ['general', 'members', 'workspaces', 'danger'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const { currentOrg, organizations, setCurrentOrg, setOrganizations, updateCurrentOrg } =
    useOrgStore();
  const { user } = useAuthStore();

  // Members state
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [memberSearch, setMemberSearch] = useState('');

  // Org Profile Edit state
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [plan, setPlan] = useState('free');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Invite Member Modal state
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'owner' | 'admin' | 'member'>('member');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Edit Role Modal state
  const [editingMember, setEditingMember] = useState<OrgMember | null>(null);
  const [newRole, setNewRole] = useState<'owner' | 'admin' | 'member'>('member');
  const [updatingRole, setUpdatingRole] = useState(false);

  // Create Workspace Modal state
  const [isCreateOrgOpen, setIsCreateOrgOpen] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgPhone, setNewOrgPhone] = useState('');
  const [newOrgPlan, setNewOrgPlan] = useState('free');
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [createOrgError, setCreateOrgError] = useState<string | null>(null);

  // Delete Workspace Modal state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [orgToDelete, setOrgToDelete] = useState<Organization | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [deletingOrg, setDeletingOrg] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Remove member state
  const [memberToRemove, setMemberToRemove] = useState<{ id: number; name?: string; isSelf: boolean } | null>(null);
  const [removingMember, setRemovingMember] = useState(false);

  // UI state
  const [copiedId, setCopiedId] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Initialize profile form values when currentOrg changes
  useEffect(() => {
    if (currentOrg) {
      setCompanyName(currentOrg.companyName || currentOrg.name || '');
      setPhone(currentOrg.phone || '');
      setPlan(currentOrg.plan || 'free');
    }
  }, [currentOrg]);

  // Fetch full details of the active org
  const fetchOrgDetails = async () => {
    if (!currentOrg?.id) return;
    try {
      const res = await orgApi.getOrgById(currentOrg.id);
      const data = (res.data as any)?.data || res.data;
      if (data) {
        updateCurrentOrg(data);
      }
    } catch (err) {
      console.error('Failed to fetch org details', err);
    }
  };

  // Fetch members
  const fetchMembers = async () => {
    if (!currentOrg?.id) return;
    try {
      setLoadingMembers(true);
      const res = await orgApi.getOrgMembers(currentOrg.id);
      setMembers(extractArray<OrgMember>(res.data, 'members'));
    } catch (err) {
      console.error('Failed to load members', err);
      setMembers([]);
    } finally {
      setLoadingMembers(false);
    }
  };

  // Fetch all user orgs
  const fetchMyOrgs = async () => {
    try {
      const res = await orgApi.getMyOrgs();
      const raw = extractArray<any>(res.data, 'orgs');
      setOrganizations(raw);
    } catch (err) {
      console.error('Failed to load user orgs', err);
    }
  };

  useEffect(() => {
    fetchOrgDetails();
    fetchMembers();
    fetchMyOrgs();
  }, [currentOrg?.id]);

  const handleCancelEditProfile = () => {
    if (currentOrg) {
      setCompanyName(currentOrg.companyName || currentOrg.name || '');
      setPhone(currentOrg.phone || '');
      setPlan(currentOrg.plan || 'free');
    }
    setIsEditingProfile(false);
    setProfileError(null);
  };

  // Save profile changes (PUT /orgs/:id)
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrg?.id) return;
    if (!companyName.trim()) {
      setProfileError('Company name is required');
      return;
    }

    try {
      setSavingProfile(true);
      setProfileError(null);
      setProfileSuccess(null);

      const res = await orgApi.updateOrg(currentOrg.id, {
        companyName: companyName.trim(),
        name: companyName.trim(),
        phone: phone.trim() || undefined,
        plan,
      });

      const updated = (res.data as any)?.data || res.data;
      if (updated) {
        updateCurrentOrg(updated);
      } else {
        updateCurrentOrg({ companyName, name: companyName, phone, plan });
      }

      setIsEditingProfile(false);
      setProfileSuccess('Organization profile updated successfully');
      setTimeout(() => setProfileSuccess(null), 3000);
      fetchMyOrgs();
    } catch (err: any) {
      console.error('Failed to update org', err);
      setProfileError(err.response?.data?.message || err.message || 'Failed to update organization');
    } finally {
      setSavingProfile(false);
    }
  };

  // Invite member (POST /org-members/:orgId/members)
  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrg?.id || !inviteEmail.trim()) return;

    try {
      setInviting(true);
      setInviteError(null);
      await orgApi.addOrgMember(currentOrg.id, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setIsInviteOpen(false);
      setInviteEmail('');
      setInviteRole('member');
      fetchMembers();
    } catch (err: any) {
      console.error('Failed to invite member', err);
      setInviteError(err.response?.data?.message || err.message || 'Failed to invite team member');
    } finally {
      setInviting(false);
    }
  };

  // Update member role (PATCH /org-members/:orgId/members/:userId)
  const handleUpdateRole = async () => {
    if (!currentOrg?.id || !editingMember) return;

    try {
      setUpdatingRole(true);
      await orgApi.updateMemberRole(currentOrg.id, editingMember.userId, newRole);
      setEditingMember(null);
      fetchMembers();
    } catch (err) {
      console.error('Failed to update member role', err);
    } finally {
      setUpdatingRole(false);
    }
  };

  // Remove member (DELETE /org-members/:orgId/members/:userId)
  const handleConfirmRemoveMember = async () => {
    if (!currentOrg?.id || !memberToRemove) return;
    try {
      setRemovingMember(true);
      await orgApi.removeMember(currentOrg.id, memberToRemove.id);
      const isSelf = memberToRemove.isSelf;
      setMemberToRemove(null);
      if (isSelf) {
        // If left the org, refresh orgs list and select another
        await fetchMyOrgs();
        const remaining = organizations.filter((o) => o.id !== currentOrg.id);
        if (remaining.length > 0) {
          setCurrentOrg(remaining[0]);
        }
      } else {
        fetchMembers();
      }
    } catch (err: any) {
      console.error('Failed to remove member', err);
      alert(err.response?.data?.message || err.message || 'Failed to remove member');
    } finally {
      setRemovingMember(false);
    }
  };

  // Create new organization (POST /orgs)
  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) {
      setCreateOrgError('Organization name is required');
      return;
    }

    try {
      setCreatingOrg(true);
      setCreateOrgError(null);

      const res = await orgApi.createOrg({
        companyName: newOrgName.trim(),
        name: newOrgName.trim(),
        phone: newOrgPhone.trim() || undefined,
        plan: newOrgPlan,
      });

      const raw = res.data as any;
      const created = raw?.org || raw?.data || raw;

      if (raw?.token) {
        localStorage.setItem('auth_token', raw.token);
      }

      if (created) {
        setCurrentOrg(created);
        setIsCreateOrgOpen(false);
        setNewOrgName('');
        setNewOrgPhone('');
        setNewOrgPlan('free');
        fetchMyOrgs();
      }
    } catch (err: any) {
      console.error('Failed to create organization', err);
      setCreateOrgError(err.response?.data?.message || err.message || 'Failed to create organization');
    } finally {
      setCreatingOrg(false);
    }
  };

  // Delete organization (DELETE /orgs/:id)
  const handleDeleteOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = orgToDelete || currentOrg;
    if (!target?.id) return;

    const targetName = target.companyName || target.name || '';
    if (deleteConfirmName.trim().toLowerCase() !== targetName.toLowerCase()) {
      setDeleteError(`Please type "${targetName}" exactly to confirm deletion.`);
      return;
    }

    try {
      setDeletingOrg(true);
      setDeleteError(null);

      await orgApi.deleteOrg(target.id);

      // Remove deleted org from list and switch to another if needed
      const remaining = organizations.filter((o) => o.id !== target.id);
      setOrganizations(remaining);

      if (target.id === currentOrg?.id) {
        if (remaining.length > 0) {
          setCurrentOrg(remaining[0]);
        } else {
          // If no remaining workspaces, automatically create a fresh default workspace
          try {
            const defaultName = `${user?.email?.split('@')[0] || 'My'}'s Workspace`;
            const res = await orgApi.createOrg({ companyName: defaultName, name: defaultName });
            const created = (res.data as any)?.org || res.data;
            if (created) {
              setOrganizations([created]);
              setCurrentOrg(created);
            }
          } catch (createErr) {
            console.error('Failed to auto-create fallback workspace', createErr);
            window.location.reload();
          }
        }
      }

      setIsDeleteOpen(false);
      setOrgToDelete(null);
      setDeleteConfirmName('');
    } catch (err: any) {
      console.error('Failed to delete organization', err);
      setDeleteError(err.response?.data?.message || err.message || 'Failed to delete organization');
    } finally {
      setDeletingOrg(false);
    }
  };

  const handleCopyOrgId = () => {
    if (currentOrg?.id) {
      navigator.clipboard.writeText(String(currentOrg.id));
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const safeMembers = Array.isArray(members) ? members : [];
  const filteredMembers = safeMembers.filter((m) => {
    const q = memberSearch.toLowerCase();
    const nameMatch = m.user?.name?.toLowerCase().includes(q);
    const emailMatch = m.user?.email?.toLowerCase().includes(q);
    const roleMatch = m.role?.toLowerCase().includes(q);
    return !memberSearch || nameMatch || emailMatch || roleMatch;
  });

  const orgName = currentOrg?.companyName || currentOrg?.name || 'Recruiter Workspace';

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground flex items-center gap-2">
              {orgName}
              <span className="text-xs capitalize font-normal px-2 py-0.5 rounded-full border border-border bg-secondary text-secondary-foreground">
                {currentOrg?.role || 'Organization'}
              </span>
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Manage workspace details, team members, credentials, and multi-tenant organizations.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCreateOrgOpen(true)}
            className="gap-1.5 text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            New Workspace
          </Button>
          <Button
            onClick={() => setIsInviteOpen(true)}
            size="sm"
            className="gap-1.5 text-xs"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Invite Member
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          setActiveTab(val);
          setSearchParams({ tab: val });
        }}
        className="w-full"
      >
        <TabsList className="h-9">
          <TabsTrigger value="general" className="gap-1.5 text-xs">
            <Settings className="w-3.5 h-3.5" />
            General & Profile
          </TabsTrigger>
          <TabsTrigger value="members" className="gap-1.5 text-xs">
            <Users className="w-3.5 h-3.5" />
            Team Members ({safeMembers.length})
          </TabsTrigger>
          <TabsTrigger value="workspaces" className="gap-1.5 text-xs">
            <Layers className="w-3.5 h-3.5" />
            All Workspaces ({organizations.length})
          </TabsTrigger>
          <TabsTrigger value="danger" className="gap-1.5 text-xs text-destructive data-[state=active]:text-destructive">
            <AlertTriangle className="w-3.5 h-3.5" />
            Danger Zone
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: General & Profile */}
        <TabsContent value="general" className="space-y-6 pt-2">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Edit Org Form */}
            <div className="lg:col-span-2 rounded-lg border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Workspace Profile</h2>
                  <p className="text-xs text-muted-foreground">
                    Organization details, contact info, and subscription plan tier.
                  </p>
                </div>

                {!isEditingProfile && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditingProfile(true)}
                    className="gap-1.5 text-xs h-8"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit Profile
                  </Button>
                )}
              </div>

              {profileSuccess && (
                <div className="p-3 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{profileSuccess}</span>
                </div>
              )}

              {profileError && (
                <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="text-xs font-medium block mb-1 text-foreground">
                    Organization / Company Name *
                  </label>
                  <Input
                    placeholder="Acme Recruiting Inc."
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    required
                    disabled={!isEditingProfile}
                    className={`text-xs transition-colors ${
                      !isEditingProfile ? 'bg-muted/30 text-foreground cursor-default border-border/50' : ''
                    }`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium block mb-1 text-foreground">
                      Contact Phone
                    </label>
                    <Input
                      placeholder={isEditingProfile ? '+1 (555) 000-0000' : 'Not provided'}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={!isEditingProfile}
                      className={`text-xs transition-colors ${
                        !isEditingProfile ? 'bg-muted/30 text-foreground cursor-default border-border/50' : ''
                      }`}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium block mb-1 text-foreground">
                      Subscription Plan
                    </label>
                    <select
                      className={`w-full h-9 text-xs rounded-md border border-input px-3 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring transition-colors ${
                        !isEditingProfile ? 'bg-muted/30 cursor-default border-border/50' : 'bg-card'
                      }`}
                      value={plan}
                      disabled={!isEditingProfile}
                      onChange={(e) => setPlan(e.target.value)}
                    >
                      <option value="free">Free Tier — Essential Recruiting</option>
                      <option value="starter">Starter — Up to 10 Jobs & AI Screening</option>
                      <option value="pro">Pro — Unlimited Candidates & Autonomous Scheduling</option>
                      <option value="enterprise">Enterprise — Multi-team & Dedicated Infrastructure</option>
                    </select>
                  </div>
                </div>

                {isEditingProfile && (
                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCancelEditProfile}
                      disabled={savingProfile}
                      className="gap-1 text-xs"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={savingProfile} className="gap-1.5 text-xs">
                      <Save className="w-3.5 h-3.5" />
                      {savingProfile ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                )}
              </form>
            </div>

            {/* Right: Tenant Metadata Overview */}
            <div className="rounded-lg border border-border bg-card p-5 space-y-4 h-fit">
              <div className="border-b border-border/60 pb-2">
                <h3 className="text-sm font-semibold text-foreground">Workspace Info</h3>
                <p className="text-xs text-muted-foreground">Multi-tenant credentials</p>
              </div>

              <div className="space-y-3.5 text-xs">
                <div>
                  <span className="text-muted-foreground text-[11px] block mb-1">Tenant ID</span>
                  <div className="flex items-center gap-2">
                    <code className="bg-muted px-2 py-1 rounded font-mono text-[11.5px] text-foreground border border-border/60">
                      {currentOrg?.id || '—'}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyOrgId}
                      className="p-1 rounded text-muted-foreground hover:text-foreground text-[11px] flex items-center gap-1 border border-border/50 bg-secondary/50 px-2"
                      title="Copy Org ID"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedId ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-muted-foreground text-[11px] block mb-0.5">Created Date</span>
                  <div className="font-medium text-foreground">
                    {currentOrg?.createdAt
                      ? new Date(currentOrg.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : 'Active'}
                  </div>
                </div>

                <div>
                  <span className="text-muted-foreground text-[11px] block mb-0.5">Your Role</span>
                  <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded bg-primary/10 text-primary capitalize">
                    {currentOrg?.role || 'Member'}
                  </span>
                </div>

                <div className="pt-3 border-t border-border/60">
                  <span className="text-muted-foreground text-[11px] block mb-1.5">
                    Autonomous Engine
                  </span>
                  <div className="p-2.5 rounded-md bg-muted/40 border border-border/60 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-foreground font-medium text-[11.5px]">
                      <Sparkles className="w-3.5 h-3.5 text-[#5E6AD2]" />
                      Recruiter Pipeline Active
                    </span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  </div>
                </div>

                {(currentOrg?.role === 'owner' || currentOrg?.role === 'admin') && (
                  <div className="pt-3 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => {
                        setOrgToDelete(currentOrg);
                        setDeleteConfirmName('');
                        setDeleteError(null);
                        setIsDeleteOpen(true);
                      }}
                      className="w-full text-left text-xs font-medium text-destructive hover:text-destructive/80 flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete This Workspace
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Team Members */}
        <TabsContent value="members" className="space-y-4 pt-2">
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
                <Input
                  placeholder="Filter members by name, email, or role..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="pl-8 text-xs h-8"
                />
              </div>

              <Button
                size="sm"
                onClick={() => setIsInviteOpen(true)}
                className="gap-1.5 text-xs shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Invite Member
              </Button>
            </div>

            {loadingMembers ? (
              <OrgMembersSkeleton count={5} />
            ) : filteredMembers.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Users className="w-8 h-8 text-muted-foreground mx-auto" />
                <h4 className="text-xs font-medium text-foreground">No team members match</h4>
                <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                  {memberSearch
                    ? 'Try adjusting your search query.'
                    : 'Invite colleagues, hiring managers, or interviewers to collaborate.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filteredMembers.map((member) => {
                  const isCurrent = member.userId === user?.id;
                  const displayName = member.user?.name || `User #${member.userId}`;
                  const email = member.user?.email || 'Registered User';

                  return (
                    <div
                      key={member.id}
                      className="px-5 py-3.5 flex items-center justify-between hover:bg-muted/20 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-secondary border border-border flex items-center justify-center text-xs font-semibold text-foreground shrink-0">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-foreground flex items-center gap-1.5">
                            <span className="truncate">{displayName}</span>
                            {isCurrent && (
                              <span className="text-[10px] text-primary bg-primary/10 px-1.5 py-0.2 rounded font-medium">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">{email}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {/* Change Role Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMember(member);
                            setNewRole(member.role);
                          }}
                          className="text-[11px] capitalize font-medium px-2.5 py-1 rounded-md border border-border bg-secondary hover:bg-secondary/80 text-secondary-foreground transition-colors flex items-center gap-1"
                          title="Click to change member role"
                        >
                          <Shield className="w-3 h-3 text-muted-foreground" />
                          <span>{member.role}</span>
                          <Edit2 className="w-2.5 h-2.5 opacity-60 ml-0.5" />
                        </button>

                        {/* Remove / Leave Button */}
                        <button
                          type="button"
                          onClick={() =>
                            setMemberToRemove({
                              id: member.userId,
                              name: member.user?.name || member.user?.email,
                              isSelf: isCurrent,
                            })
                          }
                          className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title={isCurrent ? 'Leave Organization' : 'Remove Member'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 3: All Workspaces */}
        <TabsContent value="workspaces" className="space-y-4 pt-2">
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Available Workspaces</h2>
                <p className="text-xs text-muted-foreground">
                  Switch between recruiting organizations or create a new dedicated workspace.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setIsCreateOrgOpen(true)}
                className="gap-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Workspace
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {organizations.map((org) => {
                const isActive = org.id === currentOrg?.id;
                const name = org.companyName || org.name || `Org #${org.id}`;

                return (
                  <div
                    key={org.id}
                    className={`p-4 rounded-lg border transition-all ${
                      isActive
                        ? 'border-primary/50 bg-primary/5 shadow-subtle ring-1 ring-primary/20'
                        : 'border-border bg-card hover:border-border/80 hover:bg-muted/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                          {name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-[13.5px] font-medium text-foreground truncate">
                            {name}
                          </h4>
                          <span className="text-[11px] text-muted-foreground block">
                            ID: {org.id} • {org.plan || 'free'} tier • Role: <span className="capitalize font-medium text-foreground">{org.role || 'member'}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isActive ? (
                          <span className="text-[11px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Active
                          </span>
                        ) : (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              setCurrentOrg(org);
                            }}
                            className="text-xs h-7"
                          >
                            Switch
                          </Button>
                        )}

                        {(org.role === 'owner' || org.role === 'admin') && (
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              setOrgToDelete(org);
                              setDeleteConfirmName('');
                              setDeleteError(null);
                              setIsDeleteOpen(true);
                            }}
                            title={`Delete ${name}`}
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-7 w-7 p-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* Tab 4: Danger Zone */}
        <TabsContent value="danger" className="space-y-4 pt-2">
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-destructive flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Delete Organization
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Permanently delete this organization, along with all associated job postings, candidate pipelines, interview schedules, and member access. This action cannot be undone.
              </p>
            </div>

            <div className="pt-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  setOrgToDelete(currentOrg);
                  setDeleteConfirmName('');
                  setDeleteError(null);
                  setIsDeleteOpen(true);
                }}
              >
                Delete This Workspace
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Invite Member Dialog */}
      <Dialog open={isInviteOpen} onOpenChange={setIsInviteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Add a colleague or interviewer by registered email or user ID.
            </p>
          </DialogHeader>

          {inviteError && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{inviteError}</span>
            </div>
          )}

          <form onSubmit={handleInvite} className="space-y-3.5 pt-1">
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Email Address or User ID *
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
                <Input
                  placeholder="colleague@company.com or User ID"
                  className="pl-8 text-xs h-8"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
              </div>
              <span className="text-[11px] text-muted-foreground mt-0.5 block">
                User should have registered in the platform
              </span>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Role Permission
              </label>
              <select
                className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as any)}
              >
                <option value="member">Member — View candidates and conduct interviews</option>
                <option value="admin">Admin — Manage jobs, candidates, and team members</option>
                <option value="owner">Owner — Full control including workspace billing/deletion</option>
              </select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsInviteOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={inviting}>
                {inviting ? 'Inviting...' : 'Send Invitation'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Role Dialog */}
      <Dialog open={!!editingMember} onOpenChange={(open) => !open && setEditingMember(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change Member Role</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Modify permissions for {editingMember?.user?.name || editingMember?.user?.email || 'this member'}.
            </p>
          </DialogHeader>

          <div className="space-y-3 pt-2">
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">Role</label>
              <select
                className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as any)}
              >
                <option value="member">Member — Standard recruiting access</option>
                <option value="admin">Admin — Management access across settings and pipeline</option>
                <option value="owner">Owner — Full administrative control</option>
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingMember(null)}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleUpdateRole} disabled={updatingRole}>
              {updatingRole ? 'Updating...' : 'Update Role'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Workspace Dialog */}
      <Dialog open={isCreateOrgOpen} onOpenChange={setIsCreateOrgOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Workspace</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Spin up a separate recruiting organization with isolated candidates and pipelines.
            </p>
          </DialogHeader>

          {createOrgError && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{createOrgError}</span>
            </div>
          )}

          <form onSubmit={handleCreateOrg} className="space-y-3.5 pt-1">
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Organization Name *
              </label>
              <Input
                placeholder="e.g. Stripe, OpenAI, TechCorp"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                required
                className="text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Contact Phone
              </label>
              <Input
                placeholder="+1 (555) 000-0000"
                value={newOrgPhone}
                onChange={(e) => setNewOrgPhone(e.target.value)}
                className="text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Initial Plan
              </label>
              <select
                className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={newOrgPlan}
                onChange={(e) => setNewOrgPlan(e.target.value)}
              >
                <option value="free">Free Tier</option>
                <option value="starter">Starter Plan</option>
                <option value="pro">Pro Plan</option>
                <option value="enterprise">Enterprise Plan</option>
              </select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateOrgOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={creatingOrg}>
                {creatingOrg ? 'Creating...' : 'Create Workspace'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Workspace Dialog */}
      <Dialog
        open={isDeleteOpen}
        onOpenChange={(open) => {
          setIsDeleteOpen(open);
          if (!open) {
            setOrgToDelete(null);
            setDeleteConfirmName('');
            setDeleteError(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Confirm Workspace Deletion
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              This action cannot be undone. All positions, candidates, interview schedules, and member data will be permanently removed.
            </p>
          </DialogHeader>

          {deleteError && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{deleteError}</span>
            </div>
          )}

          <form onSubmit={handleDeleteOrg} className="space-y-3.5 pt-1">
            <p className="text-xs text-foreground">
              Please type <strong className="text-destructive font-mono">{orgToDelete?.companyName || orgToDelete?.name || orgName}</strong> to confirm:
            </p>

            <Input
              placeholder={orgToDelete?.companyName || orgToDelete?.name || orgName}
              value={deleteConfirmName}
              onChange={(e) => setDeleteConfirmName(e.target.value)}
              required
              className="text-xs"
              autoFocus
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsDeleteOpen(false);
                  setOrgToDelete(null);
                  setDeleteConfirmName('');
                  setDeleteError(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={
                  deletingOrg ||
                  deleteConfirmName.trim().toLowerCase() !==
                    (orgToDelete?.companyName || orgToDelete?.name || orgName).toLowerCase()
                }
              >
                {deletingOrg ? 'Deleting...' : 'Delete Workspace'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Remove Member / Leave Org Confirmation Dialog */}
      <ConfirmDialog
        open={!!memberToRemove}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
        title={memberToRemove?.isSelf ? 'Leave Organization' : 'Remove Team Member'}
        description={
          memberToRemove?.isSelf
            ? 'Are you sure you want to leave this organization? You will lose access to all jobs, candidates, and interview records in this workspace.'
            : `Are you sure you want to remove ${memberToRemove?.name || 'this member'} from ${currentOrg?.name || 'the organization'}?`
        }
        confirmText={memberToRemove?.isSelf ? 'Leave Organization' : 'Remove Member'}
        variant="danger"
        loading={removingMember}
        onConfirm={handleConfirmRemoveMember}
      />
    </div>
  );
};
