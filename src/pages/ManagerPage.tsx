import { Badge, Button, Tabs } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { ManagerOverviewTab } from "../components/manager/ManagerOverviewTab";
import { ManagerUsersTab } from "../components/manager/ManagerUsersTab";
import { ManagerTicketsTab } from "../components/manager/ManagerTicketsTab";
import { ManagerPaymentsTab } from "../components/manager/ManagerPaymentsTab";
import { ManagerUserDrawer } from "../components/manager/ManagerUserDrawer";
import { fetchManagerOverview } from "../services/financeApi";
import { usePageMeta } from "../hooks/usePageMeta";
import { detachPromise } from "../utils/detachPromise";
import type { ManagerOverview } from "../types";

type TabKey = "overview" | "users" | "tickets" | "payments";

const TAB_KEYS: TabKey[] = ["overview", "users", "tickets", "payments"];

/** Painel do dono da plataforma: contas, chamados e pagamentos. */
export function ManagerPage() {
  const [params, setParams] = useSearchParams();
  const initialTab = params.get("aba");
  const [tab, setTab] = useState<TabKey>(
    TAB_KEYS.includes(initialTab as TabKey)
      ? (initialTab as TabKey)
      : "overview",
  );
  const [overview, setOverview] = useState<ManagerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  usePageMeta({
    title: "Gestão | Financeiro",
    description: "Painel de gestão da plataforma.",
    path: "/gestao",
    noIndex: true,
  });

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      setOverview(await fetchManagerOverview());
    } catch {
      /* aviso global */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detachPromise(loadOverview());
  }, [loadOverview, refreshKey]);

  const changeTab = (key: string) => {
    setTab(key as TabKey);
    setParams(key === "overview" ? {} : { aba: key }, { replace: true });
  };

  const refreshAll = () => setRefreshKey((k) => k + 1);

  const openUser = (userId: string) => setSelectedUser(userId);

  return (
    <div>
      <PageHeader
        title="Gestão da plataforma"
        description="Contas, licenças, chamados e pagamentos de todos os clientes."
        extra={
          <Button
            icon={<ReloadOutlined />}
            onClick={refreshAll}
            loading={loading}
          >
            Atualizar
          </Button>
        }
      />

      <Tabs
        activeKey={tab}
        onChange={changeTab}
        items={[
          {
            key: "overview",
            label: "Visão geral",
            children: (
              <ManagerOverviewTab
                data={overview}
                loading={loading}
                onOpenTickets={() => changeTab("tickets")}
                onOpenUser={openUser}
              />
            ),
          },
          {
            key: "users",
            label: "Usuários",
            children: (
              <ManagerUsersTab onOpenUser={openUser} refreshKey={refreshKey} />
            ),
          },
          {
            key: "tickets",
            label: (
              <Badge
                count={overview?.tickets.waitingManager ?? 0}
                size="small"
                offset={[10, 0]}
              >
                Chamados
              </Badge>
            ),
            children: (
              <ManagerTicketsTab
                refreshKey={refreshKey}
                onChanged={() => detachPromise(loadOverview())}
              />
            ),
          },
          {
            key: "payments",
            label: "Pagamentos",
            children: (
              <ManagerPaymentsTab
                onOpenUser={openUser}
                refreshKey={refreshKey}
                onChanged={() => detachPromise(loadOverview())}
              />
            ),
          },
        ]}
      />

      <ManagerUserDrawer
        userId={selectedUser}
        onClose={() => setSelectedUser(null)}
        onChanged={refreshAll}
      />
    </div>
  );
}
