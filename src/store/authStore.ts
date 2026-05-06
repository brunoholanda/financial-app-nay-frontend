import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '../types';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  activeWorkspaceId: string | null;
  setSession: (token: string, user: AuthUser) => void;
  setActiveWorkspace: (id: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      activeWorkspaceId: null,
      setSession: (token, user) =>
        set(() => {
          const ws =
            user.role === 'USER' ? user.workspaceId : null;
          return {
            token,
            user,
            activeWorkspaceId: ws,
          };
        }),
      setActiveWorkspace: (activeWorkspaceId) => set({ activeWorkspaceId }),
      logout: () =>
        set({ token: null, user: null, activeWorkspaceId: null }),
    }),
    { name: 'finance-auth' },
  ),
);
