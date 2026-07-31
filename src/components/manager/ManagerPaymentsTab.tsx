import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Empty,
  Input,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { CloudSyncOutlined, ReloadOutlined } from "@ant-design/icons";
import { useCallback, useEffect, useState } from "react";
import {
  fetchManagerPayments,
  reconcileAllSubscriptions,
} from "../../services/financeApi";
import { MobileCardList } from "../MobileCardList";
import { useIsMobile } from "../../hooks/useIsMobile";
import { detachPromise } from "../../utils/detachPromise";
import { formatCents } from "../../utils/currency";
import { LicenseTags, PlanTag, formatShortDate } from "./licenseView";
import type {
  ManagedUser,
  ManagedUserFilters,
  ManagerPayments,
} from "../../types";

type Props = {
  onOpenUser: (userId: string) => void;
  refreshKey: number;
  onChanged?: () => void;
};

const STATUS_OPTIONS = [
  { value: "TRIALING", label: "Teste grátis" },
  { value: "ACTIVE", label: "Licença ativa" },
  { value: "PAST_DUE", label: "Pagamento pendente" },
  { value: "CANCELED", label: "Cancelada" },
  { value: "EXPIRED", label: "Expirada" },
];

/** Assinaturas das contas titulares: receita, situação e faturas no Stripe. */
export function ManagerPaymentsTab({
  onOpenUser,
  refreshKey,
  onChanged,
}: Props) {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const [data, setData] = useState<ManagerPayments | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [filters, setFilters] = useState<ManagedUserFilters>({});
  const [term, setTerm] = useState("");

  const load = useCallback(async (current: ManagedUserFilters) => {
    setLoading(true);
    try {
      setData(await fetchManagerPayments(current));
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detachPromise(load(filters));
  }, [load, filters, refreshKey]);

  const onReconcile = async () => {
    setSyncing(true);
    try {
      const result = await reconcileAllSubscriptions();
      message.success(
        `Reconciliação concluída: ${result.checked} assinatura(s) consultada(s), ${result.updated} atualizada(s)${
          result.failed ? `, ${result.failed} com falha` : ""
        }.`,
      );
      await load(filters);
      onChanged?.();
    } catch {
      /* aviso global */
    } finally {
      setSyncing(false);
    }
  };

  const accounts = data?.accounts ?? [];
  const currency = data?.currency ?? "BRL";

  const columns: ColumnsType<ManagedUser> = [
    {
      title: "Conta",
      key: "name",
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Typography.Link onClick={() => onOpenUser(row.id)}>
            {row.name}
          </Typography.Link>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {row.email}
          </Typography.Text>
        </Space>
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
      title: "Mensalidade",
      key: "amount",
      width: 130,
      render: (_, row) =>
        row.license.licenseExempt || !row.license.monthlyCents
          ? "—"
          : formatCents(row.license.monthlyCents, currency),
    },
    {
      title: "Renovação",
      key: "renewal",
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
      title: "Stripe",
      key: "stripe",
      width: 110,
      render: (_, row) =>
        row.hasStripe ? (
          <Tag color="green">Cadastrado</Tag>
        ) : (
          <Tag>Sem cadastro</Tag>
        ),
    },
  ];

  const empty = <Empty description="Nenhuma conta encontrada" />;

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      {data && !data.paymentConfigured ? (
        <Alert
          type="warning"
          showIcon
          message="Stripe não configurado neste servidor"
          description="Sem STRIPE_SECRET_KEY as cobranças e as faturas não ficam disponíveis."
        />
      ) : null}

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card loading={loading}>
            <Statistic
              title="Receita mensal recorrente"
              value={(data?.mrrCents ?? 0) / 100}
              precision={2}
              prefix="R$"
            />
          </Card>
        </Col>
        <Col xs={24} md={16}>
          <Card loading={loading}>
            <Space wrap>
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
                placeholder="Licença"
                style={{ minWidth: 180 }}
                value={filters.status}
                onChange={(status) => setFilters((f) => ({ ...f, status }))}
                options={STATUS_OPTIONS}
              />
              <Button
                icon={<ReloadOutlined />}
                onClick={() => detachPromise(load(filters))}
              >
                Atualizar
              </Button>
              <Button
                icon={<CloudSyncOutlined />}
                loading={syncing}
                onClick={() => detachPromise(onReconcile())}
              >
                Reconciliar com o Stripe
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>

      {isMobile ? (
        <MobileCardList
          items={accounts}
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
                <LicenseTags license={row.license} />
                <PlanTag tier={row.license.planTier} />
              </Space>
              <Typography.Text
                type="secondary"
                style={{ display: "block", marginTop: 8, fontSize: 12 }}
              >
                {row.license.licenseExempt || !row.license.monthlyCents
                  ? "Sem cobrança"
                  : `${formatCents(row.license.monthlyCents, currency)}/mês`}{" "}
                ·{" "}
                {row.license.licenseExempt
                  ? "acesso ilimitado"
                  : `até ${formatShortDate(
                      row.license.inTrial
                        ? row.license.trialEndsAt
                        : row.license.subscriptionEndsAt,
                    )}`}
              </Typography.Text>
            </Card>
          )}
        />
      ) : (
        <Card>
          <Table
            rowKey="id"
            size="middle"
            loading={loading}
            dataSource={accounts}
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
