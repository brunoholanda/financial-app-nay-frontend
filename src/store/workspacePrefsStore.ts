import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WorkspacePrefsState {
  /** Espaço padrão por usuário MASTER (sobrevive ao logout). */
  defaultWorkspaceByUserId: Record<string, string>;
  getDefaultWorkspaceId: (userId: string) => string | null;
  setDefaultWorkspaceId: (userId: string, workspaceId: string | null) => void;
}

export const useWorkspacePrefsStore = create<WorkspacePrefsState>()(
  persist(
    (set, get) => ({
      defaultWorkspaceByUserId: {},
      getDefaultWorkspaceId: (userId) => {
        const id = get().defaultWorkspaceByUserId[userId];
        return id?.trim() ? id : null;
      },
      setDefaultWorkspaceId: (userId, workspaceId) =>
        set((state) => {
          const next = { ...state.defaultWorkspaceByUserId };
          if (!workspaceId) {
            delete next[userId];
          } else {
            next[userId] = workspaceId;
          }
          return { defaultWorkspaceByUserId: next };
        }),
    }),
    { name: 'financeiro.workspace-prefs' },
  ),
);
