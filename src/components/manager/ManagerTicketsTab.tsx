import {
  App,
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Input,
  List,
  Row,
  Segmented,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import { ArrowLeftOutlined, ReloadOutlined } from "@ant-design/icons";
import { useCallback, useEffect, useState } from "react";
import {
  fetchManagerTicket,
  fetchManagerTickets,
  replyManagerTicket,
  updateManagerTicket,
} from "../../services/financeApi";
import { TicketThread } from "../TicketThread";
import { useIsMobile } from "../../hooks/useIsMobile";
import { detachPromise } from "../../utils/detachPromise";
import {
  TICKET_CATEGORY_LABEL,
  TICKET_PRIORITY_COLOR,
  TICKET_PRIORITY_LABEL,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_COLOR,
  TICKET_STATUS_LABEL_MANAGER,
  TICKET_STATUS_OPTIONS,
  formatTicketMoment,
} from "../../utils/ticketLabels";
import type {
  Ticket,
  TicketDetail,
  TicketPriority,
  TicketStatus,
} from "../../types";

type Props = {
  /** Muda quando a visão geral pede atualização da fila. */
  refreshKey: number;
  onChanged?: () => void;
};

/** Fila de atendimento: responde, muda situação e prioridade dos chamados. */
export function ManagerTicketsTab({ refreshKey, onChanged }: Props) {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [scope, setScope] = useState<"open" | "all">("open");
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<TicketDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (currentScope: "open" | "all", q?: string) => {
    setLoading(true);
    try {
      setTickets(await fetchManagerTickets({ scope: currentScope, q }));
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detachPromise(load(scope, query));
  }, [load, scope, query, refreshKey]);

  const open = async (id: string) => {
    setLoadingDetail(true);
    try {
      setSelected(await fetchManagerTicket(id));
      setTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, unread: false } : t)),
      );
      onChanged?.();
    } catch {
      /* aviso global */
    } finally {
      setLoadingDetail(false);
    }
  };

  const onSend = async (body: string, internal: boolean) => {
    if (!selected) return;
    setSending(true);
    try {
      setSelected(await replyManagerTicket(selected.id, body, internal));
      message.success(internal ? "Nota interna salva." : "Resposta enviada.");
      await load(scope, query);
      onChanged?.();
    } catch {
      /* aviso global */
    } finally {
      setSending(false);
    }
  };

  const patch = async (payload: {
    status?: TicketStatus;
    priority?: TicketPriority;
  }) => {
    if (!selected) return;
    setSaving(true);
    try {
      setSelected(await updateManagerTicket(selected.id, payload));
      await load(scope, query);
      onChanged?.();
    } catch {
      /* aviso global */
    } finally {
      setSaving(false);
    }
  };

  const list = (
    <Card
      title="Fila de atendimento"
      extra={
        <Button
          type="text"
          icon={<ReloadOutlined />}
          onClick={() => detachPromise(load(scope, query))}
          aria-label="Atualizar fila"
        />
      }
    >
      <Space direction="vertical" size={10} style={{ width: "100%" }}>
        <Segmented
          block
          value={scope}
          onChange={(value) => setScope(value as "open" | "all")}
          options={[
            { value: "open", label: "Em aberto" },
            { value: "all", label: "Todos" },
          ]}
        />
        <Input.Search
          allowClear
          placeholder="Buscar por assunto, nome ou e-mail"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onSearch={(value) => setQuery(value.trim() || undefined)}
        />
      </Space>

      {loading ? (
        <div style={{ textAlign: "center", padding: 24 }}>
          <Spin />
        </div>
      ) : tickets.length ? (
        <List
          style={{ marginTop: 8 }}
          dataSource={tickets}
          itemLayout="vertical"
          renderItem={(ticket) => (
            <List.Item
              key={ticket.id}
              onClick={() => detachPromise(open(ticket.id))}
              style={{
                cursor: "pointer",
                borderRadius: 10,
                padding: "10px 12px",
                background:
                  selected?.id === ticket.id
                    ? "rgba(26, 147, 111, 0.08)"
                    : undefined,
              }}
            >
              <Space direction="vertical" size={4} style={{ width: "100%" }}>
                <Space size={8} wrap>
                  <Badge dot={ticket.unread}>
                    <Typography.Text strong>#{ticket.number}</Typography.Text>
                  </Badge>
                  <Tag color={TICKET_STATUS_COLOR[ticket.status]}>
                    {TICKET_STATUS_LABEL_MANAGER[ticket.status]}
                  </Tag>
                  <Tag color={TICKET_PRIORITY_COLOR[ticket.priority]}>
                    {TICKET_PRIORITY_LABEL[ticket.priority]}
                  </Tag>
                </Space>
                <Typography.Text ellipsis>{ticket.subject}</Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {ticket.requester?.name ?? "Conta removida"} ·{" "}
                  {TICKET_CATEGORY_LABEL[ticket.category]} ·{" "}
                  {formatTicketMoment(ticket.lastMessageAt)}
                </Typography.Text>
              </Space>
            </List.Item>
          )}
        />
      ) : (
        <Empty
          style={{ marginTop: 12 }}
          description={
            scope === "open" ? "Nenhum chamado em aberto" : "Nenhum chamado"
          }
        />
      )}
    </Card>
  );

  const detail = (
    <Card
      title={selected ? `Chamado #${selected.number}` : "Conversa"}
      loading={loadingDetail}
      extra={
        isMobile && selected ? (
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => setSelected(null)}
          >
            Voltar
          </Button>
        ) : null
      }
    >
      {selected ? (
        <Space direction="vertical" size={12} style={{ width: "100%" }}>
          <Space wrap>
            <Typography.Text type="secondary">
              {selected.requester
                ? `${selected.requester.name} · ${selected.requester.email}`
                : "Conta removida"}
            </Typography.Text>
          </Space>

          <Space wrap>
            <Select
              value={selected.status}
              style={{ minWidth: 180 }}
              loading={saving}
              options={TICKET_STATUS_OPTIONS}
              onChange={(status) => detachPromise(patch({ status }))}
            />
            <Select
              value={selected.priority}
              style={{ minWidth: 140 }}
              loading={saving}
              options={TICKET_PRIORITY_OPTIONS}
              onChange={(priority) => detachPromise(patch({ priority }))}
            />
          </Space>

          <TicketThread
            manager
            ticket={selected}
            sending={sending}
            onSend={onSend}
          />
        </Space>
      ) : (
        <Empty description="Escolha um chamado para atender" />
      )}
    </Card>
  );

  if (isMobile) {
    return selected ? detail : list;
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={9}>
        {list}
      </Col>
      <Col xs={24} lg={15}>
        {detail}
      </Col>
    </Row>
  );
}
