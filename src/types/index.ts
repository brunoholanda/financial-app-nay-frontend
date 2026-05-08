export type UserRole = 'MASTER' | 'USER';

export type LedgerType = 'INCOME' | 'EXPENSE';

/** Onde entrou ou saiu o recurso */
export type PaymentSource = 'CASH' | 'ACCOUNT';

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
}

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
  category?: Category;
  workspaceAccount?: WorkspaceAccount | null;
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

export type WorkspaceDocumentKind =
  | 'RG'
  | 'CPF'
  | 'CNH'
  | 'CARTAO_CNPJ'
  | 'COMPROVANTE_RESIDENCIA'
  | 'CONTRATO_SOCIAL'
  | 'CONTRATOS_DIVERSOS'
  | 'DOCUMENTOS_DIVERSOS';

export const WORKSPACE_DOCUMENT_KIND_LABELS: Record<
  WorkspaceDocumentKind,
  string
> = {
  RG: 'RG',
  CPF: 'CPF',
  CNH: 'CNH',
  CARTAO_CNPJ: 'Cartão CNPJ',
  COMPROVANTE_RESIDENCIA: 'Comprovante de residência',
  CONTRATO_SOCIAL: 'Contrato social',
  CONTRATOS_DIVERSOS: 'Contratos diversos',
  DOCUMENTOS_DIVERSOS: 'Documentos diversos',
};

export const WORKSPACE_DOCUMENT_ALLOWED_EXT = [
  '.pdf',
  '.zip',
  '.rar',
  '.7z',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.odt',
  '.ods',
  '.txt',
  '.csv',
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
] as const;

export const WORKSPACE_DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;

export interface WorkspaceDocument {
  id: string;
  workspaceId: string;
  kind: WorkspaceDocumentKind;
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
  | 'CDB'
  | 'LCI'
  | 'LCA'
  | 'LC'
  | 'LF'
  | 'DEBENTURA'
  | 'DEBENTURA_INFRAESTRUTURA'
  | 'CRI'
  | 'CRA'
  | 'COE'
  | 'LIG'
  | 'POUPANCA'
  | 'TESOURO'
  | 'FUNDO_RENDA_FIXA'
  | 'FUNDO_MULTIMERCADO'
  | 'FUNDO_CAMBIAL'
  | 'FUNDO_ACOES'
  | 'FUNDO_INDEXADO'
  | 'FIDC'
  | 'FIA'
  | 'ACAO'
  | 'ETF'
  | 'ETF_EXTERIOR'
  | 'BDR'
  | 'FII'
  | 'OPCAO_ACAO'
  | 'MINI_CONTRATO'
  | 'TERMO'
  | 'SWAP'
  | 'ACION_EXTERIOR'
  | 'REIT'
  | 'PREVIDENCIA_ABERTO'
  | 'PREVIDENCIA_FECHADO'
  | 'TITULO_CAPITALIZACAO'
  | 'LETRA_PROMISSORIA'
  | 'NOTA_PROMISSORIA'
  | 'EMPRESTIMO_MARGEM'
  | 'CRYPTO'
  | 'STABLECOIN'
  | 'NFT'
  | 'OUTRO';

export type InvestmentPortfolioCategory =
  | 'RENDA_FIXA'
  | 'RENDA_VARIAVEL'
  | 'CRYPTO';

export type InvestmentYieldType = 'PREFIXADO' | 'POS_FIXADO' | 'HIBRIDO';

export type InvestmentLiquidityType = 'IMEDIATA' | 'D1' | 'D30' | 'VENCIMENTO';

export type InvestmentCashflowKind = 'APORTE' | 'RESGATE';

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
