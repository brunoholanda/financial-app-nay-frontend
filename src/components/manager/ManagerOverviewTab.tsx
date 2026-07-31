import {
  Alert,
  Card,
  Col,
  Empty,
  List,
  Row,
  Space,
  Statistic,
  Tag,
  Typography,
} from "antd";
import {
  CrownOutlined,
  MessageOutlined,
  TeamOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { formatCents } from "../../utils/currency";
import { formatShortDate } from "./licenseView";
import type { ManagerOverview } from "../../types";

type Props = {
  data: ManagerOverview | null;
  loading: boolean;
  /** Abre a aba de chamados (atalho dos avisos). */
  onOpenTickets: () => void;
  onOpenUser: (userId: string) => void;
};

/** Painel de abertura da gestão: contas, receita e fila de atendimento. */
export function ManagerOverviewTab({
  data,
  loading,
  onOpenTickets,
  onOpenUser,
}: Props) {
  const currency = data?.currency ?? "BRL";

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      {data && data.tickets.waitingManager > 0 ? (
        <Alert
          type="warning"
          showIcon
          icon={<MessageOutlined />}
          message={`${data.tickets.waitingManager} chamado(s) aguardando sua resposta.`}
          action={
            <Typography.Link onClick={onOpenTickets}>Atender</Typography.Link>
          }
        />
      ) : null}

      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card loading={loading}>
            <Statistic
              title="Receita mensal"
              value={(data?.revenue.mrrCents ?? 0) / 100}
              precision={2}
              prefix="R$"
            />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {data?.revenue.payingStandard ?? 0} padrão ·{" "}
              {data?.revenue.payingPremium ?? 0} premium
            </Typography.Text>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card loading={loading}>
            <Statistic
              title="Contas titulares"
              value={data?.users.masters ?? 0}
              prefix={<CrownOutlined />}
            />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {data?.users.signupsLast30 ?? 0} cadastro(s) em 30 dias
            </Typography.Text>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card loading={loading}>
            <Statistic
              title="Usuários"
              value={data?.users.total ?? 0}
              prefix={<TeamOutlined />}
            />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {data?.users.active ?? 0} ativo(s) · {data?.users.clients ?? 0}{" "}
              cliente(s)
            </Typography.Text>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card loading={loading}>
            <Statistic
              title="Acessos bloqueados"
              value={data?.licenses.blocked ?? 0}
              prefix={<WarningOutlined />}
              valueStyle={
                (data?.licenses.blocked ?? 0) > 0
                  ? { color: "#c0392b" }
                  : undefined
              }
            />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {data?.licenses.pastDue ?? 0} com pagamento pendente
            </Typography.Text>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Licenças" loading={loading}>
            <Space size={[8, 8]} wrap>
              <Tag color="blue">Teste: {data?.licenses.trialing ?? 0}</Tag>
              <Tag color="green">Ativas: {data?.licenses.active ?? 0}</Tag>
              <Tag color="orange">Pendentes: {data?.licenses.pastDue ?? 0}</Tag>
              <Tag>Canceladas: {data?.licenses.canceled ?? 0}</Tag>
              <Tag color="purple">Isentas: {data?.licenses.exempt ?? 0}</Tag>
            </Space>
            <div style={{ marginTop: 14 }}>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {data?.workspaces ?? 0} espaço(s) de trabalho ·{" "}
                {data?.documents ?? 0} documento(s) armazenado(s) · ticket médio{" "}
                {formatCents(
                  data &&
                    data.revenue.payingStandard + data.revenue.payingPremium
                    ? Math.round(
                        data.revenue.mrrCents /
                          (data.revenue.payingStandard +
                            data.revenue.payingPremium),
                      )
                    : 0,
                  currency,
                )}
              </Typography.Text>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Testes terminando" loading={loading}>
            {data?.trialsEndingSoon.length ? (
              <List
                size="small"
                dataSource={data.trialsEndingSoon}
                renderItem={(item) => (
                  <List.Item
                    onClick={() => onOpenUser(item.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <List.Item.Meta
                      title={item.name}
                      description={item.email}
                    />
                    <Space direction="vertical" size={0} align="end">
                      <Tag color={item.daysLeft <= 2 ? "red" : "orange"}>
                        {item.daysLeft} dia(s)
                      </Tag>
                      <Typography.Text
                        type="secondary"
                        style={{ fontSize: 11 }}
                      >
                        até {formatShortDate(item.trialEndsAt)}
                      </Typography.Text>
                    </Space>
                  </List.Item>
                )}
              />
            ) : (
              <Empty description="Nenhum teste terminando nos próximos dias" />
            )}
          </Card>
        </Col>
      </Row>

      <Card title="Chamados" loading={loading}>
        <Row gutter={[16, 16]}>
          <Col xs={8}>
            <Statistic title="Em aberto" value={data?.tickets.open ?? 0} />
          </Col>
          <Col xs={8}>
            <Statistic
              title="Aguardando resposta"
              value={data?.tickets.waitingManager ?? 0}
              valueStyle={
                (data?.tickets.waitingManager ?? 0) > 0
                  ? { color: "#c0392b" }
                  : undefined
              }
            />
          </Col>
          <Col xs={8}>
            <Statistic title="Total" value={data?.tickets.total ?? 0} />
          </Col>
        </Row>
      </Card>
    </Space>
  );
}
