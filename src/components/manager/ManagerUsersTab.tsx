import {
  Button,
  Card,
  Empty,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { CrownOutlined, ReloadOutlined } from "@ant-design/icons";
import { useCallback, useEffect, useState } from "react";
import { fetchManagedUsers } from "../../services/financeApi";
import { MobileCardList } from "../MobileCardList";
import { useIsMobile } from "../../hooks/useIsMobile";
import { detachPromise } from "../../utils/detachPromise";
import { LicenseTags, PlanTag, formatShortDate } from "./licenseView";
import type { ManagedUser, ManagedUserFilters } from "../../types";

type Props = {
  onOpenUser: (userId: string) => void;
  /** Muda quando algo é alterado no drawer, forçando o recarregamento. */
  refreshKey: number;
};

const STATUS_OPTIONS = [
  { value: "TRIALING", label: "Teste grátis" },
  { value: "ACTIVE", label: "Licença ativa" },
  { value: "PAST_DUE", label: "Pagamento pendente" },
  { value: "CANCELED", label: "Cancelada" },
  { value: "EXPIRED", label: "Expirada" },
];

/** Todas as contas da plataforma, com busca e filtros. */
export function ManagerUsersTab({ onOpenUser, refreshKey }: Props) {
  const isMobile = useIsMobile();
  const [rows, setRows] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ManagedUserFilters>({});
  const [term, setTerm] = useState("");

  const load = useCallback(async (current: ManagedUserFilters) => {
    setLoading(true);
    try {
      setRows(await fetchManagedUsers(current));
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detachPromise(load(filters));
  }, [load, filters, refreshKey]);

  const columns: ColumnsType<ManagedUser> = [
    {
      title: "Conta",
      key: "name",
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Space size={6}>
            <Typography.Link onClick={() => onOpenUser(row.id)}>
              {row.name}
            </Typography.Link>
            {row.isManager ? (
              <Tag color="purple" icon={<CrownOutlined />}>
                Gestão
              </Tag>
            ) : null}
          </Space>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {row.email}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "Perfil",
      key: "role",
      width: 130,
      render: (_, row) =>
        row.role === "MASTER" ? (
          <Tag color="processing">Titular</Tag>
        ) : (
          <Tag color="geekblue">Cliente</Tag>
        ),
    },
    {
      title: "Licença",
      key: "license",
      width: 200,
      render: (_, row) => (
        <Space size={4} wrap>
          <LicenseTags license={row.license} />
        </Space>
      ),
    },
    {
      title: "Plano",
      key: "plan",
      width: 110,
      render: (_, row) => <PlanTag tier={row.license.planTier} />,
    },
    {
      title: "Acesso até",
      key: "until",
      width: 130,
      render: (_, row) =>
        row.license.licenseExempt
          ? "Ilimitado"
          : formatShortDate(
              row.license.inTrial
                ? row.license.trialEndsAt
                : row.license.subscriptionEndsAt,
            ),
    },
    {
      title: "Situação",
      key: "active",
      width: 110,
      render: (_, row) =>
        row.isActive ? <Tag color="success">Ativo</Tag> : <Tag>Inativo</Tag>,
    },
    {
      title: "Cadastro",
      key: "createdAt",
      width: 120,
      render: (_, row) => formatShortDate(row.createdAt),
    },
  ];

  const empty = <Empty description="Nenhuma conta encontrada" />;

  const search = (
    <Space wrap style={{ width: "100%" }}>
      <Input.Search
        allowClear
        placeholder="Buscar por nome ou e-mail"
        style={{ minWidth: 240 }}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        onSearch={(value) =>
          setFilters((f) => ({ ...f, q: value.trim() || undefined }))
        }
      />
      <Select
        allowClear
        placeholder="Perfil"
        style={{ minWidth: 140 }}
        value={filters.role}
        onChange={(role) => setFilters((f) => ({ ...f, role }))}
        options={[
          { value: "MASTER", label: "Titular" },
          { value: "USER", label: "Cliente" },
        ]}
      />
      <Select
        allowClear
        placeholder="Licença"
        style={{ minWidth: 180 }}
        value={filters.status}
        onChange={(status) => setFilters((f) => ({ ...f, status }))}
        options={STATUS_OPTIONS}
      />
      <Select
        allowClear
        placeholder="Plano"
        style={{ minWidth: 130 }}
        value={filters.planTier}
        onChange={(planTier) => setFilters((f) => ({ ...f, planTier }))}
        options={[
          { value: "STANDARD", label: "Padrão" },
          { value: "PREMIUM", label: "Premium" },
        ]}
      />
      <Select
        allowClear
        placeholder="Acesso"
        style={{ minWidth: 130 }}
        value={filters.state}
        onChange={(state) => setFilters((f) => ({ ...f, state }))}
        options={[
          { value: "active", label: "Ativos" },
          { value: "inactive", label: "Inativos" },
        ]}
      />
      <Button
        icon={<ReloadOutlined />}
        onClick={() => detachPromise(load(filters))}
      >
        Atualizar
      </Button>
    </Space>
  );

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card size="small">{search}</Card>

      {isMobile ? (
        <MobileCardList
          items={rows}
          loading={loading}
          rowKey={(row) => row.id}
          empty={empty}
          renderItem={(row) => (
            <Card
              size="small"
              styles={{ body: { padding: 14 } }}
              onClick={() => onOpenUser(row.id)}
            >
              <Typography.Text strong style={{ display: "block" }}>
                {row.name}
              </Typography.Text>
              <Typography.Text
                type="secondary"
                style={{
                  fontSize: 13,
                  display: "block",
                  overflowWrap: "anywhere",
                }}
              >
                {row.email}
              </Typography.Text>
              <Space size={4} wrap style={{ marginTop: 8 }}>
                <Tag color={row.role === "MASTER" ? "processing" : "geekblue"}>
                  {row.role === "MASTER" ? "Titular" : "Cliente"}
                </Tag>
                <LicenseTags license={row.license} />
                <PlanTag tier={row.license.planTier} />
                {row.isManager ? <Tag color="purple">Gestão</Tag> : null}
                {!row.isActive ? <Tag>Inativo</Tag> : null}
              </Space>
            </Card>
          )}
        />
      ) : (
        <Card>
          <Table
            rowKey="id"
            size="middle"
            loading={loading}
            dataSource={rows}
            columns={columns}
            scroll={{ x: "max-content" }}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (t) => `${t} conta(s)`,
            }}
            locale={{ emptyText: empty }}
          />
        </Card>
      )}
    </Space>
  );
}
