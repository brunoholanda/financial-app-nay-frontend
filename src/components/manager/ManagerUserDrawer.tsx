import {
  App,
  Button,
  Card,
  Descriptions,
  Drawer,
  Empty,
  InputNumber,
  List,
  Popconfirm,
  Space,
  Spin,
  Switch,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { CloudSyncOutlined, CrownOutlined } from "@ant-design/icons";
import { useCallback, useEffect, useState } from "react";
import {
  fetchManagedUser,
  syncManagedUser,
  updateManagedUser,
} from "../../services/financeApi";
import { detachPromise } from "../../utils/detachPromise";
import { formatCents } from "../../utils/currency";
import { LicenseTags, PlanTag, formatShortDate } from "./licenseView";
import type {
  BillingInvoice,
  ManagedUserDetail,
  UpdateManagedUserPayload,
} from "../../types";

type Props = {
  userId: string | null;
  onClose: () => void;
  /** Chamado depois de qualquer alteração, para recarregar as listas. */
  onChanged?: () => void;
};

const INVOICE_STATUS_LABEL: Record<string, string> = {
  draft: "Rascunho",
  open: "Aberta",
  paid: "Paga",
  uncollectible: "Não recebida",
  void: "Cancelada",
};

/** Ficha completa da conta: licença, plano, espaços, clientes e faturas. */
export function ManagerUserDrawer({ userId, onClose, onChanged }: Props) {
  const { message } = App.useApp();
  const [detail, setDetail] = useState<ManagedUserDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [trialDays, setTrialDays] = useState(15);
  const [accessDays, setAccessDays] = useState(30);

  const load = useCallback(async (id: string) => {
    setLoading(true);
    try {
      setDetail(await fetchManagedUser(id));
    } catch {
      /* aviso global */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userId) {
      detachPromise(load(userId));
    } else {
      setDetail(null);
    }
  }, [load, userId]);

  const apply = async (
    payload: UpdateManagedUserPayload,
    successText: string,
  ) => {
    if (!userId) return;
    setSaving(true);
    try {
      setDetail(await updateManagedUser(userId, payload));
      message.success(successText);
      onChanged?.();
    } catch {
      /* aviso global */
    } finally {
      setSaving(false);
    }
  };

  const onSync = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      setDetail(await syncManagedUser(userId));
      message.success("Assinatura reconsultada no Stripe.");
      onChanged?.();
    } catch {
      /* aviso global */
    } finally {
      setSaving(false);
    }
  };

  const invoiceColumns: ColumnsType<BillingInvoice> = [
    {
      title: "Fatura",
      key: "number",
      render: (_, row) => row.number ?? row.id.slice(-8),
    },
    {
      title: "Emissão",
      key: "createdAt",
      render: (_, row) => formatShortDate(row.createdAt),
    },
    {
      title: "Valor",
      key: "amount",
      render: (_, row) =>
        formatCents(row.amountPaidCents || row.amountDueCents, row.currency),
    },
    {
      title: "Situação",
      key: "status",
      render: (_, row) => (
        <Tag color={row.status === "paid" ? "green" : "orange"}>
          {INVOICE_STATUS_LABEL[row.status ?? ""] ?? row.status ?? "—"}
        </Tag>
      ),
    },
    {
      title: "",
      key: "link",
      render: (_, row) =>
        row.hostedUrl ? (
          <Typography.Link
            href={row.hostedUrl}
            target="_blank"
            rel="noreferrer"
          >
            Abrir
          </Typography.Link>
        ) : null,
    },
  ];

  const license = detail?.license;
  const isClient = detail?.role === "USER";

  return (
    <Drawer
      open={Boolean(userId)}
      onClose={onClose}
      width={640}
      title={detail ? detail.name : "Conta"}
      destroyOnHidden
    >
      {loading && !detail ? (
        <div style={{ textAlign: "center", padding: 48 }}>
          <Spin />
        </div>
      ) : detail ? (
        <Space direction="vertical" size={16} style={{ width: "100%" }}>
          <Card size="small" title="Cadastro">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="E-mail">
                {detail.email}
              </Descriptions.Item>
              <Descriptions.Item label="Perfil">
                <Space size={4} wrap>
                  <Tag
                    color={detail.role === "MASTER" ? "processing" : "geekblue"}
                  >
                    {detail.role === "MASTER" ? "Titular" : "Cliente"}
                  </Tag>
                  {detail.isManager ? (
                    <Tag color="purple" icon={<CrownOutlined />}>
                      Gestão
                    </Tag>
                  ) : null}
                  {detail.isActive ? (
                    <Tag color="success">Ativo</Tag>
                  ) : (
                    <Tag>Inativo</Tag>
                  )}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Cadastro">
                {formatShortDate(detail.createdAt)}
              </Descriptions.Item>
              {isClient ? (
                <Descriptions.Item label="Licença mantida por">
                  {detail.ownerName
                    ? `${detail.ownerName} (${detail.ownerEmail})`
                    : "—"}
                </Descriptions.Item>
              ) : null}
              <Descriptions.Item label="Documentos">
                {detail.documentLimit === null
                  ? `${detail.documentsUsed} · sem limite`
                  : `${detail.documentsUsed} de ${detail.documentLimit}`}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card
            size="small"
            title="Licença"
            extra={
              detail.hasStripe ? (
                <Button
                  size="small"
                  icon={<CloudSyncOutlined />}
                  loading={saving}
                  onClick={() => detachPromise(onSync())}
                >
                  Reconsultar Stripe
                </Button>
              ) : null
            }
          >
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Situação">
                {license ? <LicenseTags license={license} /> : "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Plano">
                {license ? <PlanTag tier={license.planTier} /> : "—"}
                {license?.monthlyCents ? (
                  <Typography.Text type="secondary">
                    {formatCents(license.monthlyCents)}/mês
                  </Typography.Text>
                ) : null}
              </Descriptions.Item>
              <Descriptions.Item label="Fim do teste">
                {formatShortDate(license?.trialEndsAt ?? null)}
              </Descriptions.Item>
              <Descriptions.Item label="Acesso pago até">
                {formatShortDate(license?.subscriptionEndsAt ?? null)}
              </Descriptions.Item>
              <Descriptions.Item label="Dias restantes">
                {license?.licenseExempt || license?.daysLeft === null
                  ? "Ilimitado"
                  : `${license?.daysLeft ?? 0} dia(s)`}
              </Descriptions.Item>
              <Descriptions.Item label="Stripe">
                {detail.stripeCustomerId ?? "—"}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card size="small" title="Ações">
            <Space direction="vertical" size={12} style={{ width: "100%" }}>
              <Space align="center" wrap>
                <Switch
                  checked={detail.isActive}
                  loading={saving}
                  onChange={(value) =>
                    detachPromise(
                      apply(
                        { isActive: value },
                        value ? "Conta reativada." : "Conta desativada.",
                      ),
                    )
                  }
                />
                <Typography.Text>Conta ativa (permite login)</Typography.Text>
              </Space>

              {detail.role === "MASTER" ? (
                <>
                  <Space align="center" wrap>
                    <Switch
                      checked={detail.license.licenseExempt}
                      loading={saving}
                      onChange={(value) =>
                        detachPromise(
                          apply(
                            { licenseExempt: value },
                            value
                              ? "Conta isenta de cobrança."
                              : "Isenção removida.",
                          ),
                        )
                      }
                    />
                    <Typography.Text>
                      Isenta de licença (uso sem cobrança e sem limite)
                    </Typography.Text>
                  </Space>

                  <Space align="center" wrap>
                    <Switch
                      checked={detail.license.planTier === "PREMIUM"}
                      loading={saving}
                      onChange={(value) =>
                        detachPromise(
                          apply(
                            { planTier: value ? "PREMIUM" : "STANDARD" },
                            "Plano atualizado.",
                          ),
                        )
                      }
                    />
                    <Typography.Text>
                      Plano Premium (documentos sem limite)
                    </Typography.Text>
                  </Space>

                  <Space wrap>
                    <InputNumber
                      min={1}
                      max={365}
                      value={trialDays}
                      onChange={(v) => setTrialDays(v ?? 15)}
                      addonAfter="dias"
                      style={{ width: 130 }}
                    />
                    <Button
                      loading={saving}
                      onClick={() =>
                        detachPromise(
                          apply(
                            { extendTrialDays: trialDays },
                            "Teste grátis estendido.",
                          ),
                        )
                      }
                    >
                      Estender teste
                    </Button>
                  </Space>

                  <Space wrap>
                    <InputNumber
                      min={1}
                      max={365}
                      value={accessDays}
                      onChange={(v) => setAccessDays(v ?? 30)}
                      addonAfter="dias"
                      style={{ width: 130 }}
                    />
                    <Button
                      loading={saving}
                      onClick={() =>
                        detachPromise(
                          apply(
                            { grantAccessDays: accessDays },
                            "Acesso liberado manualmente.",
                          ),
                        )
                      }
                    >
                      Liberar acesso
                    </Button>
                  </Space>
                </>
              ) : null}

              <Popconfirm
                title={
                  detail.isManager
                    ? "Remover o acesso de gestão desta conta?"
                    : "Dar acesso total de gestão a esta conta?"
                }
                okText="Confirmar"
                cancelText="Cancelar"
                onConfirm={() =>
                  detachPromise(
                    apply(
                      { isManager: !detail.isManager },
                      detail.isManager
                        ? "Acesso de gestão removido."
                        : "Acesso de gestão concedido.",
                    ),
                  )
                }
              >
                <Button danger={detail.isManager} loading={saving}>
                  {detail.isManager
                    ? "Remover acesso de gestão"
                    : "Conceder acesso de gestão"}
                </Button>
              </Popconfirm>
            </Space>
          </Card>

          {detail.role === "MASTER" ? (
            <Card size="small" title={`Espaços (${detail.workspaces.length})`}>
              {detail.workspaces.length ? (
                <List
                  size="small"
                  dataSource={detail.workspaces}
                  renderItem={(ws) => (
                    <List.Item>
                      <List.Item.Meta
                        title={ws.name}
                        description={ws.businessType}
                      />
                    </List.Item>
                  )}
                />
              ) : (
                <Empty description="Nenhum espaço criado" />
              )}
            </Card>
          ) : null}

          {detail.role === "MASTER" ? (
            <Card size="small" title={`Clientes (${detail.clients.length})`}>
              {detail.clients.length ? (
                <List
                  size="small"
                  dataSource={detail.clients}
                  renderItem={(client) => (
                    <List.Item>
                      <List.Item.Meta
                        title={client.name}
                        description={client.email}
                      />
                      {client.isActive ? (
                        <Tag color="success">Ativo</Tag>
                      ) : (
                        <Tag>Inativo</Tag>
                      )}
                    </List.Item>
                  )}
                />
              ) : (
                <Empty description="Nenhum usuário cliente" />
              )}
            </Card>
          ) : null}

          <Card size="small" title="Faturas">
            {detail.invoices.length ? (
              <Table
                rowKey="id"
                size="small"
                dataSource={detail.invoices}
                columns={invoiceColumns}
                pagination={false}
                scroll={{ x: "max-content" }}
              />
            ) : (
              <Empty description="Nenhuma fatura no Stripe" />
            )}
          </Card>
        </Space>
      ) : (
        <Empty description="Conta não encontrada" />
      )}
    </Drawer>
  );
}
