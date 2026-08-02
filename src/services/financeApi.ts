import { api } from "./api";
import type {
  AuthUser,
  BillingPlan,
  BillingStatus,
  Category,
  DashboardSummary,
  DocumentQuota,
  PlanChangeResult,
  PlanTier,
  SavingsEntry,
  Investment,
  InvestmentAnalyticsSummary,
  InvestmentCashflowRow,
  LedgerType,
  LoginResult,
  LoginSession,
  LoginTwoFactorChallenge,
  MonthMovements,
  OfxConfirmPayload,
  OfxImportResult,
  OfxPreviewResponse,
  PaymentSource,
  RecurringSeries,
  SignupPayload,
  Transaction,
  Workspace,
  WorkspaceAccount,
  WorkspaceDocument,
  WorkspaceDocumentKind,
  WorkspaceDocumentScope,
  YieldDailyPoint,
  YieldHistoryRow,
  YieldMonthlyAgg,
  WorkspaceInsurance,
  InsuranceAlertsResponse,
  InsuranceType,
  InsurancePaymentMode,
  InsuranceCoverageItem,
  WorkspaceBill,
  BillReceiptSession,
  BillReceiptUploadResult,
  BillsAlertsResponse,
  BillingInvoice,
  CreateTicketPayload,
  ManagedUser,
  ManagedUserDetail,
  ManagedUserFilters,
  ManagerOverview,
  ManagerPayments,
  Ticket,
  TicketDetail,
  TicketFilters,
  TicketPriority,
  TicketStatus,
  UpdateManagedUserPayload,
} from "../types";
import type { ListSortParams } from "../utils/tableSort";

/** Cadastro público com teste grátis; já retorna a sessão autenticada. */
export async function signup(payload: SignupPayload) {
  const { data } = await api.post<LoginSession>("/auth/signup", payload);
  return data;
}

/** Valores do plano (público): dias de teste e preço da licença. */
export async function fetchBillingPlan() {
  const { data } = await api.get<BillingPlan>("/billing/plan");
  return data;
}

export async function fetchBillingStatus() {
  const { data } = await api.get<BillingStatus>("/billing/subscription");
  return data;
}

export async function createCheckoutSession(tier: PlanTier = "STANDARD") {
  const { data } = await api.post<{ url: string }>("/billing/checkout", {
    tier,
  });
  return data;
}

/** Sobe para o Premium ou volta ao plano padrão. */
export async function changeBillingPlan(tier: PlanTier) {
  const { data } = await api.post<PlanChangeResult>("/billing/plan", { tier });
  return data;
}

export async function createBillingPortalSession() {
  const { data } = await api.post<{ url: string }>("/billing/portal");
  return data;
}

/** Reconsulta o Stripe (usado no retorno do checkout). */
export async function syncBillingStatus() {
  const { data } = await api.post<BillingStatus>("/billing/sync");
  return data;
}

/* ---------------- chamados do usuário ---------------- */

export async function fetchMyTickets(filters?: TicketFilters) {
  const { data } = await api.get<Ticket[]>("/tickets", { params: filters });
  return data;
}

export async function fetchMyTicket(id: string) {
  const { data } = await api.get<TicketDetail>(`/tickets/${id}`);
  return data;
}

export async function fetchTicketsUnreadCount() {
  const { data } = await api.get<{ unread: number }>("/tickets/unread-count");
  return data.unread;
}

export async function createTicket(payload: CreateTicketPayload) {
  const { data } = await api.post<TicketDetail>("/tickets", payload);
  return data;
}

export async function replyTicket(id: string, body: string) {
  const { data } = await api.post<TicketDetail>(`/tickets/${id}/messages`, {
    body,
  });
  return data;
}

export async function closeTicket(id: string) {
  const { data } = await api.post<TicketDetail>(`/tickets/${id}/close`);
  return data;
}

/* ---------------- área de gestão ---------------- */

export async function fetchManagerOverview() {
  const { data } = await api.get<ManagerOverview>("/manager/overview");
  return data;
}

export async function fetchManagedUsers(filters?: ManagedUserFilters) {
  const { data } = await api.get<ManagedUser[]>("/manager/users", {
    params: filters,
  });
  return data;
}

export async function fetchManagedUser(id: string) {
  const { data } = await api.get<ManagedUserDetail>(`/manager/users/${id}`);
  return data;
}

