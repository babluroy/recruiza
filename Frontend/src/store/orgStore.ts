import { create } from 'zustand';
import { Organization } from '../types';

export const normalizeOrg = (raw: any): Organization => {
  if (!raw) return raw;
  const org = raw.org ? { ...raw.org, role: raw.role } : raw;
  return {
    ...org,
    name: org.name || org.companyName || 'Workspace',
    companyName: org.companyName || org.name || 'Workspace',
  };
};

interface OrgState {
  currentOrg: Organization | null;
  organizations: Organization[];
  setCurrentOrg: (org: Organization) => void;
  setOrganizations: (orgs: Organization[]) => void;
  updateCurrentOrg: (data: Partial<Organization>) => void;
  clearOrg: () => void;
}

export const useOrgStore = create<OrgState>((set, get) => {
  const initialOrg = localStorage.getItem('current_org')
    ? normalizeOrg(JSON.parse(localStorage.getItem('current_org')!))
    : null;

  return {
    currentOrg: initialOrg,
    organizations: [],

    setCurrentOrg: (org) => {
      const normalized = normalizeOrg(org);
      localStorage.setItem('current_org', JSON.stringify(normalized));
      set({ currentOrg: normalized });
    },

    setOrganizations: (rawOrgs) => {
      const normalizedList = Array.isArray(rawOrgs)
        ? rawOrgs.map(normalizeOrg).filter(Boolean)
        : [];
      set({ organizations: normalizedList });

      const current = get().currentOrg;
      if (!current && normalizedList.length > 0) {
        localStorage.setItem('current_org', JSON.stringify(normalizedList[0]));
        set({ currentOrg: normalizedList[0] });
      } else if (current && normalizedList.length > 0) {
        // Sync latest details for current org if it exists in the list
        const updatedCurrent = normalizedList.find((o) => o.id === current.id);
        if (updatedCurrent) {
          localStorage.setItem('current_org', JSON.stringify(updatedCurrent));
          set({ currentOrg: updatedCurrent });
        } else {
          // If current org was deleted or lost access, switch to the first available org
          localStorage.setItem('current_org', JSON.stringify(normalizedList[0]));
          set({ currentOrg: normalizedList[0] });
        }
      } else if (normalizedList.length === 0) {
        localStorage.removeItem('current_org');
        set({ currentOrg: null });
      }
    },

    updateCurrentOrg: (data) => {
      const current = get().currentOrg;
      if (!current) return;
      const updated = normalizeOrg({ ...current, ...data });
      localStorage.setItem('current_org', JSON.stringify(updated));

      const updatedOrgs = get().organizations.map((o) =>
        o.id === updated.id ? updated : o
      );

      set({ currentOrg: updated, organizations: updatedOrgs });
    },

    clearOrg: () => {
      localStorage.removeItem('current_org');
      set({ currentOrg: null, organizations: [] });
    },
  };
});
