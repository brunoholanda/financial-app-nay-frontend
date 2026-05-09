import {
  Badge,
  Button,
  Card,
  Col,
  Collapse,
  DatePicker,
  Dropdown,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import {
  DeleteOutlined,
  DownOutlined,
  DownloadOutlined,
  EditOutlined,
  PlusOutlined,
  PrinterOutlined,
  StopOutlined,
} from '@ant-design/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { usePeriodStore } from '../store/periodStore';
import type {
  Category,
  LedgerType,
  PaymentSource,
  RecurringMonthOccurrence,
  RecurringSeries,
  Transaction,
  WorkspaceAccount,
} from '../types';
import {
  cancelRecurringSeries,
  createCategory,
  createRecurringSeries,
  createTransaction,
  deleteTransaction,
  fetchCategories,
  fetchMonthlyMovements,
  fetchRecurringSeries,
  fetchWorkspaceAccounts,
  updateRecurringSeries,
  updateTransaction,
} from '../services/financeApi';
import { App } from 'antd';
import { MonthSelector } from '../components/MonthSelector';
import {
  buildCsv,
  downloadCsvForExcel,
  openMonthlyMovementsPrintWindow,
} from '../utils/monthlyMovementsExport';
import { detachPromise } from '../utils/detachPromise';

function brl(amount: string) {
  return Number.parseFloat(amount).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function movementAccountLabel(
  ps: PaymentSource | undefined,
  account?: { name?: string } | null,
  fallbackName?: string | null,
) {
  const src = ps ?? 'CASH';
  if (src === 'CASH') return 'Espécie (Dinheiro)';
  if (src === 'CREDIT_CARD') {
    const n = account?.name ?? fallbackName;
    return n ? `Cartão de crédito · ${n}` : 'Cartão de crédito';
  }
  return account?.name ?? fallbackName ?? '—';
}

interface TxFormVals {
  title: string;
  amount: number;
  type: LedgerType;
  categoryId: string;
  date: Dayjs;
  description?: string;
  paymentSource: PaymentSource;
  workspaceAccountId?: string;
}

interface RecurringFormVals {
  title: string;
  amount: number;
  type: LedgerType;
  categoryId: string;
  range: [Dayjs, Dayjs];
  /** Dia do calendário (1–31) em que aparece como “data” nos lançamentos mensais */
  debitDayOfMonth: number;
  description?: string;
  paymentSource: PaymentSource;
  workspaceAccountId?: string;
}

type TableRow =
  | { rowKind: 'SINGLE'; key: string; tx: Transaction }
  | { rowKind: 'RECURRING'; key: string; oc: RecurringMonthOccurrence };

const FILTER_PAYMENT_LABELS: Record<PaymentSource, string> = {
  CASH: 'Espécie (dinheiro)',
  ACCOUNT: 'Conta cadastrada',
  CREDIT_CARD: 'Cartão de crédito',
};

function needsWorkspaceAccount(ps: PaymentSource | undefined): boolean {
  return ps === 'ACCOUNT' || ps === 'CREDIT_CARD';
}

/** Células CSV (com coluna tipo) ou impressão (entrada/saída já separadas) */
function monthlyRowCsv(row: TableRow): string[] {
  const title = row.rowKind === 'SINGLE' ? row.tx.title : row.oc.title;
  const amt = row.rowKind === 'SINGLE' ? row.tx.amount : row.oc.amount;
  const tipo = row.rowKind === 'SINGLE' ? row.tx.type : row.oc.type;
  const tipoLabel = tipo === 'INCOME' ? 'Receita' : 'Despesa';
  const cat =
    row.rowKind === 'SINGLE'
      ? row.tx.category?.name ?? '—'
      : row.oc.categoryName ?? '—';
  const account =
    row.rowKind === 'SINGLE'
      ? movementAccountLabel(row.tx.paymentSource, row.tx.workspaceAccount)
      : movementAccountLabel(
          row.oc.paymentSource,
          null,
          row.oc.accountName,
        );
  const period =
    row.rowKind === 'SINGLE'
      ? dayjs(row.tx.date).format('DD/MM/YYYY')
      : dayjs(row.oc.debitDateInMonth).format('DD/MM/YYYY');
  return [origin, title, brl(amt), tipoLabel, cat, account, period];
}

function monthlyRowPrint(row: TableRow): string[] {
  const cells = monthlyRowCsv(row);
  /* sem coluna Tipo: receitas/despesas em seções diferentes */
  return [cells[0], cells[1], cells[2], cells[4], cells[5], cells[6]];
}

export function TransactionsPage() {
  const { message, modal } = App.useApp();
  const master = useAuthStore((s) => s.user?.role === 'MASTER');
  const yearMonth = usePeriodStore((s) => s.yearMonth);
  const [year, month] = useMemo(() => {
    const parts = yearMonth.split('-').map(Number);
    return [parts[0], parts[1]];
  }, [yearMonth]);

  const [singles, setSingles] = useState<Transaction[]>([]);
  const [recurringMonth, setRecurringMonth] = useState<RecurringMonthOccurrence[]>(
    [],
  );
  const [allSeries, setAllSeries] = useState<RecurringSeries[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [workspaceAccounts, setWorkspaceAccounts] = useState<WorkspaceAccount[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<{
    type?: LedgerType;
    categoryId?: string;
    paymentSource?: PaymentSource;
    workspaceAccountId?: string;
  }>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [form] = Form.useForm<TxFormVals>();
  const typeWatch = Form.useWatch('type', form) as LedgerType | undefined;
  const paymentWatch = Form.useWatch('paymentSource', form) as
    | PaymentSource
    | undefined;

  const [recModalOpen, setRecModalOpen] = useState(false);
  const [recEditing, setRecEditing] = useState<RecurringSeries | null>(null);
  const [recForm] = Form.useForm<RecurringFormVals>();
  const recTypeWatch = Form.useWatch('type', recForm) as LedgerType | undefined;
  const recPaymentWatch = Form.useWatch('paymentSource', recForm) as
    | PaymentSource
    | undefined;

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelSeriesId, setCancelSeriesId] = useState<string | null>(null);
  const [cancelForm] = Form.useForm<{ reason: string }>();

  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatTarget, setNewCatTarget] = useState<'tx' | 'rec'>('tx');
  const [newCatForm] = Form.useForm<{ name: string }>();

  const reloadCategoriesOnly = useCallback(async () => {
    try {
      setCategories(await fetchCategories());
    } catch {
      /* interceptor */
    }
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const mov = await fetchMonthlyMovements({
        year,
        month,
        categoryId: filters.categoryId,
        type: filters.type,
        paymentSource: filters.paymentSource,
        workspaceAccountId: filters.workspaceAccountId,
      });
      setSingles(mov.transactions);
      setRecurringMonth(mov.recurringInMonth);
      const [cats, accs] = await Promise.all([
        fetchCategories(),
        fetchWorkspaceAccounts(),
      ]);
      setCategories(cats);
      setWorkspaceAccounts(accs);
      if (master) {
        try {
          setAllSeries(await fetchRecurringSeries());
        } catch {
          setAllSeries([]);
        }
      } else {
        setAllSeries([]);
      }
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  }, [year, month, filters, master]);

  useEffect(() => {
    detachPromise(reload());
  }, [reload]);

  const modalType: LedgerType =
    typeWatch ?? editing?.type ?? 'EXPENSE';

  const recModalType: LedgerType =
    recTypeWatch ?? recEditing?.type ?? 'EXPENSE';

  const catsFiltered = useMemo(
    () => categories.filter((c) => c.type === modalType),
    [categories, modalType],
  );

  const recCatsFiltered = useMemo(
    () => categories.filter((c) => c.type === recModalType),
    [categories, recModalType],
  );

  const tableData: TableRow[] = useMemo(() => {
    const r: TableRow[] = [];
    for (const tx of singles) {
      r.push({
        rowKind: 'SINGLE',
        key: `s-${tx.id}`,
        tx,
      });
    }
    for (const oc of recurringMonth) {
      r.push({
        rowKind: 'RECURRING',
        key: `r-${oc.seriesId}`,
        oc,
      });
    }
    return r;
  }, [singles, recurringMonth]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      date: dayjs(`${year}-${String(month).padStart(2, '0')}-01`),
      type: 'EXPENSE',
      paymentSource: 'CASH',
    });
    setModalOpen(true);
  };

  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    form.setFieldsValue({
      title: tx.title,
      amount: Number.parseFloat(tx.amount),
      type: tx.type,
      categoryId: tx.categoryId,
      date: dayjs(tx.date),
      description: tx.description ?? undefined,
      paymentSource: tx.paymentSource,
      workspaceAccountId: tx.workspaceAccountId ?? undefined,
    });
    setModalOpen(true);
  };

  const onSubmit = async () => {
    const v = await form.validateFields();
    const basePayload = {
      title: v.title.trim(),
      amount: Number(v.amount),
      type: v.type,
      categoryId: v.categoryId,
      date: v.date.format('YYYY-MM-DD'),
      description: v.description?.trim(),
      paymentSource: v.paymentSource,
    };
    if (editing) {
      await updateTransaction(editing.id, {
        ...basePayload,
        workspaceAccountId: needsWorkspaceAccount(v.paymentSource)
          ? v.workspaceAccountId!
          : null,
      });
      message.success('Lançamento atualizado');
    } else {
      await createTransaction({
        ...basePayload,
        ...(needsWorkspaceAccount(v.paymentSource)
          ? { workspaceAccountId: v.workspaceAccountId! }
          : {}),
      });
      message.success('Lançamento criado');
    }
    setModalOpen(false);
    await reload();
  };

  const confirmDelete = (tx: Transaction) => {
    modal.confirm({
      title: 'Excluir lançamento?',
      content: tx.title,
      okText: 'Excluir',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteTransaction(tx.id);
          message.success('Removido');
          await reload();
        } catch {
          /* erro de API já notificado pelo interceptor */
        }
      },
    });
  };

  const openRecCreate = () => {
    setRecEditing(null);
    recForm.resetFields();
    const first = dayjs(`${year}-${String(month).padStart(2, '0')}-01`);
    const last = first.endOf('month');
    recForm.setFieldsValue({
      type: 'EXPENSE',
      range: [first, last],
      paymentSource: 'CASH',
      debitDayOfMonth: Math.min(Math.max(1, first.date()), 31),
    });
    setRecModalOpen(true);
  };

  const openRecEdit = (seriesId: string) => {
    const s = allSeries.find((x) => x.id === seriesId);
    if (!s) return;
    setRecEditing(s);
    recForm.setFieldsValue({
      title: s.title,
      amount: Number.parseFloat(s.amount),
      type: s.type,
      categoryId: s.categoryId,
      range: [dayjs(s.startDate), dayjs(s.endDate)],
      description: s.description ?? undefined,
      paymentSource: s.paymentSource,
      workspaceAccountId: s.workspaceAccountId ?? undefined,
      debitDayOfMonth: s.debitDayOfMonth ?? 1,
    });
    setRecModalOpen(true);
  };

  const onSubmitRecurring = async () => {
    const v = await recForm.validateFields();
    const [a, b] = v.range;
    const basePayload = {
      title: v.title.trim(),
      amount: Number(v.amount),
      type: v.type,
      categoryId: v.categoryId,
      startDate: a.format('YYYY-MM-DD'),
      endDate: b.format('YYYY-MM-DD'),
      debitDayOfMonth: Math.min(31, Math.max(1, Math.round(Number(v.debitDayOfMonth)))),
      description: v.description?.trim(),
      paymentSource: v.paymentSource,
    };
    if (recEditing) {
      await updateRecurringSeries(recEditing.id, {
        ...basePayload,
        workspaceAccountId: needsWorkspaceAccount(v.paymentSource)
          ? v.workspaceAccountId!
          : null,
      });
      message.success('Série atualizada');
    } else {
      await createRecurringSeries({
        ...basePayload,
        ...(needsWorkspaceAccount(v.paymentSource)
          ? { workspaceAccountId: v.workspaceAccountId! }
          : {}),
      });
      message.success('Série recorrente criada');
    }
    setRecModalOpen(false);
    await reload();
  };

  const openCancelSeries = (seriesId: string) => {
    setCancelSeriesId(seriesId);
    cancelForm.resetFields();
    setCancelOpen(true);
  };

  const onConfirmCancelSeries = async () => {
    const v = await cancelForm.validateFields();
    if (!cancelSeriesId) return;
    await cancelRecurringSeries(cancelSeriesId, v.reason.trim());
    message.success('Série encerrada');
    setCancelOpen(false);
    setCancelSeriesId(null);
    await reload();
  };

  const ledgerLabel = (t: LedgerType) =>
    t === 'INCOME' ? 'Receita' : 'Despesa';

  const openQuickNewCategory = (target: 'tx' | 'rec') => {
    const typ =
      target === 'tx'
        ? (form.getFieldValue('type') as LedgerType | undefined) ??
          typeWatch ??
          editing?.type ??
          modalType
        : (recForm.getFieldValue('type') as LedgerType | undefined) ??
          recTypeWatch ??
          recEditing?.type ??
          recModalType;
    if (!typ) {
      message.warning('Selecione antes se é receita ou despesa.');
      return;
    }
    setNewCatTarget(target);
    newCatForm.resetFields();
    setNewCatOpen(true);
  };

  const submitQuickCategory = async () => {
    const vals = await newCatForm.validateFields();
    const typ = newCatTarget === 'tx' ? modalType : recModalType;
    const created = await createCategory({
      name: vals.name.trim(),
      type: typ,
    });
    await reloadCategoriesOnly();
    if (newCatTarget === 'tx') form.setFieldValue('categoryId', created.id);
    else recForm.setFieldValue('categoryId', created.id);
    message.success('Categoria criada e já selecionada');
    setNewCatOpen(false);
  };

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const row of tableData) {
      const amt =
        row.rowKind === 'SINGLE'
          ? Number.parseFloat(row.tx.amount)
          : Number.parseFloat(row.oc.amount);
      const t = row.rowKind === 'SINGLE' ? row.tx.type : row.oc.type;
      if (t === 'INCOME') income += amt;
      else expense += amt;
    }
    return { income, expense, balance: income - expense };
  }, [tableData]);

  const exportSubtitleParts = useMemo(() => {
    const parts: string[] = [];
    if (filters.type === 'INCOME') parts.push('Filtro: somente receitas');
    else if (filters.type === 'EXPENSE') parts.push('Filtro: somente despesas');
    if (filters.categoryId) {
      const c = categories.find((x) => x.id === filters.categoryId);
      parts.push(`Categoria filtrada: ${c?.name ?? filters.categoryId}`);
    }
    if (filters.paymentSource) {
      parts.push(
        `Origem: ${FILTER_PAYMENT_LABELS[filters.paymentSource] ?? filters.paymentSource}`,
      );
    }
    if (filters.workspaceAccountId) {
      const a = workspaceAccounts.find(
        (x) => x.id === filters.workspaceAccountId,
      );
      parts.push(`Conta: ${a?.name ?? filters.workspaceAccountId}`);
    }
    return parts;
  }, [
    filters.type,
    filters.categoryId,
    filters.paymentSource,
    filters.workspaceAccountId,
    categories,
    workspaceAccounts,
  ]);

  const doExportCsv = (scope: 'all' | LedgerType) => {
    const rows =
      scope === 'all'
        ? tableData
        : tableData.filter((r) =>
            r.rowKind === 'SINGLE'
              ? r.tx.type === scope
              : r.oc.type === scope,
          );
    const headers = [
      'Origem',
      'Título',
      'Valor',
      'Tipo',
      'Categoria',
      'Conta ou espécie',
      'Data',
    ];
    const csvRows = rows.map((r) => monthlyRowCsv(r));
    const content = buildCsv(headers, csvRows, ';');
    const tag =
      scope === 'all'
        ? 'completo'
        : scope === 'INCOME'
          ? 'receitas'
          : 'despesas';
    downloadCsvForExcel(
      `lancamentos_${year}-${String(month).padStart(2, '0')}_${tag}.csv`,
      content,
    );
    message.success('CSV exportado');
  };

  const doPrint = () => {
    const incomeRows = tableData
      .filter((r) =>
        r.rowKind === 'SINGLE' ? r.tx.type === 'INCOME' : r.oc.type === 'INCOME',
      )
      .map(monthlyRowPrint);
    const expenseRows = tableData
      .filter((r) =>
        r.rowKind === 'SINGLE'
          ? r.tx.type === 'EXPENSE'
          : r.oc.type === 'EXPENSE',
      )
      .map(monthlyRowPrint);

    const title = `Movimentação — ${String(month).padStart(2, '0')}/${year}`;
    const subtitleParts = [...exportSubtitleParts];
    subtitleParts.unshift('Mesma lista exibida na tela');
    const ok = openMonthlyMovementsPrintWindow({
      title,
      subtitle:
        subtitleParts.length > 0 ? subtitleParts.join(' · ') : undefined,
      incomeSection: {
        heading: 'Receitas (entradas)',
        rows: incomeRows,
        emptyText: 'Nenhuma receita neste recorte.',
      },
      expenseSection: {
        heading: 'Despesas (saídas)',
        rows: expenseRows,
        emptyText: 'Nenhuma despesa neste recorte.',
      },
      summaryRows: [
        { label: 'Total receitas', value: brl(totals.income.toFixed(2)) },
        { label: 'Total despesas', value: brl(totals.expense.toFixed(2)) },
        { label: 'Saldo', value: brl(totals.balance.toFixed(2)) },
      ],
    });
    if (!ok) {
      message.error(
        'Não foi possível preparar a impressão. Tente novamente ou exporte em CSV.',
      );
    }
  };

  const quickCatTypeShown = newCatTarget === 'tx' ? modalType : recModalType;

  const columns: ColumnsType<TableRow> = [
    {
      title: 'Origem',
      key: 'orig',
      width: 120,
      render: (_, row) =>
        row.rowKind === 'SINGLE' ? (
          <Tag>Único</Tag>
        ) : (
          <Tag color="processing">Recorrente</Tag>
        ),
    },
    {
      title: 'Título',
      key: 'tit',
      render: (_, row) =>
        row.rowKind === 'SINGLE' ? row.tx.title : row.oc.title,
    },
    {
      title: 'Valor',
      key: 'val',
      render: (_, row) => {
        const amt = row.rowKind === 'SINGLE' ? row.tx.amount : row.oc.amount;
        const tp = row.rowKind === 'SINGLE' ? row.tx.type : row.oc.type;
        return (
          <span
            style={{
              color: tp === 'INCOME' ? '#1a936f' : '#c73e1d',
              fontWeight: 600,
            }}
          >
            {brl(amt)}
          </span>
        );
      },
    },
    {
      title: 'Tipo',
      key: 'tp',
      render: (_, row) => {
        const tp = row.rowKind === 'SINGLE' ? row.tx.type : row.oc.type;
        return (
          <Tag color={tp === 'INCOME' ? 'green' : 'red'}>
            {tp === 'INCOME' ? 'Receita' : 'Despesa'}
          </Tag>
        );
      },
    },
    {
      title: 'Categoria',
      key: 'cat',
      render: (_, row) =>
        row.rowKind === 'SINGLE'
          ? row.tx.category?.name ?? '—'
          : row.oc.categoryName ?? '—',
    },
    {
      title: 'Conta / espécie',
      key: 'acct',
      width: 220,
      ellipsis: true,
      render: (_, row) =>
        row.rowKind === 'SINGLE'
          ? movementAccountLabel(
              row.tx.paymentSource,
              row.tx.workspaceAccount,
            )
          : movementAccountLabel(
              row.oc.paymentSource,
              null,
              row.oc.accountName,
            ),
    },
    {
      title: 'Data',
      key: 'dt',
      render: (_, row) =>
        row.rowKind === 'SINGLE'
          ? dayjs(row.tx.date).format('DD/MM/YYYY')
          : dayjs(row.oc.debitDateInMonth).format('DD/MM/YYYY'),
    },
    ...(master
      ? [
          {
            title: 'Ações',
            key: 'act',
            width: 240,
            render: (_: unknown, row: TableRow) =>
              row.rowKind === 'SINGLE' ? (
                <Space>
                  <Button
                    type="link"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => openEdit(row.tx)}
                  />
                  <Button
                    type="link"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={() => confirmDelete(row.tx)}
                  />
                </Space>
              ) : (
                <Space wrap>
                  <Button
                    type="link"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => openRecEdit(row.oc.seriesId)}
                    disabled={
                      !!allSeries.find((x) => x.id === row.oc.seriesId)
                        ?.cancelledAt
                    }
                  />
                  <Button
                    type="link"
                    danger
                    size="small"
                    icon={<StopOutlined />}
                    onClick={() => openCancelSeries(row.oc.seriesId)}
                    disabled={
                      !!allSeries.find((x) => x.id === row.oc.seriesId)
                        ?.cancelledAt
                    }
                  >
                    Encerrar
                  </Button>
                </Space>
              ),
          } as const,
        ]
      : []),
  ];

  const seriesColumns: ColumnsType<RecurringSeries> = [
    { title: 'Título', dataIndex: 'title', key: 'title' },
    {
      title: 'Valor',
      dataIndex: 'amount',
      key: 'amount',
      render: (v: string, r) => (
        <span style={{ fontWeight: 600 }}>
          <Tag color={r.type === 'INCOME' ? 'green' : 'red'}>
            {r.type === 'INCOME' ? 'R' : 'D'}
          </Tag>{' '}
          {brl(v)}
        </span>
      ),
    },
    {
      title: 'Dia débito',
      key: 'debitDom',
      width: 88,
      render: (_, r) => `Dia ${r.debitDayOfMonth ?? '—'}`,
    },
    {
      title: 'Conta / espécie',
      key: 'acct',
      width: 220,
      ellipsis: true,
      render: (_, r) =>
        movementAccountLabel(r.paymentSource, r.workspaceAccount),
    },
    {
      title: 'Período',
      key: 'p',
      render: (_, r) =>
        `${dayjs(r.startDate).format('DD/MM/YY')} → ${dayjs(r.endDate).format('DD/MM/YY')}`,
    },
    {
      title: 'Status',
      key: 'st',
      render: (_, r) =>
        r.cancelledAt ? (
          <Tag color="red">Encerrada</Tag>
        ) : (
          <Tag color="blue">Ativa</Tag>
        ),
    },
    {
      title: 'Motivo encerramento',
      dataIndex: 'cancellationReason',
      key: 'reason',
      ellipsis: true,
      render: (v: string | null) => v ?? '—',
    },
  ];

  const txShowAccountSelect = needsWorkspaceAccount(
    paymentWatch ?? editing?.paymentSource ?? 'CASH',
  );
  const recShowAccountSelect = needsWorkspaceAccount(
    recPaymentWatch ?? recEditing?.paymentSource ?? 'CASH',
  );

  return (
    <div style={{ width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <Space
        style={{
          width: '100%',
          justifyContent: 'space-between',
          marginBottom: 16,
          flexWrap: 'wrap',
          rowGap: 12,
        }}
        align="start"
      >
        <Typography.Title level={4} style={{ margin: 0 }}>
          Lançamentos (competência mensal)
        </Typography.Title>
        <Space wrap align="center">
          <Dropdown
            menu={{
              items: [
                {
                  key: 'all',
                  label: 'CSV · todos (visíveis com filtros atuais)',
                },
                { key: 'INCOME', label: 'CSV · somente receitas' },
                { key: 'EXPENSE', label: 'CSV · somente despesas' },
              ],
              onClick: ({ key }) =>
                void doExportCsv(key === 'all' ? 'all' : (key as LedgerType)),
            }}
          >
            <Button icon={<DownloadOutlined />}>
              Exportar CSV <DownOutlined />
            </Button>
          </Dropdown>
          <Button icon={<PrinterOutlined />} type="default" onClick={doPrint}>
            Imprimir
          </Button>
          <MonthSelector />
        </Space>
      </Space>
      <Space wrap style={{ marginBottom: 12 }}>
        {master && (
          <>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Novo lançamento
            </Button>
            <Button icon={<PlusOutlined />} onClick={openRecCreate}>
              Nova receita/despesa recorrente
            </Button>
          </>
        )}
      </Space>

      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <Select
            allowClear
            placeholder="Tipo"
            style={{ width: 160 }}
            value={filters.type}
            options={[
              { value: 'INCOME', label: 'Receita' },
              { value: 'EXPENSE', label: 'Despesa' },
            ]}
            onChange={(tp) =>
              setFilters((f) => ({ ...f, type: tp ?? undefined }))
            }
          />
          <Select
            allowClear
            placeholder="Categoria"
            style={{ width: 220 }}
            value={filters.categoryId}
            options={categories.map((c) => ({
              value: c.id,
              label: `${c.name} (${c.type === 'INCOME' ? 'R' : 'D'})`,
            }))}
            onChange={(categoryId) =>
              setFilters((f) => ({ ...f, categoryId: categoryId ?? undefined }))
            }
          />
          <Select
            allowClear
            placeholder="Conta / espécie"
            style={{ width: 200 }}
            value={filters.paymentSource}
            options={(
              Object.keys(FILTER_PAYMENT_LABELS) as PaymentSource[]
            ).map((k) => ({
              value: k,
              label: FILTER_PAYMENT_LABELS[k],
            }))}
            onChange={(ps) =>
              setFilters((f) => ({
                ...f,
                paymentSource: ps ?? undefined,
                workspaceAccountId:
                  ps === 'CASH' ? undefined : f.workspaceAccountId,
              }))
            }
          />
          <Select
            allowClear
            placeholder="Filtrar por conta"
            style={{ width: 240 }}
            disabled={filters.paymentSource === 'CASH'}
            value={filters.workspaceAccountId}
            options={workspaceAccounts.map((a) => ({
              value: a.id,
              label: `${a.name}${a.bankName ? ` · ${a.bankName}` : ''}`,
            }))}
            onChange={(id) =>
              setFilters((f) => ({
                ...f,
                workspaceAccountId: id ?? undefined,
              }))
            }
          />
          <Typography.Text type="secondary">
            {tableData.length}
            <Badge status="processing" />
            linhas visíveis (único + recorrente no mês)
          </Typography.Text>
        </Space>
      </Card>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Typography.Text
          type="secondary"
          style={{ display: 'block', marginBottom: 12 }}
        >
          Totais da lista exibida — mudam quando você filtra tipo, categoria,
          origem ou conta:
        </Typography.Text>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={8}>
            <Statistic
              title="Total receitas"
              value={totals.income}
              precision={2}
              formatter={(val) =>
                Number(val).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })
              }
              valueStyle={{ color: '#1a936f' }}
            />
          </Col>
          <Col xs={24} sm={8}>
            <Statistic
              title="Total despesas"
              value={totals.expense}
              precision={2}
              formatter={(val) =>
                Number(val).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })
              }
              valueStyle={{ color: '#c73e1d' }}
            />
          </Col>
          <Col xs={24} sm={8}>
            <Statistic
              title="Saldo (receitas − despesas)"
              value={totals.balance}
              precision={2}
              formatter={(val) =>
                Number(val).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })
              }
              valueStyle={{
                color: totals.balance >= 0 ? '#1a936f' : '#c73e1d',
              }}
            />
          </Col>
        </Row>
      </Card>

      <Table<TableRow>
        rowKey="key"
        loading={loading}
        dataSource={tableData}
        columns={columns}
        pagination={false}
        scroll={{ x: 'max-content' }}
        locale={{
          emptyText: 'Sem movimentos neste mês nos filtros atuais.',
        }}
      />

      {master && (
        <Collapse
          style={{ marginTop: 24 }}
          items={[
            {
              key: 'series',
              label: 'Cadastro completo de séries recorrentes',
              children: (
                <Table<RecurringSeries>
                  rowKey="id"
                  dataSource={allSeries}
                  columns={seriesColumns}
                  pagination={{ pageSize: 8 }}
                  size="small"
                  scroll={{ x: 'max-content' }}
                />
              ),
            },
          ]}
        />
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Editar lançamento' : 'Novo lançamento'}
        onCancel={() => setModalOpen(false)}
        onOk={onSubmit}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="title" label="Título" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="amount" label="Valor" rules={[{ required: true }]}>
            <InputNumber
              addonBefore="R$"
              style={{ width: '100%' }}
              min={0.01}
              step={10}
              controls
            />
          </Form.Item>
          <Form.Item name="type" label="Tipo" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'INCOME', label: 'Receita' },
                { value: 'EXPENSE', label: 'Despesa' },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="categoryId"
            label={
              <Space align="baseline" wrap>
                <span>Categoria</span>
                <Button
                  type="link"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={() => openQuickNewCategory('tx')}
                >
                  Nova categoria
                </Button>
              </Space>
            }
            rules={[{ required: true, message: 'Escolha ou crie uma categoria' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Selecione ou crie em “Nova categoria”"
              key={modalType}
              options={catsFiltered.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="paymentSource"
            label="Onde moveu o valor"
            rules={[{ required: true, message: 'Escolha espécie ou conta' }]}
          >
            <Select
              options={[
                { value: 'CASH', label: 'Espécie (Dinheiro)' },
                { value: 'ACCOUNT', label: 'Conta cadastrada' },
                { value: 'CREDIT_CARD', label: 'Cartão de crédito' },
              ]}
              onChange={(v) => {
                if (v === 'CASH') form.setFieldValue('workspaceAccountId', undefined);
              }}
            />
          </Form.Item>
          {txShowAccountSelect ? (
            <>
              {workspaceAccounts.length === 0 ? (
                <Typography.Paragraph type="warning">
                  Não há contas neste espaço. Cadastre em Espaços e use “Usar
                  este espaço”, ou escolha “Espécie (Dinheiro)” acima.
                </Typography.Paragraph>
              ) : null}
              <Form.Item
                name="workspaceAccountId"
                label="Conta (onde o valor passou)"
                rules={[{ required: true, message: 'Selecione a conta' }]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Qual conta?"
                  options={workspaceAccounts.map((a) => ({
                    value: a.id,
                    label: `${a.name}${a.bankName ? ` · ${a.bankName}` : ''}`,
                  }))}
                />
              </Form.Item>
            </>
          ) : null}
          <Form.Item name="date" label="Data" rules={[{ required: true }]}>
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="description" label="Descrição">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={recModalOpen}
        title={
          recEditing ? 'Editar série recorrente' : 'Nova série recorrente'
        }
        onCancel={() => setRecModalOpen(false)}
        onOk={onSubmitRecurring}
        destroyOnClose
        width={560}
      >
        <Typography.Paragraph type="secondary" style={{ marginTop: 4 }}>
          Defina em qual dia do mês o lançamento aparece na tabela mensal e em
          exportações. Os limites inicial e final (vigência) definem quando a
          série vale; para ver apenas o período use “Cadastro completo de séries
          recorrentes”.
        </Typography.Paragraph>
        <Form form={recForm} layout="vertical">
          <Form.Item name="title" label="Título" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="amount"
            label="Valor mensal"
            rules={[{ required: true }]}
          >
            <InputNumber
              addonBefore="R$"
              style={{ width: '100%' }}
              min={0.01}
              step={10}
            />
          </Form.Item>
          <Form.Item name="type" label="Tipo" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'INCOME', label: 'Receita' },
                { value: 'EXPENSE', label: 'Despesa' },
              ]}
              disabled={!!recEditing}
            />
          </Form.Item>
          <Form.Item
            name="categoryId"
            label={
              <Space align="baseline" wrap>
                <span>Categoria</span>
                <Button
                  type="link"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={() => openQuickNewCategory('rec')}
                >
                  Nova categoria
                </Button>
              </Space>
            }
            rules={[{ required: true, message: 'Escolha ou crie uma categoria' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Selecione ou crie em “Nova categoria”"
              key={recModalType}
              options={recCatsFiltered.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="paymentSource"
            label="Onde move o valor (cada competência)"
            rules={[{ required: true, message: 'Escolha espécie ou conta' }]}
          >
            <Select
              options={[
                { value: 'CASH', label: 'Espécie (Dinheiro)' },
                { value: 'ACCOUNT', label: 'Conta cadastrada' },
                { value: 'CREDIT_CARD', label: 'Cartão de crédito' },
              ]}
              onChange={(v) => {
                if (v === 'CASH')
                  recForm.setFieldValue('workspaceAccountId', undefined);
              }}
            />
          </Form.Item>
          {recShowAccountSelect ? (
            <>
              {workspaceAccounts.length === 0 ? (
                <Typography.Paragraph type="warning">
                  Cadastre contas na página do espaço (ativo) antes de vincular
                  uma conta, ou use “Espécie (Dinheiro)” acima.
                </Typography.Paragraph>
              ) : null}
              <Form.Item
                name="workspaceAccountId"
                label="Conta (onde o valor passou)"
                rules={[{ required: true, message: 'Selecione a conta' }]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Qual conta?"
                  options={workspaceAccounts.map((a) => ({
                    value: a.id,
                    label: `${a.name}${a.bankName ? ` · ${a.bankName}` : ''}`,
                  }))}
                />
              </Form.Item>
            </>
          ) : null}
          <Form.Item
            name="debitDayOfMonth"
            label="Data do débito (dia no mês)"
            extra="Ex.: dia 15 → aparece como 15/05/… em maio, 15/06/… em junho. Nos meses com menos dias usa o último dia do mês."
            rules={[
              { required: true },
              {
                type: 'number',
                min: 1,
                max: 31,
                message: 'Use um dia entre 1 e 31',
              },
            ]}
          >
            <InputNumber
              min={1}
              max={31}
              precision={0}
              style={{ width: '100%' }}
              placeholder="1 a 31"
            />
          </Form.Item>
          <Form.Item
            name="range"
            label="Vigência (início e fim)"
            rules={[{ required: true }]}
          >
            <DatePicker.RangePicker
              format="DD/MM/YYYY"
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item name="description" label="Descrição">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={newCatOpen}
        title="Nova categoria neste espaço"
        okText="Criar"
        cancelText="Voltar"
        onCancel={() => setNewCatOpen(false)}
        onOk={() => submitQuickCategory()}
        destroyOnClose
      >
        <Typography.Paragraph type="secondary">
          Esta categoria poderá ser reutilizada nos próximos lançamentos. Tipo da
          movimentação:{' '}
          <Tag>{ledgerLabel(quickCatTypeShown)}</Tag>
          (acompanha o tipo acima neste formulário).
        </Typography.Paragraph>
        <Form form={newCatForm} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item
            name="name"
            label="Nome da categoria"
            rules={[
              { required: true },
              { min: 2, message: 'Mínimo 2 caracteres' },
            ]}
          >
            <Input placeholder="Ex.: Aluguel, Vendas PJ…" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={cancelOpen}
        title="Encerrar série recorrente"
        onCancel={() => {
          setCancelOpen(false);
          setCancelSeriesId(null);
        }}
        onOk={onConfirmCancelSeries}
        destroyOnClose
      >
        <Typography.Paragraph>
          A série deixa de contar nas competências após a data de encerramento.
          O motivo fica registrado.
        </Typography.Paragraph>
        <Form form={cancelForm} layout="vertical">
          <Form.Item
            name="reason"
            label="Motivo"
            rules={[
              { required: true },
              { min: 5, message: 'Mínimo 5 caracteres' },
            ]}
          >
            <Input.TextArea rows={3} placeholder="Ex.: contrato encerrado" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