export async function updateManagedUser(
  id: string,
  payload: UpdateManagedUserPayload,
) {
  const { data } = await api.patch<ManagedUserDetail>(
    `/manager/users/${id}`,
    payload,
  );
  return data;
}

/** Reconsulta no Stripe a assinatura de uma conta específica. */
export async function syncManagedUser(id: string) {
  const { data } = await api.post<ManagedUserDetail>(
    `/manager/users/${id}/sync`,
  );
  return data;
}

export async function fetchManagerPayments(filters?: ManagedUserFilters) {
  const { data } = await api.get<ManagerPayments>("/manager/payments", {
    params: filters,
  });
  return data;
}

export async function fetchManagedUserInvoices(id: string) {
  const { data } = await api.get<BillingInvoice[]>(
    `/manager/payments/${id}/invoices`,
  );
  return data;
}

/** Reconciliação manual de todas as assinaturas conhecidas. */
export async function reconcileAllSubscriptions() {
  const { data } = await api.post<{
    checked: number;
    updated: number;
    failed: number;
  }>("/manager/payments/reconcile");
  return data;
}

export async function fetchManagerTickets(filters?: TicketFilters) {
  const { data } = await api.get<Ticket[]>("/manager/tickets", {
    params: filters,
  });
  return data;
}

export async function fetchManagerTicket(id: string) {
  const { data } = await api.get<TicketDetail>(`/manager/tickets/${id}`);
  return data;
}

export async function replyManagerTicket(
  id: string,
  body: string,
  internal = false,
) {
  const { data } = await api.post<TicketDetail>(
    `/manager/tickets/${id}/messages`,
    { body, internal },
  );
  return data;
}

export async function updateManagerTicket(
  id: string,
  payload: { status?: TicketStatus; priority?: TicketPriority },
) {
  const { data } = await api.patch<TicketDetail>(
    `/manager/tickets/${id}`,
    payload,
  );
  return data;
}

export async function login(email: string, password: string) {
  const { data } = await api.post<LoginResult>("/auth/login", {
    email,
    password,
  });
  return data;
}

/** Conclui o login informando o código de 6 dígitos recebido por e-mail. */
export async function verifyLoginCode(challengeId: string, code: string) {
  const { data } = await api.post<LoginSession>("/auth/login/verify", {
    challengeId,
    code,
  });
  return data;
}

export async function resendLoginCode(challengeId: string) {
  const { data } = await api.post<LoginTwoFactorChallenge>(
    "/auth/login/resend",
    { challengeId },
  );
  return data;
}

export function isTwoFactorChallenge(
  result: LoginResult,
): result is LoginTwoFactorChallenge {
  return "twoFactorRequired" in result && result.twoFactorRequired;
}

export async function fetchAuthMe() {
  const { data } = await api.get<AuthUser>("/auth/me");
  return data;
}

export async function updateNotificationPrefs(payload: {
  emailNotifyBills?: boolean;
  emailNotifyInsurances?: boolean;
}) {
  const { data } = await api.patch<AuthUser>(
    "/auth/me/notification-prefs",
    payload,
  );
  return data;
}

export async function fetchWorkspaces() {
  const { data } = await api.get<Workspace[]>("/workspaces");
  return data;
}

export async function createWorkspace(payload: {
  name: string;
  businessType: string;
  pixKeyPrimary?: string;
  pixKeySecondary?: string;
  bankingHolderName?: string;
  bankingDocument?: string;
  bankingNotes?: string;
}) {
  const { data } = await api.post<Workspace>("/workspaces", payload);
  return data;
}

export async function updateWorkspace(
  id: string,
  payload: Partial<{
    name: string;
    businessType: string;
    pixKeyPrimary: string | null;
    pixKeySecondary: string | null;
    bankingHolderName: string | null;
    bankingDocument: string | null;
    bankingNotes: string | null;
  }>,
) {
  const { data } = await api.patch<Workspace>(`/workspaces/${id}`, payload);
  return data;
}

export async function fetchWorkspace(id: string) {
  const { data } = await api.get<
    Workspace & { categories?: Category[]; accounts?: WorkspaceAccount[] }
  >(`/workspaces/${id}`);
  return data;
}

