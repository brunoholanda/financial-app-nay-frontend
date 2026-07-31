import { Tag } from "antd";
import type {
  ManagedUserLicense,
  PlanTier,
  SubscriptionStatus,
} from "../../types";

export const LICENSE_STATUS_LABEL: Record<SubscriptionStatus, string> = {
  TRIALING: "Teste grátis",
  ACTIVE: "Licença ativa",
  PAST_DUE: "Pagamento pendente",
  CANCELED: "Cancelada",
  EXPIRED: "Expirada",
};

export const LICENSE_STATUS_COLOR: Record<SubscriptionStatus, string> = {
  TRIALING: "blue",
  ACTIVE: "green",
  PAST_DUE: "orange",
  CANCELED: "orange",
  EXPIRED: "red",
};

export const PLAN_LABEL: Record<PlanTier, string> = {
  STANDARD: "Padrão",
  PREMIUM: "Premium",
};

export function formatShortDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Situação da licença + aviso de acesso bloqueado, em uma linha. */
export function LicenseTags({ license }: { license: ManagedUserLicense }) {
  if (license.licenseExempt) {
    return <Tag color="purple">Isenta</Tag>;
  }
  return (
    <>
      <Tag color={LICENSE_STATUS_COLOR[license.status]}>
        {LICENSE_STATUS_LABEL[license.status]}
      </Tag>
      {!license.hasAccess ? <Tag color="red">Bloqueado</Tag> : null}
    </>
  );
}

export function PlanTag({ tier }: { tier: PlanTier }) {
  return (
    <Tag color={tier === "PREMIUM" ? "gold" : "default"}>
      {PLAN_LABEL[tier]}
    </Tag>
  );
}
