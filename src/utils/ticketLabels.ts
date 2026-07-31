import type { TicketCategory, TicketPriority, TicketStatus } from "../types";

export const TICKET_CATEGORY_LABEL: Record<TicketCategory, string> = {
  SUPPORT: "Suporte",
  SUGGESTION: "Sugestão",
  BUG: "Erro no sistema",
  BILLING: "Cobrança",
  OTHER: "Outro assunto",
};

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  OPEN: "Aberto",
  IN_PROGRESS: "Em atendimento",
  WAITING_USER: "Aguardando você",
  RESOLVED: "Resolvido",
  CLOSED: "Encerrado",
};

/** Do ponto de vista da gestão, «aguardando você» é «aguardando o cliente». */
export const TICKET_STATUS_LABEL_MANAGER: Record<TicketStatus, string> = {
  ...TICKET_STATUS_LABEL,
  WAITING_USER: "Aguardando cliente",
};

export const TICKET_STATUS_COLOR: Record<TicketStatus, string> = {
  OPEN: "blue",
  IN_PROGRESS: "geekblue",
  WAITING_USER: "orange",
  RESOLVED: "green",
  CLOSED: "default",
};

export const TICKET_PRIORITY_LABEL: Record<TicketPriority, string> = {
  LOW: "Baixa",
  NORMAL: "Normal",
  HIGH: "Alta",
  URGENT: "Urgente",
};

export const TICKET_PRIORITY_COLOR: Record<TicketPriority, string> = {
  LOW: "default",
  NORMAL: "blue",
  HIGH: "orange",
  URGENT: "red",
};

export const TICKET_CATEGORY_OPTIONS = (
  Object.keys(TICKET_CATEGORY_LABEL) as TicketCategory[]
).map((value) => ({ value, label: TICKET_CATEGORY_LABEL[value] }));

export const TICKET_STATUS_OPTIONS = (
  Object.keys(TICKET_STATUS_LABEL_MANAGER) as TicketStatus[]
).map((value) => ({ value, label: TICKET_STATUS_LABEL_MANAGER[value] }));

export const TICKET_PRIORITY_OPTIONS = (
  Object.keys(TICKET_PRIORITY_LABEL) as TicketPriority[]
).map((value) => ({ value, label: TICKET_PRIORITY_LABEL[value] }));

/** Data curta com hora: usada na lista e nas mensagens do chamado. */
export function formatTicketMoment(value: string): string {
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
