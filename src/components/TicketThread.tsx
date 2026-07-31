import { Button, Checkbox, Empty, Input, Space, Tag, Typography } from "antd";
import { SendOutlined } from "@ant-design/icons";
import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import type { TicketDetail } from "../types";
import {
  TICKET_CATEGORY_LABEL,
  TICKET_STATUS_COLOR,
  TICKET_STATUS_LABEL,
  TICKET_STATUS_LABEL_MANAGER,
  formatTicketMoment,
} from "../utils/ticketLabels";

const Messages = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 46vh;
  overflow-y: auto;
  padding: 4px 2px 8px;

  @media (max-width: 767px) {
    max-height: none;
  }
`;

const Bubble = styled.div<{ $mine: boolean; $internal: boolean }>`
  align-self: ${(p) => (p.$mine ? "flex-end" : "flex-start")};
  max-width: min(560px, 88%);
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid ${(p) => (p.$internal ? "#f0c36d" : p.theme.colors.border)};
  background: ${(p) =>
    p.$internal
      ? "rgba(240, 195, 109, 0.14)"
      : p.$mine
        ? "rgba(26, 147, 111, 0.12)"
        : p.theme.colors.surface};
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

const Meta = styled.div`
  font-size: 11px;
  color: ${(p) => p.theme.colors.textMuted};
  margin-bottom: 4px;
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
`;

type TicketThreadProps = {
  ticket: TicketDetail;
  /** true na área de gestão: habilita a nota interna e troca os rótulos. */
  manager?: boolean;
  sending?: boolean;
  onSend: (body: string, internal: boolean) => Promise<void> | void;
  /** Ações extras exibidas acima da caixa de resposta. */
  footer?: React.ReactNode;
};

/**
 * Conversa de um chamado: histórico de mensagens e caixa de resposta. Serve
 * tanto para o usuário quanto para a gestão (que também escreve nota interna).
 */
export function TicketThread({
  ticket,
  manager = false,
  sending = false,
  onSend,
  footer,
}: TicketThreadProps) {
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [ticket.id, ticket.messages.length]);

  const statusLabel = manager
    ? TICKET_STATUS_LABEL_MANAGER[ticket.status]
    : TICKET_STATUS_LABEL[ticket.status];
  const closed = ticket.status === "CLOSED";

  const submit = async () => {
    const text = body.trim();
    if (!text) return;
    await onSend(text, internal);
    setBody("");
    setInternal(false);
  };

  return (
    <Space direction="vertical" size={12} style={{ width: "100%" }}>
      <div>
        <Typography.Text strong style={{ fontSize: 15 }}>
          #{ticket.number} · {ticket.subject}
        </Typography.Text>
        <div style={{ marginTop: 6 }}>
          <Space size={6} wrap>
            <Tag color={TICKET_STATUS_COLOR[ticket.status]}>{statusLabel}</Tag>
            <Tag>{TICKET_CATEGORY_LABEL[ticket.category]}</Tag>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Aberto em {formatTicketMoment(ticket.createdAt)}
            </Typography.Text>
          </Space>
        </div>
      </div>

      {ticket.messages.length ? (
        <Messages>
          {ticket.messages.map((msg) => (
            <Bubble
              key={msg.id}
              $mine={manager ? msg.fromManager : !msg.fromManager}
              $internal={msg.isInternal}
            >
              <Meta>
                <span>{msg.authorName}</span>
                <span>·</span>
                <span>{formatTicketMoment(msg.createdAt)}</span>
                {msg.isInternal ? <Tag color="gold">nota interna</Tag> : null}
              </Meta>
              {msg.body}
            </Bubble>
          ))}
          <div ref={bottom} />
        </Messages>
      ) : (
        <Empty description="Nenhuma mensagem" />
      )}

      {footer}

      {closed ? (
        <Typography.Text type="secondary">
          {manager
            ? "Chamado encerrado. Reabra alterando a situação para responder."
            : "Chamado encerrado. Envie uma mensagem para reabrir."}
        </Typography.Text>
      ) : null}

      <Space direction="vertical" size={8} style={{ width: "100%" }}>
        <Input.TextArea
          rows={3}
          maxLength={4000}
          showCount
          placeholder={
            internal
              ? "Nota interna — o cliente não vê esta mensagem"
              : "Escreva sua mensagem"
          }
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <Space wrap>
          <Button
            type="primary"
            icon={<SendOutlined />}
            loading={sending}
            disabled={!body.trim()}
            onClick={() => void submit()}
          >
            {internal ? "Salvar nota" : "Enviar mensagem"}
          </Button>
          {manager ? (
            <Checkbox
              checked={internal}
              onChange={(e) => setInternal(e.target.checked)}
            >
              Nota interna
            </Checkbox>
          ) : null}
        </Space>
      </Space>
    </Space>
  );
}