export async function fetchWorkspaceAccounts(params?: ListSortParams) {
  const { data } = await api.get<WorkspaceAccount[]>("/workspace-accounts", {
    params,
  });
  return data;
}

export async function createWorkspaceAccount(payload: {
  name: string;
  bankName?: string;
  branch?: string;
  accountNumber?: string;
  pixKeyPrimary?: string;
  pixKeySecondary?: string;
}) {
  const { data } = await api.post<WorkspaceAccount>(
    "/workspace-accounts",
    payload,
  );
  return data;
}

export async function updateWorkspaceAccount(
  id: string,
  payload: Partial<{
    name: string;
    bankName: string | null;
    branch: string | null;
    accountNumber: string | null;
    pixKeyPrimary: string | null;
    pixKeySecondary: string | null;
  }>,
) {
  const { data } = await api.patch<WorkspaceAccount>(
    `/workspace-accounts/${id}`,
    payload,
  );
  return data;
}

export async function deleteWorkspaceAccount(id: string) {
  await api.delete(`/workspace-accounts/${id}`);
}

export async function fetchCategories(params?: ListSortParams) {
  const { data } = await api.get<Category[]>("/categories", { params });
  return data;
}

export async function createCategory(payload: {
  name: string;
  type: LedgerType;
}) {
  const { data } = await api.post<Category>("/categories", payload);
  return data;
}

export async function updateCategory(
  id: string,
  payload: Partial<{ name: string; type: LedgerType }>,
) {
  const { data } = await api.patch<Category>(`/categories/${id}`, payload);
  return data;
}

export async function deleteCategory(id: string) {
  await api.delete(`/categories/${id}`);
}

export async function fetchMonthlyMovements(
  params: {
    year: number;
    month: number;
    categoryId?: string;
    type?: LedgerType;
    paymentSource?: PaymentSource;
    workspaceAccountId?: string;
  } & ListSortParams,
) {
  const { data } = await api.get<MonthMovements>("/transactions", {
    params,
  });
  return data;
}

export async function createTransaction(payload: {
  title: string;
  amount: number;
  type: LedgerType;
  categoryId: string;
  date: string;
  description?: string;
  paymentSource: PaymentSource;
  workspaceAccountId?: string;
}) {
  const { data } = await api.post<Transaction>("/transactions", payload);
  return data;
}

export async function updateTransaction(
  id: string,
  payload: Partial<{
    title: string;
    amount: number;
    type: LedgerType;
    categoryId: string;
    date: string;
    description: string;
    paymentSource: PaymentSource;
    workspaceAccountId: string | null;
  }>,
) {
  const { data } = await api.patch<Transaction>(`/transactions/${id}`, payload);
  return data;
}

export async function deleteTransaction(id: string) {
  await api.delete(`/transactions/${id}`);
}

export async function fetchDashboardSummary(params?: {
  year?: number;
  month?: number;
}) {
  const { data } = await api.get<DashboardSummary>("/dashboard/summary", {
    params,
  });
  return data;
}

export async function fetchSavingsEntries(params?: ListSortParams) {
  const { data } = await api.get<SavingsEntry[]>("/savings", { params });
  return data;
}

export async function createSavingsEntry(payload: {
  title: string;
  referenceAmount: number;
  paidAmount: number;
  date: string;
  description?: string;
}) {
  const { data } = await api.post<SavingsEntry>("/savings", payload);
  return data;
}

export async function updateSavingsEntry(
  id: string,
  payload: Partial<{
    title: string;
    referenceAmount: number;
    paidAmount: number;
    date: string;
    description: string | null;
  }>,
) {
  const { data } = await api.patch<SavingsEntry>(`/savings/${id}`, payload);
  return data;
}

export async function deleteSavingsEntry(id: string) {
  await api.delete(`/savings/${id}`);
}

export async function fetchWorkspaceDocuments(
  params?: {
    scope?: WorkspaceDocumentScope;
    kind?: WorkspaceDocumentKind;
    q?: string;
    createdFrom?: string;
    createdTo?: string;
  } & ListSortParams,
) {
  const { data } = await api.get<WorkspaceDocument[]>("/documents", {
    params,
  });
  return data;
}

/** Quanto da cota de documentos do plano já foi usada. */
export async function fetchDocumentQuota() {
  const { data } = await api.get<DocumentQuota>("/documents/quota");
  return data;
}

