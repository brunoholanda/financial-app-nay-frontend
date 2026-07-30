import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '../types';
import { isJwtExpired } from '../utils/jwt';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  activeWorkspaceId: string | null;
  setSession: (token: string, user: AuthUser) => void;
  setActiveWorkspace: (id: string | null) => void;
  logout: () => void;
  /** Limpa sessão se o JWT já expirou. Retorna true se deslogou. */
  clearExpiredSession: () => boolean;
  hasValidSession: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      activeWorkspaceId: null,
      setSession: (token, user) =>
        set(() => {
          const ws = user.role === 'USER' ? user.workspaceId : null;
          return {
            token,
            user,
            activeWorkspaceId: ws,
          };
        }),
      setActiveWorkspace: (activeWorkspaceId) => set({ activeWorkspaceId }),
      logout: () =>
        set({ token: null, user: null, activeWorkspaceId: null }),
      clearExpiredSession: () => {
        const { token } = get();
        if (token && isJwtExpired(token)) {
          set({ token: null, user: null, activeWorkspaceId: null });
          return true;
        }
        return false;
      },
      hasValidSession: () => {
        const { token } = get();
        return !!token && !isJwtExpired(token);
      },
    }),
    {
      name: 'finance-auth',
      onRehydrateStorage: () => (state) => {
        if (state?.token && isJwtExpired(state.token)) {
          useAuthStore.setState({
            token: null,
            user: null,
            activeWorkspaceId: null,
          });
        }
      },
    },
  ),
);
