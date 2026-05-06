import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export function RequireAuth() {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

export function GuestOnly() {
  const token = useAuthStore((s) => s.token);
  if (token) {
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
    return (
      <Navigate to="/workspaces" replace />
    );
  }
  return <Outlet />;
}
