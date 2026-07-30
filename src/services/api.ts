import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { message as antMessage } from 'antd';
import { useAuthStore } from '../store/authStore';
import { isJwtExpired } from '../utils/jwt';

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
  (err: AxiosError<{ message?: unknown }>) => {
    if (err.code === 'ERR_SESSION_EXPIRED') {
      return Promise.reject(err);
    }

    const status = err.response?.status;
    const body = err.response?.data as { message?: unknown } | undefined;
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
    const isLogin = url.includes('auth/login');

    if (status === 401 && !isLogin) {
      forceLogoutExpiredSession(true);
      return Promise.reject(err);
    }

    if (!isLogin) {
      antMessage.error(text || 'Erro na requisição');
    }
    return Promise.reject(err);
  },
);
