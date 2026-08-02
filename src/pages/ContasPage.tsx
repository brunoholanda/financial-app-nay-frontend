import {
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Radio,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  Popconfirm,
  Segmented,
  Statistic,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  DollarOutlined,
  FileImageOutlined,
} from '@ant-design/icons';
import { BillReceiptAttach } from '../components/BillReceiptAttach';
import { App } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Category, WorkspaceAccount, WorkspaceBill } from '../types';
import { BILL_PAYMENT_SOURCE_LABELS } from '../types';
import {
  createCategory,
  createWorkspaceBill,
  deleteWorkspaceBill,
  fetchBills,
  fetchCategories,
  fetchWorkspaceAccounts,
  downloadBillReceipt,
  payWorkspaceBill,
  updateWorkspaceBill,
} from '../services/financeApi';
import { detachPromise } from '../utils/detachPromise';
import { useAuthStore } from '../store/authStore';
import { PageHeader } from '../components/PageHeader';
import { AppEmpty } from '../components/AppEmpty';
import { MoneyInput } from '../components/MoneyInput';
import { MobileCardList } from '../components/MobileCardList';

const { useBreakpoint } = Grid;
import {
  BILL_SORT_FIELDS,
  compareBool,
  compareDate,
  compareNumber,
  compareText,
  onTableSortChange,
  sanitizeListSort,
  sortOrderForColumn,
  type TableSortState,
} from '../utils/tableSort';

