import React, { useEffect, useState } from 'react';
import { useOrgStore } from '../../store/orgStore';
import { orgApi } from '../../api/org.api';
import { extractArray, cn } from '../../lib/utils';
import { Organization } from '../../types';
import { Skeleton } from '../ui/skeleton';
import { Building2, Check, ChevronsUpDown, Plus } from 'lucide-react';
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
  const { currentOrg, organizations, setCurrentOrg, setOrganizations } = useOrgStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [loadingOrgs, setLoadingOrgs] = useState(true);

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
                    return (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => {
                          setCurrentOrg(org);
                          setIsOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-1.5 text-left hover:bg-muted/80 text-foreground transition-colors"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <div className="w-4 h-4 rounded bg-secondary flex items-center justify-center text-[10px] font-medium shrink-0">
                            {org.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="truncate text-[12.5px]">{org.name}</span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                      </button>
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
    </>
  );
};
