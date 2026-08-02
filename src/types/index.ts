export type UserRole = "MASTER" | "USER";

export type LedgerType = "INCOME" | "EXPENSE";

/** Onde entrou ou saiu o recurso */
export type PaymentSource = "CASH" | "ACCOUNT" | "CREDIT_CARD";

export interface WorkspaceAccount {
  id: string;
  name: string;
  bankName: string | null;
  branch: string | null;
  accountNumber: string | null;
  pixKeyPrimary: string | null;
  pixKeySecondary: string | null;
  workspaceId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  workspaceId: string | null;
  /** Apenas relevante para perfil USER; MASTER costuma ser sempre ativo. */
  isActive?: boolean;
  /** E-mail diário de contas vencidas / que vencem hoje. */
  emailNotifyBills?: boolean;
  /** E-mail diário de seguros vencidos / a vencer. */
  emailNotifyInsurances?: boolean;
  /** Dono da plataforma: libera a área de gestão. */
  isManager?: boolean;
  /** Licença de uso: teste grátis, assinatura ativa ou acesso bloqueado. */
  subscription?: SubscriptionInfo;
}

export type SubscriptionStatus =
  "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED" | "EXPIRED";

/** Plano da licença: Premium soma o adicional e libera documentos sem limite. */
export type PlanTier = "STANDARD" | "PREMIUM";

/** Situação da licença de uso vista pelo app. */
export interface SubscriptionInfo {
  status: SubscriptionStatus;
  hasAccess: boolean;
  licenseExempt: boolean;
  inTrial: boolean;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  daysLeft: number | null;
  trialDays: number;
  priceCents: number;
  currency: string;
  planTier: PlanTier;
  premiumExtraCents: number;
  premiumPriceCents: number;
  standardDocumentLimit: number;
  /** Teto de documentos do plano em vigor; null quando é sem limite. */
  documentLimit: number | null;
  /** true para clientes: quem contrata é o MASTER dono do espaço. */
  managedByOwner: boolean;
  ownerName: string | null;
  ownerEmail: string | null;
}

export interface BillingPlan {
  trialDays: number;
  currency: string;
  priceCents: number;
  premiumExtraCents: number;
  premiumPriceCents: number;
  standardDocumentLimit: number;
}

/** Consumo da cota de documentos da conta titular. */
export interface DocumentQuota {
  planTier: PlanTier;
  used: number;
  limit: number | null;
  remaining: number | null;
  limitReached: boolean;
  standardLimit: number;
  premiumExtraCents: number;
  premiumPriceCents: number;
  currency: string;
  managedByOwner: boolean;
}

export interface BillingStatus extends SubscriptionInfo {
  canSubscribe: boolean;
  canManage: boolean;
  canUpgrade: boolean;
  canDowngrade: boolean;
  paymentConfigured: boolean;
  documents: DocumentQuota;
}

export interface PlanChangeResult {
  mode: "updated" | "checkout";
  url: string | null;
  status: BillingStatus;
}

/* ---------------- chamados e sugestões ---------------- */

export type TicketCategory =
  "SUPPORT" | "SUGGESTION" | "BUG" | "BILLING" | "OTHER";

export type TicketStatus =
  "OPEN" | "IN_PROGRESS" | "WAITING_USER" | "RESOLVED" | "CLOSED";

