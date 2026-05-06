import axios, { type AxiosError } from 'axios';
import { message as antMessage } from 'antd';
import { useAuthStore } from '../store/authStore';

const baseURL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? 'http://localhost:3000';

export const api = axios.create({
  baseURL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const { token, user, activeWorkspaceId } = useAuthStore.getState();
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
    if (status === 401 && !url.includes('auth/login')) {
      useAuthStore.getState().logout();
    }
    if (!url.includes('auth/login')) {
      antMessage.error(text || 'Erro na requisição');
    }
    return Promise.reject(err);
  },
);
