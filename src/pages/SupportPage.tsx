import {
  App,
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  List,
  Modal,
  Popconfirm,
  Row,
  Segmented,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import {
  ArrowLeftOutlined,
  PlusOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { TicketThread } from "../components/TicketThread";
import {
  closeTicket,
  createTicket,
  fetchMyTicket,
  fetchMyTickets,
  replyTicket,
} from "../services/financeApi";
import { useIsMobile } from "../hooks/useIsMobile";
import { usePageMeta } from "../hooks/usePageMeta";
import { detachPromise } from "../utils/detachPromise";
import {
  TICKET_CATEGORY_LABEL,
  TICKET_CATEGORY_OPTIONS,
  TICKET_STATUS_COLOR,
  TICKET_STATUS_LABEL,
  formatTicketMoment,
} from "../utils/ticketLabels";
import type { CreateTicketPayload, Ticket, TicketDetail } from "../types";

type Scope = "open" | "all";

/** Suporte do usuário: abre chamados/sugestões e acompanha as respostas. */
export function SupportPage() {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const [form] = Form.useForm<CreateTicketPayload>();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [scope, setScope] = useState<Scope>("open");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<TicketDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [sending, setSending] = useState(false);
  const [creating, setCreating] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  usePageMeta({
    title: "Suporte | Financeiro",
    description: "Abra chamados e envie sugestões para a equipe.",
    path: "/suporte",
    noIndex: true,
  });

  const load = useCallback(async (currentScope: Scope) => {
    setLoading(true);
    try {
      const list = await fetchMyTickets({ scope: currentScope });
      setTickets(list);
      return list;
    } catch {
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detachPromise(load(scope));
  }, [load, scope]);

  const open = useCallback(async (id: string) => {
    setLoadingDetail(true);
    try {
      const detail = await fetchMyTicket(id);
      setSelected(detail);
      // Abrir marca as respostas como lidas: a lista precisa refletir isso.
      setTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, unread: false } : t)),
      );
    } catch {
      /* aviso global */
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const onSend = async (body: string) => {
    if (!selected) return;
    setSending(true);
    try {
      const detail = await replyTicket(selected.id, body);
      setSelected(detail);
      await load(scope);
    } catch {
      /* aviso global */
    } finally {
      setSending(false);
    }
  };

  const onClose = async () => {
    if (!selected) return;
    try {
      const detail = await closeTicket(selected.id);
      setSelected(detail);
      message.success("Chamado encerrado. Obrigado!");
      await load(scope);
    } catch {
      /* aviso global */
    }
  };

  const onCreate = async () => {
    const values = await form.validateFields();
    setCreating(true);
    try {
      const detail = await createTicket(values);
      setModalOpen(false);
      form.resetFields();
      setSelected(detail);
      message.success(
        `Chamado #${detail.number} aberto. Já avisamos a equipe.`,
      );
      await load(scope);
    } catch {
      /* aviso global */
    } finally {
      setCreating(false);
    }
  };

  const list = (
    <Card
      title="Meus chamados"
      extra={
        <Button
          type="text"
          icon={<ReloadOutlined />}
          onClick={() => detachPromise(load(scope))}
          aria-label="Atualizar lista"
        />
      }
    >
      <Segmented
        block
        value={scope}
        onChange={(value) => setScope(value as Scope)}
        options={[
          { value: "open", label: "Em aberto" },
          { value: "all", label: "Todos" },
        ]}
        style={{ marginBottom: 12 }}
      />
      {loading ? (
        <div style={{ textAlign: "center", padding: 24 }}>
          <Spin />
        </div>
      ) : tickets.length ? (
        <List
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
                    {TICKET_STATUS_LABEL[ticket.status]}
                  </Tag>
                </Space>
                <Typography.Text ellipsis>{ticket.subject}</Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {TICKET_CATEGORY_LABEL[ticket.category]} ·{" "}
                  {formatTicketMoment(ticket.lastMessageAt)}
                </Typography.Text>
              </Space>
            </List.Item>
          )}
        />
      ) : (
        <Empty
          description={
            scope === "open"
              ? "Nenhum chamado em aberto"
              : "Você ainda não abriu chamados"
          }
        />
      )}
    </Card>
  );

  const detail = (
    <Card
      title={selected ? `Chamado #${selected.number}` : "Conversa"}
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
      loading={loadingDetail}
    >
      {selected ? (
        <TicketThread
          ticket={selected}
          sending={sending}
          onSend={(body) => onSend(body)}
          footer={
            selected.status !== "CLOSED" ? (
              <Popconfirm
                title="Encerrar este chamado?"
                description="Você pode reabrir enviando uma nova mensagem."
                okText="Encerrar"
                cancelText="Cancelar"
                onConfirm={() => detachPromise(onClose())}
              >
                <Button size="small">Encerrar chamado</Button>
              </Popconfirm>
            ) : null
          }
        />
      ) : (
        <Empty description="Escolha um chamado para ver a conversa" />
      )}
    </Card>
  );

  return (
    <div>
      <PageHeader
        title="Suporte e sugestões"
        description="Fale com a equipe: dúvidas, problemas, cobrança ou ideias para o sistema."
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setModalOpen(true)}
          >
            Abrir chamado
          </Button>
        }
      />

      {isMobile ? (
        selected ? (
          detail
        ) : (
          list
        )
      ) : (
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={9}>
            {list}
          </Col>
          <Col xs={24} lg={15}>
            {detail}
          </Col>
        </Row>
      )}

      <Modal
        open={modalOpen}
        title="Abrir chamado"
        okText="Enviar"
        cancelText="Cancelar"
        confirmLoading={creating}
        onOk={() => detachPromise(onCreate())}
        onCancel={() => setModalOpen(false)}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ category: "SUPPORT" }}
        >
          <Form.Item
            name="category"
            label="Assunto"
            rules={[{ required: true, message: "Escolha o assunto" }]}
          >
            <Select options={TICKET_CATEGORY_OPTIONS} />
          </Form.Item>
          <Form.Item
            name="subject"
            label="Título"
            rules={[
              { required: true, message: "Informe um título" },
              { min: 4, message: "Use ao menos 4 caracteres" },
              { max: 180, message: "Máximo de 180 caracteres" },
            ]}
          >
            <Input placeholder="Resuma em uma linha" maxLength={180} />
          </Form.Item>
          <Form.Item
            name="message"
            label="Descrição"
            rules={[
              { required: true, message: "Descreva o que precisa" },
              {
                min: 10,
                message: "Conte um pouco mais (mínimo 10 caracteres)",
              },
            ]}
          >
            <Input.TextArea
              rows={5}
              maxLength={4000}
              showCount
              placeholder="Explique o que aconteceu ou o que gostaria de ver no sistema."
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