export type TicketPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export interface TicketRequester {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Ticket {
  id: string;
  number: number;
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: string;
  lastMessageAt: string;
  closedAt: string | null;
  messageCount: number;
  /** Há mensagem nova para quem está olhando (usuário ou gestão). */
  unread: boolean;
  requester: TicketRequester | null;
}

export interface TicketMessage {
  id: string;
  authorName: string;
  fromManager: boolean;
  /** Nota interna da gestão: nunca chega ao usuário. */
  isInternal: boolean;
  body: string;
  createdAt: string;
}

export interface TicketDetail extends Ticket {
  messages: TicketMessage[];
}

export interface CreateTicketPayload {
  category: TicketCategory;
  subject: string;
  message: string;
}

export interface TicketFilters {
  status?: TicketStatus;
  category?: TicketCategory;
  scope?: "open" | "all";
  q?: string;
}

/* ---------------- área de gestão ---------------- */

export interface ManagedUserLicense {
  status: SubscriptionStatus;
  planTier: PlanTier;
  licenseExempt: boolean;
  hasAccess: boolean;
  inTrial: boolean;
  trialEndsAt: string | null;
  subscriptionEndsAt: string | null;
  daysLeft: number | null;
  monthlyCents: number | null;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  isManager: boolean;
  createdAt: string;
  workspaceId: string | null;
  workspaceName: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
  hasStripe: boolean;
  license: ManagedUserLicense;
}

export interface BillingInvoice {
  id: string;
  number: string | null;
  status: string | null;
  amountDueCents: number;
  amountPaidCents: number;
  currency: string;
  createdAt: string;
  periodEnd: string | null;
  hostedUrl: string | null;
  pdfUrl: string | null;
}

export interface ManagedUserDetail extends ManagedUser {
  documentsUsed: number;
  documentLimit: number | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  workspaces: Array<{ id: string; name: string; businessType: string }>;
  clients: Array<{
    id: string;
    name: string;
    email: string;
    isActive: boolean;
  }>;
  invoices: BillingInvoice[];
}

export interface ManagerOverview {
  currency: string;
  users: {
    total: number;
    active: number;
    masters: number;
    clients: number;
    managers: number;
    signupsLast30: number;
  };
  licenses: {
    trialing: number;
    active: number;
    pastDue: number;
    canceled: number;
    exempt: number;
    blocked: number;
  };
  revenue: {
    mrrCents: number;
    payingStandard: number;
    payingPremium: number;
  };
  tickets: { open: number; waitingManager: number; total: number };
  trialsEndingSoon: Array<{
    id: string;
    name: string;
    email: string;
    trialEndsAt: string | null;
    daysLeft: number;
  }>;
  workspaces: number;
  documents: number;
}

export interface ManagerPayments {
  currency: string;
  paymentConfigured: boolean;
  mrrCents: number;
  accounts: ManagedUser[];
}

export interface ManagedUserFilters {
  q?: string;
  status?: SubscriptionStatus;
  role?: UserRole;
  planTier?: PlanTier;
  state?: "active" | "inactive";
}

export interface UpdateManagedUserPayload {
  isActive?: boolean;
  licenseExempt?: boolean;
  isManager?: boolean;
  planTier?: PlanTier;
  extendTrialDays?: number;
  grantAccessDays?: number;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  workspaceName: string;
  businessType?: string;
}

export interface LoginSession {
  access_token: string;
  user: AuthUser;
}

/** Login com senha correta, aguardando o código enviado por e-mail. */
export interface LoginTwoFactorChallenge {
  twoFactorRequired: true;
  challengeId: string;
  maskedEmail: string;
  codeLength: number;
  /** ISO — momento em que o código deixa de valer. */
  expiresAt: string;
  resendAvailableInSec: number;
}

export type LoginResult = LoginSession | LoginTwoFactorChallenge;

export interface Workspace {
  id: string;
  name: string;
  businessType: string;
  createdById: string;
  createdAt: string;
  pixKeyPrimary?: string | null;
  pixKeySecondary?: string | null;
  bankingHolderName?: string | null;
  bankingDocument?: string | null;
  bankingNotes?: string | null;
  accounts?: WorkspaceAccount[];
}

export interface Category {
  id: string;
  name: string;
  type: LedgerType;
  workspaceId: string;
}

export interface Transaction {
  id: string;
  title: string;
  amount: string;
  type: LedgerType;
  categoryId: string;
  workspaceId: string;
  date: string;
  description: string | null;
  paymentSource: PaymentSource;
  workspaceAccountId: string | null;
  /** FITID do OFX quando veio de importação bancária */
  bankFitId?: string | null;
  category?: Category;
  workspaceAccount?: WorkspaceAccount | null;
}

export interface OfxPreviewRow {
  fitId: string;
  date: string;
  amount: number;
  type: LedgerType;
  title: string;
  description: string | null;
  isDuplicate: boolean;
}

export interface OfxPreviewResponse {
  workspaceAccountId: string;
  rows: OfxPreviewRow[];
}

export interface OfxConfirmItem {
  fitId: string;
  date: string;
  amount: number;
  type: LedgerType;
  title: string;
  description?: string;
  categoryId: string;
}

export interface OfxConfirmPayload {
  workspaceAccountId: string;
  items: OfxConfirmItem[];
}

export interface OfxImportResult {
  imported: number;
  skippedDuplicate: number;
  failed: number;
  errors: { fitId: string; message: string }[];
}

export interface RecurringMonthOccurrence {
  seriesId: string;
  title: string;
  amount: string;
  type: LedgerType;
  categoryId: string;
  categoryName?: string;
  /** Data desta competência para exibir em “Data”; vigência nos detalhes da série */
  debitDateInMonth: string;
  startDate: string;
  endDate: string;
  effectiveEndDate: string;
  cancelledAt: string | null;
  paymentSource: PaymentSource;
  workspaceAccountId: string | null;
  accountName?: string | null;
}

export interface MonthMovements {
  year: number;
  month: number;
  transactions: Transaction[];
  recurringInMonth: RecurringMonthOccurrence[];
}

export interface RecurringSeries {
  id: string;
  title: string;
  amount: string;
  type: LedgerType;
  categoryId: string;
  workspaceId: string;
  startDate: string;
  endDate: string;
  /** Dia do mês (1–31) em que esta série aparece como data nos lançamentos */
  debitDayOfMonth: number;
  description: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  paymentSource: PaymentSource;
  workspaceAccountId: string | null;
  category?: Category;
  workspaceAccount?: WorkspaceAccount | null;
}

export interface DashboardSummary {
  year: number;
  month: number;
  totalIncome: string;
  totalExpense: string;
  balance: string;
  byCategory: {
    categoryId: string;
    categoryName: string;
    type: LedgerType;
    total: string;
  }[];
  singlesIncomeTotal?: string;
  singlesExpenseTotal?: string;
  recurringIncomeTotal?: string;
  recurringExpenseTotal?: string;
  /** Soma das economias registradas na competência selecionada */
  savingsInCompetenceMonth?: string;
  /** Últimos 12 meses terminando na competência (ordem cronológica) */
  savingsByMonth?: {
    month: string;
    label: string;
    totalSaved: string;
  }[];
}

export interface SavingsEntry {
  id: string;
  workspaceId: string;
  title: string;
  referenceAmount: string;
  paidAmount: string;
  savedAmount: string;
  date: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export const WORKSPACE_DOCUMENT_KIND_LABELS = {
  // Identificação e civil (PF)
  RG: "RG (identidade)",
  CPF: "CPF",
  CNH: "CNH",
  PASSAPORTE: "Passaporte",
  CTPS: "CTPS (carteira de trabalho)",
  TITULO_ELEITOR: "Título de eleitor",
  CIE_RNE: "CIE / RNE (identidade de estrangeiro)",
  CRNM: "CRNM (registro nacional migratório)",
  CERTIDAO_NASCIMENTO: "Certidão de nascimento",
  CERTIDAO_CASAMENTO: "Certidão de casamento",
  CERTIDAO_OBITO: "Certidão de óbito",
  // Comprovantes e situação PF
  COMPROVANTE_RESIDENCIA: "Comprovante de residência",
  COMPROVANTE_RENDA: "Comprovante de renda",
  DECLARACAO_IRPF: "Declaração de IR / IRPF",
  COMPROVANTE_ESCOLARIDADE: "Comprovante de escolaridade",
  COMPROVANTE_CONTA_BANCARIA_PF: "Comprovante de conta bancária (PF)",
  CARTEIRA_ORGAO_CLASSE: "Carteira de órgão de classe (OAB, CRM, COREN…)",
  COMPROVANTE_INSS: "Comprovante INSS",
  FGTS_TRABALHADOR: "FGTS — extrato / declaração (trabalhador)",
  CONTRATO_TRABALHO: "Contrato de trabalho / CTPS digital",
  // Poderes, laudos, certidões PF
  PROCURACAO: "Procuração",
  LAUDO_MEDICO_PERICIA: "Laudo médico / perícia",
  CERTIDAO_ANTECEDENTES_CRIMINAIS: "Certidão de antecedentes criminais",
  CERTIDAO_NADA_CONSTA_JUSTICA: "Certidão de nada consta (justiça)",
  // Registro e constituição (PJ)
  CARTAO_CNPJ: "Cartão CNPJ / cópia cadastro RF",
  CONTRATO_SOCIAL: "Contrato social / requerimento MEI",
  ATA_CONSTITUICAO: "Ata de constituição",
  ALTERACAO_CONTRATUAL: "Alteração contratual / consolidado",
  ESTATUTO_SOCIAL: "Estatuto social (associações / fundações)",
  ATA_ASSEMBLEIA_REUNIAO_SOCIOS: "Ata de assembleia / reunião de sócios",
  CERTIDAO_SIMPLIFICADA_JUNTA: "Certidão simplificada (Junta Comercial)",
  CERTIFICADO_MEI: "Certificado da condição de MEI",
  // Inscrições, alvarás e licenças (PJ)
  INSCRICAO_ESTADUAL: "Inscrição estadual (IE)",
  INSCRICAO_MUNICIPAL: "Inscrição municipal / CCM",
  ALVARA_FUNCIONAMENTO: "Alvará de funcionamento",
  LICENCA_AMBIENTAL: "Licença ambiental",
  LICENCA_SANITARIA: "Licença sanitária / vigilância",
  ALVARA_BOMBEIROS: "Alvará / AVCB Corpo de Bombeiros",
  // Fiscal, contábil e trabalhista (PJ)
  BALANCO_PATRIMONIAL: "Balanço patrimonial",
  DRE_DEMONSTRATIVO: "DRE / demonstrativo de resultados",
  DECLARACOES_ACESSORIAS: "Declarações acessórias (SPED / DCTF / PERDCOMP…)",
  CERTIDAO_NEGATIVA_DEBITOS_FEDERAL: "CND federal / Receita",
  CERTIDAO_DEBITOS_TRABALHISTAS: "CNDT / certidão de débitos trabalhistas",
  CERTIDAO_DEBITOS_MUNICIPAL: "Certidão negativa municipal",
  CERTIDAO_DEBITOS_ESTADUAL: "Certidão negativa estadual (fazenda)",
  // Contratos e operações
  CONTRATOS_DIVERSOS: "Contratos diversos",
  CONTRATO_LOCACAO: "Contrato de locação / arrendamento",
  CONTRATO_FORNECIMENTO: "Contrato de fornecimento",
  CONTRATO_SERVICOS: "Contrato de prestação de serviços",
  CONVENIO_BANCARIO: "Convênio bancário / folha / cobrança",
  NOTA_FISCAL: "Nota fiscal (NF-e / NFS-e / recibo)",
  RECIBO_DESPESA: "Recibo de despesa / pagamento",
  DOCUMENTOS_DIVERSOS: "Outros / documentos diversos",
} as const;

export type WorkspaceDocumentKind = keyof typeof WORKSPACE_DOCUMENT_KIND_LABELS;

export const WORKSPACE_DOCUMENT_ALLOWED_EXT = [
  ".pdf",
  ".zip",
  ".rar",
  ".7z",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".odt",
  ".ods",
  ".txt",
  ".csv",
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
] as const;

export const WORKSPACE_DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;

export type WorkspaceDocumentScope = "PF" | "PJ";

export const DOCUMENT_SCOPE_LABELS: Record<WorkspaceDocumentScope, string> = {
  PF: "Pessoa física (PF)",
  PJ: "Pessoa jurídica (PJ)",
};

export interface WorkspaceDocument {
  id: string;
  workspaceId: string;
  kind: WorkspaceDocumentKind;
  personScope: WorkspaceDocumentScope;
  description: string | null;
  originalFileName: string;
  storedFileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
}

/** Tipos espelham o backend NestJS / TypeORM */

export type InvestmentInstrumentType =
  | "CDB"
  | "LCI"
  | "LCA"
  | "LC"
  | "LF"
  | "DEBENTURA"
  | "DEBENTURA_INFRAESTRUTURA"
  | "CRI"
  | "CRA"
  | "COE"
  | "LIG"
  | "POUPANCA"
  | "TESOURO"
  | "FUNDO_RENDA_FIXA"
  | "FUNDO_MULTIMERCADO"
  | "FUNDO_CAMBIAL"
  | "FUNDO_ACOES"
  | "FUNDO_INDEXADO"
  | "FIDC"
  | "FIA"
  | "ACAO"
  | "ETF"
  | "ETF_EXTERIOR"
  | "BDR"
  | "FII"
  | "OPCAO_ACAO"
  | "MINI_CONTRATO"
  | "TERMO"
  | "SWAP"
  | "ACION_EXTERIOR"
  | "REIT"
  | "PREVIDENCIA_ABERTO"
  | "PREVIDENCIA_FECHADO"
  | "TITULO_CAPITALIZACAO"
  | "LETRA_PROMISSORIA"
  | "NOTA_PROMISSORIA"
  | "EMPRESTIMO_MARGEM"
  | "CRYPTO"
  | "STABLECOIN"
  | "NFT"
  | "OUTRO";

export type InvestmentPortfolioCategory =
  "RENDA_FIXA" | "RENDA_VARIAVEL" | "CRYPTO";

export type InvestmentYieldType = "PREFIXADO" | "POS_FIXADO" | "HIBRIDO";

export type InvestmentLiquidityType = "IMEDIATA" | "D1" | "D30" | "VENCIMENTO";

export type InvestmentCashflowKind = "APORTE" | "RESGATE";

export interface InvestmentCashflowRow {
  id: string;
  investmentId: string;
  kind: InvestmentCashflowKind;
  amount: string;
  date: string;
  createdAt?: string;
}

export interface YieldHistoryRow {
  id: string;
  investmentId: string;
  date: string;
  value: string;
  dailyYield: string | null;
  createdAt?: string;
}

export interface Investment {
  id: string;
  workspaceId: string;
  workspaceAccountId: string;
  name: string;
  instrumentType: InvestmentInstrumentType;
  category: InvestmentPortfolioCategory;
  investedAmount: string;
  currentAmount: string;
  yieldType: InvestmentYieldType;
  indexer: string | null;
  rate: string | null;
  startDate: string;
  endDate: string | null;
  liquidityType: InvestmentLiquidityType;
  createdAt?: string;
  updatedAt?: string;
  workspaceAccount?: WorkspaceAccount | null;
  transactions?: InvestmentCashflowRow[];
  yieldHistory?: YieldHistoryRow[];
}

export interface InvestmentAnalyticsSummary {
  totalInvested: string;
  totalCurrent: string;
  profitLoss: string;
  profitLossPercent: number | null;
  byAccount: {
    accountId: string;
    accountName: string;
    invested: string;
    current: string;
  }[];
  byCategory: {
    category: InvestmentPortfolioCategory;
    invested: string;
    current: string;
  }[];
  byType: {
    type: InvestmentInstrumentType;
    invested: string;
    current: string;
  }[];
}

export interface YieldDailyPoint {
  date: string;
  value: string;
  dailyYield: string | null;
}

export interface YieldMonthlyAgg {
  month: string;
  totalDailyYield: string | null;
  endingValue: string;
}

/** Tipos de seguro (espelho do backend) */
export type InsuranceType =
  | "VIDA"
  | "VIDA_GRUPO"
  | "ACIDENTES_PESSOAIS_INDIVIDUAL"
  | "ACIDENTES_PESSOAIS_COLETIVO"
  | "SAUDE_INDIVIDUAL_FAMILIAR"
  | "SAUDE_EMPRESARIAL"
  | "ODONTO_INDIVIDUAL"
  | "ODONTO_EMPRESARIAL"
  | "AUTOMOVEL_COMPLETO"
  | "AUTOMOVEL_TERCEIROS"
  | "FROTA"
  | "MOTOCICLETA"
  | "CAMINHAO"
  | "RESIDENCIAL"
  | "CONDOMINIO"
  | "EMPRESARIAL"
  | "LOCADOR"
  | "INCENDIO"
  | "MULTIPLO_RISCOS"
  | "VIAGEM_INTERNACIONAL"
  | "VIAGEM_NACIONAL"
  | "RESPONSABILIDADE_CIVIL_GERAL"
  | "RESPONSABILIDADE_CIVIL_PROFISSIONAL"
  | "D_AND_O"
  | "E_AND_O"
  | "FIANCA_LOCATICIA"
  | "FIANCA_JUDICIAL"
  | "AGRICOLA"
  | "RURAL_PECUARIO"
  | "AERONAUTICO"
  | "MARITIMO"
  | "TRANSPORTE_NACIONAL_INTERNACIONAL"
  | "EQUIPAMENTOS"
  | "EVENTOS"
  | "PET"
  | "CELULAR_GADGET"
  | "CYBER_RISCOS"
  | "GARANTIA"
  | "PREVIDENCIA_PRIVADA"
  | "EDUCACIONAL"
  | "ATRASO_EMBARQUE_BAGAGEM"
  | "OUTRO";

export type InsurancePaymentMode = "SINGLE" | "INSTALLMENTS";

export interface InsuranceCoverageItem {
  label: string;
  details?: string | null;
}

export interface WorkspaceInsurance {
  id: string;
  workspaceId: string;
  title: string;
  insuranceType: InsuranceType;
  insurerName: string | null;
  policyNumber: string | null;
  insuredCapital: string;
  premiumTotal: string;
  paymentMode: InsurancePaymentMode;
  installmentCount: number | null;
  installmentValue: string | null;
  coverages: InsuranceCoverageItem[];
  validityStart: string;
  validityEnd: string;
  alertDaysBefore: number;
  notes: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type InsuranceAlertStatus = "SOON" | "EXPIRED";

export interface InsuranceAlertItem {
  id: string;
  title: string;
  insuranceType: string;
  validityEnd: string;
  daysLeft: number;
  status: InsuranceAlertStatus;
  alertDaysBefore: number;
}

export interface InsuranceAlertsResponse {
  items: InsuranceAlertItem[];
  expiredCount: number;
  soonCount: number;
  total: number;
}

export const INSURANCE_TYPE_LABELS: Record<InsuranceType, string> = {
  VIDA: "Vida individual",
  VIDA_GRUPO: "Vida em grupo",
  ACIDENTES_PESSOAIS_INDIVIDUAL: "Acidentes pessoais (individual)",
  ACIDENTES_PESSOAIS_COLETIVO: "Acidentes pessoais (coletivo)",
  SAUDE_INDIVIDUAL_FAMILIAR: "Saúde individual / familiar",
  SAUDE_EMPRESARIAL: "Saúde empresarial",
  ODONTO_INDIVIDUAL: "Odontológico individual",
  ODONTO_EMPRESARIAL: "Odontológico empresarial",
  AUTOMOVEL_COMPLETO: "Automóvel (completo)",
  AUTOMOVEL_TERCEIROS: "Automóvel (terceiros)",
  FROTA: "Frota",
  MOTOCICLETA: "Motocicleta",
  CAMINHAO: "Caminhão / utilitário pesado",
  RESIDENCIAL: "Residencial",
  CONDOMINIO: "Condomínio",
  EMPRESARIAL: "Empresarial (multirriscos)",
  LOCADOR: "Locador / imóvel alugado",
  INCENDIO: "Incêndio (patrimonial)",
  MULTIPLO_RISCOS: "Múltiplos riscos",
  VIAGEM_INTERNACIONAL: "Viagem internacional",
  VIAGEM_NACIONAL: "Viagem nacional",
  RESPONSABILIDADE_CIVIL_GERAL: "Responsabilidade civil geral",
  RESPONSABILIDADE_CIVIL_PROFISSIONAL: "Responsabilidade civil profissional",
  D_AND_O: "D&O (administradores)",
  E_AND_O: "E&O (erros e omissões)",
  FIANCA_LOCATICIA: "Fiança locatícia",
  FIANCA_JUDICIAL: "Fiança judicial",
  AGRICOLA: "Agrícola",
  RURAL_PECUARIO: "Rural / pecuário",
  AERONAUTICO: "Aeronáutico",
  MARITIMO: "Marítimo",
  TRANSPORTE_NACIONAL_INTERNACIONAL: "Transporte (nacional / internacional)",
  EQUIPAMENTOS: "Equipamentos / máquinas",
  EVENTOS: "Eventos",
  PET: "Pet",
  CELULAR_GADGET: "Celular / gadgets",
  CYBER_RISCOS: "Cyber e riscos digitais",
  GARANTIA: "Garantia",
  PREVIDENCIA_PRIVADA: "Previdência privada",
  EDUCACIONAL: "Educacional",
  ATRASO_EMBARQUE_BAGAGEM: "Atraso de voo / bagagem",
  OUTRO: "Outro",
};

export const INSURANCE_PAYMENT_MODE_LABELS: Record<
  InsurancePaymentMode,
  string
> = {
  SINGLE: "Pagamento único",
  INSTALLMENTS: "Parcelado",
};

/** Contas a pagar (workspace) */
export interface WorkspaceBill {
  id: string;
  workspaceId: string;
  title: string;
  amount: string;
  dueDate: string;
  alertDaysBefore: number;
  isRecurring: boolean;
  recurrenceEndDate: string | null;
  isPaid: boolean;
  paidAt: string | null;
  paidPaymentSource: PaymentSource | null;
  paidWorkspaceAccountId: string | null;
  linkedTransactionId: string | null;
  notes: string | null;
  receiptObjectKey?: string | null;
  receiptMimeType?: string | null;
  receiptOriginalFileName?: string | null;
  receiptSizeBytes?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export type BillReceiptSessionStatus =
  | "pending"
  | "ready"
  | "expired"
  | "consumed";

export interface BillReceiptSession {
  status: BillReceiptSessionStatus;
  billTitle?: string;
  receiptObjectKey?: string;
  receiptMimeType?: string;
  receiptOriginalFileName?: string;
  receiptSizeBytes?: number;
  expiresAt: string;
}

export interface BillReceiptUploadResult {
  receiptObjectKey: string;
  receiptMimeType: string;
  receiptOriginalFileName: string;
  receiptSizeBytes: number;
}

export type BillAlertStatus = "OVERDUE" | "DUE_TODAY" | "SOON";

export interface BillAlertItem {
  id: string;
  title: string;
  amount: string;
  dueDate: string;
  daysUntilDue: number;
  status: BillAlertStatus;
  alertDaysBefore: number;
}

export interface BillsAlertsResponse {
  items: BillAlertItem[];
  overdueCount: number;
  dueTodayCount: number;
  soonCount: number;
  total: number;
}

export const BILL_ALERT_STATUS_LABELS: Record<BillAlertStatus, string> = {
  OVERDUE: "Vencida",
  DUE_TODAY: "Vence hoje",
  SOON: "Vence em breve",
};

/** Rótulos para pagamento em contas (espécie / cartão). */
export const BILL_PAYMENT_SOURCE_LABELS: Record<
  "CASH" | "CREDIT_CARD",
  string
> = {
  CASH: "Espécie (dinheiro)",
  CREDIT_CARD: "Cartão de crédito",
};
