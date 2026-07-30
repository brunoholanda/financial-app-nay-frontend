import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { isJwtExpired } from '../utils/jwt';

export function RequireAuth() {
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  const location = useLocation();
  const expired = !!token && isJwtExpired(token);

  useEffect(() => {
    if (expired) {
      logout();
    }
  }, [expired, logout]);

  if (!token || expired) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          sessionExpired: expired || undefined,
        }}
      />
    );
  }
  return <Outlet />;
}

export function GuestOnly() {
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  const expired = !!token && isJwtExpired(token);

  useEffect(() => {
    if (expired) {
      logout();
    }
  }, [expired, logout]);

  if (token && !expired) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

export function RequireMaster() {
  const user = useAuthStore((s) => s.user);
  if (user?.role !== 'MASTER') {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

export function RequireWorkspace() {
  const { user, activeWorkspaceId } = useAuthStore();
  if (user?.role === 'USER') {
    return <Outlet />;
  }
  if (!activeWorkspaceId) {
    return <Navigate to="/workspaces" replace />;
  }
  return <Outlet />;
}
