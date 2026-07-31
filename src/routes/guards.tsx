import { Typography } from "antd";
import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useBillingStore } from "../store/billingStore";
import { isJwtExpired } from "../utils/jwt";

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

/**
 * Sem licença válida (teste vencido ou pagamento pendente), o app inteiro
 * redireciona para a tela de assinatura.
 */
export function RequireLicense() {
  const blocked = useBillingStore((s) => s.blocked);
  const subscription = useAuthStore((s) => s.user?.subscription);
  if (blocked || subscription?.hasAccess === false) {
    return <Navigate to="/assinatura" replace />;
  }
  return <Outlet />;
}

/** Área de gestão da plataforma: só contas com a flag de manager. */
export function RequireManager() {
  const user = useAuthStore((s) => s.user);
  if (!user?.isManager) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

export function RequireMaster() {
  const user = useAuthStore((s) => s.user);
  if (user?.role !== "MASTER") {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

export function RequireWorkspace() {
  const { user, activeWorkspaceId } = useAuthStore();
  if (user?.role === "USER") {
    return <Outlet />;
  }
  if (!activeWorkspaceId) {
    return (
      <div style={{ textAlign: "center", padding: "48px 16px" }}>
        <Typography.Title level={4} style={{ marginBottom: 8 }}>
          Selecione um espaço de gestão
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
          Escolha no modal em qual espaço deseja trabalhar para continuar.
        </Typography.Paragraph>
      </div>
    );
  }
  return <Outlet />;
}