function formatBRL(n: string | number) {
  const v = typeof n === 'number' ? n : Number.parseFloat(n);
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function todayLocalYmd(): string {
  const n = new Date();
  return `${n.getFullYear()}-${pad2(n.getMonth() + 1)}-${pad2(n.getDate())}`;
}

function ymdToUtcMs(ymd: string): number {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function addDaysToYmd(ymd: string, deltaDays: number): string {
  const ms = ymdToUtcMs(ymd) + deltaDays * 86400000;
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function calendarDaysUntil(fromYmd: string, toYmd: string): number {
  return Math.round((ymdToUtcMs(toYmd) - ymdToUtcMs(fromYmd)) / 86400000);
}

/** Sugestões de categorias de despesa para contas a pagar. */
const SUGGESTED_BILL_EXPENSE_CATEGORIES = [
  'Moradia / Aluguel',
  'Energia elétrica',
  'Água e esgoto',
  'Internet / Telefone',
  'Cartão de crédito',
  'Educação',
  'Saúde / Plano de saúde',
  'Transporte',
  'Seguro',
  'Assinaturas',
  'Impostos e taxas',
  'Mercado / Alimentação',
  'Financiamento',
  'Outros',
] as const;

type OpenStatus = 'ok' | 'soon' | 'overdue' | 'due_today';
type StatusFilter =
  | 'all'
  | 'open'
  | 'overdue'
  | 'due_today'
  | 'soon'
  | 'paid';

function openBillStatus(b: WorkspaceBill, today: string): OpenStatus | null {
  if (b.isPaid) return null;
  const due = b.dueDate.slice(0, 10);
  if (due < today) return 'overdue';
  if (due === today) return 'due_today';
  const windowStart = addDaysToYmd(due, -b.alertDaysBefore);
  if (today >= windowStart) return 'soon';
  return 'ok';
}

function parseStatusFilter(raw: string | null): StatusFilter {
  if (
    raw === 'all' ||
    raw === 'open' ||
    raw === 'overdue' ||
    raw === 'due_today' ||
    raw === 'soon' ||
    raw === 'paid'
  ) {
    return raw;
  }
  return 'open';
}

interface BillFormValues {
  title: string;
  amount: number;
  dueDate: Dayjs;
  alertDaysBefore: number;
  isRecurring: boolean;
  recurrenceEndDate?: Dayjs;
  notes?: string;
}

const STATUS_FILTER_OPTIONS = [
  { label: 'Em aberto', value: 'open' },
  { label: 'Vencidas', value: 'overdue' },
  { label: 'Vencem hoje', value: 'due_today' },
  { label: 'Em breve', value: 'soon' },
  { label: 'Pagas', value: 'paid' },
  { label: 'Todas', value: 'all' },
];

interface PayFormValues {
  paidAt: Dayjs;
  paymentSource: 'CASH' | 'CREDIT_CARD';
  workspaceAccountId?: string;
  createTransaction: boolean;
  categoryId?: string;
}

export function ContasPage() {
  const { message } = App.useApp();
  const screens = useBreakpoint();
  const isMobile = !screens.md;
  const role = useAuthStore((s) => s.user?.role);
  const isMaster = role === 'MASTER';
  const [searchParams, setSearchParams] = useSearchParams();

  const [rows, setRows] = useState<WorkspaceBill[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<WorkspaceAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<TableSortState | undefined>();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    parseStatusFilter(searchParams.get('status')),
  );
  const [highlightId, setHighlightId] = useState<string | null>(
    () => searchParams.get('highlight'),
  );
  const [editOpen, setEditOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [payingBill, setPayingBill] = useState<WorkspaceBill | null>(null);
  const [payReceiptKey, setPayReceiptKey] = useState<string | null>(null);
  const [form] = Form.useForm<BillFormValues>();
  const [payForm] = Form.useForm<PayFormValues>();
  const [newCatForm] = Form.useForm<{ name: string }>();
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatLoading, setNewCatLoading] = useState(false);

  const paySource = Form.useWatch('paymentSource', payForm);
  const createTx = Form.useWatch('createTransaction', payForm);
  const isRecurringWatch = Form.useWatch('isRecurring', form);
  const dueDateWatch = Form.useWatch('dueDate', form);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'EXPENSE'),
    [categories],
  );

  const suggestedCategoriesAvailable = useMemo(() => {
    const existing = new Set(
      expenseCategories.map((c) => c.name.trim().toLowerCase()),
    );
    return SUGGESTED_BILL_EXPENSE_CATEGORIES.filter(
      (name) => !existing.has(name.toLowerCase()),
    );
  }, [expenseCategories]);

  const today = useMemo(() => todayLocalYmd(), []);

  useEffect(() => {
    setStatusFilter(parseStatusFilter(searchParams.get('status')));
    setHighlightId(searchParams.get('highlight'));
  }, [searchParams]);

  useEffect(() => {
    if (!highlightId) return;
    const t = window.setTimeout(() => {
      document
        .querySelector(`[data-row-key="${highlightId}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
    return () => window.clearTimeout(t);
  }, [highlightId, rows, statusFilter]);

  const loadMeta = useCallback(async () => {
    try {
      const [cats, accs] = await Promise.all([
        fetchCategories(),
        fetchWorkspaceAccounts(),
      ]);
      setCategories(cats);
      setAccounts(accs);
    } catch {
      /* interceptor */
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchBills(sanitizeListSort(sort, BILL_SORT_FIELDS)));
    } catch {
      /* interceptor */
    } finally {
      setLoading(false);
    }
  }, [sort]);

  useEffect(() => {
    detachPromise(load());
    detachPromise(loadMeta());
  }, [load, loadMeta]);

  const summary = useMemo(() => {
    let overdue = 0;
    let dueToday = 0;
    let soon = 0;
    let openTotal = 0;
    for (const r of rows) {
      if (r.isPaid) continue;
      openTotal += Number.parseFloat(r.amount);
      const s = openBillStatus(r, today);
      if (s === 'overdue') overdue += 1;
      else if (s === 'due_today') dueToday += 1;
      else if (s === 'soon') soon += 1;
    }
    return { overdue, dueToday, soon, openTotal };
  }, [rows, today]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'paid') return r.isPaid;
      if (statusFilter === 'open') return !r.isPaid;
      if (r.isPaid) return false;
      return openBillStatus(r, today) === statusFilter;
    });
  }, [rows, statusFilter, today]);

  const setFilter = (v: StatusFilter) => {
    setStatusFilter(v);
    const next = new URLSearchParams(searchParams);
    if (v === 'open') next.delete('status');
    else next.set('status', v);
    next.delete('highlight');
    setHighlightId(null);
    setSearchParams(next, { replace: true });
  };

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({
      dueDate: dayjs(),
      alertDaysBefore: 7,
      isRecurring: false,
      recurrenceEndDate: undefined,
    });
    setEditOpen(true);
  };

  const openEdit = (r: WorkspaceBill) => {
    if (r.isPaid) return;
    setEditingId(r.id);
    form.setFieldsValue({
      title: r.title,
      amount: Number.parseFloat(r.amount),
      dueDate: dayjs(r.dueDate),
      alertDaysBefore: r.alertDaysBefore,
      isRecurring: !!r.isRecurring,
      recurrenceEndDate: r.recurrenceEndDate
        ? dayjs(r.recurrenceEndDate)
        : undefined,
      notes: r.notes ?? undefined,
    });
    setEditOpen(true);
  };

  const onSaveBill = async () => {
    const v = await form.validateFields();
    const dueStr = v.dueDate.format('YYYY-MM-DD');
    const isRecurring = !!v.isRecurring;
    const recurrenceEndDate =
      isRecurring && v.recurrenceEndDate
        ? v.recurrenceEndDate.format('YYYY-MM-DD')
        : null;
    if (editingId) {
      await updateWorkspaceBill(editingId, {
        title: v.title.trim(),
        amount: v.amount,
        dueDate: dueStr,
        alertDaysBefore: v.alertDaysBefore,
        isRecurring,
        recurrenceEndDate,
        notes: v.notes?.trim() || null,
      });
      message.success('Conta atualizada');
    } else {
      await createWorkspaceBill({
        title: v.title.trim(),
        amount: v.amount,
        dueDate: dueStr,
        alertDaysBefore: v.alertDaysBefore,
        isRecurring,
        recurrenceEndDate: recurrenceEndDate ?? undefined,
        notes: v.notes?.trim() || null,
      });
      message.success('Conta cadastrada');
    }
    setEditOpen(false);
    detachPromise(load());
  };

  const openPay = (r: WorkspaceBill) => {
    setPayingBill(r);
    setPayReceiptKey(r.receiptObjectKey ?? null);
    payForm.resetFields();
    payForm.setFieldsValue({
      paidAt: dayjs(),
      paymentSource: 'CASH',
      createTransaction: false,
    });
    setPayOpen(true);
  };

  const viewReceipt = (r: WorkspaceBill) => {
    detachPromise(
      downloadBillReceipt(
        r.id,
        r.receiptOriginalFileName || 'comprovante.jpg',
      ).catch(() => {
        message.error('Não foi possível abrir o comprovante.');
      }),
    );
  };

  const openNewCategory = () => {
    newCatForm.resetFields();
    setNewCatOpen(true);
  };

  const submitNewCategory = async (nameOverride?: string) => {
    const name =
      nameOverride?.trim() ||
      (await newCatForm.validateFields()).name.trim();
    if (name.length < 2) {
      message.error('Informe um nome com pelo menos 2 caracteres.');
      return;
    }
    setNewCatLoading(true);
    try {
      const created = await createCategory({
        name,
        type: 'EXPENSE',
      });
      const cats = await fetchCategories();
      setCategories(cats);
      payForm.setFieldValue('categoryId', created.id);
      payForm.setFieldValue('createTransaction', true);
      message.success('Categoria criada e selecionada');
      setNewCatOpen(false);
    } catch {
      /* interceptor */
    } finally {
      setNewCatLoading(false);
    }
  };

  const onPay = async () => {
    const v = await payForm.validateFields();
    if (!payingBill) return;
    if (v.paymentSource === 'CREDIT_CARD' && !v.workspaceAccountId) {
      message.error('Selecione a conta do cartão de crédito.');
      return;
    }
    if (v.createTransaction && !v.categoryId) {
      message.error('Selecione a categoria da despesa para o lançamento.');
      return;
    }
    await payWorkspaceBill(payingBill.id, {
      paidAt: v.paidAt.format('YYYY-MM-DD'),
      paymentSource: v.paymentSource,
      workspaceAccountId:
        v.paymentSource === 'CREDIT_CARD' ? v.workspaceAccountId : undefined,
      createTransaction: v.createTransaction,
      categoryId: v.createTransaction ? v.categoryId : undefined,
      receiptObjectKey: payReceiptKey || undefined,
    });
    message.success('Pagamento registrado');
    setPayOpen(false);
    setPayingBill(null);
    setPayReceiptKey(null);
    detachPromise(load());
  };

  const billStatusRank = useCallback(
    (r: WorkspaceBill) => {
      if (r.isPaid) return 4;
      const s = openBillStatus(r, today);
      if (s === 'overdue') return 0;
      if (s === 'due_today') return 1;
      if (s === 'soon') return 2;
      return 3;
    },
    [today],
  );

  const billStatusTag = useCallback(
    (r: WorkspaceBill) => {
      if (r.isPaid) return <Tag color="success">Paga</Tag>;
      const s = openBillStatus(r, today);
      if (s === 'overdue') return <Tag color="red">Vencida</Tag>;
      if (s === 'due_today') return <Tag color="orange">Vence hoje</Tag>;
      if (s === 'soon') {
        const days = calendarDaysUntil(today, r.dueDate.slice(0, 10));
        return <Tag color="gold">Em breve · {days}d</Tag>;
      }
      return <Tag>Em aberto</Tag>;
    },
    [today],
  );

  const columns: ColumnsType<WorkspaceBill> = useMemo(() => {
    const base: ColumnsType<WorkspaceBill> = [
      {
        title: 'Descrição',
        dataIndex: 'title',
        key: 'title',
        width: 200,
        sorter: (a, b) => compareText(a.title, b.title),
        sortOrder: sortOrderForColumn(sort, 'title'),
        render: (title: string, r) => (
          <Space direction="vertical" size={2}>
            <span>{title}</span>
            {r.isRecurring ? (
              <Tag color="blue" style={{ marginInlineEnd: 0 }}>
                Recorrente
                {r.recurrenceEndDate
                  ? ` até ${dayjs(r.recurrenceEndDate).format('DD/MM/YY')}`
                  : ''}
              </Tag>
            ) : null}
          </Space>
        ),
      },
      {
        title: 'Valor',
        dataIndex: 'amount',
        key: 'amount',
        width: 120,
        sorter: (a, b) => compareNumber(a.amount, b.amount),
        sortOrder: sortOrderForColumn(sort, 'amount'),
        render: (v: string) => formatBRL(v),
      },
      {
        title: 'Vencimento',
        dataIndex: 'dueDate',
        key: 'dueDate',
        width: 120,
        sorter: (a, b) => compareDate(a.dueDate, b.dueDate),
        sortOrder: sortOrderForColumn(sort, 'dueDate'),
        render: (d: string) => dayjs(d).format('DD/MM/YYYY'),
      },
      {
        title: 'Situação',
        key: 'isPaid',
        width: 140,
        sorter: (a, b) => billStatusRank(a) - billStatusRank(b),
        sortOrder: sortOrderForColumn(sort, 'isPaid'),
        render: (_, r) => billStatusTag(r),
      },
      {
        title: 'Pagamento',
        key: 'paidAt',
        width: 180,
        sorter: (a, b) =>
          compareBool(a.isPaid, b.isPaid) || compareDate(a.paidAt, b.paidAt),
        sortOrder: sortOrderForColumn(sort, 'paidAt'),
        render: (_, r) => {
          if (!r.isPaid) {
            return <Typography.Text type="secondary">—</Typography.Text>;
          }
          return (
            <Typography.Text style={{ fontSize: 12 }}>
              {r.paidAt ? dayjs(r.paidAt).format('DD/MM/YYYY') : '—'}
              {r.paidPaymentSource === 'CASH' ||
              r.paidPaymentSource === 'CREDIT_CARD'
                ? ` · ${BILL_PAYMENT_SOURCE_LABELS[r.paidPaymentSource]}`
                : r.paidPaymentSource
                  ? ` · ${r.paidPaymentSource}`
                  : ''}
            </Typography.Text>
          );
        },
      },
    ];

    if (isMaster) {
      base.push({
        title: 'Ações',
        key: 'act',
        width: 200,
        fixed: 'right',
        render: (_, r) => (
          <Space wrap size="small">
            {!r.isPaid && (
              <>
                <Button
                  type="link"
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => openEdit(r)}
                />
                <Popconfirm
                  title="Excluir esta conta?"
                  onConfirm={() =>
                    detachPromise(
                      (async () => {
                        await deleteWorkspaceBill(r.id);
                        message.success('Removida');
                        await load();
                      })(),
                    )
                  }
                >
                  <Button
                    type="link"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                  />
                </Popconfirm>
              </>
            )}
            {!r.isPaid && (
              <Button
                type="primary"
                size="small"
                icon={<DollarOutlined />}
                onClick={() => openPay(r)}
              >
                Pagar
              </Button>
            )}
            {r.isPaid && r.receiptObjectKey ? (
              <Button
                type="link"
                size="small"
                icon={<FileImageOutlined />}
                onClick={() => viewReceipt(r)}
              >
                Comprovante
              </Button>
            ) : null}
          </Space>
        ),
      });
    } else {
      base.push({
        title: 'Ações',
        key: 'act',
        width: 140,
        fixed: 'right',
        render: (_, r) =>
          !r.isPaid ? (
            <Button
              type="primary"
              size="small"
              icon={<DollarOutlined />}
              onClick={() => openPay(r)}
            >
              Pagar
            </Button>
          ) : r.receiptObjectKey ? (
            <Button
              type="link"
              size="small"
              icon={<FileImageOutlined />}
              onClick={() => viewReceipt(r)}
            >
              Comprovante
            </Button>
          ) : null,
      });
    }

    return base;
  }, [isMaster, today, message, load, sort, billStatusRank, billStatusTag]);

  const filtersActive = statusFilter !== 'open';

  const emptyList = (
    <AppEmpty
      filtered={filtersActive && rows.length > 0}
      description={
        filtersActive && rows.length > 0
          ? 'Nenhuma conta neste filtro.'
          : 'Nenhuma conta cadastrada.'
      }
      actionLabel={isMaster ? 'Nova conta' : undefined}
      onAction={isMaster ? openCreate : undefined}
      onClearFilters={() => setFilter('open')}
    />
  );

  const renderBillCard = (r: WorkspaceBill) => (
    <Card size="small" styles={{ body: { padding: 14 } }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          alignItems: 'flex-start',
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <Typography.Text strong style={{ display: 'block' }}>
            {r.title}
          </Typography.Text>
          <Space size={4} wrap style={{ marginTop: 6 }}>
            {billStatusTag(r)}
            {r.isRecurring ? (
              <Tag color="blue" style={{ marginInlineEnd: 0 }}>
                Recorrente
                {r.recurrenceEndDate
                  ? ` até ${dayjs(r.recurrenceEndDate).format('DD/MM/YY')}`
                  : ''}
              </Tag>
            ) : null}
          </Space>
        </div>
        <Typography.Text
          strong
          style={{ fontSize: 16, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          {formatBRL(r.amount)}
        </Typography.Text>
      </div>

      <div
        style={{
          marginTop: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Vencimento {dayjs(r.dueDate).format('DD/MM/YYYY')}
        </Typography.Text>
        {r.isPaid ? (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Pago em {r.paidAt ? dayjs(r.paidAt).format('DD/MM/YYYY') : '—'}
            {r.paidPaymentSource === 'CASH' ||
            r.paidPaymentSource === 'CREDIT_CARD'
              ? ` · ${BILL_PAYMENT_SOURCE_LABELS[r.paidPaymentSource]}`
              : r.paidPaymentSource
                ? ` · ${r.paidPaymentSource}`
                : ''}
          </Typography.Text>
        ) : null}
      </div>

      {!r.isPaid ? (
        <Space wrap size="small" style={{ marginTop: 12 }}>
          <Button
            type="primary"
            size="small"
            icon={<DollarOutlined />}
            onClick={() => openPay(r)}
          >
            Pagar
          </Button>
          {isMaster ? (
            <>
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => openEdit(r)}
              >
                Editar
              </Button>
              <Popconfirm
                title="Excluir esta conta?"
                onConfirm={() =>
                  detachPromise(
                    (async () => {
                      await deleteWorkspaceBill(r.id);
                      message.success('Removida');
                      await load();
                    })(),
                  )
                }
              >
                <Button size="small" danger icon={<DeleteOutlined />}>
                  Excluir
                </Button>
              </Popconfirm>
            </>
          ) : null}
        </Space>
      ) : r.receiptObjectKey ? (
        <Space wrap size="small" style={{ marginTop: 12 }}>
          <Button
            size="small"
            icon={<FileImageOutlined />}
            onClick={() => viewReceipt(r)}
          >
            Ver comprovante
          </Button>
        </Space>
      ) : null}
    </Card>
  );

  return (
    <div>
      <PageHeader
        title="Contas a pagar"
        description="Acompanhe vencimentos, registre pagamentos e, se quiser, gere o lançamento no extrato."
        extra={
          isMaster ? (
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Nova conta
            </Button>
          ) : undefined
        }
        below={
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Row gutter={[12, 12]}>
              <Col xs={12} sm={6}>
                <Card size="small" styles={{ body: { padding: '10px 14px' } }}>
                  <Statistic
                    title="Em aberto"
                    value={summary.openTotal}
                    precision={2}
                    prefix="R$"
                    valueStyle={{ fontSize: 18, color: '#0f274d' }}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card
                  size="small"
                  hoverable
                  onClick={() => setFilter('overdue')}
                  styles={{ body: { padding: '10px 14px' } }}
                >
                  <Statistic
                    title="Vencidas"
                    value={summary.overdue}
                    valueStyle={{ fontSize: 18, color: '#c73e1d' }}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card
                  size="small"
                  hoverable
                  onClick={() => setFilter('due_today')}
                  styles={{ body: { padding: '10px 14px' } }}
                >
                  <Statistic
                    title="Vencem hoje"
                    value={summary.dueToday}
                    valueStyle={{ fontSize: 18, color: '#d46b08' }}
                  />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card
                  size="small"
                  hoverable
                  onClick={() => setFilter('soon')}
                  styles={{ body: { padding: '10px 14px' } }}
                >
                  <Statistic
                    title="Em breve"
                    value={summary.soon}
                    valueStyle={{ fontSize: 18, color: '#d48806' }}
                  />
                </Card>
              </Col>
            </Row>
            {isMobile ? (
              <Select
                value={statusFilter}
                onChange={(v) => setFilter(v as StatusFilter)}
                style={{ width: '100%' }}
                options={STATUS_FILTER_OPTIONS}
              />
            ) : (
              <Segmented
                value={statusFilter}
                onChange={(v) => setFilter(v as StatusFilter)}
                options={STATUS_FILTER_OPTIONS}
              />
            )}
          </Space>
        }
      />

      {isMobile ? (
        <MobileCardList
          items={filteredRows}
          loading={loading}
          pageSize={20}
          highlightedKey={highlightId}
          rowKey={(r) => r.id}
          empty={emptyList}
          renderItem={renderBillCard}
        />
      ) : (
        <Card>
          <Table
            rowKey="id"
            loading={loading}
            dataSource={filteredRows}
            columns={columns}
            size="middle"
            scroll={{ x: 'max-content' }}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (t) => `${t} conta(s)`,
            }}
            onChange={onTableSortChange<WorkspaceBill>(setSort)}
            rowClassName={(r) =>
              r.id === highlightId ? 'finance-row-highlight' : ''
            }
            locale={{
              emptyText: emptyList,
            }}
          />
        </Card>
      )}

      <Modal
        open={editOpen}
        title={editingId ? 'Editar conta' : 'Nova conta'}
        onCancel={() => setEditOpen(false)}
        onOk={() => void onSaveBill()}
        destroyOnClose
        width={560}
        okText={editingId ? 'Salvar' : 'Cadastrar'}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="title"
            label="Descrição"
            rules={[{ required: true, message: 'Informe a descrição' }]}
          >
            <Input placeholder="Ex.: Energia elétrica" />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="amount"
                label="Valor"
                rules={[{ required: true, message: 'Informe o valor' }]}
              >
                <MoneyInput min={0.01} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="dueDate"
                label="Data de vencimento"
                rules={[{ required: true, message: 'Informe o vencimento' }]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="alertDaysBefore"
            label="Começar a alertar (dias antes do vencimento)"
            extra="No dia do vencimento e após ele também serão alertados."
            rules={[{ required: true, message: 'Informe os dias' }]}
          >
            <InputNumber min={0} max={365} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="isRecurring"
            label="Conta recorrente"
            valuePropName="checked"
            extra="Gera a próxima competência ao pagar, até a data limite (mesmo dia do mês)."
          >
            <Checkbox
              onChange={(e) => {
                if (!e.target.checked) {
                  form.setFieldValue('recurrenceEndDate', undefined);
                }
              }}
            >
              Repetir mensalmente
            </Checkbox>
          </Form.Item>
          {isRecurringWatch ? (
            <Form.Item
              name="recurrenceEndDate"
              label="Data limite da recorrência"
              extra="Último vencimento permitido (inclusive), como a vigência final nos lançamentos."
              rules={[
                {
                  required: true,
                  message: 'Informe a data limite da recorrência',
                },
                {
                  validator: async (_, value?: Dayjs) => {
                    if (!value || !dueDateWatch) return;
                    if (value.isBefore(dueDateWatch, 'day')) {
                      throw new Error(
                        'A data limite deve ser igual ou posterior ao vencimento',
                      );
                    }
                  },
                },
              ]}
            >
              <DatePicker
                format="DD/MM/YYYY"
                style={{ width: '100%' }}
                disabledDate={(d) =>
                  !!dueDateWatch && d.isBefore(dueDateWatch, 'day')
                }
              />
            </Form.Item>
          ) : null}
          <Form.Item name="notes" label="Observações (opcional)">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={payOpen}
        title={
          payingBill
            ? `Registrar pagamento — ${payingBill.title}`
            : 'Pagamento'
        }
        onCancel={() => {
          setPayOpen(false);
          setPayingBill(null);
          setPayReceiptKey(null);
        }}
        onOk={() => void onPay()}
        destroyOnClose
        width={560}
        okText="Confirmar pagamento"
      >
        {payingBill && (
          <Typography.Paragraph>
            Valor: <strong>{formatBRL(payingBill.amount)}</strong> · Vencimento:{' '}
            {dayjs(payingBill.dueDate).format('DD/MM/YYYY')}
          </Typography.Paragraph>
        )}
        {payingBill ? (
          <div style={{ marginBottom: 16 }}>
            <BillReceiptAttach
              billId={payingBill.id}
              receiptObjectKey={payReceiptKey}
              onReceiptReady={(key) => setPayReceiptKey(key)}
            />
          </div>
        ) : null}
        <Form form={payForm} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item
            name="paidAt"
            label="Data do pagamento"
            rules={[{ required: true, message: 'Informe a data' }]}
          >
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="paymentSource"
            label="Forma de pagamento"
            rules={[{ required: true }]}
          >
            <Radio.Group>
              <Radio value="CASH">{BILL_PAYMENT_SOURCE_LABELS.CASH}</Radio>
              <Radio value="CREDIT_CARD">
                {BILL_PAYMENT_SOURCE_LABELS.CREDIT_CARD}
              </Radio>
            </Radio.Group>
          </Form.Item>
          {paySource === 'CREDIT_CARD' && (
            <Form.Item
              name="workspaceAccountId"
              label="Conta do cartão"
              rules={[
                { required: true, message: 'Selecione a conta cadastrada' },
              ]}
            >
              <Select
                allowClear={false}
                placeholder="Conta vinculada ao cartão"
                options={accounts.map((a) => ({
                  value: a.id,
                  label: a.name,
                }))}
              />
            </Form.Item>
          )}
          <Form.Item name="createTransaction" valuePropName="checked">
            <Checkbox>
              Registrar também como lançamento (despesa) em Lançamentos
            </Checkbox>
          </Form.Item>
          {createTx && (
            <Form.Item
              name="categoryId"
              label={
                <Space align="baseline" wrap>
                  <span>Categoria da despesa</span>
                  <Button
                    type="link"
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={openNewCategory}
                  >
                    Nova categoria
                  </Button>
                </Space>
              }
              rules={[
                { required: true, message: 'Escolha uma categoria de despesa' },
              ]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Selecione ou crie em “Nova categoria”"
                options={expenseCategories.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <Modal
        open={newCatOpen}
        title="Nova categoria de despesa"
        okText="Criar"
        cancelText="Voltar"
        confirmLoading={newCatLoading}
        onCancel={() => setNewCatOpen(false)}
        onOk={() => void submitNewCategory()}
        destroyOnClose
        zIndex={1100}
      >
        <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
          A categoria fica disponível neste espaço para contas e lançamentos
          (tipo despesa).
        </Typography.Paragraph>
        {suggestedCategoriesAvailable.length > 0 ? (
          <div style={{ marginBottom: 16 }}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Sugestões — clique para criar:
            </Typography.Text>
            <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {suggestedCategoriesAvailable.map((name) => (
                <Tag
                  key={name}
                  style={{ cursor: newCatLoading ? 'not-allowed' : 'pointer' }}
                  onClick={() => {
                    if (newCatLoading) return;
                    newCatForm.setFieldValue('name', name);
                    void submitNewCategory(name);
                  }}
                >
                  {name}
                </Tag>
              ))}
            </div>
          </div>
        ) : null}
        <Form form={newCatForm} layout="vertical">
          <Form.Item
            name="name"
            label="Nome da categoria"
            rules={[
              { required: true, message: 'Informe o nome' },
              { min: 2, message: 'Mínimo 2 caracteres' },
            ]}
          >
            <Input placeholder="Ex.: Energia elétrica, Aluguel…" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
