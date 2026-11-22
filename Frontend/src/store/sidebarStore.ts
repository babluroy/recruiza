import { create } from 'zustand';

interface SidebarState {
  isCollapsed: boolean;
  toggleSidebar: () => void;
  setCollapsed: (collapsed: boolean) => void;
}

const getInitialCollapsed = (): boolean => {
  try {
    const saved = localStorage.getItem('sidebar_collapsed');
    return saved === 'true';
  } catch {
    return false;
  }
};

export const useSidebarStore = create<SidebarState>((set, get) => ({
  isCollapsed: getInitialCollapsed(),
  toggleSidebar: () => {
    const next = !get().isCollapsed;
    try {
      localStorage.setItem('sidebar_collapsed', String(next));
    } catch {}
    set({ isCollapsed: next });
  },
  setCollapsed: (collapsed: boolean) => {
    try {
      localStorage.setItem('sidebar_collapsed', String(collapsed));
    } catch {}
    set({ isCollapsed: collapsed });
  },
}));
