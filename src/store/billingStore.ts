import { create } from 'zustand';

interface BillingState {
  /** true quando a API recusou a requisição por licença vencida (HTTP 402). */
  blocked: boolean;
  setBlocked: (blocked: boolean) => void;
}

/**
 * Sinaliza o bloqueio por licença fora do React (interceptor do axios) para o
 * layout redirecionar à tela de assinatura.
 */
export const useBillingStore = create<BillingState>()((set) => ({
  blocked: false,
  setBlocked: (blocked) => set({ blocked }),
}));
