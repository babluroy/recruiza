import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrgStore } from '../../store/orgStore';
import { useAuthStore } from '../../store/authStore';
import { orgApi } from '../../api/org.api';
import { extractArray, cn } from '../../lib/utils';
import { Organization } from '../../types';
import { Skeleton } from '../ui/skeleton';
import { Building2, Check, ChevronsUpDown, Plus, Trash2, Settings, AlertTriangle } from 'lucide-react';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../ui/dialog';
import { Input } from '../ui/input';

interface OrgSwitcherProps {
  isCollapsed?: boolean;
}

export const OrgSwitcher: React.FC<OrgSwitcherProps> = ({ isCollapsed = false }) => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currentOrg, organizations, setCurrentOrg, setOrganizations } = useOrgStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [loadingOrgs, setLoadingOrgs] = useState(true);

  // Delete workspace state
  const [orgToDelete, setOrgToDelete] = useState<Organization | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrgs = async () => {
      try {
        setLoadingOrgs(true);
        const res = await orgApi.getMyOrgs();
        setOrganizations(extractArray<Organization>(res.data, 'orgs'));
      } catch (err) {
        console.error('Failed to load organizations', err);
      } finally {
        setLoadingOrgs(false);
      }
    };
    fetchOrgs();
  }, [setOrganizations]);

  const safeOrgs = Array.isArray(organizations) ? organizations : [];

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    try {
      setIsCreating(true);
      const res = await orgApi.createOrg({
        companyName: newOrgName.trim(),
        name: newOrgName.trim(),
      });
      const rawData = res.data as any;
      const createdOrg = rawData?.org || rawData;
      if (rawData?.token) {
        localStorage.setItem('auth_token', rawData.token);
      }
      if (createdOrg) {
        setOrganizations([...safeOrgs, createdOrg]);
        setCurrentOrg(createdOrg);
        setIsCreateModalOpen(false);
        setNewOrgName('');
      }
    } catch (err) {
      console.error('Failed to create org', err);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgToDelete?.id) return;

    const targetName = orgToDelete.companyName || orgToDelete.name || '';
    if (deleteConfirmName.trim().toLowerCase() !== targetName.toLowerCase()) {
      setDeleteError(`Please type "${targetName}" exactly to confirm deletion.`);
      return;
    }

    try {
      setIsDeleting(true);
      setDeleteError(null);

      await orgApi.deleteOrg(orgToDelete.id);

      const remaining = organizations.filter((o) => o.id !== orgToDelete.id);
      setOrganizations(remaining);

      if (orgToDelete.id === currentOrg?.id) {
        if (remaining.length > 0) {
          setCurrentOrg(remaining[0]);
        } else {
          try {
            const defaultName = `${user?.email?.split('@')[0] || 'My'}'s Workspace`;
            const res = await orgApi.createOrg({ companyName: defaultName, name: defaultName });
            const created = (res.data as any)?.org || res.data;
            if (created) {
              setOrganizations([created]);
              setCurrentOrg(created);
            }
          } catch {
            window.location.reload();
          }
        }
      }

      setOrgToDelete(null);
      setDeleteConfirmName('');
    } catch (err: any) {
      console.error('Failed to delete workspace', err);
      setDeleteError(err.response?.data?.message || err.message || 'Failed to delete workspace');
    } finally {
      setIsDeleting(false);
    }
  };

  const orgInitial = currentOrg?.name ? currentOrg.name.charAt(0).toUpperCase() : 'R';

  return (
    <>
      <div className="relative w-full">
        {isCollapsed ? (
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="w-8 h-8 mx-auto flex items-center justify-center rounded-md bg-primary/10 text-primary dark:bg-primary/20 hover:bg-primary/20 text-xs font-semibold transition-colors shrink-0"
            title={currentOrg?.name || 'RecruitAI Workspace'}
          >
            {orgInitial}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md hover:bg-muted/70 transition-colors text-left group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-5 h-5 rounded bg-primary/10 text-primary dark:bg-primary/20 flex items-center justify-center text-[11px] font-semibold shrink-0">
                {orgInitial}
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium text-foreground truncate leading-tight">
                  {currentOrg?.name || 'RecruitAI Workspace'}
                </span>
              </div>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground/70 shrink-0 group-hover:text-foreground transition-colors" />
          </button>
        )}

        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <div
              className={cn(
                'absolute bg-popover border border-border rounded-lg shadow-popover z-50 py-1 text-xs animate-in fade-in-50 zoom-in-95',
                isCollapsed
                  ? 'left-full top-0 ml-2 w-56'
                  : 'left-0 top-full mt-1 w-60'
              )}
            >
              <div className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Workspaces
              </div>
              <div className="max-h-52 overflow-y-auto py-0.5">
                {loadingOrgs ? (
                  <div className="px-3 py-2 space-y-2">
                    <Skeleton className="h-5 w-full rounded" />
                    <Skeleton className="h-5 w-3/4 rounded" />
                  </div>
                ) : (
                  safeOrgs.map((org) => {
                    const isSelected = currentOrg?.id === org.id;
                    const canDelete = org.role === 'owner' || org.role === 'admin';
                    return (
                      <div
                        key={org.id}
                        onClick={() => {
                          setCurrentOrg(org);
                          setIsOpen(false);
                        }}
                        className={cn(
                          "w-full flex items-center justify-between px-3 py-1.5 text-left hover:bg-muted/80 text-foreground transition-colors cursor-pointer group",
                          isSelected && "bg-muted/40 font-medium"
                        )}
                      >
                        <div className="flex items-center gap-2 truncate flex-1 min-w-0">
                          <div className="w-4 h-4 rounded bg-secondary flex items-center justify-center text-[10px] font-medium shrink-0">
                            {org.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="truncate text-[12.5px]">{org.name}</span>
                          {org.role && (
                            <span className="text-[9.5px] text-muted-foreground/80 lowercase px-1 py-0.5 rounded bg-muted/60 shrink-0">
                              {org.role}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-1">
                          {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOrgToDelete(org);
                                setDeleteConfirmName('');
                                setDeleteError(null);
                                setIsOpen(false);
                              }}
                              title={`Delete ${org.name}`}
                              className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t my-1 border-border"></div>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsCreateModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors text-[12.5px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Workspace</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/organization?tab=workspaces');
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors text-[12.5px]"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Manage Workspaces</span>
              </button>
            </div>
          </>
        )}
      </div>

      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Organization</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateOrg} className="space-y-4 pt-1">
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">Organization Name</label>
              <Input
                placeholder="e.g. Stripe Recruitment, Acme Labs"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                required
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isCreating}>
                {isCreating ? 'Creating...' : 'Create Organization'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Workspace Confirmation Dialog */}
      <Dialog
        open={!!orgToDelete}
        onOpenChange={(open) => {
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
              Delete Workspace
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Permanently delete this organization, including all jobs, candidates, interviews, and data. This action cannot be undone.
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
              Please type <strong className="text-destructive font-mono">{orgToDelete?.companyName || orgToDelete?.name}</strong> to confirm:
            </p>

            <Input
              placeholder={orgToDelete?.companyName || orgToDelete?.name}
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
                  isDeleting ||
                  deleteConfirmName.trim().toLowerCase() !==
                    (orgToDelete?.companyName || orgToDelete?.name || '').toLowerCase()
                }
              >
                {isDeleting ? 'Deleting...' : 'Delete Workspace'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};
