import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { message as antMessage } from 'antd';
import { useAuthStore } from '../store/authStore';
import { useBillingStore } from '../store/billingStore';
import { isJwtExpired } from '../utils/jwt';
import { LOCALLY_HANDLED_CODES } from '../utils/apiError';

const baseURL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? 'http://localhost:3000';

export const api = axios.create({
  baseURL,
  timeout: 30000,
});

let sessionExpiryNoticeShown = false;

function notifySessionExpired() {
  if (sessionExpiryNoticeShown) return;
  sessionExpiryNoticeShown = true;
  antMessage.warning('Sessão expirada. Faça login novamente.');
  window.setTimeout(() => {
    sessionExpiryNoticeShown = false;
  }, 4000);
}

/** Desloga por token inválido/expirado e evita spam de avisos. */
export function forceLogoutExpiredSession(showNotice = true) {
  const { token, logout } = useAuthStore.getState();
  if (!token) return;
  logout();
  if (showNotice) notifySessionExpired();
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const { token, user, activeWorkspaceId, logout } = useAuthStore.getState();
  const url = config.url ?? '';
  const isLogin = url.includes('auth/login');

  if (token && !isLogin && isJwtExpired(token)) {
    logout();
    notifySessionExpired();
    return Promise.reject(
      new AxiosError(
        'Sessão expirada. Faça login novamente.',
        'ERR_SESSION_EXPIRED',
        config,
      ),
    );
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (user?.role === 'MASTER' && activeWorkspaceId) {
    config.headers['x-workspace-id'] = activeWorkspaceId;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err: AxiosError<{ message?: unknown; code?: unknown }>) => {
    if (err.code === 'ERR_SESSION_EXPIRED') {
      return Promise.reject(err);
    }

    const status = err.response?.status;
    const body = err.response?.data as
      { message?: unknown; code?: unknown } | undefined;
    let msg = body?.message;
    let text = err.message;

    if (msg != null) {
      if (Array.isArray(msg)) {
        text = msg.join('; ');
      } else if (typeof msg === 'string') {
        text = msg;
      } else if (typeof msg === 'object') {
        const flat = Object.values(msg as Record<string, unknown>).filter(
          (v) =>
            typeof v === 'string' ||
            typeof v === 'number' ||
            typeof v === 'boolean',
        );
        text = flat.length ? flat.join('; ') : err.message;
      }
    }

    const url = err.config?.url ?? '';
    const isAuthFlow =
      url.includes('auth/login') || url.includes('auth/signup');

    if (status === 401 && !isAuthFlow) {
      forceLogoutExpiredSession(true);
      return Promise.reject(err);
    }

    // Licença vencida: o layout redireciona para a tela de assinatura.
    if (status === 402) {
      useBillingStore.getState().setBlocked(true);
      return Promise.reject(err);
    }

    // Erros com código tratado pela própria tela (ex.: convite ao upgrade).
    const handledLocally =
      typeof body?.code === 'string' &&
      LOCALLY_HANDLED_CODES.includes(body.code);

    if (!isAuthFlow && !handledLocally) {
      antMessage.error(text || 'Erro na requisição');
    }
    return Promise.reject(err);
  },
);