export async function uploadWorkspaceDocument(payload: {
  file: File;
  kind: WorkspaceDocumentKind;
  personScope: WorkspaceDocumentScope;
  description?: string;
}) {
  const fd = new FormData();
  fd.append("file", payload.file);
  fd.append("kind", payload.kind);
  fd.append("personScope", payload.personScope);
  if (payload.description?.trim()) {
    fd.append("description", payload.description.trim());
  }
  const { data } = await api.post<WorkspaceDocument>("/documents", fd, {
    timeout: 120000,
  });
  return data;
}

export async function updateWorkspaceDocument(
  id: string,
  payload: Partial<{
    kind: WorkspaceDocumentKind;
    personScope: WorkspaceDocumentScope;
    description: string | null;
  }>,
) {
  const { data } = await api.patch<WorkspaceDocument>(
    `/documents/${id}`,
    payload,
  );
  return data;
}

export async function deleteWorkspaceDocument(id: string) {
  await api.delete(`/documents/${id}`);
}

export async function downloadWorkspaceDocumentFile(
  id: string,
  fallbackFileName: string,
) {
  const res = await api.get<Blob>(`/documents/${id}/file`, {
    responseType: "blob",
    timeout: 120000,
  });
  const cd = res.headers["content-disposition"];
  let name = fallbackFileName;
  if (typeof cd === "string") {
    const star = /filename\*=UTF-8''([^;\s]+)/i.exec(cd);
    const plain = /filename="([^"]+)"/i.exec(cd);
    const raw = star?.[1] ?? plain?.[1];
    if (raw) {
      try {
        name = decodeURIComponent(raw.replace(/^"|"$/g, ""));
      } catch {
        name = raw;
      }
    }
  }
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function fetchRecurringSeries(params?: ListSortParams) {
  const { data } = await api.get<RecurringSeries[]>("/recurring", { params });
  return data;
}

export async function createRecurringSeries(payload: {
  title: string;
  amount: number;
  type: LedgerType;
  categoryId: string;
  startDate: string;
  endDate: string;
  debitDayOfMonth: number;
  description?: string;
  paymentSource: PaymentSource;
  workspaceAccountId?: string;
}) {
  const { data } = await api.post<RecurringSeries>("/recurring", payload);
  return data;
}

export async function updateRecurringSeries(
  id: string,
  payload: Partial<{
    title: string;
    amount: number;
    type: LedgerType;
    categoryId: string;
    startDate: string;
    endDate: string;
    debitDayOfMonth: number;
    description: string;
    paymentSource: PaymentSource;
    workspaceAccountId: string | null;
  }>,
) {
  const { data } = await api.patch<RecurringSeries>(
    `/recurring/${id}`,
    payload,
  );
  return data;
}

export async function cancelRecurringSeries(
  id: string,
  cancellationReason: string,
) {
  const { data } = await api.post<RecurringSeries>(`/recurring/${id}/cancel`, {
    cancellationReason,
  });
  return data;
}

export async function createClientUser(payload: {
  name: string;
  email: string;
  password: string;
  workspaceId: string;
}) {
  const { data } = await api.post("/users/clients", payload);
  return data as AuthUser;
}

export async function setClientUserActive(id: string, isActive: boolean) {
  const { data } = await api.patch<AuthUser>(`/users/clients/${id}/active`, {
    isActive,
  });
  return data;
}

export async function fetchWorkspaceUsers(
  params?: ListSortParams,
): Promise<AuthUser[]> {
  const { data } = await api.get<AuthUser[]>("/users", { params });
  return data;
}

/* ——— Investimentos ——— */

export async function fetchInvestmentsAnalytics() {
  const { data } = await api.get<InvestmentAnalyticsSummary>(
    "/investments/analytics/summary",
  );
  return data;
}

export async function fetchInvestments(
  params?: {
    workspaceAccountId?: string;
    type?: string;
    liquidity?: string;
  } & ListSortParams,
) {
  const { data } = await api.get<Investment[]>("/investments", {
    params,
  });
  return data;
}

export async function fetchInvestment(id: string) {
  const { data } = await api.get<Investment>(`/investments/${id}`);
  return data;
}

export async function createInvestment(payload: {
  workspaceAccountId: string;
  name: string;
  type: string;
  category: string;
  investedAmount: number;
  currentAmount: number;
  yieldType: string;
  indexer?: string | null;
  rate?: number | null;
  startDate: string;
  endDate?: string | null;
  liquidity: string;
}) {
  const { data } = await api.post<Investment>("/investments", payload);
  return data;
}

export async function updateInvestment(
  id: string,
  payload: Partial<{
    workspaceAccountId: string;
    name: string;
    type: string;
    category: string;
    investedAmount: number;
    currentAmount: number;
    yieldType: string;
    indexer: string | null;
    rate: number | null;
    startDate: string;
    endDate: string | null;
    liquidity: string;
  }>,
) {
  const { data } = await api.patch<Investment>(`/investments/${id}`, payload);
  return data;
}

export async function deleteInvestment(id: string) {
  await api.delete(`/investments/${id}`);
}

export async function createInvestmentCashflow(
  investmentId: string,
  payload: {
    kind: "APORTE" | "RESGATE";
    amount: number;
    date: string;
  },
) {
  const { data } = await api.post<Investment>(
    `/investments/${investmentId}/cashflows`,
    payload,
  );
  return data;
}

export async function fetchInvestmentCashflows(
  investmentId: string,
  params?: ListSortParams,
) {
  const { data } = await api.get(`/investments/${investmentId}/cashflows`, {
    params,
  });
  return data as InvestmentCashflowRow[];
}

export async function createYieldHistoryPoint(
  investmentId: string,
  payload: { date: string; value: number; dailyYield?: number | null },
) {
  const { data } = await api.post(
    `/investments/${investmentId}/yield-points`,
    payload,
  );
  return data as YieldHistoryRow;
}

export async function fetchYieldHistory(
  investmentId: string,
  params?: ListSortParams,
) {
  const { data } = await api.get(`/investments/${investmentId}/yield-points`, {
    params,
  });
  return data as YieldHistoryRow[];
}

export async function fetchInvestmentYieldDaily(
  investmentId: string,
  params?: { from?: string; to?: string },
) {
  const { data } = await api.get<YieldDailyPoint[]>(
    `/investments/${investmentId}/analytics/yield-daily`,
    { params },
  );
  return data;
}

export async function fetchInvestmentYieldMonthly(
  investmentId: string,
  params?: { from?: string; to?: string },
) {
  const { data } = await api.get<YieldMonthlyAgg[]>(
    `/investments/${investmentId}/analytics/yield-monthly`,
    { params },
  );
  return data;
}

/* ——— Seguros ——— */

export async function fetchInsurances(params?: ListSortParams) {
  const { data } = await api.get<WorkspaceInsurance[]>("/insurances", {
    params,
  });
  return data;
}

export async function fetchInsuranceAlerts() {
  const { data } = await api.get<InsuranceAlertsResponse>("/insurances/alerts");
  return data;
}

export async function createWorkspaceInsurance(payload: {
  title: string;
  insuranceType: InsuranceType;
  insurerName?: string | null;
  policyNumber?: string | null;
  insuredCapital: number;
  premiumTotal: number;
  paymentMode: InsurancePaymentMode;
  installmentCount?: number;
  installmentValue?: number | null;
  coverages?: InsuranceCoverageItem[];
  validityStart: string;
  validityEnd: string;
  alertDaysBefore?: number;
  notes?: string | null;
}) {
  const { data } = await api.post<WorkspaceInsurance>("/insurances", payload);
  return data;
}

export async function updateWorkspaceInsurance(
  id: string,
  payload: Partial<{
    title: string;
    insuranceType: InsuranceType;
    insurerName: string | null;
    policyNumber: string | null;
    insuredCapital: number;
    premiumTotal: number;
    paymentMode: InsurancePaymentMode;
    installmentCount: number | null;
    installmentValue: number | null;
    coverages: InsuranceCoverageItem[];
    validityStart: string;
    validityEnd: string;
    alertDaysBefore: number;
    notes: string | null;
  }>,
) {
  const { data } = await api.patch<WorkspaceInsurance>(
    `/insurances/${id}`,
    payload,
  );
  return data;
}

export async function deleteWorkspaceInsurance(id: string) {
  await api.delete(`/insurances/${id}`);
}

/* ——— Contas a pagar ——— */

export async function fetchBills(params?: ListSortParams) {
  const { data } = await api.get<WorkspaceBill[]>("/bills", { params });
  return data;
}

export async function fetchBillsAlerts() {
  const { data } = await api.get<BillsAlertsResponse>("/bills/alerts");
  return data;
}

export async function createWorkspaceBill(payload: {
  title: string;
  amount: number;
  dueDate: string;
  alertDaysBefore?: number;
  isRecurring?: boolean;
  recurrenceEndDate?: string;
  notes?: string | null;
}) {
  const { data } = await api.post<WorkspaceBill>("/bills", payload);
  return data;
}

export async function updateWorkspaceBill(
  id: string,
  payload: Partial<{
    title: string;
    amount: number;
    dueDate: string;
    alertDaysBefore: number;
    isRecurring: boolean;
    recurrenceEndDate: string | null;
    notes: string | null;
  }>,
) {
  const { data } = await api.patch<WorkspaceBill>(`/bills/${id}`, payload);
  return data;
}

export async function deleteWorkspaceBill(id: string) {
  await api.delete(`/bills/${id}`);
}

export async function payWorkspaceBill(
  id: string,
  payload: {
    paidAt: string;
    paymentSource: Extract<PaymentSource, "CASH" | "CREDIT_CARD">;
    workspaceAccountId?: string;
    createTransaction?: boolean;
    categoryId?: string;
    receiptObjectKey?: string;
  },
) {
  const { data } = await api.patch<WorkspaceBill>(`/bills/${id}/pay`, payload);
  return data;
}

export async function uploadBillReceipt(id: string, file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const { data } = await api.post<BillReceiptUploadResult>(
    `/bills/${id}/receipt`,
    fd,
  );
  return data;
}

export async function createBillReceiptSession(id: string) {
  const { data } = await api.post<{
    token: string;
    uploadUrl: string;
    expiresAt: string;
  }>(`/bills/${id}/receipt-session`);
  return data;
}

export async function fetchBillReceiptSession(token: string) {
  const { data } = await api.get<BillReceiptSession>(
    `/bills/receipt-session/${token}`,
  );
  return data;
}

export async function uploadBillReceiptViaSession(token: string, file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const { data } = await api.post<BillReceiptUploadResult>(
    `/bills/receipt-session/${token}/upload`,
    fd,
  );
  return data;
}

/** Abre o comprovante em nova aba (imagem). */
export async function downloadBillReceipt(id: string, _fileName?: string) {
  const res = await api.get<Blob>(`/bills/${id}/receipt`, {
    responseType: "blob",
  });
  const url = URL.createObjectURL(res.data);
  const opened = window.open(url, "_blank", "noopener,noreferrer");
  if (!opened) {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    a.click();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export type BillsEmailDigestResult = {
  sent: boolean;
  skipped: boolean;
  reason?: string;
  recipients: string[];
  overdueCount: number;
  dueTodayCount: number;
  sends: Array<{
    recipient: string;
    masterName: string;
    overdueCount: number;
    dueTodayCount: number;
    messageId?: string;
    error?: string;
  }>;
};

/** Dispara o digest de contas vencidas / vencem hoje (MASTER). */
export async function sendBillsEmailDigest() {
  const { data } = await api.post<BillsEmailDigestResult>(
    "/bills/alerts/email-digest",
  );
  return data;
}

export type InsurancesEmailDigestResult = {
  sent: boolean;
  skipped: boolean;
  reason?: string;
  recipients: string[];
  expiredCount: number;
  soonCount: number;
  sends: Array<{
    recipient: string;
    masterName: string;
    expiredCount: number;
    soonCount: number;
    messageId?: string;
    error?: string;
  }>;
};

/** Dispara o digest de seguros vencidos / a vencer (MASTER). */
export async function sendInsurancesEmailDigest() {
  const { data } = await api.post<InsurancesEmailDigestResult>(
    "/insurances/alerts/email-digest",
  );
  return data;
}

export async function previewOfxImport(file: File, workspaceAccountId: string) {
  const form = new FormData();
  form.append("file", file);
  form.append("workspaceAccountId", workspaceAccountId);
  const { data } = await api.post<OfxPreviewResponse>(
    "/bank-import/preview",
    form,
  );
  return data;
}

export async function confirmOfxImport(payload: OfxConfirmPayload) {
  const { data } = await api.post<OfxImportResult>(
    "/bank-import/confirm",
    payload,
  );
  return data;
}
